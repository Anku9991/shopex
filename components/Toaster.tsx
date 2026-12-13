"use client";
import { useEffect, useState } from "react";

type T = { id: number; text: string; tone?: "ok" | "error" };
export function toast(text: string, tone: T["tone"] = "ok") {
  window.dispatchEvent(new CustomEvent("shopex:toast", { detail: { text, tone } }));
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail; const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, ...d }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3200);
    };
    window.addEventListener("shopex:toast", on);
    return () => window.removeEventListener("shopex:toast", on);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] flex flex-col items-center gap-2 px-4">
      {items.map((t) => (
        <div key={t.id} className={`pointer-events-auto rounded-[3px] px-5 py-3 text-sm font-medium text-white shadow-lg ${t.tone === "error" ? "bg-danger" : "bg-ink"}`}>{t.text}</div>
      ))}
    </div>
  );
}
