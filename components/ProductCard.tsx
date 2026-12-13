import Link from "next/link";
import type { Product } from "@/lib/types";
import { inr, percentOff } from "@/lib/money";
import { ProductImage } from "./ProductImage";
import { WishButton } from "./WishButton";
import { QuickAddButton } from "./QuickAddButton";

export function ProductCard({ p, priority }: { p: Product; priority?: boolean }) {
  const off = percentOff(p.price, p.mrp);
  const soldOut = p.stock <= 0;
  const canQuickAdd = !soldOut && p.options.length <= 1;

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-shell transition-shadow duration-500 group-hover:shadow-[0_18px_40px_-20px_rgba(34,18,26,0.28)]">
        <Link href={`/product/${p.slug}`} className="relative block h-full w-full">
          <ProductImage
            src={p.images[0]}
            alt={p.name}
            priority={priority}
            sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.05]"
          />
          {p.images[1] && (
            <span className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
              <ProductImage src={p.images[1]} alt="" sizes="(max-width:640px) 50vw, 25vw" />
            </span>
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <span className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {soldOut ? (
              <Tag className="bg-ink text-white">Sold out</Tag>
            ) : p.badge ? (
              <Tag className="bg-paper/95 text-ink shadow-xs backdrop-blur-xs">{p.badge}</Tag>
            ) : null}
            {!soldOut && p.stock <= p.low_stock_threshold && (
              <Tag className="bg-maroon text-white">Only {p.stock} left</Tag>
            )}
          </span>
        </Link>
        {canQuickAdd && (
          <div className="absolute bottom-3 left-3 z-10 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100 hidden sm:block">
            <QuickAddButton
              product={{
                id: p.id,
                slug: p.slug,
                name: p.name,
                image: p.images[0] ?? null,
                price: p.price,
                mrp: p.mrp,
                stock: p.stock,
                option: p.options[0] ?? null,
              }}
            />
          </div>
        )}
      </div>
      <WishButton id={p.id} className="absolute right-2.5 top-2.5 z-10 shadow-xs" />
      <div className="flex flex-1 flex-col pt-3.5">
        {p.brand && <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-muted">{p.brand}</span>}
        <Link href={`/product/${p.slug}`} className="mt-1 line-clamp-2 text-[15px] font-medium leading-snug hover:underline hover:underline-offset-4">
          {p.name}
        </Link>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[15.5px] font-semibold">{inr(p.price)}</span>
          {off > 0 && (
            <>
              <s className="text-[13.5px] text-muted">{inr(p.mrp)}</s>
              <span className="text-[12.5px] font-semibold text-success">{off}% off</span>
            </>
          )}
        </div>
        {p.rating && (
          <span className="mt-1 text-[12.5px] text-muted">
            <span className="text-gold">★</span> {p.rating} · {p.rating_count.toLocaleString("en-IN")} reviews
          </span>
        )}
      </div>
    </article>
  );
}

const Tag = ({ children, className }: { children: React.ReactNode; className: string }) => (
  <span className={`px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] ${className}`}>{children}</span>
);
