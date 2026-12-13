"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MapPin, Minus, Plus } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { WishButton } from "@/components/WishButton";
import { toast } from "@/components/Toaster";
import { site } from "@/lib/site";

type P = { id: string; slug: string; name: string; image: string | null; price: number; mrp: number; stock: number; options: string[]; option_label: string | null; low: number };

export function BuyBox({ product: p }: { product: P }) {
  const { add, setOpen } = useCart();
  const router = useRouter();
  const [opt, setOpt] = useState<string | null>(p.options.length === 1 ? p.options[0] : null);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState("");
  const [pin, setPin] = useState("");
  const [pinResult, setPinResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pinBusy, setPinBusy] = useState(false);
  const soldOut = p.stock <= 0;

  const go = (buyNow: boolean) => {
    if (p.options.length && !opt) { setErr(`Please choose a ${p.option_label?.toLowerCase() ?? "option"}`); return; }
    add({ product_id: p.id, slug: p.slug, name: p.name, image: p.image, price: p.price, mrp: p.mrp, option: opt, stock: p.stock }, qty);
    if (buyNow) router.push("/checkout");
    else { setOpen(true); toast("Added to your bag"); }
  };

  async function checkPin() {
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setPinResult({ ok: false, msg: "Enter a valid 6-digit Indian PIN code." });
      return;
    }
    setPinBusy(true);
    try {
      const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      const d = await r.json();
      const po = d?.[0]?.PostOffice?.[0];
      if (po) {
        setPinResult({ ok: true, msg: `Delivering to ${po.District}, ${po.State} in ${site.deliveryDays} working days · COD available` });
      } else {
        setPinResult({ ok: true, msg: `Standard delivery across India in ${site.deliveryDays} working days` });
      }
    } catch {
      setPinResult({ ok: true, msg: `Ships within ${site.dispatchDays} days · Arrives in ${site.deliveryDays} working days` });
    } finally {
      setPinBusy(false);
    }
  }

  return (
    <div className="mt-7 space-y-6">
      {p.options.length > 0 && (
        <fieldset>
          <legend className="mb-2.5 flex w-full justify-between text-[14px] font-medium">
            <span>{p.option_label ?? "Option"}{opt && <span className="font-normal text-muted">: {opt}</span>}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {p.options.map((o) => (
              <button key={o} type="button" onClick={() => { setOpt(o); setErr(""); }} aria-pressed={opt === o}
                className={`h-11 min-w-12 border px-4 text-[14px] transition ${opt === o ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{o}</button>
            ))}
          </div>
          {err && <p role="alert" className="mt-2 text-[13.5px] text-danger">{err}</p>}
        </fieldset>
      )}

      {soldOut ? (
        <div className="space-y-3">
          <p className="font-medium text-maroon">Sold out — back soon.</p>
          <button disabled className="btn-dark w-full">Sold out</button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <div className="flex items-center border border-line bg-white">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))} className="grid size-12 place-items-center hover:bg-shell"><Minus size={15} /></button>
              <span className="w-10 text-center" aria-live="polite">{qty}</span>
              <button type="button" aria-label="Increase quantity" disabled={qty >= Math.min(p.stock, 20)} onClick={() => setQty(qty + 1)} className="grid size-12 place-items-center hover:bg-shell disabled:opacity-30"><Plus size={15} /></button>
            </div>
            {p.stock <= p.low && <span className="text-[14px] font-medium text-maroon">Only {p.stock} left in stock</span>}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => go(false)} className="btn-dark flex-1">Add to bag</button>
            <WishButton id={p.id} size={20} className="!size-12 !rounded-[3px] border border-line" />
          </div>
          <button type="button" onClick={() => go(true)} className="btn-line w-full">Buy it now</button>
        </>
      )}

      <div className="border border-line bg-shell/55 p-4">
        <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.1em] text-muted">
          <MapPin size={14} className="text-gold" /> Check delivery
        </p>
        <div className="mt-2.5 flex gap-2">
          <input
            value={pin}
            onChange={(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 6)); setPinResult(null); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); checkPin(); } }}
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter 6-digit PIN code"
            aria-label="PIN code for delivery estimate"
            className="field !h-10 flex-1 text-[14px]"
          />
          <button type="button" onClick={checkPin} disabled={pinBusy} className="btn-line !h-10 !px-4 text-[13px]">
            {pinBusy ? "…" : "Check"}
          </button>
        </div>
        {pinResult && (
          <p className={`mt-2 text-[13px] ${pinResult.ok ? "text-success" : "text-danger"}`} role="status">
            {pinResult.msg}
          </p>
        )}
      </div>
    </div>
  );
}
