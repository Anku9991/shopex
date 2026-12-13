import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, RotateCcw, Sparkles, Truck, Wallet } from "lucide-react";
import { getCategories, listProducts } from "@/lib/catalog";
import { categoryStyle } from "@/lib/categoryStyle";
import { ProductCard } from "@/components/ProductCard";
import { site } from "@/lib/site";

export const revalidate = 120;

export default async function Home() {
  const [cats, best, fresh] = await Promise.all([
    getCategories(),
    listProducts({ featured: true, limit: 8 }),
    listProducts({ sort: "new", limit: 4 }),
  ]);

  return (
    <>
      {/* Hero: luxury editorial poster */}
      <section className="relative overflow-hidden bg-blush">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-[520px] rounded-full bg-paper/35 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 right-0 size-[440px] rounded-full bg-maroon/10 blur-3xl" />
        <div className="container-x relative grid min-h-[min(84vh,740px)] items-center gap-12 py-14 lg:grid-cols-[1.25fr_1fr] lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper/55 px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-ink/80 backdrop-blur-xs">
              <Sparkles size={13} className="text-gold" /> New season · The curated edit
            </p>
            <h1 className="sr-only">Shopex — {site.tagline}</h1>
            <div aria-hidden className="font-script -ml-2 mt-5 pb-4 text-[clamp(108px,18vw,256px)] leading-[0.8] text-gold drop-shadow-[0_2px_0_rgba(255,255,255,.45)]">
              Shopex
            </div>
            <p className="mt-3 font-display text-[clamp(28px,3.6vw,48px)] leading-[1.06]">
              One store, <em>endless choices.</em>
            </p>
            <p className="mt-5 max-w-[480px] text-[16.5px] text-ink/80">
              Handwoven Banarasi textiles, cult beauty, precision everyday tech and heritage jewellery — authenticated and delivered across India.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="btn-dark">
                Shop everything <ArrowRight size={17} />
              </Link>
              <Link href="/shop?sort=new" className="btn-light shadow-xs">
                Explore new arrivals
              </Link>
            </div>
            <p className="mt-7 text-[13px] text-ink/65">
              Welcome gift: Use code <strong className="font-semibold text-ink">SHOPEX10</strong> for 10% off your first order
            </p>
          </div>

          <ul className="grid grid-cols-2 gap-3.5 self-center pb-6">
            {cats.slice(0, 4).map((c, i) => {
              const base = categoryStyle(c.slug, i);
              const s = base.bg === "#eba6b1" ? { ...base, bg: "#fffbf8" } : base;
              return (
                <li key={c.id} className={i % 2 ? "translate-y-7" : ""}>
                  <Link
                    href={`/category/${c.slug}`}
                    className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden border border-white/30 p-5 shadow-[0_20px_45px_-22px_rgba(34,18,26,0.38)] transition-transform duration-500 hover:-translate-y-1.5"
                    style={{ background: s.bg, color: s.fg }}
                  >
                    {c.image_url && (
                      <Image
                        src={c.image_url}
                        alt={c.name}
                        fill
                        priority={i < 2}
                        sizes="(max-width:1024px) 50vw, 22vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                    {c.image_url && <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />}
                    <span className="relative text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
                      0{i + 1} · House
                    </span>
                    <span className="relative mt-1 font-display text-[clamp(22px,2.4vw,30px)] leading-none text-white">
                      {c.name}
                    </span>
                    <span className="relative mt-2 flex items-center gap-1 text-[13px] text-white/85">
                      Shop now <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Service promises */}
      <section className="border-b border-line bg-paper">
        <ul className="container-x grid grid-cols-2 gap-y-5 py-6 text-[14px] md:grid-cols-4">
          {[
            [Truck, `Free delivery over ₹${site.freeShippingMin / 100}`],
            [RotateCcw, `${site.returnDays}-day easy returns`],
            [BadgeCheck, "100% genuine products"],
            [Wallet, "UPI, cards & cash on delivery"],
          ].map(([Icon, t], i) => {
            const I = Icon as typeof Truck;
            return (
              <li key={i} className="flex items-center gap-3 font-medium text-ink/90">
                <I size={21} strokeWidth={1.5} className="shrink-0 text-gold" />
                {t as string}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Bestsellers */}
      {best.items.length > 0 && (
        <section className="container-x pt-20">
          <SectionHead eyebrow="Most coveted" title="Loved by Shopex customers" href="/shop" cta="Shop all" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {best.items.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      {/* Category bands */}
      <section className="container-x pt-24">
        <SectionHead eyebrow="Curated departments" title="Four worlds, one bag" href="/shop" cta="Browse catalogue" />
        <div className="grid gap-4 md:grid-cols-2">
          {cats.map((c, i) => {
            const s = categoryStyle(c.slug, i);
            return (
              <Link
                key={c.id}
                href={`/category/${c.slug}`}
                className="group relative flex min-h-[280px] items-end justify-between gap-6 overflow-hidden p-8 shadow-sm transition-shadow hover:shadow-xl md:min-h-[340px]"
                style={{ background: s.bg, color: s.fg }}
              >
                {c.image_url && (
                  <Image
                    src={c.image_url}
                    alt={c.name}
                    fill
                    sizes="(max-width:768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                {c.image_url && <span className="absolute inset-0 bg-gradient-to-tr from-black/75 via-black/25 to-transparent" />}
                <div className="relative">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-white/75">Collection</p>
                  <h3 className="mt-1 text-[clamp(34px,4vw,52px)] text-white">{c.name}</h3>
                  {c.tagline && <p className="mt-2 max-w-xs text-[15px] text-white/85">{c.tagline}</p>}
                </div>
                <span
                  className="relative grid size-12 shrink-0 place-items-center rounded-full border border-white/50 text-white transition-all group-hover:scale-105 group-hover:bg-white group-hover:text-ink"
                >
                  <ArrowRight size={20} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Editorial band */}
      <section className="mt-24 bg-maroon text-[#fbe9ed]">
        <div className="container-x grid items-center gap-12 py-20 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow !text-[#e8c94a]">Members’ welcome · New arrivals</p>
            <h2 className="mt-4 text-[clamp(38px,5vw,64px)] text-white">10% off your first order</h2>
            <p className="mt-4 max-w-md text-[16.5px] text-[#f0d3da]">
              Use code{" "}
              <span className="inline-block border border-[#e8c94a]/50 bg-black/20 px-2.5 py-0.5 font-mono text-[15px] font-semibold tracking-wider text-[#e8c94a]">
                SHOPEX10
              </span>{" "}
              at checkout on orders above ₹499. Valid once per customer.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="btn-gold">
                Start shopping
              </Link>
              <Link href="/shop?sort=new" className="btn border border-white/30 text-white hover:bg-white/10">
                View all new in
              </Link>
            </div>
          </div>
          {fresh.items.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 [&_a]:text-[#fbe9ed] [&_s]:text-[#d9aab6] [&_.text-muted]:text-[#d9aab6] [&_.text-success]:text-[#9ee2bd]">
              {fresh.items.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Customer Love */}
      <section className="container-x mt-24">
        <SectionHead eyebrow="Verified reviews" title="Worn, gifted & loved across India" />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [
              "The Banarasi silk drape and antique zari finish look straight out of a bridal atelier. Arrived neatly boxed in 3 days.",
              "Meera Iyer",
              "Bengaluru · Banarasi Silk Saree",
            ],
            [
              "Ordered the Kundan choker set and Velvet Matte lipstick together. Packaging felt genuinely luxurious — zero hassle with UPI.",
              "Ananya Sharma",
              "New Delhi · Kundan Choker Set",
            ],
            [
              "40-hour battery on the ANC headphones actually holds up on flights, and the AMOLED watch is crisp even in bright sun.",
              "Rohan Kulkarni",
              "Mumbai · Wireless ANC Headphones",
            ],
          ].map(([quote, author, meta]) => (
            <figure key={author} className="card-luxe flex flex-col justify-between p-7">
              <div>
                <div className="text-[14px] tracking-widest text-gold" aria-label="5 out of 5 stars">★★★★★</div>
                <blockquote className="mt-4 font-display text-[21px] leading-[1.35] text-ink">“{quote}”</blockquote>
              </div>
              <figcaption className="mt-6 border-t border-line pt-4 text-[13.5px]">
                <span className="block font-semibold text-ink">{author}</span>
                <span className="text-muted">{meta}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Trust & Craftsmanship Pillars */}
      <section className="container-x mt-20">
        <div className="grid gap-px overflow-hidden border border-line bg-line md:grid-cols-3">
          {[
            ["Genuine", "Direct sourcing", "Every product comes straight from the brand, workshop or an authorised artisan collective."],
            [`${site.returnDays} days`, "Hassle-free returns", "Change your mind? Easy reverse pickup where serviceable, with full refunds back to source."],
            [`${site.dispatchDays} days`, "Express dispatch", `Packed with care in recyclable boxes and delivered across India in ${site.deliveryDays} working days.`],
          ].map(([k, title, v]) => (
            <div key={k} className="bg-paper p-8 md:p-10">
              <div className="font-display text-[44px] leading-none text-gold">{k}</div>
              <p className="mt-4 text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">{title}</p>
              <p className="mt-2 max-w-xs text-[15px] text-muted">{v}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function SectionHead({ eyebrow, title, href, cta }: { eyebrow?: string; title: string; href?: string; cta?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-[clamp(30px,3.6vw,46px)]">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="link-u shrink-0 text-[14.5px] font-medium">
          {cta}
        </Link>
      )}
    </div>
  );
}
