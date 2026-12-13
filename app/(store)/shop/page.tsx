import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Listing, type SP } from "@/components/Listing";
import { getCategories } from "@/lib/catalog";

export const metadata: Metadata = { title: "Shop all", description: "Browse textiles, cosmetics, electronics and jewellery at Shopex." };

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const cats = await getCategories();
  return (
    <div className="container-x pb-10 pt-12">
      <h1 className="text-[clamp(38px,5vw,60px)]">{q ? <>Results for <em>“{q}”</em></> : sp.sort === "new" ? "New in" : "Shop everything"}</h1>
      <nav aria-label="Categories" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        <Link href="/shop" className="shrink-0 border border-ink bg-ink px-4 py-2.5 text-[14px] text-white">All</Link>
        {cats.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className="shrink-0 border border-line px-4 py-2.5 text-[14px] hover:border-ink">{c.name}</Link>)}
      </nav>
      <div className="mt-8"><Suspense><Listing sp={sp} basePath="/shop" /></Suspense></div>
    </div>
  );
}
