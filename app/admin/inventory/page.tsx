import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { PageTitle, Td, Th } from "@/components/admin/ui";
import { StockAdjuster } from "@/components/admin/StockAdjuster";
import type { Product } from "@/lib/types";

export const metadata = { title: "Inventory" };
const REASON: Record<string, string> = { restock: "Restock", adjustment: "Adjustment", sale: "Sale", cancel_release: "Order cancelled", return: "Return", damage: "Damaged", initial: "Opening stock" };

export default async function Inventory({ searchParams }: { searchParams: Promise<{ q?: string; low?: string }> }) {
  const { q, low } = await searchParams;
  const sb = await supabaseServer();
  let query = sb.from("products").select("id,name,sku,stock,low_stock_threshold,is_active,price").order("stock").limit(1000);
  if (q) query = query.or(`name.ilike.%${q.replace(/[%,()]/g, "")}%,sku.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const [{ data }, { data: moves }] = await Promise.all([
    query,
    sb.from("inventory_movements").select("*, product:products(name)").order("created_at", { ascending: false }).limit(30),
  ]);
  let list = (data ?? []) as Product[];
  if (low) list = list.filter((p) => p.stock <= p.low_stock_threshold);
  const units = list.reduce((s, p) => s + p.stock, 0);
  const value = list.reduce((s, p) => s + p.stock * p.price, 0);

  return (
    <>
      <PageTitle title="Inventory" sub={`${list.length} products · ${units.toLocaleString("en-IN")} units · ₹${(value / 100).toLocaleString("en-IN")} at selling price`} />
      <form className="mb-4 flex flex-wrap items-center gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or SKU" className="field !h-11 max-w-xs" />
        <label className="flex h-11 items-center gap-2 px-2 text-[14px]"><input type="checkbox" name="low" value="1" defaultChecked={!!low} className="size-4 accent-[#22121a]" /> Low stock only</label>
        <button className="btn-line !h-11">Filter</button>
      </form>
      <div className="grid gap-6 2xl:grid-cols-[1.6fr_1fr]">
        <div className="card-admin overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead><tr><Th>Product</Th><Th className="text-right">In stock</Th><Th>Adjust</Th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className={p.is_active ? "" : "opacity-60"}>
                  <Td><Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link><div className="text-[12px] text-muted">{p.sku ?? "No SKU"} · alert at {p.low_stock_threshold}</div></Td>
                  <Td className={`text-right text-[16px] font-semibold ${p.stock === 0 ? "text-danger" : p.stock <= p.low_stock_threshold ? "text-maroon" : ""}`}>{p.stock}</Td>
                  <Td><StockAdjuster id={p.id} current={p.stock} /></Td>
                </tr>
              ))}
              {!list.length && <tr><Td className="py-12 text-center text-muted">Nothing to show</Td></tr>}
            </tbody>
          </table>
        </div>
        <section className="card-admin h-fit overflow-hidden">
          <h2 className="p-5 font-sans text-[15px] font-semibold">Stock history</h2>
          <ul className="divide-y divide-line border-t border-line text-[13.5px]">
            {(moves ?? []).map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 px-5 py-3">
                <span className="min-w-0"><span className="block truncate font-medium">{(m.product as { name: string } | null)?.name}</span>
                  <span className="text-muted">{REASON[m.reason] ?? m.reason}{m.note ? ` · ${m.note}` : ""} · {new Date(m.created_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</span></span>
                <span className={`shrink-0 font-semibold ${m.change > 0 ? "text-success" : "text-danger"}`}>{m.change > 0 ? "+" : ""}{m.change}<span className="block text-right text-[11.5px] font-normal text-muted">→ {m.stock_after}</span></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
