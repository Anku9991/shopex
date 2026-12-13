import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getUser } from "@/lib/auth";
import { inr } from "@/lib/money";
import { STEPS, STATUS_LABEL } from "@/lib/orderView";
import { ProductImage } from "@/components/ProductImage";
import { AutoRefresh } from "@/components/order/AutoRefresh";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: o } = await supabaseAdmin().from("orders").select("*, order_items(*)").eq("id", id).maybeSingle<Order>();
  if (!o) notFound();
  const user = await getUser().catch(() => null);
  if (o.access_token !== t && (!user || user.id !== o.user_id)) notFound();

  const waiting = o.payment_method === "online" && o.payment_status !== "paid" && o.status === "pending";
  const stepIdx = STEPS.findIndex((s) => s.key === o.status);
  const a = o.shipping_address;

  return (
    <div className="container-x max-w-4xl pt-14">
      {waiting && <AutoRefresh />}
      <p className="eyebrow">Order {o.order_number}</p>
      <h1 className="mt-3 text-[clamp(36px,5vw,58px)]">
        {waiting ? "Confirming your payment…" : o.status === "cancelled" ? "This order was cancelled" : <>Thank you, {o.customer_name.split(" ")[0]}.</>}
      </h1>
      <p className="mt-3 max-w-xl text-[16.5px] text-muted">
        {waiting ? (o.payment_status === "failed" ? "Your payment didn’t go through. Nothing was charged. Your items are held for 30 minutes." : "This usually takes a few seconds. This page will update by itself.")
          : o.status === "cancelled" ? "If you were charged, the refund goes back to your original payment method in 5–7 working days."
          : `We’ve received your order and sent the details to ${o.email}. Save this page to check its status.`}
      </p>

      {!waiting && o.status !== "cancelled" && o.status !== "returned" && (
        <ol className="mt-10 grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => (
            <li key={s.key} className="text-[13px]">
              <div className={`mb-2 h-1 ${i <= stepIdx ? "bg-gold" : "bg-line"}`} />
              <span className={i <= stepIdx ? "font-semibold" : "text-muted"}>{i <= stepIdx && <Check size={13} className="mr-1 inline" />}{s.label}</span>
            </li>
          ))}
        </ol>
      )}
      {o.tracking_number && <p className="mt-5 text-[15px]">Tracking: <b>{o.courier} {o.tracking_number}</b></p>}

      <div className="mt-12 grid gap-10 md:grid-cols-[1fr_300px]">
        <ul className="divide-y divide-line border-y border-line">
          {o.order_items!.map((it) => (
            <li key={it.id} className="flex gap-4 py-5">
              <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-shell"><ProductImage src={it.image_url} alt={it.product_name} sizes="64px" /></div>
              <div className="flex-1 text-[15px]">
                {it.product_slug ? <Link href={`/product/${it.product_slug}`} className="hover:underline">{it.product_name}</Link> : it.product_name}
                <p className="text-[13.5px] text-muted">{it.option && `${it.option} · `}Qty {it.quantity}</p>
              </div>
              <span className="font-medium">{inr(it.unit_price * it.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-6 text-[14.5px]">
          <dl className="space-y-2">
            <R k="Subtotal" v={inr(o.subtotal)} />
            {o.discount > 0 && <R k={`Coupon ${o.coupon_code ?? ""}`} v={`−${inr(o.discount)}`} />}
            <R k="Delivery" v={o.shipping_fee ? inr(o.shipping_fee) : "Free"} />
            {o.cod_fee > 0 && <R k="COD handling" v={inr(o.cod_fee)} />}
            <div className="flex justify-between border-t border-line pt-3 text-[17px] font-semibold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
          </dl>
          <div><p className="font-semibold">Payment</p><p className="text-muted">{o.payment_method === "cod" ? "Cash on delivery" : o.payment_method === "wallet" ? "Shopex Wallet" : "Paid online"} · {o.payment_status === "paid" ? "Paid" : o.payment_status === "refunded" ? "Refunded" : STATUS_LABEL[o.status]}</p></div>
          <div><p className="font-semibold">Delivering to</p><p className="text-muted">{o.customer_name}<br />{a.line1}{a.line2 && <>, {a.line2}</>}<br />{a.city}, {a.state} {a.pincode}<br />{o.phone}</p></div>
        </div>
      </div>
      <div className="mt-12 flex flex-wrap gap-3"><Link href="/shop" className="btn-dark">Continue shopping</Link><Link href="/contact" className="btn-line">Need help?</Link></div>
    </div>
  );
}
const R = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>;
