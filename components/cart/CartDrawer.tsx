"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { inr } from "@/lib/money";
import { site } from "@/lib/site";

export function CartDrawer() {
  const { lines, open, setOpen, setQty, remove, subtotal, count } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open, setOpen]);

  const left = site.freeShippingMin - subtotal;

  if (!mounted) return null;

  return createPortal(
    <>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[80] bg-ink/45 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        aria-label="Shopping bag"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-y-0 right-0 z-[90] flex h-dvh w-full max-w-[440px] flex-col bg-paper transition-[transform,visibility] duration-300 ease-out-soft ${open ? "visible translate-x-0 shadow-2xl" : "invisible translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="text-2xl">Your bag <span className="font-sans text-base text-muted">({count})</span></h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close bag" className="grid size-11 place-items-center rounded-full hover:bg-shell">
            <X size={20} />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
            <ShoppingBag size={40} strokeWidth={1.2} className="text-muted" />
            <p className="font-display text-2xl">Your bag is empty</p>
            <p className="text-muted">Saris, serums, speakers or silver — it all fits.</p>
            <Link href="/shop" onClick={() => setOpen(false)} className="btn-dark mt-2">Start shopping</Link>
          </div>
        ) : (
          <>
            <div className="border-b border-line bg-blush-soft px-6 py-3 text-[13.5px]">
              {left > 0 ? <>You’re <b>{inr(left)}</b> away from free delivery</> : <>Your order ships <b>free</b></>}
              <div className="mt-2 h-1 overflow-hidden rounded bg-white">
                <div className="h-full bg-gold transition-all" style={{ width: `${Math.min(100, (subtotal / site.freeShippingMin) * 100)}%` }} />
              </div>
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {lines.map((l) => (
                <li key={l.key} className="flex gap-4 py-5">
                  <Link href={`/product/${l.slug}`} onClick={() => setOpen(false)} className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-shell">
                    <ProductImage src={l.image} alt={l.name} sizes="80px" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <Link href={`/product/${l.slug}`} onClick={() => setOpen(false)} className="line-clamp-2 text-[14.5px] font-medium leading-snug">{l.name}</Link>
                      <span className="shrink-0 font-semibold">{inr(l.price * l.quantity)}</span>
                    </div>
                    {l.option && <span className="mt-0.5 text-[13px] text-muted">{l.option}</span>}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center border border-line">
                        <button type="button" aria-label="Decrease" onClick={() => setQty(l.key, l.quantity - 1)} className="grid size-9 place-items-center hover:bg-shell"><Minus size={14} /></button>
                        <span className="w-8 text-center text-sm">{l.quantity}</span>
                        <button type="button" aria-label="Increase" disabled={l.quantity >= l.stock} onClick={() => setQty(l.key, l.quantity + 1)} className="grid size-9 place-items-center hover:bg-shell disabled:opacity-30"><Plus size={14} /></button>
                      </div>
                      <button type="button" onClick={() => remove(l.key)} className="text-[13px] text-muted underline underline-offset-4 hover:text-ink">Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-line px-6 py-5">
              <div className="flex justify-between text-[17px] font-semibold"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
              <p className="text-[13px] text-muted">Taxes included. Delivery and coupons are worked out at checkout.</p>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn-dark w-full">Checkout securely</Link>
              <Link href="/cart" onClick={() => setOpen(false)} className="btn-line w-full">View bag</Link>
            </div>
          </>
        )}
      </aside>
    </>,
    document.body,
  );
}
