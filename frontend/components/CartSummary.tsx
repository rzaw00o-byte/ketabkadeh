"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { formatNumber, formatToman } from "@/lib/format";
import { cartCount, maxCartQty } from "@/lib/cart";

const FORMAT_LABEL = { print: "چاپی", ebook: "الکترونیکی" } as const;

export default function CartSummary({ authenticated, checkout = false, onCheckout, submitting = false }: { authenticated: boolean; checkout?: boolean; onCheckout?: () => void; submitting?: boolean }) {
  const { cart, pending, ready, busy, error, subtotal, shipping, total, setQty, clear, reload, importGuest, discardPending } = useCart();
  const items = Object.entries(cart);
  const pendingItems = Object.entries(pending);
  const blocked = items.some(([, entry]) => entry.available === false || entry.qty > maxCartQty(entry));
  const disabled = busy || submitting;
  const hasPrint = items.some(([, entry]) => entry.format === "print");

  return <section aria-label="سبد خرید" aria-busy={disabled} className="space-y-5">
    {error && <div role="alert" className="rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">{error}</div>}
    {pendingItems.length > 0 && <div className="rounded-xl border border-saffron/30 bg-parchment p-4">
      <h2 className="font-extrabold">کتاب‌های منتقل‌نشده از سبد مهمان</h2>
      <p className="mt-2 text-sm text-ink-soft">این موارد هنوز در مرورگر محفوظ هستند و در مبلغ سفارش حساب نشده‌اند. برای ادامه، دوباره انتقال دهید یا موارد نامعتبر را حذف کنید.</p>
      <ul className="mt-3 divide-y divide-saffron/15">{pendingItems.map(([id, entry]) => <li key={id} className="flex items-center justify-between gap-3 py-2 text-sm"><span>{entry.title} × {formatNumber(entry.qty)}</span><button type="button" disabled={disabled} onClick={() => void discardPending(id).catch(() => undefined)} className="text-danger underline disabled:opacity-40">حذف از سبد مهمان</button></li>)}</ul>
      <button type="button" disabled={disabled} onClick={() => void importGuest().catch(() => undefined)} className="mt-3 rounded-lg border border-saffron/30 px-4 py-2 text-sm font-bold text-turquoise disabled:opacity-50">تلاش دوباره برای انتقال</button>
    </div>}
    {!ready ? <div className="rounded-2xl border border-saffron/20 bg-parchment p-8 text-center text-ink-soft" role="status">{busy ? "در حال بارگذاری سبد خرید…" : <button type="button" onClick={() => void reload().catch(() => undefined)} className="font-bold text-turquoise underline">دریافت دوباره سبد خرید</button>}</div> : items.length === 0 ? <div className="rounded-2xl border border-saffron/20 bg-parchment p-12 text-center shadow-sm">
      <svg className="mx-auto h-16 w-16 text-saffron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M3 3h2l2.4 12h12l2-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg>
      <h2 className="mt-4 text-xl font-extrabold">سبد خرید شما خالی است</h2>
      <p className="mt-2 text-sm text-ink-soft">کتاب بعدی‌ات را از کاتالوگ انتخاب کن.</p>
      <Link href="/#catalog" className="mt-5 inline-block rounded-xl bg-saffron px-5 py-3 font-bold text-on-accent hover:bg-saffron-deep">کاوش کتاب‌ها</Link>
    </div> : <div className={`grid items-start gap-5 ${checkout ? "grid-cols-1" : "lg:grid-cols-[minmax(0,1fr)_320px]"}`}>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-extrabold">{formatNumber(cartCount(cart))} نسخه در سبد خرید</h2><div className="flex items-center gap-3">
          {authenticated && <button type="button" disabled={disabled} onClick={() => void reload().catch(() => undefined)} className="text-xs font-bold text-turquoise underline disabled:opacity-50">به‌روزرسانی قیمت و موجودی</button>}
          <button type="button" disabled={disabled} onClick={() => { if (window.confirm("همه کتاب‌ها از سبد حذف شوند؟")) void clear().catch(() => undefined); }} className="text-xs font-bold text-danger underline disabled:opacity-50">خالی‌کردن سبد</button>
        </div></div>
        <ul className="space-y-3">{items.map(([id, entry]) => {
          const limit = maxCartQty(entry);
          const invalid = entry.available === false || entry.qty > limit;
          return <li key={id} className="rounded-2xl border border-saffron/20 bg-parchment p-4 shadow-sm sm:p-5">
            <div className="flex items-start gap-4">
              <div className="grid h-20 w-14 shrink-0 place-items-center rounded-lg border border-saffron/20 bg-saffron/10 text-saffron-deep" aria-hidden="true"><svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0 0 4h14M8 3v16"/></svg></div>
              <div className="min-w-0 flex-1"><h3 className="break-words font-extrabold">{entry.slug ? <Link href={`/book/${encodeURIComponent(entry.slug)}`} className="hover:text-saffron-deep">{entry.title}</Link> : entry.title}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-2"><span className="rounded-full bg-turquoise/10 px-2.5 py-1 text-xs font-bold text-turquoise">{FORMAT_LABEL[entry.format]}</span><span className="text-sm text-ink-soft">{formatToman(entry.price)} / نسخه</span></div>
                <p className={`mt-2 text-xs ${invalid ? "font-bold text-danger" : "text-ink-soft"}`}>{limit === 0 ? "ناموجود؛ لطفاً حذف کنید." : invalid ? `موجودی تغییر کرده؛ حداکثر ${formatNumber(limit)} نسخه.` : entry.format === "ebook" ? "دریافت پس از پرداخت" : authenticated || entry.maxQty !== undefined ? `حداکثر قابل خرید: ${formatNumber(limit)}` : "موجودی هنگام ورود بررسی می‌شود."}</p>
              </div>
              <button type="button" disabled={disabled} aria-label={`حذف ${entry.title}`} onClick={() => void setQty(id, 0).catch(() => undefined)} className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold text-danger hover:bg-danger/10 disabled:opacity-50">حذف</button>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-saffron/15 pt-3">
              <div className="flex items-center gap-2" aria-label={`تعداد ${entry.title}`}>
                <button type="button" aria-label={`کاهش تعداد ${entry.title}`} disabled={disabled || entry.qty <= 1 || limit === 0} onClick={() => void setQty(id, entry.qty > limit ? limit : entry.qty - 1).catch(() => undefined)} className="h-9 w-9 rounded-lg border border-saffron/30 font-bold hover:bg-saffron/10 disabled:opacity-40">−</button>
                <span className="w-8 text-center font-bold" aria-live="polite">{formatNumber(entry.qty)}</span>
                <button type="button" aria-label={`افزایش تعداد ${entry.title}`} disabled={disabled || entry.qty >= limit} onClick={() => void setQty(id, entry.qty + 1).catch(() => undefined)} className="h-9 w-9 rounded-lg border border-saffron/30 font-bold hover:bg-saffron/10 disabled:opacity-40">+</button>
              </div><span className="font-extrabold text-saffron-deep">{formatToman(entry.qty * entry.price)}</span>
            </div>
          </li>;
        })}</ul>
      </div>
      <aside className="rounded-2xl border border-saffron/20 bg-parchment p-5 shadow-sm">
        <h2 className="text-lg font-extrabold">خلاصه سفارش</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-2"><dt className="text-ink-soft">قیمت کتاب‌ها</dt><dd className="font-bold">{formatToman(subtotal)}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-ink-soft">هزینه ارسال</dt><dd className="font-bold">{shipping ? formatToman(shipping) : "بدون هزینه"}</dd></div>
          <div className="flex justify-between gap-2 border-t border-saffron/20 pt-4"><dt className="font-extrabold">مبلغ قابل پرداخت</dt><dd className="text-lg font-extrabold text-saffron-deep">{formatToman(total)}</dd></div>
        </dl>
        <p className="mt-3 text-xs leading-6 text-ink-soft">{!authenticated ? "مبلغ فعلی تخمینی است. قیمت و موجودی پس از ورود از سرور بررسی می‌شوند." : hasPrint ? "هزینه ارسال پستی ثابت است." : "نسخه الکترونیکی هزینه ارسال ندارد."}</p>
        {blocked && <p role="alert" className="mt-3 text-sm text-danger">ابتدا تعداد کتاب‌های ناموجود یا دارای محدودیت را اصلاح کنید.</p>}
        {checkout ? <button type="button" disabled={disabled || blocked || pendingItems.length > 0} onClick={onCheckout} className="mt-5 w-full rounded-xl bg-saffron px-4 py-3 font-bold text-on-accent hover:bg-saffron-deep disabled:opacity-50">{submitting ? "در حال ثبت سفارش…" : "ادامه به پرداخت آزمایشی"}</button> : disabled || blocked || pendingItems.length > 0 ? <button type="button" disabled className="mt-5 w-full rounded-xl bg-saffron px-4 py-3 font-bold text-on-accent opacity-50">ادامه خرید</button> : <Link href={authenticated ? "/account/checkout" : "/login"} className="mt-5 block rounded-xl bg-saffron px-4 py-3 text-center font-bold text-on-accent hover:bg-saffron-deep">{authenticated ? "ادامه به تسویه حساب" : "ورود برای ادامه خرید"}</Link>}
        <Link href="/#catalog" className="mt-3 block text-center text-sm font-bold text-turquoise hover:underline">ادامه انتخاب کتاب</Link>
      </aside>
    </div>}
  </section>;
}
