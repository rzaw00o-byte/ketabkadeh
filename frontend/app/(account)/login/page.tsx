"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ApiError } from "@/lib/api/client";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      await login({ phone, password });
      router.push("/account");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "خطا در ورود.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-extrabold">ورود به کتابکده</h1>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-saffron/20 bg-parchment p-6 shadow-sm" noValidate>
        <label className="block">
          <span className="text-sm font-bold text-ink-soft">موبایل</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" placeholder="09xxxxxxxxx" className="mt-1 w-full rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none" />
        </label>
        <label className="block">
          <span className="text-sm font-bold text-ink-soft">گذرواژه</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none" />
        </label>
        {err && <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{err}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-saffron px-6 py-3 font-extrabold text-white hover:bg-saffron-deep disabled:opacity-60">
          {busy ? "در حال ورود…" : "ورود"}
        </button>
        <p className="text-sm text-ink-soft">
          حساب ندارید؟ <Link href="/register" className="font-bold text-turquoise underline">ثبت‌نام</Link>
        </p>
      </form>
    </main>
  );
}