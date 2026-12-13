"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartLine = {
  key: string; product_id: string; slug: string; name: string; image: string | null;
  price: number; mrp: number; option: string | null; quantity: number; stock: number;
};

type Ctx = {
  lines: CartLine[]; count: number; subtotal: number; ready: boolean;
  open: boolean; setOpen: (v: boolean) => void;
  add: (l: Omit<CartLine, "key" | "quantity">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  wishlist: string[]; toggleWish: (id: string) => void;
};

const CartCtx = createContext<Ctx | null>(null);
const KEY = "shopex.cart.v1", WKEY = "shopex.wish.v1";
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [wishlist, setWish] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => { setLines(read(KEY, [])); setWish(read(WKEY, [])); setReady(true); }, []);
  useEffect(() => { if (ready) write(KEY, lines); }, [lines, ready]);
  useEffect(() => { if (ready) write(WKEY, wishlist); }, [wishlist, ready]);
  // keep tabs in sync
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === KEY) setLines(read(KEY, [])); if (e.key === WKEY) setWish(read(WKEY, [])); };
    window.addEventListener("storage", on); return () => window.removeEventListener("storage", on);
  }, []);

  const add = useCallback<Ctx["add"]>((l, qty = 1) => {
    const key = `${l.product_id}|${l.option ?? ""}`;
    setLines((cur) => {
      const ex = cur.find((x) => x.key === key);
      if (ex) return cur.map((x) => x.key === key ? { ...x, ...l, quantity: Math.min(x.quantity + qty, l.stock, 20) } : x);
      return [...cur, { ...l, key, quantity: Math.min(qty, l.stock, 20) }];
    });
  }, []);
  const setQty = useCallback((key: string, qty: number) =>
    setLines((cur) => qty <= 0 ? cur.filter((x) => x.key !== key) : cur.map((x) => x.key === key ? { ...x, quantity: Math.min(qty, x.stock, 20) } : x)), []);
  const remove = useCallback((key: string) => setLines((cur) => cur.filter((x) => x.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);
  const toggleWish = useCallback((id: string) => setWish((w) => w.includes(id) ? w.filter((x) => x !== id) : [...w, id]), []);

  const value = useMemo<Ctx>(() => ({
    lines, ready, open, setOpen, add, setQty, remove, clear, wishlist, toggleWish,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal: lines.reduce((s, l) => s + l.price * l.quantity, 0),
  }), [lines, ready, open, add, setQty, remove, clear, wishlist, toggleWish]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
