"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ApiError } from "@/lib/api/client";

type Review = { id: number; rating: number; comment: string; created_at: string; user_name: string };

export default function Reviews({ slug }: { slug: string }) {
  const { user } = useAuth();
  const [items, setItems] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/reviews/${slug}/`);
    if (res.ok) setItems((await res.json()) as Review[]);
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/reviews/${slug}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      if (!res.ok) throw new ApiError(res.status, "review_failed", "ثبت نظر ناموفق بود.");
      setComment("");
      await load();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "خطا در ثبت نظر.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-extrabold">نظرات ({items.length})</h2>
      {user && (
        <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl border border-saffron/20 bg-parchment p-4">
          <div className="flex items-center gap-1" role="radiogroup" aria-label="امتیاز">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                onClick={() => setRating(n)}
                className={`text-2xl ${n <= rating ? "text-saffron" : "text-ink-soft/30"}`}
                aria-label={`${n} ستاره`}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="نظر شما…"
            className="w-full rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none"
          />
          {err && <p className="text-sm text-danger">{err}</p>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-saffron px-5 py-2 font-extrabold text-white hover:bg-saffron-deep disabled:opacity-60"
          >
            {busy ? "در حال ثبت…" : "ثبت نظر"}
          </button>
        </form>
      )}
      <ul className="mt-4 space-y-3">
        {items.map((r) => (
          <li key={r.id} className="rounded-xl border border-saffron/15 bg-parchment p-4">
            <div className="flex items-center justify-between">
              <span className="font-bold">{r.user_name}</span>
              <span className="text-saffron" aria-label={`${r.rating} از ۵`}>
                {"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)}
              </span>
            </div>
            {r.comment && <p className="mt-2 text-sm leading-7 text-ink-soft">{r.comment}</p>}
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-ink-soft">هنوز نظری ثبت نشده.</li>}
      </ul>
    </section>
  );
}