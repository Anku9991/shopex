import Link from "next/link";
import { Plus } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { inr } from "@/lib/money";
import { PageTitle, Td, Th } from "@/components/admin/ui";
import { ProductToggle } from "@/components/admin/ProductToggle";
import { ProductImage } from "@/components/ProductImage";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Products" };
type SP = Promise<{ q?: string; cat?: string; status?: string }>;

export default async function Products({ searchParams }: { searchParams: SP }) {
  const { q, cat, status } = await searchParams;
  const sb = await supabaseServer();
  let query = sb.from("products").select("*, category:categories(slug,name)").order("created_at", { ascending: false }).limit(500);
  if (q) query = query.or(`name.ilike.%${q.replace(/[%,()]/g, "")}%,sku.ilike.%${q.replace(/[%,()]/g, "")}%`);
  if (cat) query = query.eq("category_id", cat);
  if (status === "active") query = query.eq("is_active", true);
  if (status === "hidden") query = query.eq("is_active", false);
  const [{ data }, { data: cats }] = await Promise.all([query, sb.from("categories").select("*").order("sort_order")]);
  const list = (data ?? []) as Product[];

  return (
    <>
      <PageTitle title="Products" sub={`${list.length} shown`}>
        <Link href="/admin/products/new" className="btn-dark !h-11"><Plus size={17} /> Add product</Link>
      </PageTitle>
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or SKU" className="field !h-11 max-w-xs" />
        <select name="cat" defaultValue={cat ?? ""} className="field !h-11 !w-auto"><option value="">All categories</option>{((cats ?? []) as Category[]).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="status" defaultValue={status ?? ""} className="field !h-11 !w-auto"><option value="">Any status</option><option value="active">Live</option><option value="hidden">Hidden</option></select>
        <button className="btn-line !h-11">Filter</button>
      </form>
      <div className="card-admin overflow-x-auto">
        <table className="w-full min-w-[820px]">
          <thead><tr><Th>Product</Th><Th>Category</Th><Th className="text-right">Price</Th><Th className="text-right">Stock</Th><Th>Live</Th><Th>Featured</Th></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="hover:bg-shell/50">
                <Td>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                    <span className="relative aspect-[4/5] w-11 shrink-0 overflow-hidden bg-shell"><ProductImage src={p.images[0]} alt={p.name} sizes="44px" /></span>
                    <span className="min-w-0"><span className="block font-medium hover:underline">{p.name}</span><span className="text-[12px] text-muted">{p.sku ?? "No SKU"}</span></span>
                  </Link>
                </Td>
                <Td>{p.category?.name}</Td>
                <Td className="text-right">{inr(p.price)}<div className="text-[12px] text-muted line-through">{inr(p.mrp)}</div></Td>
                <Td className={`text-right font-semibold ${p.stock === 0 ? "text-danger" : p.stock <= p.low_stock_threshold ? "text-maroon" : ""}`}>{p.stock}</Td>
                <Td><ProductToggle id={p.id} field="is_active" value={p.is_active} /></Td>
                <Td><ProductToggle id={p.id} field="is_featured" value={p.is_featured} /></Td>
              </tr>
            ))}
            {!list.length && <tr><Td className="py-12 text-center text-muted">No products found</Td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
