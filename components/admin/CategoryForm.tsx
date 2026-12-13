"use client";
import { useActionState } from "react";
import { saveCategory, type ActionState } from "@/app/admin/actions";
import type { Category } from "@/lib/types";

export function CategoryForm({ c }: { c?: Category }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveCategory, null);
  return (
    <form action={action} className={`card-admin space-y-3 p-5 ${c ? "" : "border-dashed"}`}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <h2 className="font-sans text-[15px] font-semibold">{c ? c.name : "New category"}{c && <span className="ml-2 text-[12px] font-normal text-muted">/category/{c.slug}</span>}</h2>
      <div className="grid grid-cols-[1fr_90px] gap-3">
        <div><label className="label">Name</label><input name="name" required defaultValue={c?.name} className="field !h-11" /></div>
        <div><label className="label">Order</label><input name="sort_order" type="number" defaultValue={c?.sort_order ?? 10} className="field !h-11" /></div>
      </div>
      <div><label className="label">Tagline</label><input name="tagline" defaultValue={c?.tagline ?? ""} className="field !h-11" /></div>
      <div><label className="label">Banner image URL (optional)</label><input name="image_url" type="text" defaultValue={c?.image_url ?? ""} placeholder="/images/categories/... or https://..." className="field !h-11" /></div>
      <div className="flex items-center justify-between gap-3 pt-1">
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} className="size-4 accent-[#22121a]" /> Visible</label>
        <span className="flex items-center gap-3">
          {state?.error && <span className="text-[13px] text-danger">{state.error}</span>}
          {state?.ok && <span className="text-[13px] text-success">Saved</span>}
          <button disabled={pending} className="btn-dark !h-10 !px-5">{c ? "Save" : "Add"}</button>
        </span>
      </div>
    </form>
  );
}
