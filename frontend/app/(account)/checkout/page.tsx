"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { createOrder, downloadUrl, getServerCart, initiatePayment, removeServerItem, setServerQty, verifyPayment, type Order, type ServerCart } from "@/lib/api/commerce";
import { formatToman } from "@/lib/format";

export default function CheckoutPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [cart, setCart] = useState<ServerCart | null>(null);
  const [stage, setStage] = useState<"cart" | "sandbox" | "done">("cart");
  const [authority, setAuthority] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (user) getServerCart().then(setCart).catch(() => setCart(null));
  }, [user, loading, router]);

  async function submitOrder() {
    setBusy(true); setErr(null);
    try {
      const o = await createOrder();
      const p = await initiatePayment(o.code);
      setAuthority(p.authority); setOrder(o); setStage("sandbox");
    } catch (e) { setErr(e instanceof Error ? e.message : "خطا"); } finally { setBusy(false); }
  }
  async function pay(ok: boolean) {
    setBusy(true); setErr(null);
    try { const o = await verifyPayment(authority, ok); setOrder(o); setStage(ok ? "done" : "cart"); if (!ok) setErr("پرداخت ناموفق بود."); }
    catch (e) { setErr(e instanceof Error ? e.message : "خطا"); } finally { setBusy(false); }
  }
  async function dl(token: string) { const r = await downloadUrl(token); window.open(r.url, "_blank"); }

  if (loading || !user || !cart) return <main className="mx-auto max-w-2xl px-6 py-16 text-ink-soft">در حال بارگذاری…</main>;

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-2xl font-extrabold">تسویه حساب</h1>
      {err && <p className="mt-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">{err}</p>}
      {stage === "cart" && (
        cart.items.length === 0 ? (
          <p className="mt-6 text-ink-soft">سبد سرور خالی است. <Link href="/search" className="font-bold text-turquoise underline">کاوش کتاب‌ها</Link></p>
        ) : (
          <div className="mt-6 space-y-3">
            {cart.items.map((i) => (
              <div key={i.edition} className="flex items-center justify-between rounded-xl border border-saffron/20 bg-parchment p-4">
                <div><p className="font-bold">{i.title}</p><p className="text-xs text-ink-soft">{i.format === "print" ? "چاپی" : "الکترونیکی"} × {i.qty}</p></div>
                <div className="flex items-center gap-2">
                  <button onClick={async () => setCart(await setServerQty(i.edition, Math.max(1, i.qty - 1)))} className="h-8 w-8 rounded-lg border border-saffron/30">−</button>
                  <span>{i.qty}</span>
                  <button onClick={async () => setCart(await setServerQty(i.edition, i.qty + 1))} className="h-8 w-8 rounded-lg border border-saffron/30">+</button>
                  <button onClick={async () => setCart(await removeServerItem(i.edition))} className="text-danger">حذف</button>
                </div>
                <span className="font-bold text-saffron-deep">{formatToman(i.line_total)}</span>
              </div>
            ))}
            <div className="flex justify-between rounded-xl bg-ink p-4 text-parchment"><span>جمع</span><span className="font-extrabold">{formatToman(cart.total)}</span></div>
            <button onClick={submitOrder} disabled={busy} className="w-full rounded-xl bg-saffron px-6 py-3 font-extrabold text-white hover:bg-saffron-deep disabled:opacity-60">{busy ? "…" : "ثبت سفارش و رفتن به درگاه"}</button>
          </div>
        )
      )}
      {stage === "sandbox" && (
        <div className="mt-6 rounded-2xl border border-saffron/20 bg-parchment p-6">
          <h2 className="font-extrabold">درگاه آزمایشی کتابکده</h2>
          <p className="mt-2 text-sm text-ink-soft">authority: <code dir="ltr">{authority}</code></p>
          <div className="mt-4 flex gap-3">
            <button onClick={() => pay(true)} disabled={busy} className="rounded-xl bg-turquoise px-6 py-3 font-extrabold text-white">پرداخت موفق</button>
            <button onClick={() => pay(false)} disabled={busy} className="rounded-xl border border-danger/40 px-6 py-3 font-extrabold text-danger">پرداخت ناموفق</button>
          </div>
        </div>
      )}
      {stage === "done" && order && (
        <div className="mt-6 rounded-2xl border border-turquoise/30 bg-parchment p-6">
          <h2 className="font-extrabold text-turquoise">پرداخت موفق ✅</h2>
          <p className="mt-2 text-sm">سفارش <code dir="ltr">{order.code}</code> — {formatToman(Number(order.total))}</p>
          {order.grants && order.grants.length > 0 && (
            <div className="mt-4 space-y-2">
              {order.grants.map((g) => (
                <button key={g.token} onClick={() => dl(g.token)} className="block w-full rounded-xl bg-saffron px-4 py-2 font-bold text-white">دانلود {g.title}</button>
              ))}
            </div>
          )}
          <Link href="/account/orders" className="mt-4 inline-block font-bold text-turquoise underline">سفارش‌های من</Link>
        </div>
      )}
    </main>
  );
}