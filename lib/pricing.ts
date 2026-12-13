import "server-only";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { site } from "@/lib/site";
import type { Coupon, Product } from "@/lib/types";

export const cartItemsSchema = z.array(z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
  option: z.string().max(60).optional().nullable(),
})).min(1).max(50);

export type QuoteLine = { product_id: string; name: string; slug: string; image: string | null; option: string | null; unit_price: number; mrp: number; quantity: number; stock: number; ok: boolean };

import { demoQuote } from "@/lib/demo-catalog";

/** Server-side preview of totals. place_order() in SQL is the final authority. */
export async function quote(items: z.infer<typeof cartItemsSchema>, couponCode: string | null, method: "online" | "cod" | "wallet") {
  const sb = supabaseAdmin();
  const ids = [...new Set(items.map((i) => i.product_id))];
  const { data: products, error } = await sb.from("products").select("id,name,slug,images,price,mrp,stock,is_active").in("id", ids);
  if (error) return demoQuote(items, couponCode, method);
  const map = new Map((products as Product[] | null ?? []).map((p) => [p.id, p]));

  const lines: QuoteLine[] = items.map((i) => {
    const p = map.get(i.product_id);
    return p && p.is_active
      ? { product_id: p.id, name: p.name, slug: p.slug, image: p.images[0] ?? null, option: i.option ?? null, unit_price: p.price, mrp: p.mrp, quantity: i.quantity, stock: p.stock, ok: p.stock >= i.quantity }
      : { product_id: i.product_id, name: "Unavailable item", slug: "", image: null, option: null, unit_price: 0, mrp: 0, quantity: i.quantity, stock: 0, ok: false };
  });
  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const mrpTotal = lines.reduce((s, l) => s + l.mrp * l.quantity, 0);

  let discount = 0, couponError: string | null = null, coupon: Coupon | null = null;
  if (couponCode) {
    const { data } = await sb.from("coupons").select("*").eq("code", couponCode.trim().toUpperCase()).maybeSingle<Coupon>();
    const now = Date.now();
    if (!data || !data.is_active || (data.starts_at && Date.parse(data.starts_at) > now) || (data.expires_at && Date.parse(data.expires_at) < now)
      || (data.usage_limit !== null && data.used_count >= data.usage_limit)) couponError = "This code isn’t valid.";
    else if (subtotal < data.min_order) couponError = `Add ₹${Math.ceil((data.min_order - subtotal) / 100)} more to use this code.`;
    else {
      coupon = data;
      discount = data.kind === "percent" ? Math.floor((subtotal * data.value) / 10000) * 100 : Math.min(data.value, subtotal);
      if (data.kind === "percent" && data.max_discount) discount = Math.min(discount, data.max_discount);
    }
  }
  const shipping = subtotal === 0 || subtotal - discount >= site.freeShippingMin ? 0 : site.shippingFee;
  const codFee = method === "cod" ? site.codFee : 0;
  return {
    lines, subtotal, mrpTotal, discount, shipping, codFee,
    total: subtotal - discount + shipping + codFee,
    coupon: coupon ? { code: coupon.code, description: coupon.description } : null, couponError,
    allAvailable: lines.every((l) => l.ok),
  };
}
