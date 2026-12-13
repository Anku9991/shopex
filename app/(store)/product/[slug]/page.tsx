import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { getProduct, getRelated, listProducts } from "@/lib/catalog";
import { inr, percentOff } from "@/lib/money";
import { site } from "@/lib/site";
import { Gallery } from "@/components/product/Gallery";
import { BuyBox } from "@/components/product/BuyBox";
import { ProductCard } from "@/components/ProductCard";

export const revalidate = 120;
export async function generateStaticParams() {
  const { items } = await listProducts({ limit: 100 });
  return items.map((p) => ({ slug: p.slug }));
}
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return {
    title: p.name, description: p.description.slice(0, 160),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.description.slice(0, 160), images: p.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const related = await getRelated(p);
  const off = percentOff(p.price, p.mrp);

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description,
    image: p.images, sku: p.sku ?? undefined, brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
    offers: { "@type": "Offer", priceCurrency: "INR", price: (p.price / 100).toFixed(2), url: `${site.url}/product/${p.slug}`,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
    ...(p.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.rating_count } } : {}),
  };

  return (
    <div className="container-x pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> / {p.category && <><Link href={`/category/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link> / </>}<span className="text-ink">{p.name}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <Gallery images={p.images} name={p.name} />
        <div className="lg:sticky lg:top-28 lg:self-start">
          {p.brand && <p className="eyebrow">{p.brand}</p>}
          <h1 className="mt-2 text-[clamp(30px,3.4vw,44px)]">{p.name}</h1>
          {p.rating && <p className="mt-3 text-[14px] text-muted"><span className="text-gold">★★★★★</span> {p.rating} · {p.rating_count.toLocaleString("en-IN")} reviews</p>}
          <div className="mt-5 flex flex-wrap items-baseline gap-x-3">
            <span className="text-[28px] font-semibold">{inr(p.price)}</span>
            {off > 0 && <><s className="text-lg text-muted">MRP {inr(p.mrp)}</s><span className="font-semibold text-success">{off}% off</span></>}
          </div>
          <p className="mt-1 text-[13px] text-muted">Inclusive of all taxes</p>

          <BuyBox product={{ id: p.id, slug: p.slug, name: p.name, image: p.images[0] ?? null, price: p.price, mrp: p.mrp, stock: p.stock, options: p.options, option_label: p.option_label, low: p.low_stock_threshold }} />

          <ul className="mt-8 divide-y divide-line border-y border-line text-[14px]">
            <li className="flex gap-3 py-4"><Truck size={20} strokeWidth={1.4} className="shrink-0 text-gold" /><span>Ships in {site.dispatchDays} days, delivered in {site.deliveryDays} days. Free over ₹{site.freeShippingMin / 100}.</span></li>
            <li className="flex gap-3 py-4"><RotateCcw size={20} strokeWidth={1.4} className="shrink-0 text-gold" /><span>{site.returnDays}-day returns on unused items with tags. <Link href="/returns" className="link-u">Policy</Link></span></li>
            <li className="flex gap-3 py-4"><ShieldCheck size={20} strokeWidth={1.4} className="shrink-0 text-gold" /><span>Secure payment by Razorpay, or pay cash on delivery.</span></li>
          </ul>

          <details open className="group border-b border-line py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between font-display text-xl">Description<span className="text-muted transition group-open:rotate-45">+</span></summary>
            <p className="mt-3 whitespace-pre-line text-[15px] text-ink/85">{p.description}</p>
          </details>
          {p.details.length > 0 && (
            <details className="group border-b border-line py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-display text-xl">Details<span className="text-muted transition group-open:rotate-45">+</span></summary>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[14.5px]">
                {p.details.map((d) => <div key={d.label} className="contents"><dt className="text-muted">{d.label}</dt><dd>{d.value}</dd></div>)}
                {p.sku && <><dt className="text-muted">SKU</dt><dd>{p.sku}</dd></>}
              </dl>
            </details>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="pt-24">
          <h2 className="mb-8 text-[clamp(28px,3vw,40px)]">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </div>
  );
}
