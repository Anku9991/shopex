"use client";
import { useActionState } from "react";
import { updateOrder, type ActionState } from "@/app/admin/actions";
import { STATUS_LABEL } from "@/lib/orderView";
import type { Order } from "@/lib/types";

export function OrderEditor({ order: o }: { order: Order }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateOrder, null);
  return (
    <form action={action} className="card-admin space-y-4 p-6">
      <input type="hidden" name="id" value={o.id} />
      <h2 className="font-sans text-[15px] font-semibold">Fulfilment</h2>
      <div><label className="label" htmlFor="status">Order status</label>
        <select id="status" name="status" defaultValue={o.status} className="field">
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <p className="mt-1 text-[12.5px] text-muted">Cancelled or Returned puts the items back into stock.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="courier">Courier</label><input id="courier" name="courier" defaultValue={o.courier ?? ""} placeholder="Delhivery" className="field" /></div>
        <div><label className="label" htmlFor="tracking_number">Tracking no.</label><input id="tracking_number" name="tracking_number" defaultValue={o.tracking_number ?? ""} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="payment_status">Payment</label>
        <select id="payment_status" name="payment_status" defaultValue={o.payment_status} className="field">
          <option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
        </select>
        {o.payment_method === "online" && <p className="mt-1 text-[12.5px] text-muted">Issue refunds from the Razorpay dashboard; the webhook marks them here.</p>}
      </div>
      <div><label className="label" htmlFor="admin_note">Internal note</label><textarea id="admin_note" name="admin_note" rows={3} defaultValue={o.admin_note ?? ""} className="field !h-auto py-2" /></div>
      {state?.error && <p role="alert" className="text-[14px] text-danger">{state.error}</p>}
      {state?.ok && <p role="status" className="text-[14px] text-success">{state.message}</p>}
      <button disabled={pending} className="btn-dark w-full">{pending ? "Saving…" : "Update order"}</button>
    </form>
  );
}
