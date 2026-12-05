"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { addServerCart, createOrder, downloadUrl, getServerCart, initiatePayment, listOrders, removeServerItem, setServerQty, verifyPayment, type Order, type ServerCart } from "@/lib/api/commerce";
import { readCart, writeCart } from "@/lib/cart";
import { formatToman } from "@/lib/format";

type Stage = "cart" | "pay" | "done" | "fail";
const STEPS: { key: Stage; label: string }[] = [
  { key: "cart", label: "سبد" },
  { key: "pay", label: "پرداخت" },
  { key: "done", label: "رسید" },
];

export default function CheckoutPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const paid = params.get("paid");
  const failParam = params.get("fail");

  const [cart, setCart] = useState<ServerCart | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [authority, setAuthority] = useState("");
  const [stage, setStage] = useState<Stage>(failParam ? "fail" : "cart");
  const [err, setErr] = useState<string | null>(failParam ? "پرداخت ناموفق بود." : null);
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [seconds, setSeconds] = useState(600);
  const [failMode, setFailMode] = useState(false);
  const [num, setNum] = useState("");
  const [exp, setExp] = useState("");
  const [cvv, setCvv] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (!user) return;
    if (paid) {
      listOrders()
        .then((os) => {
          const o = os.find((x) => x.code === paid) ?? null;
          setOrder(o);
          if (o) setStage("done");
        })
        .catch(() => setOrder(null));
      return;
    }
    (async () => {
      let sc = await getServerCart().catch(() => null);
      if (sc && sc.items.length === 0) {
        const guest = readCart();
        const ids = Object.keys(guest);
        if (ids.length) {
          for (const id of ids) await addServerCart(Number(id), guest[id].qty).catch(() => undefined);
          writeCart({});
          sc = await getServerCart().catch(() => null);
        }
      }
      setCart(sc);
    })();
  }, [user, loading, router, paid]);

  useEffect(() => {
    if (stage !== "pay" || processing) return;
    const t = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [stage, processing]);

  useEffect(() => {
    if (stage === "pay" && seconds <= 0) {
      setStage("fail");
      setErr("زمان پرداخت به پایان رسید.");
    }
  }, [seconds, stage]);

  const digits = num.replace(/\D/g, "");
  const expOk = /^(0[1-9]|1[0-2])\/\d{2}$/.test(exp);
  const cvvOk = /^\d{3,4}$/.test(cvv);
  const canPay = digits.length === 16 && expOk && cvvOk && !processing;
  const mmss = `${String(Math.max(0, Math.floor(seconds / 60))).padStart(2, "0")}:${String(Math.max(0, seconds % 60)).padStart(2, "0")}`;

  async function begin() {
    setBusy(true);
    setErr(null);
    try {
      const o = await createOrder();
      setOrder(o);
      const p = await initiatePayment(o.code);
      setAuthority(p.authority);
      setSeconds(600);
      setNum("");
      setExp("");
      setCvv("");
      setStage("pay");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطا در ثبت سفارش.");
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    if (!order) return setStage("cart");
    setBusy(true);
    setErr(null);
    try {
      const p = await initiatePayment(order.code);
      setAuthority(p.authority);
      setSeconds(600);
      setStage("pay");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطا");
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    if (!canPay) return;
    setProcessing(true);
    setErr(null);
    await new Promise((r) => setTimeout(r, 1200));
    try {
      const o = await verifyPayment(authority, !failMode);
      setOrder(o);
      setStage(failMode ? "fail" : "done");
      if (failMode) setErr("پرداخت ناموفق بود (حالت تست).");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطا در پرداخت.");
      setStage("fail");
    } finally {
      setProcessing(false);
    }
  }

  async function dl(token: string) {
    try {
      const r = await downloadUrl(token);
      window.open(r.url, "_blank");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "خطا در دانلود.");
    }
  }

  const stepIndex = stage === "fail" ? 1 : STEPS.findIndex((s) => s.key === stage);

  if (loading || !user) return <main className="mx-auto max-w-2xl px-6 py-16 text-ink-soft">در حال بارگذاری…</main>;

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <ol className="mb-8 flex items-center gap-2" aria-label="مراحل تسویه">
        {STEPS.map((s, i) => (
          <li key={s.key} className="flex flex-1 items-center gap-2">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold transition-colors ${i < stepIndex ? "bg-turquoise text-white" : i === stepIndex ? "bg-saffron text-white" : "bg-ink/10 text-ink-soft"}`}>
              {i < stepIndex ? "✓" : i + 1}
            </span>
            <span className={`text-sm font-bold ${i === stepIndex ? "text-saffron-deep" : "text-ink-soft"}`}>{s.label}</span>
            {i < STEPS.length - 1 && <span className={`h-px flex-1 ${i < stepIndex ? "bg-turquoise" : "bg-ink/15"}`} />}
          </li>
        ))}
      </ol>

      {err && <p className="mb-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">{err}</p>}

      {stage === "cart" && (
        !cart ? (
          <p className="text-ink-soft">در حال بارگذاری سبد…</p>
        ) : cart.items.length === 0 ? (
          <p className="text-ink-soft">سبد شما خالی است. <Link href="/search" className="font-bold text-turquoise underline">کاوش کتاب‌ها</Link></p>
        ) : (
          <div className="space-y-3">
            <h1 className="text-2xl font-extrabold">سبد خرید</h1>
            {cart.items.map((i) => (
              <div key={i.edition} className="flex items-center justify-between rounded-xl border border-saffron/20 bg-parchment p-4">
                <div><p className="font-bold">{i.title}</p><p className="text-xs text-ink-soft">{i.format === "print" ? "چاپی" : "الکترونیکی"} × {i.qty}</p></div>
                <div className="flex items-center gap-2">
                  <button onClick={async () => setCart(await setServerQty(i.edition, Math.max(1, i.qty - 1)))} aria-label="کاهش" className="h-8 w-8 rounded-lg border border-saffron/30 hover:bg-saffron/10">−</button>
                  <span className="w-6 text-center font-bold">{i.qty}</span>
                  <button onClick={async () => setCart(await setServerQty(i.edition, i.qty + 1))} aria-label="افزایش" className="h-8 w-8 rounded-lg border border-saffron/30 hover:bg-saffron/10">+</button>
                  <button onClick={async () => setCart(await removeServerItem(i.edition))} className="text-sm font-bold text-danger hover:underline">حذف</button>
                </div>
                <span className="font-bold text-saffron-deep">{formatToman(i.line_total)}</span>
              </div>
            ))}
            <div className="flex justify-between rounded-xl bg-ink p-4 text-parchment"><span>جمع کل</span><span className="font-extrabold">{formatToman(cart.total)}</span></div>
            <button onClick={begin} disabled={busy} className="w-full rounded-xl bg-saffron px-6 py-3 font-extrabold text-white transition-colors hover:bg-saffron-deep disabled:opacity-60">
              {busy ? "در حال ثبت سفارش…" : "ادامه به مرحلهٔ پرداخت"}
            </button>
          </div>
        )
      )}

      {stage === "pay" && order && (
        <div className="overflow-hidden rounded-3xl bg-ink text-parchment shadow-2xl">
          <div className="h-1.5 bg-linear-to-l from-saffron via-lacquer to-turquoise" />
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z" fill="var(--color-saffron)" />
                  <path d="M20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z" fill="var(--color-turquoise)" />
                </svg>
                درگاه پرداخت کتابکده
              </div>
              <span className={`rounded-lg px-3 py-1 font-mono text-sm font-bold ${seconds < 60 ? "bg-lacquer/20 text-lacquer" : "bg-turquoise/15 text-turquoise"}`} dir="ltr">{mmss}</span>
            </div>
            <p className="mt-1 text-xs text-parchment/60">پرداخت آزمایشی — بدون برداشت واقعی</p>
            <div className="mt-4 flex items-end justify-between rounded-xl bg-parchment/5 p-4">
              <span className="text-sm text-parchment/70">مبلغ قابل پرداخت</span>
              <span className="text-2xl font-extrabold text-saffron">{formatToman(Number(order.total))}</span>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="text-xs font-bold text-parchment/70">شماره کارت</span>
                <input value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim())} dir="ltr" inputMode="numeric" placeholder="6037 9911 2233 4455" className="mt-1 w-full rounded-lg border border-parchment/20 bg-parchment/10 px-3 py-2 font-mono tracking-widest text-parchment placeholder:text-parchment/30 focus:border-saffron focus:outline-none" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-bold text-parchment/70">انقضا (ماه/سال)</span>
                  <input value={exp} onChange={(e) => { const d = e.target.value.replace(/\D/g, "").slice(0, 4); setExp(d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d); }} dir="ltr" inputMode="numeric" placeholder="08/09" className="mt-1 w-full rounded-lg border border-parchment/20 bg-parchment/10 px-3 py-2 font-mono text-parchment placeholder:text-parchment/30 focus:border-saffron focus:outline-none" />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-parchment/70">CVV2</span>
                  <input value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} dir="ltr" inputMode="numeric" type="password" placeholder="•••" className="mt-1 w-full rounded-lg border border-parchment/20 bg-parchment/10 px-3 py-2 font-mono text-parchment placeholder:text-parchment/30 focus:border-saffron focus:outline-none" />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-parchment/60">
                <input type="checkbox" checked={failMode} onChange={(e) => setFailMode(e.target.checked)} className="h-4 w-4 accent-lacquer" />
                شبیه‌سازی پرداخت ناموفق (تست)
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button onClick={pay} disabled={!canPay} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-turquoise px-6 py-3 font-extrabold text-white transition-colors hover:bg-turquoise/80 disabled:opacity-40">
                {processing && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                {processing ? "در حال پرداخت…" : `پرداخت ${formatToman(Number(order.total))}`}
              </button>
              <button onClick={() => setStage("cart")} disabled={processing} className="rounded-xl border border-parchment/25 px-4 py-3 text-sm font-bold text-parchment/80 hover:bg-parchment/10 disabled:opacity-40">
                انصراف
              </button>
            </div>
            <p className="mt-3 font-mono text-[10px] text-parchment/40" dir="ltr">authority: {authority}</p>
          </div>
        </div>
      )}

      {stage === "done" && order && (
        <div className="rounded-2xl border border-turquoise/30 bg-parchment p-6">
          <h1 className="text-2xl font-extrabold text-turquoise">پرداخت موفق ✅</h1>
          <p className="mt-2 text-sm text-ink-soft">سفارش <code dir="ltr">{order.code}</code> — {formatToman(Number(order.total))}</p>
          <ul className="mt-4 space-y-1 text-sm text-ink-soft">
            {order.items.map((i) => <li key={i.edition}>{i.title} × {i.qty}</li>)}
          </ul>
          {order.grants && order.grants.length > 0 && (
            <div className="mt-4 space-y-2">
              {order.grants.map((g) => (
                <button key={g.token} onClick={() => dl(g.token)} className="block w-full rounded-xl bg-saffron px-4 py-2 font-bold text-white hover:bg-saffron-deep">دانلود {g.title}</button>
              ))}
            </div>
          )}
          <div className="mt-5 flex gap-3">
            <Link href="/account/orders" className="rounded-xl border border-saffron/30 px-4 py-2 text-sm font-bold text-ink hover:bg-saffron/10">سفارش‌های من</Link>
            <Link href="/" className="rounded-xl px-4 py-2 text-sm font-bold text-turquoise hover:bg-turquoise/10">بازگشت به خانه</Link>
          </div>
        </div>
      )}

      {stage === "fail" && (
        <div className="rounded-2xl border border-lacquer/30 bg-parchment p-6">
          <h1 className="text-2xl font-extrabold text-lacquer">پرداخت ناموفق</h1>
          <p className="mt-2 text-sm text-ink-soft">{err ?? "تراکنش تأیید نشد."} سفارش شما در حالت «در انتظار پرداخت» باقی مانده است.</p>
          <div className="mt-5 flex gap-3">
            <button onClick={retry} disabled={busy} className="rounded-xl bg-saffron px-6 py-3 font-extrabold text-white hover:bg-saffron-deep disabled:opacity-60">تلاش دوباره</button>
            <Link href="/account/orders" className="rounded-xl border border-saffron/30 px-4 py-3 text-sm font-bold text-ink hover:bg-saffron/10">سفارش‌های من</Link>
          </div>
        </div>
      )}
    </main>
  );
}