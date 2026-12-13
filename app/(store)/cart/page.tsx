import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
export const metadata: Metadata = { title: "Your bag", robots: { index: false } };
export default function CartPage() {
  return <div className="container-x pt-12"><h1 className="mb-10 text-[clamp(38px,5vw,56px)]">Your bag</h1><CartView /></div>;
}
