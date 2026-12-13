"use client";

import { useEffect, useRef, useState } from "react";
import { cartError, useCart } from "@/components/CartProvider";
import { MAX_CART_QTY } from "@/lib/cart";

type Props = {
  editionId: number;
  inStock: boolean;
  title: string;
  price: number;
  format: "print" | "ebook";
  slug?: string;
  stock?: number | null;
};

export default function AddToCartButton({ editionId, inStock, title, price, format, slug, stock }: Props) {
  const { add, cart, ready, busy } = useCart();
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const entry = cart[String(editionId)];
  const maxQty = inStock ? Math.min(MAX_CART_QTY, format === "ebook" ? 1 : stock ?? MAX_CART_QTY) : 0;
  const limit = entry?.maxQty ?? maxQty;
  const full = (entry?.qty ?? 0) >= limit;

  async function handleAdd() {
    setError(null);
    try {
      await add(editionId, { title, price, format, slug, maxQty });
      setAdded(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setAdded(false), 1600);
    } catch (e) { setError(cartError(e)); }
  }

  return <div className="max-w-xs text-end">
    <button type="button" disabled={!ready || busy || !inStock || full} onClick={() => void handleAdd()}
      className={`rounded-lg px-4 py-2 text-sm font-bold text-on-accent shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron ${added ? "bg-success" : "bg-saffron hover:bg-saffron-deep"}`}>
      {!inStock ? "ناموجود" : added ? "✓ اضافه شد" : full ? (format === "ebook" ? "در سبد خرید" : "حداکثر موجودی در سبد") : !ready ? "در حال آماده‌سازی…" : "افزودن به سبد"}
    </button>
    {error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}
    {added && <span className="sr-only" role="status">به سبد اضافه شد.</span>}
  </div>;
}
