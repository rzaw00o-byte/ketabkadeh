"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cartCount, maxCartQty } from "@/lib/cart";
import { useCart } from "@/components/CartProvider";
import SearchBox from "@/components/SearchBox";
import ThemeSwitch from "@/components/ThemeSwitch";
import { formatToman } from "@/lib/format";
import { useAuth } from "@/components/AuthProvider";

const FORMAT_LABEL = { print: "چاپی", ebook: "الکترونیکی" } as const;

const NAV = [
  { href: "/", label: "خانه" },
  { href: "/#catalog", label: "کاوش کتاب‌ها" },
  { href: "/#why", label: "چرا کتابکده" },
];

const ACCOUNT_LINKS = [
  { href: "/account/checkout", label: "تسویه" },
  { href: "/account/orders", label: "سفارش‌ها" },
  { href: "/account", label: "حساب" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const { cart, ready, busy, error, subtotal, setQty, clear, reload } = useCart();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [previousPathname, setPreviousPathname] = useState(pathname);
  const cartBtnRef = useRef<HTMLButtonElement>(null);
  const cartWasOpen = useRef(false);

  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    setMenu(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const lock = open || menu;
    document.body.style.overflow = lock ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, menu]);

  useEffect(() => {
    if (!open && !menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setMenu(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, menu]);

  useEffect(() => {
    if (open) {
      cartWasOpen.current = true;
    } else if (cartWasOpen.current) {
      cartWasOpen.current = false;
      cartBtnRef.current?.focus();
    }
  }, [open]);

  const count = cartCount(cart);
  const entries = Object.entries(cart);

  const linkCls = (active: boolean) =>
    `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
      active
        ? "bg-saffron/10 text-saffron-deep"
        : "text-ink-soft hover:bg-saffron/10 hover:text-saffron-deep"
    }`;

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b border-saffron/20 bg-parchment/90 backdrop-blur-md transition-shadow ${
          scrolled ? "shadow-md shadow-ink/10" : ""
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 sm:gap-3 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-extrabold text-ink">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z" fill="var(--color-saffron)" />
              <path d="M20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z" fill="var(--color-turquoise)" />
            </svg>
            <span className="text-base sm:text-lg">کتابکده</span>
          </Link>

          <div className="hidden min-w-0 max-w-md flex-1 md:block">
            <SearchBox />
          </div>

          <nav aria-label="ناوبری اصلی" className="ms-auto hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={pathname === "/" && n.href === "/" ? "page" : undefined}
                className={linkCls(pathname === "/" && n.href === "/")}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-1 lg:flex">
            {user ? (
              <>
                {ACCOUNT_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} className={linkCls(pathname === l.href)}>
                    {l.label}
                  </Link>
                ))}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void logout().catch(() => undefined)}
                  className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-bold text-ink-soft transition-colors hover:bg-lacquer/10 hover:text-lacquer"
                >
                  <span dir="ltr">{user.phone}</span> · خروج
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-bold text-turquoise transition-colors hover:bg-turquoise/10"
              >
                ورود
              </Link>
            )}
          </div>

          <ThemeSwitch />

          <button
            ref={cartBtnRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`سبد خرید، ${count} قلم`}
            className="relative shrink-0 rounded-lg bg-ink px-3 py-2 text-sm font-bold text-parchment transition-colors hover:bg-ink/80"
          >
            سبد
            {count > 0 && (
              <span className="absolute -left-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-lacquer px-1 text-xs font-extrabold text-on-accent">
                {count}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-label={menu ? "بستن منو" : "باز کردن منو"}
            className="shrink-0 rounded-lg border border-saffron/30 px-3 py-2 text-sm font-extrabold text-ink-soft transition-colors hover:bg-saffron/10 lg:hidden"
          >
            {menu ? "✕" : "☰"}
          </button>
        </div>

        {menu && (
          <div className="space-y-2 border-t border-saffron/20 bg-parchment px-4 py-3 lg:hidden">
            <div className="md:hidden">
              <SearchBox onNavigate={() => setMenu(false)} />
            </div>
            <nav aria-label="ناوبری همراه" className="flex flex-col">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={linkCls(pathname === "/" && n.href === "/")}>
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="flex flex-col border-t border-saffron/15 pt-2">
              {user ? (
                <>
                  {ACCOUNT_LINKS.map((l) => (
                    <Link key={l.href} href={l.href} className={linkCls(pathname === l.href)}>
                      {l.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    disabled={busy}
                  onClick={() => void logout().catch(() => undefined)}
                    className="rounded-lg px-3 py-2 text-start text-sm font-bold text-ink-soft hover:bg-lacquer/10 hover:text-lacquer"
                  >
                    <span dir="ltr">{user.phone}</span> · خروج
                  </button>
                </>
              ) : (
                <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-bold text-turquoise hover:bg-turquoise/10">
                  ورود / ثبت‌نام
                </Link>
              )}
            </div>
          </div>
        )}

        <div aria-hidden className="h-px bg-linear-to-l from-saffron via-lacquer to-turquoise" />
      </header>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="سبد خرید">
          <button
            type="button"
            aria-label="بستن سبد"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-scrim/60 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 left-0 flex w-full max-w-md flex-col bg-parchment shadow-2xl">
            <div className="flex items-center justify-between border-b border-saffron/20 px-5 py-4">
              <h2 className="text-lg font-extrabold">{user ? "سبد شما" : "سبد مهمان"}</h2>
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-1 text-sm font-bold text-ink-soft hover:bg-saffron/10"
              >
                بستن ✕
              </button>
            </div>

            {error && <p role="alert" className="mx-5 mt-3 rounded-lg bg-danger/10 p-3 text-xs text-danger">{error}</p>}
            {!ready ? (
              <div className="p-5 text-sm text-ink-soft">{busy ? "در حال بارگذاری سبد…" : <button type="button" onClick={() => void reload().catch(() => undefined)} className="font-bold text-turquoise underline">دریافت دوباره سبد</button>}</div>
            ) : entries.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-ink-soft">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z" fill="var(--color-saffron)" opacity=".35" />
                  <path d="M20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z" fill="var(--color-turquoise)" opacity=".35" />
                </svg>
                <p>سبد هنوز خالی است.</p>
                <Link href="/#catalog" onClick={() => setOpen(false)} className="font-bold text-saffron-deep underline">
                  کاوش کتاب‌ها
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-5">
                  {entries.map(([id, e]) => (
                    <li key={id} className="rounded-xl border border-saffron/20 bg-surface p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold">{e.title}</p>
                          <p className="text-sm text-ink-soft">
                            {FORMAT_LABEL[e.format]} · {formatToman(e.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void setQty(id, 0).catch(() => undefined)}
                          aria-label={`حذف ${e.title}`}
                          className="rounded-lg px-2 py-1 text-sm font-bold text-danger hover:bg-danger/10"
                        >
                          حذف
                        </button>
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy || e.qty <= 1 || maxCartQty(e) === 0}
                          onClick={() => void setQty(id, e.qty > maxCartQty(e) && maxCartQty(e) > 0 ? maxCartQty(e) : e.qty - 1).catch(() => undefined)}
                          aria-label="کاهش تعداد"
                          className="h-8 w-8 rounded-lg bg-paper font-extrabold hover:bg-saffron/20 disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="w-8 text-center font-bold" aria-live="polite">{e.qty}</span>
                        <button
                          type="button"
                          disabled={busy || e.qty >= maxCartQty(e)}
                          onClick={() => void setQty(id, e.qty + 1).catch(() => undefined)}
                          aria-label="افزایش تعداد"
                          className="h-8 w-8 rounded-lg bg-paper font-extrabold hover:bg-saffron/20 disabled:opacity-40"
                        >
                          +
                        </button>
                        <span className="ms-auto font-bold text-saffron-deep">{formatToman(e.price * e.qty)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-saffron/20 p-5">
                  <div className="flex items-center justify-between font-extrabold">
                    <span>جمع</span>
                    <span className="text-saffron-deep">{formatToman(subtotal)}</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm("همه کتاب‌ها از سبد حذف شوند؟")) void clear().catch(() => undefined);
                      }}
                      className="rounded-lg px-4 py-2 text-sm font-bold text-danger hover:bg-danger/10"
                    >
                      خالی‌کردن
                    </button>
                    <Link
                      href="/cart"
                      onClick={() => setOpen(false)}
                      className="ms-auto rounded-lg bg-saffron px-4 py-2 text-sm font-bold text-on-accent hover:bg-saffron-deep"
                    >
                      مشاهده سبد خرید
                    </Link>
                  </div>
                  <p className="mt-3 text-xs text-ink-soft">
                    {user
                      ? "پرداخت از درگاه آزمایشی کتابکده انجام می‌شود."
                      : "برای ثبت سفارش ابتدا وارد حساب کاربری شوید."}
                  </p>
                </div>
              </>
            )}
            <div className="border-t border-saffron/20 px-5 py-3"><Link href="/cart" onClick={() => setOpen(false)} className="text-sm font-bold text-turquoise underline">مدیریت کامل سبد خرید</Link></div>
          </aside>
        </div>
      )}
    </>
  );
}
