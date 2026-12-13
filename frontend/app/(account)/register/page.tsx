"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { inputClass, PhoneField, PasswordField } from "@/components/AuthFields";
import { authError, normalizePhone } from "@/lib/api/auth";

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ phone: "", password: "", first_name: "", last_name: "" });
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || loading) return;
    setErr(null);
    const phone = normalizePhone(form.phone);
    if (!/^09[0-9]{9}$/.test(phone)) { setErr("شماره موبایل باید با 09 شروع شود و ۱۱ رقم باشد."); return; }
    if (form.password.length < 8) { setErr("گذرواژه باید حداقل ۸ نویسه باشد."); return; }
    if (form.password !== confirm) { setErr("تکرار گذرواژه با گذرواژه یکسان نیست."); return; }
    setBusy(true);
    try {
      await register({ ...form, phone });
      router.replace("/account");
    } catch (error) {
      setErr(authError(error, "خطا در ثبت‌نام؛ اتصال اینترنت را بررسی کنید."));
    } finally { setBusy(false); }
  }

  if (loading) {
    return <main className="mx-auto max-w-md px-6 py-16 text-ink-soft" role="status">در حال بررسی نشست کاربر…</main>;
  }

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-extrabold">ساخت حساب کتابکده</h1>
      <p className="mt-2 text-sm text-ink-soft">به جمع خوانندگان کتابکده بپیوندید.</p>
      <form onSubmit={submit} noValidate aria-busy={busy} className="mt-6 space-y-4 rounded-2xl border border-saffron/20 bg-parchment p-6 shadow-sm">
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="text-sm font-bold text-ink-soft">نام</span>
            <input autoComplete="given-name" maxLength={150} value={form.first_name} onChange={(e) => setForm((v) => ({ ...v, first_name: e.target.value }))} className={inputClass} />
          </label>
          <label className="block"><span className="text-sm font-bold text-ink-soft">نام خانوادگی</span>
            <input autoComplete="family-name" maxLength={150} value={form.last_name} onChange={(e) => setForm((v) => ({ ...v, last_name: e.target.value }))} className={inputClass} />
          </label>
        </div>
        <PhoneField value={form.phone} onChange={(phone) => setForm((v) => ({ ...v, phone }))} />
        <PasswordField newPassword value={form.password} onChange={(password) => setForm((v) => ({ ...v, password }))} />
        <p className="text-xs text-ink-soft">حداقل ۸ نویسه، غیرقابل حدس و غیرمشابه با شماره موبایل.</p>
        <PasswordField newPassword name="password_confirmation" label="تکرار گذرواژه" value={confirm} onChange={setConfirm} />
        {err && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{err}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-saffron px-6 py-3 font-extrabold text-on-accent hover:bg-saffron-deep disabled:opacity-60">
          {busy ? "در حال ثبت‌نام…" : "ثبت‌نام"}
        </button>
        <p className="text-sm text-ink-soft">حساب دارید؟ <Link href="/login" className="font-bold text-turquoise underline">ورود</Link></p>
      </form>
    </main>
  );
}
