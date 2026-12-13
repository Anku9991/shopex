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
  const socials = [
    {
      name: "YouTube",
      href: site.youtube,
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
        </svg>
      ),
    },
    {
      name: "Facebook",
      href: site.facebook,
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M22.7 0H1.3C.6 0 0 .6 0 1.3v21.3C0 23.4.6 24 1.3 24h11.5v-9.3H9.7v-3.6h3.1V8.4c0-3.1 1.9-4.8 4.7-4.8 1.3 0 2.5.1 2.8.1v3.3h-1.9c-1.5 0-1.8.7-1.8 1.8v2.3h3.6l-.5 3.6h-3.1V24h6.1c.7 0 1.3-.6 1.3-1.3V1.3C24 .6 23.4 0 22.7 0Z" />
        </svg>
      ),
    },
    {
      name: "X",
      href: site.x,
      icon: (
        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
          <path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.6l5.24 6.93 6.06-6.93Zm-1.29 19.5h2.04L6.48 3.24H4.29l13.32 17.41Z" />
        </svg>
      ),
    },
    {
      name: "Instagram",
      href: site.instagram,
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      ),
    },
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
          <div className="mt-6 flex items-center gap-3" aria-label="Social links">
            {socials.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                className="grid size-10 place-items-center rounded-full border border-white/15 bg-white/5 text-[#e8d6db] transition hover:border-gold-bright hover:bg-gold-bright hover:text-ink"
              >
                {s.icon}
              </a>
            ))}
          </div>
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
