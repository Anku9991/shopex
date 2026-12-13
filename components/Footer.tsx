import Link from "next/link";
import { site } from "@/lib/site";
import { getCategories } from "@/lib/catalog";
import { Newsletter } from "./Newsletter";

export async function Footer() {
  const cats = await getCategories();
  const cols = [
    { h: "Shop", links: [...cats.map((c) => ({ href: `/category/${c.slug}`, label: c.name })), { href: "/shop?sort=new", label: "New in" }] },
    { h: "Help", links: [{ href: "/track", label: "Track your order" }, { href: "/shipping-policy", label: "Shipping" }, { href: "/returns", label: "Returns & refunds" }, { href: "/contact", label: "Contact us" }] },
    { h: "Shopex", links: [{ href: "/about", label: "About us" }, { href: "/privacy", label: "Privacy policy" }, { href: "/terms", label: "Terms of use" }, { href: "/account", label: "My account" }] },
  ];
  return (
    <footer className="mt-24 bg-ink text-[#e8d6db]">
      <div className="border-b border-white/10">
        <div className="container-x grid gap-8 py-14 md:grid-cols-[1.1fr_1fr] md:items-end">
          <div>
            <h2 className="text-[34px] text-white md:text-[44px]">First look at every new drop.</h2>
            <p className="mt-3 max-w-md text-[#c9b3ba]">Early access to sales and member-only offers. One or two emails a month.</p>
          </div>
          <Newsletter />
        </div>
      </div>
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <span className="font-script text-[56px] leading-none text-gold-bright">Shopex</span>
          <p className="mt-3 max-w-xs text-[14.5px] text-[#c9b3ba]">{site.tagline}. Textiles, cosmetics, electronics and jewellery, chosen with care.</p>
          <p className="mt-5 text-[14px]">{site.email}<br />{site.phone}</p>
        </div>
        {cols.map((c) => (
          <div key={c.h}>
            <h3 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-white">{c.h}</h3>
            <ul className="space-y-2.5 text-[14.5px]">
              {c.links.map((l) => <li key={l.href}><Link href={l.href} className="hover:text-gold-bright">{l.label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-6 text-[13px] text-[#a88f97]">
          <span>© {new Date().getFullYear()} {site.legalName}. All rights reserved.</span>
          <span>Secure payments by Razorpay · UPI · Cards · Net banking · Wallets · COD</span>
        </div>
      </div>
    </footer>
  );
}
