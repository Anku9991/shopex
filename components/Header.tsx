import Link from "next/link";
import { getCategories } from "@/lib/catalog";
import { site } from "@/lib/site";
import { Logo } from "./Logo";
import { HeaderActions, MobileMenu, SearchBar } from "./HeaderClient";

export async function Header() {
  const cats = await getCategories();
  const nav = cats.length ? cats.map((c) => ({ href: `/category/${c.slug}`, label: c.name })) : [];
  return (
    <>
      <div className="bg-plum text-[12.5px] text-[#f3dbe0]">
        <div className="container-x flex h-9 items-center justify-center gap-6 sm:justify-between">
          <span>Free delivery over ₹{site.freeShippingMin / 100} · 10% off first order with <b className="text-gold-bright">SHOPEX10</b></span>
          <span className="hidden sm:inline">{site.returnDays}-day easy returns · <Link href="/track" className="underline underline-offset-2 hover:text-white">Track order</Link></span>
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-line bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="container-x flex h-[72px] items-center gap-4 lg:gap-8">
          <MobileMenu nav={nav} />
          <Logo className="text-[38px] sm:text-[44px] md:text-[48px]" />
          <nav aria-label="Categories" className="hidden h-full items-stretch gap-7 lg:flex">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="flex items-center border-b-2 border-transparent text-[14.5px] font-medium transition-colors hover:border-gold">{n.label}</Link>
            ))}
            <Link href="/shop?sort=new" className="flex items-center border-b-2 border-transparent text-[14.5px] font-medium text-maroon hover:border-gold">New in</Link>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <SearchBar />
            <HeaderActions />
          </div>
        </div>
      </header>
    </>
  );
}
