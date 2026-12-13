import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { inr } from "@/lib/money";
import { PageTitle, StatusPill, Td, Th } from "@/components/admin/ui";
import type { Order, Product } from "@/lib/types";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const sb = await supabaseServer();
  const [{ data: stats }, { data: recent }, { data: low }] = await Promise.all([
    sb.rpc("admin_stats", { p_days: 30 }),
    sb.from("orders").select("*").order("created_at", { ascending: false }).limit(8),
    sb.from("products").select("id,name,stock,low_stock_threshold,sku").eq("is_active", true).order("stock").limit(50),
  ]);
  const s = (stats ?? { revenue: 0, orders: 0, to_ship: 0, low_stock: 0, daily: [] }) as { revenue: number; orders: number; to_ship: number; low_stock: number; daily: { day: string; revenue: number; orders: number }[] };
  const lowList = ((low ?? []) as Product[]).filter((p) => p.stock <= p.low_stock_threshold).slice(0, 8);

  // last 30 days, zero-filled
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 29 + i); return d.toLocaleDateString("en-CA"); });
  const byDay = new Map(s.daily.map((d) => [d.day, d]));
  const series = days.map((d) => ({ day: d, revenue: byDay.get(d)?.revenue ?? 0 }));
  const peak = Math.max(1, ...series.map((d) => d.revenue));

  return (
    <>
      <PageTitle title="Dashboard" sub="Last 30 days" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Revenue", inr(s.revenue), "Paid and COD orders, excluding cancelled"],
          ["Orders", s.orders.toLocaleString("en-IN"), s.orders ? `Average ${inr(Math.round(s.revenue / s.orders))}` : "No orders yet"],
          ["To ship", String(s.to_ship), "Confirmed or packed"],
          ["Low stock", String(s.low_stock), "At or below threshold"],
        ].map(([k, v, n], i) => (
          <Link key={k} href={["/admin/orders", "/admin/orders", "/admin/orders?status=confirmed", "/admin/inventory?low=1"][i]} className="card-admin p-5 transition hover:border-ink/40">
            <p className="text-[13px] font-medium text-muted">{k}</p>
            <p className="mt-2 font-display text-[34px] leading-none">{v}</p>
            <p className="mt-2 text-[12.5px] text-muted">{n}</p>
          </Link>
        ))}
      </div>

      <section className="card-admin mt-6 p-6">
        <h2 className="font-sans text-[15px] font-semibold">Daily revenue</h2>
        <div className="mt-6 flex h-44 items-end gap-[3px]" role="img" aria-label="Daily revenue for the last 30 days">
          {series.map((d) => (
            <div key={d.day} title={`${d.day}: ${inr(d.revenue)}`} className="group relative flex-1 rounded-t-[2px] bg-blush transition hover:bg-maroon" style={{ height: `${Math.max(2, (d.revenue / peak) * 100)}%` }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[12px] text-muted"><span>{new Date(days[0]).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span><span>Today</span></div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="card-admin overflow-hidden">
          <div className="flex items-center justify-between p-5"><h2 className="font-sans text-[15px] font-semibold">Recent orders</h2><Link href="/admin/orders" className="link-u text-[13px]">All orders</Link></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Status</Th><Th className="text-right">Total</Th></tr></thead>
              <tbody>
                {((recent ?? []) as Order[]).map((o) => (
                  <tr key={o.id} className="hover:bg-shell/50">
                    <Td><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">{o.order_number}</Link><div className="text-[12px] text-muted">{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</div></Td>
                    <Td>{o.customer_name}<div className="text-[12px] text-muted">{o.payment_method === "cod" ? "COD" : "Online"}</div></Td>
                    <Td><StatusPill s={o.status} /></Td>
                    <Td className="text-right font-medium">{inr(o.total)}</Td>
                  </tr>
                ))}
                {!recent?.length && <tr><Td className="py-10 text-center text-muted">No orders yet</Td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card-admin overflow-hidden">
          <div className="flex items-center justify-between p-5"><h2 className="font-sans text-[15px] font-semibold">Running low</h2><Link href="/admin/inventory?low=1" className="link-u text-[13px]">Inventory</Link></div>
          <ul className="divide-y divide-line border-t border-line">
            {lowList.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-5 py-3 text-[14px]">
                <span className="min-w-0 truncate pr-3">{p.name}<span className="block text-[12px] text-muted">{p.sku}</span></span>
                <span className={`shrink-0 font-semibold ${p.stock === 0 ? "text-danger" : "text-maroon"}`}>{p.stock === 0 ? "Out" : `${p.stock} left`}</span>
              </li>
            ))}
            {!lowList.length && <li className="px-5 py-8 text-center text-[14px] text-muted">All products are well stocked</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
