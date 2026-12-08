"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import CartSummary from "@/components/CartSummary";

export default function CartPage() {
  const { user, loading } = useAuth();
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <nav aria-label="مسیر صفحه" className="mb-5 text-sm text-ink-soft"><Link href="/" className="hover:underline">خانه</Link> / <span aria-current="page">سبد خرید</span></nav>
    <h1 className="text-3xl font-extrabold">سبد خرید</h1>
    <p className="mb-7 mt-2 text-sm text-ink-soft">{loading ? "در حال بررسی حساب…" : user ? "کتاب‌های انتخابی شما در حساب کاربری ذخیره می‌شوند." : "سبد مهمان در این مرورگر ذخیره می‌شود؛ برای ثبت سفارش وارد شوید."}</p>
    <CartSummary authenticated={!!user} />
  </main>;
}
