"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

const PRICES = [["", "Any price"], ["0-999", "Under ₹999"], ["1000-2499", "₹1,000 – ₹2,499"], ["2500-4999", "₹2,500 – ₹4,999"], ["5000-", "₹5,000 and above"]];
const SORTS = [["featured", "Featured"], ["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["rating", "Top rated"]];

export function ListingToolbar({ total, sort, price, inStock }: { total: number; sort: string; price: string; inStock: boolean }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [pending, start] = useTransition();
  const set = (k: string, v: string) => {
    const u = new URLSearchParams(sp.toString());
    if (v) u.set(k, v); else u.delete(k);
    u.delete("page");
    start(() => router.push(`${path}?${u}`, { scroll: false }));
  };
  const sel = "h-11 w-full rounded-[3px] border border-line bg-white px-3 pr-8 text-[14.5px] outline-none focus:border-ink sm:w-auto";
  return (
    <div className={`mb-8 grid grid-cols-2 items-center gap-3 border-y border-line py-3 transition-opacity sm:flex sm:flex-wrap ${pending ? "opacity-60" : ""}`}>
      <span className="text-[14px] text-muted sm:mr-auto">{total} {total === 1 ? "product" : "products"}</span>
      <label className="flex h-11 cursor-pointer items-center justify-end gap-2 text-[14.5px] sm:justify-start">
        <input type="checkbox" checked={inStock} onChange={(e) => set("stock", e.target.checked ? "1" : "")} className="size-4 accent-[#22121a]" />
        In stock only
      </label>
      <select aria-label="Price" value={price} onChange={(e) => set("price", e.target.value)} className={sel}>
        {PRICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <select aria-label="Sort by" value={sort} onChange={(e) => set("sort", e.target.value === "featured" ? "" : e.target.value)} className={sel}>
        {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
