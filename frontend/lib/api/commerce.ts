import { apiFetch } from "./client";

export type ServerCartItem = { edition: number; title: string; format: "print" | "ebook"; price: string; qty: number; line_total: number; slug: string; max_qty: number; available: boolean };
export type ServerCart = { items: ServerCartItem[]; total: number; shipping: number; grand_total: number };
export type OrderItem = { edition: number; title: string; format: string; unit_price: string; qty: number };
export type Grant = { token: string; title: string; expires_at: string; used: number; max_downloads: number };
export type ShippingStatus = "not_started" | "preparing" | "shipped" | "delivered";
export const shippingLabels: Record<ShippingStatus, string> = { not_started: "شروع نشده / بدون ارسال", preparing: "در حال آماده‌سازی", shipped: "ارسال‌شده", delivered: "تحویل‌شده" };
export type Order = { code: string; status: string; shipping_status: ShippingStatus; subtotal: string; shipping: string; total: string; created_at: string; address?: string; items: OrderItem[]; grants?: Grant[] };

export const getServerCart = () => apiFetch<ServerCart>("/cart/", { cache: "no-store" });
export const addServerCart = (edition: number, qty: number, mode: "set" | "increment" | "merge" = "set") => apiFetch<ServerCart>("/cart/", { method: "POST", body: { edition, qty, mode } });
export const setServerQty = (edition: number, qty: number) => apiFetch<ServerCart>(`/cart/items/${edition}/`, { method: "PATCH", body: { qty } });
export const removeServerItem = (edition: number) => apiFetch<ServerCart>(`/cart/items/${edition}/`, { method: "DELETE" });
export const clearServerCart = () => apiFetch<ServerCart>("/cart/", { method: "DELETE" });
export const createOrder = (address = "") => apiFetch<Order>("/orders/", { method: "POST", body: { address } });
export const getOrder = (code: string) => apiFetch<Order>(`/orders/${encodeURIComponent(code)}/`, { cache: "no-store" });
export const cancelOrder = (code: string) => apiFetch<Order>(`/orders/${encodeURIComponent(code)}/cancel/`, { method: "POST" });
export const listOrders = () => apiFetch<Order[]>("/orders/list/", { cache: "no-store" });
export const initiatePayment = (code: string) => apiFetch<{ authority: string; sandbox_url: string }>("/payments/initiate/", { method: "POST", body: { order: code } });
export const verifyPayment = (authority: string, ok: boolean) => apiFetch<Order>("/payments/verify/", { method: "POST", body: { authority, status: ok ? "ok" : "nok" } });
export const downloadUrl = (token: string) => apiFetch<{ url: string }>(`/downloads/${token}/`, { cache: "no-store" });
