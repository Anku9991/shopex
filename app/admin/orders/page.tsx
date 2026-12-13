import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { inr } from "@/lib/money";
import { PageTitle, StatusPill, Td, Th } from "@/components/admin/ui";
import { STATUS_LABEL } from "@/lib/orderView";
import type { Order } from "@/lib/types";

export const metadata = { title: "Orders" };
const TABS = ["", "pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status = "", q } = await searchParams;
  const sb = await supabaseServer();
  let query = sb.from("orders").select("*, order_items(quantity)").order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("status", status);
  if (q) { const s = q.trim().replace(/[%,()]/g, ""); query = query.or(`order_number.ilike.%${s}%,phone.ilike.%${s}%,email.ilike.%${s}%,customer_name.ilike.%${s}%`); }
  const { data } = await query;
  const list = (data ?? []) as Order[];

  return (
    <>
      <PageTitle title="Orders" sub="Newest first" />
      <nav className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <Link key={t} href={t ? `/admin/orders?status=${t}` : "/admin/orders"} className={`shrink-0 border-b-2 px-3 py-2.5 text-[14px] ${status === t ? "border-ink font-semibold" : "border-transparent text-muted hover:text-ink"}`}>
            {t ? STATUS_LABEL[t as keyof typeof STATUS_LABEL] : "All"}
          </Link>
        ))}
      </nav>
      <form className="mb-4 flex gap-2"><input type="hidden" name="status" value={status} /><input name="q" defaultValue={q} placeholder="Order no., phone, email or name" className="field !h-11 max-w-sm" /><button className="btn-line !h-11">Search</button></form>
      <div className="card-admin overflow-x-auto">
        <table className="w-full min-w-[860px]">
          <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Items</Th><Th>Payment</Th><Th>Status</Th><Th className="text-right">Total</Th></tr></thead>
          <tbody>
            {list.map((o) => (
              <tr key={o.id} className="hover:bg-shell/50">
                <Td><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">{o.order_number}</Link><div className="text-[12px] text-muted">{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</div></Td>
                <Td>{o.customer_name}<div className="text-[12px] text-muted">{o.phone} · {o.shipping_address.city}</div></Td>
                <Td>{o.order_items?.reduce((s, i) => s + i.quantity, 0)}</Td>
                <Td><span className="mr-2 text-[13px]">{o.payment_method === "cod" ? "COD" : o.payment_method === "wallet" ? "Wallet" : "Online"}</span><StatusPill s={o.payment_status} /></Td>
                <Td><StatusPill s={o.status} /></Td>
                <Td className="text-right font-medium">{inr(o.total)}</Td>
              </tr>
            ))}
            {!list.length && <tr><Td className="py-12 text-center text-muted">No orders</Td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
