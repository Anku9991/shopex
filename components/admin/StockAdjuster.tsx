"use client";
import { useActionState, useEffect, useRef } from "react";
import { adjustStock, type ActionState } from "@/app/admin/actions";

export function StockAdjuster({ id, current }: { id: string; current: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(adjustStock, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  const s = "h-10 rounded border border-line bg-white px-2 text-[14px] outline-none focus:border-ink";
  return (
    <form ref={ref} action={action} className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="product_id" value={id} /><input type="hidden" name="current" value={current} />
      <select name="mode" aria-label="Type" className={s}><option value="add">Add</option><option value="remove">Remove</option><option value="set">Set to</option></select>
      <input name="qty" type="number" min="0" required aria-label="Quantity" placeholder="Qty" className={`${s} w-20`} />
      <select name="reason" aria-label="Reason" className={s}><option value="restock">Restock</option><option value="adjustment">Count correction</option><option value="return">Customer return</option><option value="damage">Damaged / lost</option></select>
      <input name="note" aria-label="Note" placeholder="Note" className={`${s} w-28`} />
      <button disabled={pending} className="h-10 rounded bg-ink px-3 text-[13px] font-semibold text-white disabled:opacity-50">{pending ? "…" : "Save"}</button>
      {state?.error && <span className="text-[12.5px] text-danger">{state.error}</span>}
      {state?.ok && <span className="text-[12.5px] text-success">{state.message}</span>}
    </form>
  );
}
