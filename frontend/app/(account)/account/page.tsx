"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <main className="mx-auto max-w-md px-6 py-16 text-ink-soft">در حال بارگذاری حساب…</main>;

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-extrabold">حساب من</h1>
      <dl className="mt-6 space-y-3 rounded-2xl border border-saffron/20 bg-parchment p-6 shadow-sm">
        <div className="flex justify-between"><dt className="text-ink-soft">موبایل</dt><dd className="font-bold" dir="ltr">{user.phone}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-soft">نام</dt><dd className="font-bold">{user.first_name || "—"}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-soft">نام خانوادگی</dt><dd className="font-bold">{user.last_name || "—"}</dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/account/checkout" className="rounded-xl bg-saffron px-6 py-3 font-extrabold text-white hover:bg-saffron-deep">تسویه حساب</Link>
        <Link href="/account/orders" className="rounded-xl border border-saffron/30 px-6 py-3 font-extrabold text-ink hover:bg-saffron/10">سفارش‌ها</Link>
        <button type="button" onClick={() => logout().then(() => router.push("/"))} className="rounded-xl border border-danger/30 px-6 py-3 font-extrabold text-danger hover:bg-danger/10">خروج</button>
      </div>
    </main>
  );
}