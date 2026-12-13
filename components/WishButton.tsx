"use client";
import { Heart } from "lucide-react";
import { useCart } from "./cart/CartProvider";

export function WishButton({ id, className = "", size = 18 }: { id: string; className?: string; size?: number }) {
  const { wishlist, toggleWish } = useCart();
  const on = wishlist.includes(id);
  return (
    <button onClick={() => toggleWish(id)} aria-pressed={on} aria-label={on ? "Remove from wishlist" : "Save to wishlist"}
      className={`grid size-10 place-items-center rounded-full bg-white/90 backdrop-blur transition hover:bg-white ${className}`}>
      <Heart size={size} strokeWidth={1.7} className={on ? "fill-maroon text-maroon" : "text-ink"} />
    </button>
  );
}
