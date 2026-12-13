import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Listing, type SP } from "@/components/Listing";
import { getCategories, getCategory } from "@/lib/catalog";
import { categoryStyle } from "@/lib/categoryStyle";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCategory((await params).slug);
  return c ? { title: c.name, description: c.tagline ?? `Shop ${c.name} at Shopex.` } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [c, cats, sp] = await Promise.all([getCategory(slug), getCategories(), searchParams]);
  if (!c) notFound();
  const s = categoryStyle(c.slug, cats.findIndex((x) => x.id === c.id));
  return (
    <>
      <section className="relative overflow-hidden" style={{ background: s.bg, color: s.fg }}>
        {c.image_url && (
          <>
            <Image src={c.image_url} alt="" fill priority sizes="100vw" className="object-cover opacity-30 mix-blend-luminosity" />
            <span className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
          </>
        )}
        <div className="container-x relative py-16 md:py-22">
          <nav aria-label="Breadcrumb" className="text-[13px] opacity-80">
            <Link href="/" className="hover:underline">Home</Link> / <Link href="/shop" className="hover:underline">Shop</Link> / {c.name}
          </nav>
          <h1 className="mt-4 text-[clamp(48px,7vw,96px)]">{c.name}</h1>
          {c.tagline && <p className="mt-3 max-w-lg text-[17px] opacity-90">{c.tagline}</p>}
        </div>
      </section>
      <div className="container-x pb-10 pt-10">
        <Suspense><Listing sp={sp} category={c.slug} basePath={`/category/${c.slug}`} /></Suspense>
      </div>
    </>
  );
}
