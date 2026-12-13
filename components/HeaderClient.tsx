"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "./cart/CartProvider";
import { CartDrawer } from "./cart/CartDrawer";

export function HeaderActions() {
  const { count, setOpen, wishlist, ready } = useCart();
  return (
    <>
      <Link href="/account" aria-label="Account" className="hidden size-11 place-items-center rounded-full hover:bg-shell sm:grid">
        <User size={20} strokeWidth={1.6} />
      </Link>
      <Link href="/wishlist" aria-label="Wishlist" className="relative grid size-11 place-items-center rounded-full hover:bg-shell">
        <Heart size={20} strokeWidth={1.6} />
        {ready && wishlist.length > 0 && <Badge n={wishlist.length} />}
      </Link>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Bag, ${count} items`} className="relative grid size-11 place-items-center rounded-full hover:bg-shell">
        <ShoppingBag size={20} strokeWidth={1.6} />
        {ready && count > 0 && <Badge n={count} />}
      </button>
      <CartDrawer />
    </>
  );
}

const Badge = ({ n }: { n: number }) => (
  <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[10.5px] font-bold text-white">
    {n}
  </span>
);

export function SearchBar() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) {
      router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
      setOpen(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} role="search" className="relative hidden md:block">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          type="search"
          placeholder="Search Shopex"
          aria-label="Search products"
          className="h-11 w-56 rounded-full border border-line bg-white pl-10 pr-4 text-[15px] outline-none transition-all focus:w-72 focus:border-ink xl:w-64"
        />
      </form>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search" className="grid size-11 place-items-center rounded-full hover:bg-shell md:hidden">
        <Search size={20} strokeWidth={1.6} />
      </button>
      {mounted && open &&
        createPortal(
          <div className="fixed inset-x-0 top-0 z-[90] border-b border-line bg-paper p-4 shadow-lg md:hidden">
            <form onSubmit={submit} role="search" className="flex items-center gap-2">
              <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search sarees, serums, earbuds…" className="field rounded-full" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className="grid size-11 shrink-0 place-items-center">
                <X size={20} />
              </button>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}

export function MobileMenu({ nav }: { nav: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-2 grid size-11 shrink-0 place-items-center lg:hidden">
        <Menu size={22} strokeWidth={1.6} />
      </button>
      {mounted &&
        createPortal(
          <>
            <div
              onClick={() => setOpen(false)}
              className={`fixed inset-0 z-[80] bg-ink/45 backdrop-blur-[2px] transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
            />
            <nav
              aria-label="Menu"
              aria-hidden={!open}
              inert={!open}
              className={`fixed inset-y-0 left-0 z-[90] flex h-dvh w-[86%] max-w-sm flex-col bg-paper shadow-2xl transition-[transform,visibility] duration-300 lg:hidden ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <span className="font-script text-4xl text-gold">Shopex</span>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-11 place-items-center rounded-full hover:bg-shell">
                  <X size={20} />
                </button>
              </div>
              <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
                {[...nav, { href: "/shop?sort=new", label: "New in" }, { href: "/shop", label: "Shop all" }].map((n) => (
                  <li key={n.href}>
                    <Link onClick={() => setOpen(false)} href={n.href} className="block py-4 font-display text-2xl">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="grid gap-1 border-t border-line bg-shell/40 p-5 text-[15px]">
                <Link onClick={() => setOpen(false)} href="/account" className="py-2 font-medium">My account</Link>
                <Link onClick={() => setOpen(false)} href="/track" className="py-2">Track order</Link>
                <Link onClick={() => setOpen(false)} href="/contact" className="py-2">Help &amp; contact</Link>
              </div>
            </nav>
          </>,
          document.body,
        )}
    </>
  );
}
