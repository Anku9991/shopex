"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/types";

export default function Wishlist() {
  const { wishlist, ready } = useCart();
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (!wishlist.length) { setItems([]); return; }
    fetch(`/api/products?ids=${wishlist.join(",")}`).then((r) => r.json()).then(setItems).catch(() => setItems([]));
  }, [ready, wishlist]);
  return (
    <div className="container-x pt-12">
      <h1 className="mb-10 text-[clamp(38px,5vw,56px)]">Wishlist</h1>
      {items === null ? <div className="h-64 animate-pulse bg-shell" /> : items.length === 0 ? (
        <div className="border border-line py-20 text-center"><p className="font-display text-3xl">Nothing saved yet</p><p className="mt-2 text-muted">Tap the heart on any product to keep it here.</p><Link href="/shop" className="btn-dark mt-6">Browse the store</Link></div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}
