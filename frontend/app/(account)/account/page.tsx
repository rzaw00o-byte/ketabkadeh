"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { inputClass } from "@/components/AuthFields";
import { authError, type AuthUser } from "@/lib/api/auth";

function ProfileEditor({ user }: { user: AuthUser }) {
  const { updateProfile } = useAuth();
  const [first, setFirst] = useState(user.first_name);
  const [last, setLast] = useState(user.last_name);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await updateProfile({ first_name: first.trim(), last_name: last.trim() });
      setMessage({ ok: true, text: "اطلاعات حساب ذخیره شد." });
    } catch (error) {
      setMessage({ ok: false, text: authError(error, "ذخیره اطلاعات ناموفق بود.") });
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} aria-busy={busy} className="space-y-4 rounded-2xl border border-saffron/20 bg-parchment p-6 shadow-sm">
      <h2 className="text-lg font-extrabold">اطلاعات شخصی</h2>
      <div className="flex items-center justify-between gap-3 border-b border-saffron/15 pb-4">
        <span className="text-sm text-ink-soft">شماره موبایل (شناسه حساب)</span>
        <span dir="ltr" className="font-bold">{user.phone}</span>
      </div>
      <label className="block"><span className="text-sm font-bold text-ink-soft">نام</span>
        <input value={first} autoComplete="given-name" maxLength={150} onChange={(e) => { setFirst(e.target.value); setMessage(null); }} className={inputClass} />
      </label>
      <label className="block"><span className="text-sm font-bold text-ink-soft">نام خانوادگی</span>
        <input value={last} autoComplete="family-name" maxLength={150} onChange={(e) => { setLast(e.target.value); setMessage(null); }} className={inputClass} />
      </label>
      {message && <p role={message.ok ? "status" : "alert"} className={`rounded-lg p-3 text-sm ${message.ok ? "bg-turquoise/10 text-turquoise" : "bg-danger/10 text-danger"}`}>{message.text}</p>}
      <button disabled={busy} type="submit" className="rounded-xl bg-saffron px-6 py-3 font-bold text-on-accent hover:bg-saffron-deep disabled:opacity-60">{busy ? "در حال ذخیره…" : "ذخیره تغییرات"}</button>
    </form>
  );
}

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setErr(null);
    try { await logout(); router.replace("/"); }
    catch (error) { setErr(authError(error, "خروج انجام نشد. دوباره تلاش کنید.")); }
    finally { setBusy(false); }
  }

  if (loading || !user) return <main className="mx-auto max-w-md px-6 py-16 text-ink-soft">در حال بارگذاری حساب…</main>;

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-extrabold">حساب من</h1>
      <p className="mt-2 text-ink-soft">{user.first_name ? `${user.first_name}، به کتابکده خوش آمدید.` : "به کتابکده خوش آمدید."}</p>
      <div className="mt-6 grid gap-5 md:grid-cols-[1fr_2fr]">
        <nav aria-label="حساب کاربری" className="flex flex-col gap-3 rounded-2xl border border-saffron/20 bg-parchment p-4">
          <Link href="/account" aria-current="page" className="rounded-xl bg-saffron/10 px-4 py-3 font-bold text-saffron-deep">اطلاعات شخصی</Link>
          <Link href="/account/orders" className="rounded-xl border border-saffron/20 px-4 py-3 font-bold hover:bg-saffron/10">سفارش‌های من</Link>
          <Link href="/account/checkout" className="rounded-xl border border-saffron/20 px-4 py-3 font-bold hover:bg-saffron/10">سبد و تسویه حساب</Link>
          <button type="button" disabled={busy} onClick={signOut} className="rounded-xl border border-danger/30 px-4 py-3 font-bold text-danger hover:bg-danger/10 disabled:opacity-60">{busy ? "در حال خروج…" : "خروج از حساب"}</button>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        </nav>
        <ProfileEditor key={user.id} user={user} />
      </div>
    </main>
  );
}
