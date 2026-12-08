"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch, ApiError } from "@/lib/api/client";

type Review = {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
  user_name: string;
};

function reviewError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "نشست شما منقضی شده است. لطفاً دوباره وارد حساب شوید. (401)";
    }
    if (error.status === 403) {
      return "درخواست اجازه ثبت نظر ندارد. صفحه را تازه‌سازی کنید و دوباره تلاش کنید. (403)";
    }
    if (error.status === 404) {
      return "کتاب موردنظر پیدا نشد. (404)";
    }
    const fields = Object.values(error.fields ?? {}).flat().join("، ");
    return `${fields || error.message} (${error.status})`;
  }
  return "ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.";
}

// با تغییر کتاب، فرم و فهرست نظرات کتاب قبلی بازنشانی می‌شوند.
export default function Reviews({ slug }: { slug: string }) {
  return <BookReviews key={slug} slug={slug} />;
}

function BookReviews({ slug }: { slug: string }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const path = `/reviews/${encodeURIComponent(slug)}/`;

  useEffect(() => {
    const controller = new AbortController();

    apiFetch<Review[]>(path, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data)) {
          throw new Error("Invalid reviews response");
        }
        setItems(data);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(reviewError(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [path, reload]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || busy || loading) return;
    setErr(null);
    setSuccess(null);
    setBusy(true);
    try {
      // apiFetch توکن CSRF و کوکی ورود را ارسال می‌کند و در صورت 401 نشست را تازه می‌کند.
      const saved = await apiFetch<Review>(path, {
        method: "POST",
        body: { rating, comment: comment.trim() },
        cache: "no-store",
      });
      // API برای هر کاربر و کتاب یک نظر نگه می‌دارد (ثبت یا ویرایش).
      setItems((previous) => {
        const existing = previous.some((item) => item.id === saved.id);
        return existing
          ? previous.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...previous];
      });
      setComment("");
      setSuccess("نظر و امتیاز شما با موفقیت ذخیره شد.");
      // دریافت مجدد فهرست از سرور، مستقل از موفقیت ثبت نظر.
      setLoading(true);
      setReload((value) => value + 1);
    } catch (error) {
      setErr(reviewError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-10" aria-label="نظرات کتاب">
      <h2 className="text-xl font-extrabold">نظرات ({items.length})</h2>
      {user ? (
        <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl border border-saffron/20 bg-parchment p-4">
          <p className="text-sm font-bold text-ink">امتیاز شما به کتاب</p>
          <div className="flex items-center gap-1" role="group" aria-label="انتخاب امتیاز">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={rating === n}
                onClick={() => setRating(n)}
                disabled={busy}
                className={`rounded px-1 text-2xl focus-visible:outline-2 focus-visible:outline-saffron ${n <= rating ? "text-saffron" : "text-ink-soft/30"}`}
                aria-label={`${n} ستاره از ۵`}
              >
                ★
              </button>
            ))}
            <span className="ms-2 text-sm text-ink-soft">{rating} از ۵</span>
          </div>
          <label className="block text-sm font-bold text-ink">
            نظر شما
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              disabled={busy}
              rows={3}
              placeholder="تجربه مطالعه این کتاب را بنویسید…"
              className="mt-2 w-full rounded-lg border border-saffron/25 bg-paper px-3 py-2 font-normal focus:border-saffron focus:outline-none"
            />
          </label>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
          {success && <p role="status" className="text-sm font-bold text-turquoise">{success}</p>}
          <button
            type="submit"
            disabled={busy || loading}
            className="rounded-xl bg-saffron px-5 py-2 font-extrabold text-white hover:bg-saffron-deep disabled:opacity-60"
          >
            {busy ? "در حال ثبت…" : "ثبت نظر"}
          </button>
          <p className="text-xs text-ink-soft">برای هر کتاب یک نظر ثبت می‌شود. ثبت مجدد، نظر قبلی شما را به‌روزرسانی می‌کند.</p>
        </form>
      ) : !authLoading ? (
        <p className="mt-4 rounded-xl border border-saffron/20 bg-parchment p-4 text-sm">
          برای ثبت نظر، <Link href="/login" className="font-bold text-turquoise underline">وارد حساب کاربری</Link> شوید.
        </p>
      ) : null}

      {loading && <p role="status" className="mt-4 text-sm text-ink-soft">در حال دریافت نظرات…</p>}
      {loadError && (
        <div className="mt-4 space-y-2">
          <p role="alert" className="text-sm text-danger">{loadError}</p>
          <button
            type="button"
            disabled={busy || loading}
            onClick={() => {
              setLoadError(null);
              setLoading(true);
              setReload((value) => value + 1);
            }}
            className="rounded-lg border border-saffron/25 px-3 py-2 text-sm font-bold text-ink disabled:opacity-60"
          >
            تلاش مجدد برای دریافت نظرات
          </button>
        </div>
      )}
      <ul className="mt-4 space-y-3">
        {items.map((review) => (
          <li key={review.id} className="rounded-xl border border-saffron/15 bg-parchment p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold">{review.user_name}</span>
              <span className="text-saffron" aria-label={`${review.rating} از ۵`}>
                {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
              </span>
            </div>
            {review.comment && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-ink-soft">{review.comment}</p>}
          </li>
        ))}
        {!loading && !loadError && items.length === 0 && (
          <li className="text-sm text-ink-soft">هنوز نظری ثبت نشده.</li>
        )}
      </ul>
    </section>
  );
}
