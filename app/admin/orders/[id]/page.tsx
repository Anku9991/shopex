import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { inr } from "@/lib/money";
import { PageTitle, StatusPill } from "@/components/admin/ui";
import { OrderEditor } from "@/components/admin/OrderEditor";
import { PrintButton } from "@/components/admin/PrintButton";
import { ProductImage } from "@/components/ProductImage";
import { site } from "@/lib/site";
import type { Order } from "@/lib/types";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await (await supabaseServer()).from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const o = data as Order; const a = o.shipping_address;
  return (
    <>
      <PageTitle title={`Order ${o.order_number}`} sub={new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })}>
        <PrintButton />
        <Link href="/admin/orders" className="btn-line !h-11">All orders</Link>
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="card-admin p-6 print:border-0">
            <div className="mb-4 flex flex-wrap items-center gap-2"><StatusPill s={o.status} /><StatusPill s={o.payment_status} /><span className="text-[13px] text-muted">{o.payment_method === "cod" ? "Cash on delivery" : o.payment_method === "wallet" ? "Shopex Wallet" : `Razorpay ${o.razorpay_payment_id ?? o.razorpay_order_id ?? ""}`}</span></div>
            <ul className="divide-y divide-line">
              {o.order_items!.map((it) => (
                <li key={it.id} className="flex items-center gap-4 py-3">
                  <span className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden bg-shell print:hidden"><ProductImage src={it.image_url} alt={it.product_name} sizes="48px" /></span>
                  <span className="flex-1 text-[14.5px]">{it.product_name}{it.option && <span className="block text-[12.5px] text-muted">{it.option}</span>}</span>
                  <span className="text-[14px] text-muted">{inr(it.unit_price)} × {it.quantity}</span>
                  <span className="w-24 text-right font-medium">{inr(it.unit_price * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="ml-auto mt-4 max-w-xs space-y-1.5 border-t border-line pt-4 text-[14px]">
              <R k="Subtotal" v={inr(o.subtotal)} />
              {o.discount > 0 && <R k={`Coupon ${o.coupon_code}`} v={`−${inr(o.discount)}`} />}
              <R k="Delivery" v={o.shipping_fee ? inr(o.shipping_fee) : "Free"} />
              {o.cod_fee > 0 && <R k="COD fee" v={inr(o.cod_fee)} />}
              <div className="flex justify-between pt-2 text-[16px] font-semibold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
            </dl>
          </section>
          <section className="card-admin grid gap-6 p-6 sm:grid-cols-2">
            <div><h2 className="mb-2 font-sans text-[13px] font-semibold uppercase tracking-wider text-muted">Ship to</h2>
              <p className="text-[14.5px] leading-relaxed">{o.customer_name}<br />{a.line1}{a.line2 && <><br />{a.line2}</>}<br />{a.city}, {a.state} {a.pincode}<br />{o.phone}</p></div>
            <div><h2 className="mb-2 font-sans text-[13px] font-semibold uppercase tracking-wider text-muted">Contact</h2>
              <p className="text-[14.5px] leading-relaxed">{o.email}<br /><a className="link-u" href={`https://wa.me/91${o.phone}`} target="_blank" rel="noopener">WhatsApp customer</a></p>
              <p className="mt-4 hidden text-[12px] print:block">From: {site.legalName}, {site.address}</p></div>
          </section>
        </div>
        <div className="print:hidden"><OrderEditor order={o} /></div>
      </div>
    </>
  );
}
const R = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>;
