"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { PhoneField, PasswordField } from "@/components/AuthFields";
import { authError, normalizePhone } from "@/lib/api/auth";

export default function LoginPage() {
  const { login, loading } = useAuth();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || loading) return;
    setErr(null);
    const mobile = normalizePhone(phone);
    if (!/^09[0-9]{9}$/.test(mobile)) {
      setErr("شماره موبایل باید با 09 شروع شود و ۱۱ رقم باشد.");
      return;
    }
    if (!password) { setErr("گذرواژه را وارد کنید."); return; }
    setBusy(true);
    try {
      await login({ phone: mobile, password });
      router.replace("/account");
    } catch (error) {
      setErr(authError(error, "خطا در ورود؛ اتصال اینترنت را بررسی کنید."));
    } finally { setBusy(false); }
  }

  if (loading) {
    return <main className="mx-auto max-w-md px-6 py-16 text-ink-soft" role="status">در حال بررسی نشست کاربر…</main>;
  }

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-extrabold">ورود به کتابکده</h1>
      <p className="mt-2 text-sm text-ink-soft">به حساب خود وارد شوید و مطالعه را ادامه دهید.</p>
      <form onSubmit={submit} noValidate aria-busy={busy} className="mt-6 space-y-4 rounded-2xl border border-saffron/20 bg-parchment p-6 shadow-sm">
        <PhoneField value={phone} onChange={setPhone} />
        <PasswordField value={password} onChange={setPassword} />
        {err && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{err}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-saffron px-6 py-3 font-extrabold text-on-accent hover:bg-saffron-deep disabled:opacity-60">
          {busy ? "در حال ورود…" : "ورود"}
        </button>
        <p className="text-sm text-ink-soft">حساب ندارید؟ <Link href="/register" className="font-bold text-turquoise underline">ثبت‌نام</Link></p>
      </form>
    </main>
  );
}
