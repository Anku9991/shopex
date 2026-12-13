"use client";
import { Plus } from "lucide-react";
import { useCart } from "./cart/CartProvider";
import { toast } from "./Toaster";

type Props = {
  product: {
    id: string;
    slug: string;
    name: string;
    image: string | null;
    price: number;
    mrp: number;
    stock: number;
    option: string | null;
  };
};

export function QuickAddButton({ product: p }: Props) {
  const { add, setOpen } = useCart();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        add(
          {
            product_id: p.id,
            slug: p.slug,
            name: p.name,
            image: p.image,
            price: p.price,
            mrp: p.mrp,
            option: p.option,
            stock: p.stock,
          },
          1,
        );
        setOpen(true);
        toast(`Added ${p.name} to bag`);
      }}
      aria-label={`Quick add ${p.name} to bag`}
      className="inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-paper/95 px-3 text-[12px] font-semibold tracking-wide text-ink shadow-md backdrop-blur transition hover:bg-ink hover:text-paper"
    >
      <Plus size={13} strokeWidth={2.2} /> Quick add
    </button>
  );
}
