"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toPaise } from "@/lib/money";

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 80);
const refreshStore = (slug?: string) => { revalidateTag("catalog", "max"); revalidatePath("/", "layout"); if (slug) revalidatePath(`/product/${slug}`); };

/* ---------------- products ---------------- */
const productSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(2, "Name is required").max(140),
  slug: z.string().trim().max(90).optional(),
  brand: z.string().trim().max(60).optional(),
  description: z.string().trim().max(5000).default(""),
  category_id: z.string().uuid("Choose a category"),
  price: z.coerce.number().positive("Price must be above 0"),
  mrp: z.coerce.number().positive("MRP must be above 0"),
  sku: z.string().trim().max(40).optional(),
  stock: z.coerce.number().int().min(0).optional(),
  low_stock_threshold: z.coerce.number().int().min(0).default(5),
  option_label: z.string().trim().max(30).optional(),
  options: z.string().max(500).optional(),
  badge: z.string().trim().max(20).optional(),
  images: z.string().default("[]"),
  details: z.string().default("[]"),
  is_active: z.string().optional(),
  is_featured: z.string().optional(),
}).refine((v) => v.mrp >= v.price, { message: "MRP can’t be lower than the selling price", path: ["mrp"] });

const parseJson = <T,>(raw: string, fallback: T): T => {
  try { return JSON.parse(raw) as T; } catch { return fallback; }
};

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  const row = {
    name: v.name, slug: slugify(v.slug || v.name), brand: v.brand || null, description: v.description,
    category_id: v.category_id, price: toPaise(v.price), mrp: toPaise(v.mrp), sku: v.sku || null,
    low_stock_threshold: v.low_stock_threshold, option_label: v.option_label || null,
    options: (v.options ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    badge: v.badge || null, images: parseJson<string[]>(v.images, []),
    details: parseJson<{ label: string; value: string }[]>(v.details, []).filter((d) => d.label && d.value),
    is_active: v.is_active === "on", is_featured: v.is_featured === "on",
  };
  const sb = await supabaseServer();
  if (v.id) {
    const { error } = await sb.from("products").update(row).eq("id", v.id);
    if (error) return { error: error.code === "23505" ? "Another product already uses this URL slug or SKU." : error.message };
    refreshStore(row.slug);
    return { ok: true, message: "Saved" };
  }
  const { data, error } = await sb.from("products").insert({ ...row, stock: v.stock ?? 0 }).select("id,stock").single();
  if (error) return { error: error.code === "23505" ? "Another product already uses this URL slug or SKU." : error.message };
  if (data.stock > 0) await sb.from("inventory_movements").insert({ product_id: data.id, change: data.stock, stock_after: data.stock, reason: "initial", note: "Opening stock", created_by: me.id });
  refreshStore(row.slug);
  redirect(`/admin/products/${data.id}?created=1`);
}

export async function toggleProduct(id: string, field: "is_active" | "is_featured", value: boolean) {
  await requireAdmin();
  const sb = await supabaseServer();
  await sb.from("products").update({ [field]: value }).eq("id", id);
  refreshStore(); revalidatePath("/admin/products");
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const sb = await supabaseServer();
  // Products with orders are archived instead of deleted, to keep order history intact.
  const { count } = await sb.from("order_items").select("id", { count: "exact", head: true }).eq("product_id", id);
  if (count) await sb.from("products").update({ is_active: false }).eq("id", id);
  else await sb.from("products").delete().eq("id", id);
  refreshStore(); redirect("/admin/products");
}

/* ---------------- inventory ---------------- */
export async function adjustStock(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = z.object({
    product_id: z.string().uuid(), mode: z.enum(["add", "remove", "set"]), qty: z.coerce.number().int().min(0).max(100000),
    reason: z.enum(["restock", "adjustment", "return", "damage"]), note: z.string().max(200).optional(), current: z.coerce.number().int(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "Enter a valid quantity" };
  const { product_id, mode, qty, reason, note, current } = p.data;
  const change = mode === "add" ? qty : mode === "remove" ? -qty : qty - current;
  if (change === 0) return { error: "No change" };
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("adjust_stock", { p_product_id: product_id, p_change: change, p_reason: reason, p_note: note || null });
  if (error) return { error: error.message.includes("NEGATIVE") ? "Stock can’t go below zero" : error.message };
  refreshStore(); revalidatePath("/admin/inventory");
  return { ok: true, message: `Stock is now ${data}` };
}

/* ---------------- orders ---------------- */
const ORDER_FLOW = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;

export async function updateOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = z.object({
    id: z.string().uuid(), status: z.enum(ORDER_FLOW), courier: z.string().max(60).optional(),
    tracking_number: z.string().max(80).optional(), admin_note: z.string().max(1000).optional(),
    payment_status: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "Invalid order update" };
  const { id, status, ...rest } = p.data;
  const admin = supabaseAdmin();
  const { data: before } = await admin.from("orders").select("status,payment_method").eq("id", id).single();
  if (!before) return { error: "Order not found" };

  // Cancelling or marking returned puts the stock back (once).
  if ((status === "cancelled" || status === "returned") && before.status !== status) {
    const { error } = await admin.rpc("release_order_stock", { p_order_id: id, p_reason: status === "returned" ? "return" : "cancel_release" });
    if (error) return { error: error.message };
  }
  const patch: Record<string, unknown> = { status, courier: rest.courier || null, tracking_number: rest.tracking_number || null, admin_note: rest.admin_note || null };
  if (rest.payment_status) patch.payment_status = rest.payment_status;
  if (status === "delivered" && before.payment_method === "cod") patch.payment_status = "paid";
  const { error } = await admin.from("orders").update(patch).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/orders/${id}`); revalidatePath("/admin/orders"); refreshStore();
  return { ok: true, message: "Order updated" };
}

/* ---------------- coupons ---------------- */
export async function saveCoupon(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = z.object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Code: 3–20 letters or numbers"),
    description: z.string().max(120).optional(), kind: z.enum(["percent", "flat"]),
    value: z.coerce.number().positive("Enter a value"), max_discount: z.coerce.number().min(0).optional(),
    min_order: z.coerce.number().min(0).default(0), usage_limit: z.coerce.number().int().min(0).optional(),
    expires_at: z.string().optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const v = p.data;
  if (v.kind === "percent" && v.value > 90) return { error: "Percent discount must be 90 or less" };
  const sb = await supabaseServer();
  const { error } = await sb.from("coupons").upsert({
    code: v.code, description: v.description || null, kind: v.kind,
    value: v.kind === "percent" ? Math.round(v.value) : toPaise(v.value),
    max_discount: v.max_discount ? toPaise(v.max_discount) : null, min_order: toPaise(v.min_order),
    usage_limit: v.usage_limit || null, expires_at: v.expires_at ? new Date(`${v.expires_at}T23:59:59+05:30`).toISOString() : null, is_active: true,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/coupons");
  return { ok: true, message: `${v.code} saved` };
}

export async function toggleCoupon(code: string, active: boolean) {
  await requireAdmin();
  await (await supabaseServer()).from("coupons").update({ is_active: active }).eq("code", code);
  revalidatePath("/admin/coupons");
}

/* ---------------- categories ---------------- */
export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = z.object({
    id: z.string().optional(), name: z.string().trim().min(2).max(40), tagline: z.string().max(120).optional(),
    image_url: z.string().trim().refine((v) => !v || v.startsWith("/") || /^https?:\/\//i.test(v), "Enter a valid image URL or /images/ path").optional().or(z.literal("")),
    sort_order: z.coerce.number().int().default(0), is_active: z.string().optional(),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const v = p.data;
  const row = { name: v.name, tagline: v.tagline || null, image_url: v.image_url || null, sort_order: v.sort_order, is_active: v.is_active === "on" };
  const sb = await supabaseServer();
  const { error } = v.id ? await sb.from("categories").update(row).eq("id", v.id) : await sb.from("categories").insert({ ...row, slug: slugify(v.name) });
  if (error) return { error: error.message };
  refreshStore(); revalidatePath("/admin/categories");
  return { ok: true, message: "Category saved" };
}
