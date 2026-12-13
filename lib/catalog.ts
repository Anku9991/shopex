import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";
import { isConfigured } from "@/lib/env";
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "@/lib/demo-catalog";
import type { Category, Product } from "@/lib/types";

const COLS = "*, category:categories(slug,name)";

async function safe<T>(fn: () => Promise<T>, fallback: () => T): Promise<T> {
  if (!isConfigured()) return fallback();
  try { return await fn(); } catch (e) { console.error("[catalog]", e); return fallback(); }
}

const fetchCategoriesCached = unstable_cache(
  async () =>
    safe(async () => {
      const { data, error } = await supabasePublic().from("categories").select("*").eq("is_active", true).order("sort_order");
      if (error) throw error;
      return data as Category[];
    }, () => DEMO_CATEGORIES),
  ["catalog-categories-v1"],
  { revalidate: 120, tags: ["catalog"] },
);

export const getCategories = cache(() => fetchCategoriesCached());

export const getCategory = cache(async (slug: string) =>
  (await getCategories()).find((c) => c.slug === slug) ?? null);

export type SortKey = "featured" | "new" | "price-asc" | "price-desc" | "rating";
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "featured", label: "Featured" },
  { key: "new", label: "Newest" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
  { key: "rating", label: "Top rated" },
];

export type ListParams = {
  category?: string; q?: string; sort?: SortKey; min?: number; max?: number;
  inStock?: boolean; featured?: boolean; limit?: number; page?: number;
};

export const PAGE_SIZE = 24;

function listDemoProducts(p: ListParams) {
  let list = [...DEMO_PRODUCTS];
  if (p.category) list = list.filter((x) => x.category?.slug === p.category);
  if (p.q) {
    const words = p.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    list = list.filter((x) => {
      const hay = `${x.name} ${x.brand ?? ""} ${x.description} ${x.category?.name ?? ""}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }
  if (p.min) list = list.filter((x) => x.price >= p.min!);
  if (p.max) list = list.filter((x) => x.price <= p.max!);
  if (p.inStock) list = list.filter((x) => x.stock > 0);
  if (p.featured) list = list.filter((x) => x.is_featured);
  switch (p.sort) {
    case "new": list.sort((a, b) => b.created_at.localeCompare(a.created_at)); break;
    case "price-asc": list.sort((a, b) => a.price - b.price); break;
    case "price-desc": list.sort((a, b) => b.price - a.price); break;
    case "rating": list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)); break;
    default: list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.rating_count - a.rating_count);
  }
  const limit = p.limit ?? PAGE_SIZE;
  const from = ((p.page ?? 1) - 1) * limit;
  return { items: list.slice(from, from + limit), total: list.length };
}

const fetchProductsCached = unstable_cache(
  async (serialized: string) => {
    const p = JSON.parse(serialized) as ListParams;
    return safe(async () => {
      const sb = supabasePublic();
      let q = sb.from("products").select(COLS, { count: "exact" }).eq("is_active", true);
      if (p.category) {
        const cat = await getCategory(p.category);
        if (!cat) return { items: [] as Product[], total: 0 };
        q = q.eq("category_id", cat.id);
      }
      if (p.q) {
        const terms = p.q.trim().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean).map((w) => `${w}:*`);
        if (terms.length > 0) q = q.textSearch("search", terms.join(" & "));
      }
      if (p.min) q = q.gte("price", p.min);
      if (p.max) q = q.lte("price", p.max);
      if (p.inStock) q = q.gt("stock", 0);
      if (p.featured) q = q.eq("is_featured", true);
      switch (p.sort) {
        case "new": q = q.order("created_at", { ascending: false }); break;
        case "price-asc": q = q.order("price"); break;
        case "price-desc": q = q.order("price", { ascending: false }); break;
        case "rating": q = q.order("rating", { ascending: false, nullsFirst: false }); break;
        default: q = q.order("is_featured", { ascending: false }).order("rating_count", { ascending: false });
      }
      const limit = p.limit ?? PAGE_SIZE;
      const from = ((p.page ?? 1) - 1) * limit;
      const { data, error, count } = await q.range(from, from + limit - 1);
      if (error) throw error;
      return { items: data as Product[], total: count ?? 0 };
    }, () => listDemoProducts(p));
  },
  ["catalog-products-v1"],
  { revalidate: 120, tags: ["catalog"] },
);

export function listProducts(p: ListParams = {}) {
  const normalized: ListParams = {
    category: p.category || undefined,
    q: p.q || undefined,
    sort: p.sort || undefined,
    min: p.min || undefined,
    max: p.max || undefined,
    inStock: p.inStock || undefined,
    featured: p.featured || undefined,
    limit: p.limit || undefined,
    page: p.page || undefined,
  };
  return fetchProductsCached(JSON.stringify(normalized));
}

const fetchProductCached = unstable_cache(
  async (slug: string) =>
    safe(async () => {
      const { data, error } = await supabasePublic().from("products").select(COLS).eq("slug", slug).eq("is_active", true).maybeSingle();
      if (error) throw error;
      return data as Product | null;
    }, () => DEMO_PRODUCTS.find((x) => x.slug === slug) ?? null),
  ["catalog-product-v1"],
  { revalidate: 120, tags: ["catalog"] },
);

export const getProduct = cache((slug: string) => fetchProductCached(slug));

const fetchRelatedCached = unstable_cache(
  async (categoryId: string, productId: string, limit: number) =>
    safe(async () => {
      const { data, error } = await supabasePublic().from("products").select(COLS)
        .eq("is_active", true).eq("category_id", categoryId).neq("id", productId)
        .order("rating_count", { ascending: false }).limit(limit);
      if (error) throw error;
      return data as Product[];
    }, () => DEMO_PRODUCTS.filter((x) => x.category_id === categoryId && x.id !== productId).slice(0, limit)),
  ["catalog-related-v1"],
  { revalidate: 120, tags: ["catalog"] },
);

export function getRelated(product: Product, limit = 4) {
  return fetchRelatedCached(product.category_id, product.id, limit);
}
