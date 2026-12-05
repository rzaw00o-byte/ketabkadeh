"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { downloadUrl, listOrders, type Order } from "@/lib/api/commerce";
import { formatToman } from "@/lib/format";

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (user) listOrders().then(setOrders).catch(() => setOrders([]));
  }, [user, loading, router]);
  async function dl(token: string) { const r = await downloadUrl(token); window.open(r.url, "_blank"); }
  if (loading || !user) return <main className="mx-auto max-w-2xl px-6 py-16 text-ink-soft">در حال بارگذاری…</main>;
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-2xl font-extrabold">سفارش‌های من</h1>
      <ul className="mt-6 space-y-4">
        {orders.map((o) => (
          <li key={o.code} className="rounded-2xl border border-saffron/20 bg-parchment p-4">
            <div className="flex justify-between"><code dir="ltr" className="text-xs">{o.code}</code><span className={o.status === "paid" ? "font-bold text-turquoise" : "text-ink-soft"}>{o.status === "paid" ? "پرداخت‌شده" : o.status === "pending" ? "در انتظار پرداخت" : "لغو"}</span></div>
            <ul className="mt-2 text-sm text-ink-soft">{o.items.map((i) => <li key={i.edition}>{i.title} × {i.qty}</li>)}</ul>
            <p className="mt-2 font-bold text-saffron-deep">{formatToman(Number(o.total))}</p>
            {o.grants?.map((g) => <button key={g.token} onClick={() => dl(g.token)} className="mt-2 rounded-lg bg-saffron px-3 py-1 text-sm font-bold text-white">دانلود {g.title}</button>)}
          </li>
        ))}
        {orders.length === 0 && <li className="text-ink-soft">سفارشی نیست.</li>}
      </ul>
    </main>
  );
}
