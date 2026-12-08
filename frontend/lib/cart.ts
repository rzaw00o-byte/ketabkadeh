export type CartEntry = {
  qty: number;
  title: string;
  price: number;
  format: "print" | "ebook";
  slug?: string;
  maxQty?: number;
  available?: boolean;
};
export type Cart = Record<string, CartEntry>;

// Keep the previous guest key so existing guest selections survive the upgrade.
export const CART_KEY = "ketabkadeh:guest-cart:v2";
export const CART_EVENT = "ketabkadeh:cart-changed";
export const GUEST_SHIPPING = 50000;
export const MAX_CART_QTY = 99;

export function maxCartQty(e: CartEntry): number {
  return Math.max(0, Math.min(e.format === "ebook" ? 1 : MAX_CART_QTY, e.maxQty ?? MAX_CART_QTY));
}

function isEntry(v: unknown): v is CartEntry {
  if (typeof v !== "object" || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.title === "string" && typeof e.price === "number" &&
    Number.isSafeInteger(e.price) && e.price >= 0 && typeof e.qty === "number" &&
    Number.isSafeInteger(e.qty) && e.qty > 0 && e.qty <= 32767 &&
    (e.format === "print" || e.format === "ebook") &&
    (e.slug === undefined || typeof e.slug === "string") &&
    (e.maxQty === undefined || (typeof e.maxQty === "number" && Number.isSafeInteger(e.maxQty) && e.maxQty >= 0))
  );
}

export function readCart(): Cart {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Cart = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (/^[1-9]\d*$/.test(key) && Number.isSafeInteger(Number(key)) && isEntry(value)) out[key] = value;
    }
    return out;
  } catch { return {}; }
}

export function writeCart(cart: Cart): void {
  // Do not silently lose a guest selection if storage cannot be written.
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: cart }));
}

export function cartCount(cart: Cart): number {
  return Object.values(cart).reduce((s, e) => s + e.qty, 0);
}

export function cartTotal(cart: Cart): number {
  return Object.values(cart).reduce((s, e) => s + e.qty * e.price, 0);
}
