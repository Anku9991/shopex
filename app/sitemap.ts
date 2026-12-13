import type { MetadataRoute } from "next";
import { getCategories, listProducts } from "@/lib/catalog";
import { POLICIES } from "@/lib/policies";
import { site } from "@/lib/site";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, prods] = await Promise.all([getCategories(), listProducts({ limit: 1000 })]);
  return [
    { url: site.url, changeFrequency: "daily", priority: 1 },
    { url: `${site.url}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...cats.map((c) => ({ url: `${site.url}/category/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...prods.items.map((p) => ({ url: `${site.url}/product/${p.slug}`, lastModified: p.created_at, priority: 0.7 })),
    ...Object.keys(POLICIES).map((k) => ({ url: `${site.url}/${k}`, priority: 0.3 })),
  ];
}
