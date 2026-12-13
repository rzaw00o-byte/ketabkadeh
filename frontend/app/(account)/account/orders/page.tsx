"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { cartError } from "@/components/CartProvider";
import { cancelOrder, downloadUrl, listOrders, shippingLabels, type Order } from "@/lib/api/commerce";
import { formatToman } from "@/lib/format";

const labels: Record<string, string> = { pending: "در انتظار پرداخت", paid: "پرداخت‌شده", cancelled: "لغوشده" };

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (!user) return;
    let alive = true;
    listOrders().then((items) => { if (alive) setOrders(items); })
      .catch((e) => { if (alive) setError(cartError(e)); })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [user, loading, router]);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (e) { setError(cartError(e)); }
    finally { setBusy(false); }
  }
  async function cancel(code: string) {
    if (!window.confirm("سفارش لغو شود؟")) return;
    await run(async () => {
      const updated = await cancelOrder(code);
      setOrders((items) => items.map((item) => item.code === code ? updated : item));
    });
  }
  async function dl(token: string) {
    await run(async () => { const result = await downloadUrl(token); window.location.assign(result.url); });
  }
  if (loading || !user || !ready) return <main className="mx-auto max-w-2xl px-6 py-16 text-ink-soft">در حال بارگذاری…</main>;
  return <main className="mx-auto max-w-2xl px-6 py-12">
    <h1 className="text-2xl font-extrabold">سفارش‌های من</h1>
    {error && <p role="alert" className="mt-4 rounded-lg bg-danger/10 p-3 text-danger">{error}</p>}
    <ul className="mt-6 space-y-4">{orders.map((order) => <li key={order.code} className="space-y-3 rounded-2xl border border-saffron/20 bg-parchment p-5">
      <div className="flex flex-wrap justify-between gap-2"><code dir="ltr" className="break-all text-xs">{order.code}</code><span className={order.status === "paid" ? "font-bold text-turquoise" : "font-bold text-ink-soft"}>{labels[order.status] ?? order.status}</span></div>
      <p className="text-xs text-ink-soft">{new Date(order.created_at).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })}</p>
      <ul className="text-sm text-ink-soft">{order.items.map((item) => <li key={item.edition}>{item.title} × {item.qty}</li>)}</ul>
      {order.status === "paid" && order.items.some((item) => item.format === "print") && <p className="text-sm font-bold">وضعیت ارسال: {shippingLabels[order.shipping_status]}</p>}
      {order.address && <p className="break-words text-sm">آدرس: {order.address}</p>}
      <p className="font-bold text-saffron-deep">{formatToman(Number(order.total))}</p>
      {order.status === "pending" && <div className="flex flex-wrap gap-4 text-sm font-bold">
        <Link href={`/account/checkout?order=${encodeURIComponent(order.code)}`} className="text-turquoise underline">ادامه پرداخت</Link>
        <button type="button" disabled={busy} onClick={() => void cancel(order.code)} className="text-danger underline disabled:opacity-50">لغو سفارش</button>
      </div>}
      {order.status === "paid" && order.grants?.map((grant) => <button type="button" key={grant.token} disabled={busy} onClick={() => void dl(grant.token)} className="block rounded-lg bg-saffron px-3 py-2 text-sm font-bold text-on-accent disabled:opacity-50">دانلود {grant.title}</button>)}
    </li>)}{orders.length === 0 && !error && <li className="text-ink-soft">سفارشی نیست.</li>}</ul>
  </main>;
}
