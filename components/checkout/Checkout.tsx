"use client";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Lock, Tag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { INDIAN_STATES, customerSchema } from "@/lib/validation";
import { inr } from "@/lib/money";
import { site } from "@/lib/site";

import { DemoRazorpayModal, type DemoRazorpayPayload } from "@/components/checkout/DemoRazorpayModal";

type Quote = { subtotal: number; mrpTotal: number; discount: number; shipping: number; codFee: number; total: number; coupon: { code: string } | null; couponError: string | null; allAvailable: boolean; lines: { product_id: string; option: string | null; stock: number; ok: boolean; unit_price: number }[] };
type RzpOptions = Record<string, unknown> & { handler: (r: Record<string, string>) => void };
declare global { interface Window { Razorpay?: new (o: RzpOptions) => { open: () => void; on: (e: string, cb: (r: { error: { description: string; metadata: { order_id: string } } }) => void) => void } } }

const LS = "shopex.checkout.v1";

export function Checkout({ prefill, walletBalance = 0, signedIn = false }: { prefill: { name: string; email: string; phone: string }; walletBalance?: number; signedIn?: boolean }) {
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const [form, setForm] = useState({ ...prefill, line1: "", line2: "", city: "", state: "", pincode: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [method, setMethod] = useState<"online" | "cod" | "wallet">("online");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | null>(null);
  const [q, setQ] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demoRz, setDemoRz] = useState<{ payload: DemoRazorpayPayload; orderId: string; token: string } | null>(null);

  // remember address between visits (on this device only)
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(LS) ?? "null"); if (s) setForm((f) => ({ ...s, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) })); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(LS, JSON.stringify(form)); } catch {} }, [form]);

  const items = useMemo(() => lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity, option: l.option })), [lines]);
  const refresh = useCallback(async () => {
    if (!items.length) return;
    const r = await fetch("/api/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items, coupon, method }) });
    if (r.ok) setQ(await r.json());
  }, [items, coupon, method]);
  useEffect(() => { refresh(); }, [refresh]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: "" }); };

  async function lookupPin(pin: string) {
    if (!/^[1-9]\d{5}$/.test(pin)) return;
    // India Post lookup; best-effort autofill, ignored if blocked
    try {
      const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`); const d = await r.json();
      const po = d?.[0]?.PostOffice?.[0];
      if (po) setForm((f) => ({ ...f, city: f.city || po.District, state: (INDIAN_STATES as readonly string[]).includes(po.State) ? po.State : f.state }));
    } catch {}
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault(); setError("");
    const parsed = customerSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setBusy(true);
    const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ customer: parsed.data, items, coupon, method }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok || !d) { setError(d?.error ?? "Network error. Please try again."); setBusy(false); refresh(); return; }

    const done = (id: string, token: string) => { clear(); router.replace(`/order/${id}?t=${token}`); };
    if (d.method === "cod" || d.method === "wallet") return done(d.orderId, d.token);

    if (d.demoRazorpay) {
      setDemoRz({ payload: d.demoRazorpay, orderId: d.orderId, token: d.token });
      return;
    }

    if (!window.Razorpay) { setError("Payment window didn’t load. Check your connection and try again."); setBusy(false); return; }
    const rz = new window.Razorpay({
      key: d.razorpay.key, order_id: d.razorpay.orderId, amount: d.razorpay.amount, currency: "INR",
      name: site.name, description: d.razorpay.description, prefill: d.razorpay.prefill,
      theme: { color: "#22121a" },
      modal: { ondismiss: () => { setBusy(false); setError("Payment was cancelled. Your items are held for 30 minutes — you can try again."); } },
      handler: async (resp) => {
        const v = await fetch("/api/payment/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
        // Even if verification is slow, the webhook confirms the order — show the order page either way.
        done(d.orderId, d.token);
        if (!v.ok) console.warn("verify pending; webhook will confirm");
      },
    });
    rz.on("payment.failed", (resp) => {
      fetch("/api/payment/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ razorpay_order_id: resp.error.metadata.order_id, failed: true }) });
    });
    rz.open();
  }

  if (!ready) return <div className="h-96 animate-pulse bg-shell" />;
  if (!lines.length) return (
    <div className="border border-line py-20 text-center"><p className="font-display text-3xl">Your bag is empty</p><Link href="/shop" className="btn-dark mt-6">Continue shopping</Link></div>
  );

  const unavailable = q?.lines.filter((l) => !l.ok) ?? [];
  const field = (k: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={k} className="label">{label}</label>
      <input id={k} value={form[k]} onChange={set(k)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-e` : undefined}
        className={`field ${errors[k] ? "!border-danger" : ""}`} {...props} />
      {errors[k] && <p id={`${k}-e`} className="mt-1 text-[13px] text-danger">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={placeOrder} noValidate className="grid gap-12 lg:grid-cols-[1fr_420px]">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="space-y-10">
        <section>
          <h2 className="mb-5 text-2xl">Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("email", "Email", { type: "email", autoComplete: "email" })}
            {field("phone", "Mobile number", { type: "tel", inputMode: "numeric", maxLength: 10, autoComplete: "tel-national", placeholder: "10 digits" })}
          </div>
        </section>
        <section>
          <h2 className="mb-5 text-2xl">Delivery address</h2>
          <div className="grid gap-4">
            {field("name", "Full name", { autoComplete: "name" })}
            {field("line1", "House no., building, street", { autoComplete: "address-line1" })}
            {field("line2", "Area, landmark (optional)", { autoComplete: "address-line2" })}
            <div className="grid gap-4 sm:grid-cols-3">
              {field("pincode", "PIN code", { inputMode: "numeric", maxLength: 6, autoComplete: "postal-code", onBlur: (e) => lookupPin(e.target.value) })}
              {field("city", "City", { autoComplete: "address-level2" })}
              <div>
                <label htmlFor="state" className="label">State</label>
                <select id="state" value={form.state} onChange={set("state")} aria-invalid={!!errors.state} className={`field ${errors.state ? "!border-danger" : ""}`}>
                  <option value="">Choose…</option>
                  {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                {errors.state && <p className="mt-1 text-[13px] text-danger">{errors.state}</p>}
              </div>
            </div>
          </div>
        </section>
        <section>
          <h2 className="mb-5 text-2xl">Payment</h2>
          <div className="divide-y divide-line border border-line bg-white">
            {([
              ["online", "Pay online", "UPI, cards, net banking and wallets via Razorpay"],
              ["cod", "Cash on delivery", `Pay when it arrives · ${inr(site.codFee)} handling fee`],
            ] as const).map(([v, t, s]) => (
              <label key={v} className="flex cursor-pointer items-start gap-4 p-5 has-[:checked]:bg-blush-soft">
                <input type="radio" name="method" value={v} checked={method === v} onChange={() => setMethod(v)} className="mt-1 size-4 accent-[#22121a]" />
                <span><span className="block font-medium">{t}</span><span className="text-[14px] text-muted">{s}</span></span>
              </label>
            ))}
            {(() => {
              const total = q?.total ?? 0;
              const enough = signedIn && q && walletBalance >= total;
              return (
                <label className={`flex items-start gap-4 p-5 has-[:checked]:bg-blush-soft ${enough ? "cursor-pointer" : "cursor-not-allowed opacity-75"}`}>
                  <input
                    type="radio"
                    name="method"
                    value="wallet"
                    disabled={!enough}
                    checked={method === "wallet"}
                    onChange={() => setMethod("wallet")}
                    className="mt-1 size-4 accent-[#22121a]"
                  />
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2 font-medium">
                      <span>Shopex Wallet</span>
                      {signedIn && <span className="text-[13px] font-semibold text-gold">Balance: {inr(walletBalance)}</span>}
                    </span>
                    <span className="mt-0.5 block text-[14px] text-muted">
                      {!signedIn ? (
                        <><Link href="/login?next=/checkout" className="underline text-ink">Sign in</Link> to pay using your wallet balance.</>
                      ) : q && walletBalance < total ? (
                        <>Need {inr(total - walletBalance)} more · <Link href="/account" className="underline text-ink">Add money in My Account</Link></>
                      ) : (
                        "Instant 1-tap checkout from your Shopex Wallet balance"
                      )}
                    </span>
                  </span>
                </label>
              );
            })()}
          </div>
        </section>
      </div>

      <aside className="h-fit bg-shell p-7 lg:sticky lg:top-28">
        <h2 className="mb-5 text-2xl">Order summary</h2>
        <ul className="max-h-72 space-y-4 overflow-y-auto pr-1">
          {lines.map((l) => {
            const ql = q?.lines.find((x) => x.product_id === l.product_id && (x.option ?? null) === (l.option ?? null));
            return (
              <li key={l.key} className="flex gap-3">
                <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-white">
                  <ProductImage src={l.image} alt={l.name} sizes="56px" />
                  <span className="absolute -right-0 -top-0 grid size-5 place-items-center bg-ink text-[11px] text-white">{l.quantity}</span>
                </div>
                <div className="min-w-0 flex-1 text-[14px]">
                  <p className="line-clamp-2 leading-snug">{l.name}</p>
                  {l.option && <p className="text-muted">{l.option}</p>}
                  {ql && !ql.ok && <p className="font-medium text-danger">{ql.stock > 0 ? `Only ${ql.stock} left — reduce quantity` : "Sold out — remove from bag"}</p>}
                </div>
                <span className="text-[14px] font-medium">{inr((ql?.unit_price ?? l.price) * l.quantity)}</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <Tag size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon code" aria-label="Coupon code" className="field pl-9 uppercase" />
          </div>
          {coupon
            ? <button type="button" onClick={() => { setCoupon(null); setCouponInput(""); }} className="btn-line !px-4">Remove</button>
            : <button type="button" onClick={() => couponInput && setCoupon(couponInput)} className="btn-line !px-4">Apply</button>}
        </div>
        {!coupon && (
          <button
            type="button"
            onClick={() => { setCouponInput("SHOPEX10"); setCoupon("SHOPEX10"); }}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-paper px-3 py-1 text-[12px] font-medium text-ink transition hover:border-ink"
          >
            Tap to apply <b>SHOPEX10</b> · 10% off
          </button>
        )}
        {q?.couponError && <p className="mt-2 text-[13px] text-danger">{q.couponError}</p>}
        {q?.coupon && <p className="mt-2 text-[13px] text-success">{q.coupon.code} applied</p>}

        <dl className="mt-6 space-y-2.5 text-[15px]">
          <Row k="Subtotal" v={q ? inr(q.subtotal) : "…"} />
          {q && q.discount > 0 && <Row k="Coupon" v={`−${inr(q.discount)}`} className="text-success" />}
          <Row k="Delivery" v={q ? (q.shipping ? inr(q.shipping) : "Free") : "…"} />
          {q && q.codFee > 0 && <Row k="COD handling" v={inr(q.codFee)} />}
          <div className="flex justify-between border-t border-line pt-4 text-[19px] font-semibold"><dt>Total</dt><dd>{q ? inr(q.total) : "…"}</dd></div>
        </dl>
        {q && q.mrpTotal > q.total && <p className="mt-1 text-[13px] text-success">You save {inr(q.mrpTotal - q.total + q.shipping + q.codFee)} on MRP</p>}

        {error && <p role="alert" className="mt-5 border border-danger/30 bg-white p-3 text-[14px] text-danger">{error}</p>}
        <button disabled={busy || !q || unavailable.length > 0 || (method === "wallet" && (!signedIn || walletBalance < q.total))} className="btn-dark mt-6 w-full !h-14 text-[15.5px]">
          <Lock size={16} /> {busy ? "Placing order…" : method === "cod" ? `Place order · ${q ? inr(q.total) : ""}` : method === "wallet" ? `Pay ${q ? inr(q.total) : ""} with Wallet` : `Pay ${q ? inr(q.total) : ""}`}
        </button>
        <p className="mt-3 text-center text-[12.5px] text-muted">By placing this order you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/returns" className="underline">returns policy</Link>.</p>
      </aside>

      {demoRz && (
        <DemoRazorpayModal
          payload={demoRz.payload}
          onSuccess={() => {
            const { orderId, token } = demoRz;
            setDemoRz(null);
            clear();
            router.replace(`/order/${orderId}?t=${token}`);
          }}
          onFail={() => {
            setDemoRz(null);
            setBusy(false);
            setError("Demo payment failed. Your items are held for 30 minutes — you can try again or switch to COD.");
          }}
          onDismiss={() => {
            setDemoRz(null);
            setBusy(false);
            setError("Payment was cancelled. Your items are held for 30 minutes — you can try again.");
          }}
        />
      )}
    </form>
  );
}
const Row = ({ k, v, className = "" }: { k: string; v: string; className?: string }) => <div className={`flex justify-between ${className}`}><dt>{k}</dt><dd>{v}</dd></div>;
