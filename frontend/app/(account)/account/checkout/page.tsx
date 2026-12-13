
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuth } from "@/components/AuthProvider";

import {
  cancelOrder,
  downloadUrl,
  getOrder,
  initiatePayment,
  verifyPayment,
  shippingLabels,
  type Order,
} from "@/lib/api/commerce";

import { useCart, cartError } from "@/components/CartProvider";
import CartSummary from "@/components/CartSummary";
import { formatToman } from "@/lib/format";

function CheckoutLoading() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="mx-auto max-w-2xl px-6 py-16 text-ink-soft"
    >
      در حال بارگذاری…
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutContent() {
  const { user, loading } = useAuth();
  const { cart, placeOrder, busy: cartBusy } = useCart();

  const router = useRouter();
  const params = useSearchParams();

  const code = params.get("order") || params.get("paid") || "";

  const [address, setAddress] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [authority, setAuthority] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadedCode, setLoadedCode] = useState("");

  const lock = useRef(false);

  const hasPrint = Object.values(cart).some(
    (item) => item.format === "print"
  );

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }

    if (!user || !code) return;

    let alive = true;

    getOrder(code)
      .then((value) => {
        if (alive) {
          setOrder(value);
          setAuthority("");
        }
      })
      .catch((e) => {
        if (alive) setError(cartError(e));
      })
      .finally(() => {
        if (alive) setLoadedCode(code);
      });

    return () => {
      alive = false;
    };
  }, [code, user, loading, router]);

  async function run(action: () => Promise<void>) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      await action();
    } catch (e) {
      setError(cartError(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function begin() {
    if (cartBusy) return;

    if (hasPrint && address.trim().length < 10) {
      setError("لطفاً آدرس کامل ارسال را وارد کنید.");
      return;
    }

    await run(async () => {
      const created = await placeOrder(
        hasPrint ? address.trim() : ""
      );

      setOrder(created);
      setAuthority("");

      const payment = await initiatePayment(created.code);
      setAuthority(payment.authority);
    });
  }

  async function resume() {
    if (!order) return;

    await run(async () => {
      const fresh = await getOrder(order.code);

      setOrder(fresh);

      if (fresh.status === "pending") {
        const payment = await initiatePayment(fresh.code);
        setAuthority(payment.authority);
      }
    });
  }

  async function pay(ok: boolean) {
    if (!authority || !order) return;

    await run(async () => {
      try {
        setOrder(await verifyPayment(authority, ok));
      } catch (e) {
        // If a response was lost,
        // ask the server for the actual status.
        try {
          setOrder(await getOrder(order.code));
        } catch {
          // Keep last known state.
        }

        throw e;
      } finally {
        setAuthority("");
      }
    });
  }

  async function cancel() {
    if (
      !order ||
      !window.confirm(
        "سفارش لغو و موجودی کتاب‌ها آزاد شود؟"
      )
    ) {
      return;
    }

    await run(async () => {
      setOrder(await cancelOrder(order.code));
      setAuthority("");
    });
  }

  async function dl(token: string) {
    await run(async () => {
      const result = await downloadUrl(token);
      window.location.assign(result.url);
    });
  }

  if (
    loading ||
    !user ||
    (code && loadedCode !== code)
  ) {
    return <CheckoutLoading />;
  }

  return (
    <main className="mx-auto max-w-2xl space-y-5 px-6 py-12">
      <h1 className="text-2xl font-extrabold">
        تسویه حساب
      </h1>

      <ol
        className="flex justify-between gap-2 rounded-xl border border-saffron/20 bg-parchment p-4 text-sm font-bold"
        aria-label="مراحل خرید"
      >
        <li
          className={
            !order
              ? "text-saffron-deep"
              : "text-turquoise"
          }
        >
          ۱. سبد و آدرس
        </li>

        <li
          className={
            order?.status === "pending"
              ? "text-saffron-deep"
              : "text-ink-soft"
          }
        >
          ۲. پرداخت
        </li>

        <li
          className={
            order?.status === "paid"
              ? "text-turquoise"
              : "text-ink-soft"
          }
        >
          ۳. رسید
        </li>
      </ol>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {!order && !code && (
        <>
          {hasPrint && (
            <section className="space-y-3 rounded-2xl border border-saffron/20 bg-parchment p-5">
              <h2 className="font-extrabold">
                آدرس ارسال کتاب چاپی
              </h2>

              <label
                htmlFor="shipping-address"
                className="block text-sm font-bold"
              >
                استان، شهر، خیابان، پلاک، واحد و کد پستی
              </label>

              <textarea
                id="shipping-address"
                rows={4}
                maxLength={500}
                required
                value={address}
                disabled={busy}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-saffron/30 bg-paper p-3 text-sm"
              />

              <p className="text-xs text-ink-soft">
                آدرس در سفارش ذخیره می‌شود. برای خرید صرفاً
                الکترونیکی لازم نیست.
              </p>
            </section>
          )}

          <CartSummary
            authenticated
            checkout
            onCheckout={() => void begin()}
            submitting={busy}
          />
        </>
      )}

      {!order && code && (
        <Link
          href="/account/orders"
          className="text-turquoise underline"
        >
          بازگشت به سفارش‌ها
        </Link>
      )}

      {order && (
        <section className="space-y-4 rounded-2xl border border-saffron/20 bg-parchment p-6">
          <h2 className="text-xl font-extrabold">
            {order.status === "paid"
              ? "پرداخت موفق"
              : order.status === "cancelled"
                ? "سفارش لغو شد"
                : "در انتظار پرداخت"}
          </h2>

          <p
            className="break-all text-xs text-ink-soft"
            dir="ltr"
          >
            {order.code}
          </p>

          <ul className="space-y-1 text-sm">
            {order.items.map((item) => (
              <li key={item.edition}>
                {item.title} × {item.qty}
              </li>
            ))}
          </ul>

          {order.status === "paid" && order.items.some((item) => item.format === "print") && (
            <p className="text-sm font-bold">وضعیت ارسال: {shippingLabels[order.shipping_status]}</p>
          )}

          {order.address && (
            <p className="break-words text-sm text-ink-soft">
              آدرس ارسال: {order.address}
            </p>
          )}

          <p className="font-extrabold text-saffron-deep">
            {formatToman(Number(order.total))}
          </p>

          {order.status === "pending" && (
            <div className="space-y-3 rounded-xl bg-paper p-4">
              <p className="text-sm font-bold">
                درگاه آزمایشی — بدون برداشت وجه و بدون
                اطلاعات کارت بانکی
              </p>

              {authority ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void pay(true)}
                    className="rounded-xl bg-turquoise px-4 py-3 text-sm font-bold text-on-accent disabled:opacity-50"
                  >
                    شبیه‌سازی پرداخت موفق
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void pay(false)}
                    className="rounded-xl border border-danger/30 px-4 py-3 text-sm font-bold text-danger disabled:opacity-50"
                  >
                    شبیه‌سازی پرداخت ناموفق
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void resume()}
                  className="rounded-xl bg-saffron px-4 py-3 font-bold text-on-accent disabled:opacity-50"
                >
                  ادامه پرداخت
                </button>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => void cancel()}
                className="block text-sm font-bold text-danger underline disabled:opacity-50"
              >
                لغو سفارش و آزادسازی موجودی
              </button>
            </div>
          )}

          {order.status === "cancelled" && (
            <p className="text-sm text-ink-soft">
              موجودی نسخه‌های چاپی آزاد شده است. برای خرید
              دوباره، کتاب‌ها را به سبد اضافه کنید.
            </p>
          )}

          {order.status === "paid" &&
            order.grants?.map((grant) => (
              <button
                key={grant.token}
                type="button"
                disabled={busy}
                onClick={() => void dl(grant.token)}
                className="block w-full rounded-xl bg-saffron px-4 py-3 font-bold text-on-accent disabled:opacity-50"
              >
                دانلود {grant.title}
              </button>
            ))}

          <div className="flex flex-wrap gap-4 text-sm font-bold text-turquoise">
            <Link href="/account/orders">
              سفارش‌های من
            </Link>

            <Link href="/">
              بازگشت به فروشگاه
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
