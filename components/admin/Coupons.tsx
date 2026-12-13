"use client";
import { useActionState, useOptimistic, useState, useTransition } from "react";
import { saveCoupon, toggleCoupon, type ActionState } from "@/app/admin/actions";

export function CouponToggle({ code, value }: { code: string; value: boolean }) {
  const [on, set] = useOptimistic(value); const [, start] = useTransition();
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`Activate ${code}`} onClick={() => start(async () => { set(!on); await toggleCoupon(code, !on); })}
      className={`relative h-6 w-11 rounded-full transition ${on ? "bg-ink" : "bg-line"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} /></button>
  );
}

export function CouponForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveCoupon, null);
  const [kind, setKind] = useState("percent");
  return (
    <form action={action} className="card-admin h-fit space-y-4 p-6">
      <h2 className="font-sans text-[15px] font-semibold">Create or update a coupon</h2>
      <div><label className="label" htmlFor="code">Code</label><input id="code" name="code" required className="field uppercase" placeholder="DIWALI20" /></div>
      <div><label className="label" htmlFor="description">Description</label><input id="description" name="description" className="field" placeholder="Shown in admin only" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="kind">Type</label><select id="kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className="field"><option value="percent">Percent off</option><option value="flat">Flat ₹ off</option></select></div>
        <div><label className="label" htmlFor="value">{kind === "percent" ? "Percent" : "Amount (₹)"}</label><input id="value" name="value" type="number" min="1" required className="field" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="min_order">Min. order (₹)</label><input id="min_order" name="min_order" type="number" min="0" defaultValue="0" className="field" /></div>
        {kind === "percent" && <div><label className="label" htmlFor="max_discount">Max discount (₹)</label><input id="max_discount" name="max_discount" type="number" min="0" className="field" /></div>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="usage_limit">Total uses</label><input id="usage_limit" name="usage_limit" type="number" min="0" placeholder="Unlimited" className="field" /></div>
        <div><label className="label" htmlFor="expires_at">Expires on</label><input id="expires_at" name="expires_at" type="date" className="field" /></div>
      </div>
      {state?.error && <p role="alert" className="text-[14px] text-danger">{state.error}</p>}
      {state?.ok && <p role="status" className="text-[14px] text-success">{state.message}</p>}
      <button disabled={pending} className="btn-dark w-full">{pending ? "Saving…" : "Save coupon"}</button>
    </form>
  );
}
