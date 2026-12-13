"use client";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { inr } from "@/lib/money";
import { site } from "@/lib/site";

export function CartView() {
  const { lines, ready, setQty, remove, subtotal } = useCart();
  if (!ready) return <div className="h-64 animate-pulse bg-shell" />;
  if (!lines.length) return (
    <div className="border border-line py-20 text-center">
      <p className="font-display text-3xl">Your bag is empty</p>
      <Link href="/shop" className="btn-dark mt-6">Continue shopping</Link>
    </div>
  );
  const mrp = lines.reduce((s, l) => s + l.mrp * l.quantity, 0);
  const ship = subtotal >= site.freeShippingMin ? 0 : site.shippingFee;
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
      <ul className="divide-y divide-line border-y border-line">
        {lines.map((l) => (
          <li key={l.key} className="flex gap-5 py-6">
            <Link href={`/product/${l.slug}`} className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden bg-shell md:w-32"><ProductImage src={l.image} alt={l.name} sizes="128px" /></Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex justify-between gap-4">
                <div>
                  <Link href={`/product/${l.slug}`} className="text-[16px] font-medium hover:underline">{l.name}</Link>
                  {l.option && <p className="text-[14px] text-muted">{l.option}</p>}
                  <p className="mt-1 text-[14px]">{inr(l.price)} {l.mrp > l.price && <s className="ml-1 text-muted">{inr(l.mrp)}</s>}</p>
                </div>
                <button onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`} className="grid size-10 shrink-0 place-items-center text-muted hover:text-ink"><X size={18} /></button>
              </div>
              <div className="mt-auto flex items-end justify-between pt-4">
                <div className="flex items-center border border-line">
                  <button aria-label="Decrease" onClick={() => setQty(l.key, l.quantity - 1)} className="grid size-10 place-items-center hover:bg-shell"><Minus size={14} /></button>
                  <span className="w-9 text-center">{l.quantity}</span>
                  <button aria-label="Increase" disabled={l.quantity >= l.stock} onClick={() => setQty(l.key, l.quantity + 1)} className="grid size-10 place-items-center hover:bg-shell disabled:opacity-30"><Plus size={14} /></button>
                </div>
                <span className="font-semibold">{inr(l.price * l.quantity)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="h-fit space-y-3 bg-shell p-7 lg:sticky lg:top-28">
        <h2 className="mb-2 text-2xl">Summary</h2>
        <Row k="Total MRP" v={inr(mrp)} />
        {mrp > subtotal && <Row k="Discount on MRP" v={`−${inr(mrp - subtotal)}`} className="text-success" />}
        <Row k="Delivery" v={ship ? inr(ship) : "Free"} />
        <div className="flex justify-between border-t border-line pt-4 text-lg font-semibold"><span>Total</span><span>{inr(subtotal + ship)}</span></div>
        <p className="text-[13px] text-muted">Have a coupon? Add it at checkout.</p>
        <Link href="/checkout" className="btn-dark w-full">Checkout securely</Link>
      </aside>
    </div>
  );
}
const Row = ({ k, v, className = "" }: { k: string; v: string; className?: string }) => <div className={`flex justify-between text-[15px] ${className}`}><span>{k}</span><span>{v}</span></div>;
