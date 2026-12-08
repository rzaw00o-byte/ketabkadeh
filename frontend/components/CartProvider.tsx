"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { addServerCart, clearServerCart, createOrder, getServerCart, removeServerItem, setServerQty, type Order, type ServerCart } from "@/lib/api/commerce";
import { CART_EVENT, CART_KEY, GUEST_SHIPPING, cartTotal, maxCartQty, readCart, writeCart, type Cart, type CartEntry } from "@/lib/cart";

type NewEntry = Omit<CartEntry, "qty">;
type CartContext = {
  cart: Cart;
  pending: Cart;
  ready: boolean;
  busy: boolean;
  error: string | null;
  subtotal: number;
  shipping: number;
  total: number;
  add: (id: number, entry: NewEntry) => Promise<void>;
  setQty: (id: string, qty: number) => Promise<void>;
  clear: () => Promise<void>;
  reload: () => Promise<void>;
  discardPending: (id: string) => Promise<void>;
  importGuest: () => Promise<void>;
  placeOrder: (address?: string) => Promise<Order>;
};

const Context = createContext<CartContext | null>(null);

function fromServer(data: ServerCart): Cart {
  return Object.fromEntries(data.items.map((item) => [String(item.edition), {
    title: item.title,
    slug: item.slug,
    format: item.format,
    price: Number(item.price),
    qty: item.qty,
    maxQty: item.max_qty,
    available: item.available,
  }]));
}

export function cartError(e: unknown): string {
  if (e instanceof ApiError) {
    const fields = Object.values(e.fields ?? {}).flat();
    return fields.length ? fields.join(" — ") : e.message;
  }
  return e instanceof Error ? e.message : "ارتباط با فروشگاه برقرار نشد.";
}

// A fresh session state for each user. No account cart is persisted in localStorage.
export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const scope = loading ? "loading" : user ? `user-${user.id}` : "guest";
  return <CartSession key={scope} authenticated={!!user} authLoading={loading}>{children}</CartSession>;
}

function CartSession({ children, authenticated, authLoading }: { children: ReactNode; authenticated: boolean; authLoading: boolean }) {
  const [cart, setCart] = useState<Cart>({});
  const [pending, setPending] = useState<Cart>({});
  const [serverShipping, setServerShipping] = useState(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const mounted = useRef(false);

  const accept = useCallback((data: ServerCart) => {
    if (!mounted.current) return;
    setCart(fromServer(data));
    setServerShipping(data.shipping);
    setReady(true);
  }, []);

  const run = useCallback(async <T,>(task: () => Promise<T>): Promise<T> => {
    if (lock.current) throw new Error("عملیات قبلی هنوز در حال انجام است.");
    lock.current = true;
    setBusy(true);
    setError(null);
    try { return await task(); }
    catch (e) {
      if (mounted.current) setError(cartError(e));
      throw e;
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }, []);

  const load = useCallback(async (merge: boolean) => {
    if (authLoading) return;
    await run(async () => {
      if (!authenticated) {
        setCart(readCart());
        setReady(true);
        return;
      }
      let data = await getServerCart();
      accept(data);
      if (!mounted.current) return;
      const guest = readCart();
      setPending(guest);
      if (!merge || !Object.keys(guest).length) return;
      let failed = false;
      for (const [id, entry] of Object.entries(guest)) {
        if (!mounted.current) return;
        try {
          data = await addServerCart(Number(id), entry.qty, "merge");
          if (!mounted.current) return;
          // Remove only confirmed imports; preserve any untransferred selections.
          const rest = readCart();
          if (rest[id]?.qty === entry.qty) delete rest[id];
          writeCart(rest);
          setPending(rest);
          accept(data);
        } catch { failed = true; }
      }
      if (failed && mounted.current) setError("بعضی کتاب‌های سبد مهمان منتقل نشدند. موجودی یا ارتباط را بررسی کنید؛ آن‌ها حذف نشده‌اند.");
    });
  }, [accept, authLoading, authenticated, run]);

  useEffect(() => {
    mounted.current = true;
    if (!lock.current) void load(true).catch(() => undefined);
    function changed() {
      if (authenticated) setPending(readCart());
      else setCart(readCart());
    }
    window.addEventListener(CART_EVENT, changed);
    function storage(e: StorageEvent) { if (e.key === CART_KEY || e.key === null) changed(); }
    window.addEventListener("storage", storage);
    return () => {
      mounted.current = false;
      window.removeEventListener(CART_EVENT, changed);
      window.removeEventListener("storage", storage);
    };
  }, [authenticated, load]);

  async function add(id: number, entry: NewEntry) {
    if (!ready) throw new Error("سبد هنوز آماده نیست.");
    await run(async () => {
      if (authenticated) { accept(await addServerCart(id, 1, "increment")); return; }
      const next = readCart();
      const key = String(id);
      const updated = { ...entry, qty: (next[key]?.qty ?? 0) + 1 };
      if (updated.qty > maxCartQty(updated)) throw new Error("تعداد انتخابی از موجودی قابل خرید بیشتر است.");
      next[key] = updated;
      writeCart(next);
      setCart(next);
    });
  }

  async function setQty(id: string, qty: number) {
    if (!ready) return;
    await run(async () => {
      if (authenticated) {
        accept(qty <= 0 ? await removeServerItem(Number(id)) : await setServerQty(Number(id), qty));
        return;
      }
      const next = readCart();
      const entry = next[id];
      if (!entry) return;
      if (qty <= 0) delete next[id];
      else {
        if (qty > maxCartQty(entry)) throw new Error("تعداد انتخابی از موجودی قابل خرید بیشتر است.");
        next[id] = { ...entry, qty };
      }
      writeCart(next);
      setCart(next);
    });
  }

  async function clear() {
    if (!ready) return;
    await run(async () => {
      if (authenticated) { accept(await clearServerCart()); return; }
      writeCart({});
      setCart({});
    });
  }

  async function discardPending(id: string) {
    await run(async () => {
      const next = readCart();
      delete next[id];
      writeCart(next);
      setPending(next);
    });
  }

  async function placeOrder(address = "") {
    if (!authenticated || !ready || Object.keys(readCart()).length) throw new Error("ابتدا وضعیت سبد و کتاب‌های منتقل‌نشده را مشخص کنید.");
    return run(async () => {
      const order = await createOrder(address);
      // Do not hide a successful order if a later GET fails.
      setCart({});
      setServerShipping(0);
      try { accept(await getServerCart()); }
      catch { setReady(false); setError("سفارش ثبت شد، اما دریافت وضعیت تازه سبد ناموفق بود."); }
      return order;
    });
  }

  const subtotal = cartTotal(cart);
  const shipping = authenticated ? serverShipping : Object.values(cart).some(e => e.format === "print") ? GUEST_SHIPPING : 0;
  return <Context.Provider value={{ cart, pending, ready, busy: busy || authLoading, error, subtotal, shipping, total: subtotal + shipping, add, setQty, clear, reload: () => load(false), discardPending, importGuest: () => load(true), placeOrder }}>{children}</Context.Provider>;
}

export function useCart(): CartContext {
  const value = useContext(Context);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}
