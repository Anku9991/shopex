import Link from "next/link";
import { listProducts, PAGE_SIZE, SORTS, type SortKey } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { ListingToolbar } from "./ListingToolbar";

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function Listing({ sp, category, basePath }: { sp: SP; category?: string; basePath: string }) {
  const sort = (SORTS.find((s) => s.key === one(sp.sort))?.key ?? "featured") as SortKey;
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const price = one(sp.price);
  const [min, max] = price ? price.split("-").map((n) => Number(n) * 100 || undefined) : [];
  const q = one(sp.q)?.slice(0, 80);
  const inStock = one(sp.stock) === "1";
  const { items, total } = await listProducts({ category, q, sort, min, max, inStock, page });
  const pages = Math.ceil(total / PAGE_SIZE);
  const href = (n: number) => { const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))); u.set("page", String(n)); return `${basePath}?${u}`; };

  return (
    <>
      <ListingToolbar total={total} sort={sort} price={price ?? ""} inStock={inStock} />
      {items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-display text-3xl">Nothing here yet</p>
          <p className="mt-2 text-muted">{q ? `We couldn’t find anything for “${q}”. Try a broader word.` : "Try removing a filter."}</p>
          <Link href="/shop" className="btn-line mt-6">See all products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 2} />)}
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-14 flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined}
              className={`grid size-11 place-items-center border text-sm ${n === page ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>{n}</Link>
          ))}
        </nav>
      )}
    </>
  );
}
