"use client";
import { useOptimistic, useTransition } from "react";
import { toggleProduct } from "@/app/admin/actions";

export function ProductToggle({ id, field, value }: { id: string; field: "is_active" | "is_featured"; value: boolean }) {
  const [on, set] = useOptimistic(value);
  const [, start] = useTransition();
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={field === "is_active" ? "Show in store" : "Feature on home page"}
      onClick={() => start(async () => { set(!on); await toggleProduct(id, field, !on); })}
      className={`relative h-6 w-11 rounded-full transition ${on ? "bg-ink" : "bg-line"}`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
