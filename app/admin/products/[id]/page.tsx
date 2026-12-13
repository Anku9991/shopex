import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageTitle } from "@/components/admin/ui";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Edit product" };
export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const sb = await supabaseServer();
  const [{ data: p }, { data: cats }] = await Promise.all([
    sb.from("products").select("*").eq("id", id).maybeSingle(),
    sb.from("categories").select("*").order("sort_order"),
  ]);
  if (!p) notFound();
  return (
    <>
      <PageTitle title={p.name} sub={created ? "Product created. Add more photos or details below." : undefined}>
        <Link href={`/product/${p.slug}`} target="_blank" className="btn-line !h-11">View in store</Link>
        <Link href={`/admin/inventory?q=${encodeURIComponent(p.sku ?? p.name)}`} className="btn-line !h-11">Stock: {p.stock}</Link>
      </PageTitle>
      <ProductForm categories={(cats ?? []) as Category[]} product={p as Product} />
    </>
  );
}
