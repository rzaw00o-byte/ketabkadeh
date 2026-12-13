"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BookCard from "./BookCard";
import type { BookListItem, Paginated } from "@/lib/api/types";

const PAGE_SIZE = 12;
const fa = new Intl.NumberFormat("fa-IR");
type Format = "all" | "print" | "ebook";
type Sort = "relevance" | "-created_at" | "price" | "-price" | "-published_year";
type Filters = {
  q: string;
  format: Format;
  ordering: Sort;
  inStock: boolean;
  minPrice: string;
  maxPrice: string;
};
type Data = Paginated<BookListItem>;
type Result = { key: string; data: Data | null; error: boolean };

// از اجرای هم‌زمان نسخه قدیمی صفحه و نسخه جدید کامپوننت محافظت می‌کند.
// اگر initialData موجود نباشد، صفحه اول مستقیماً از API دریافت می‌شود.
type Props = { initialData?: Data; books?: BookListItem[] };

function isCatalogData(value: unknown): value is Data {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Partial<Data>;
  return typeof data.count === "number" && Number.isSafeInteger(data.count)
    && data.count >= 0 && Array.isArray(data.results)
    && (data.next === null || typeof data.next === "string")
    && (data.previous === null || typeof data.previous === "string");
}

const DEFAULTS: Filters = {
  q: "", format: "all", ordering: "relevance",
  inStock: false, minPrice: "", maxPrice: "",
};

const FORMAT_OPTIONS: { value: Format; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "print", label: "چاپی" },
  { value: "ebook", label: "الکترونیکی" },
];

function makeParams(filters: Filters, page: number) {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.format !== "all") params.set("format", filters.format);
  if (filters.ordering !== "relevance") params.set("ordering", filters.ordering);
  if (filters.inStock) params.set("in_stock", "true");
  if (filters.minPrice !== "") params.set("min_price", filters.minPrice);
  if (filters.maxPrice !== "") params.set("max_price", filters.maxPrice);
  params.set("page_size", String(PAGE_SIZE));
  params.set("page", String(page));
  return params;
}

function validPrice(value: string) {
  return value === "" || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)));
}

export default function CatalogExplorer({ initialData }: Props) {
  const [filters, setFilters] = useState<Filters>(DEFAULTS);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  const query = makeParams(filters, page).toString();
  const defaultQuery = makeParams(DEFAULTS, 1).toString();
  const initial = isCatalogData(initialData) ? initialData : null;
  const isDefault = initial !== null && query === defaultQuery && retry === 0;
  const requestKey = `${query}:${retry}`;
  const invalidPrices = !validPrice(filters.minPrice) || !validPrice(filters.maxPrice)
    || (filters.minPrice !== "" && filters.maxPrice !== "" && Number(filters.minPrice) > Number(filters.maxPrice));
  const matchingResult = result?.key === requestKey ? result : null;
  const data = isDefault ? initial : matchingResult?.data ?? null;
  const loading = !invalidPrices && !isDefault && matchingResult === null;
  const failed = !isDefault && matchingResult?.error === true;
  const dirty = makeParams(filters, 1).toString() !== defaultQuery || page !== 1;

  useEffect(() => {
    if (invalidPrices || isDefault) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/v1/books/?${query}`, {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
        const json: unknown = await response.json();
        if (!isCatalogData(json)) throw new Error("Invalid catalog response");
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, data: json, error: false });
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Catalog error:", error);
        setResult({ key: requestKey, data: null, error: true });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, requestKey, invalidPrices, isDefault]);

  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((old) => ({ ...old, [key]: value }));
    setPage(1);
    setRetry(0);
  }

  function reset() {
    setFilters(DEFAULTS);
    setPage(1);
    setRetry(0);
  }

  function movePage(nextPage: number) {
    if (nextPage < 1) return;
    setPage(nextPage);
    setRetry(0);
  }

  const fieldClass = "mt-1 w-full rounded-xl border border-saffron/25 bg-paper px-3 py-2 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/25";
  const pageButtonClass = "rounded-xl border border-saffron/30 px-4 py-2 text-sm font-bold text-saffron-deep hover:bg-saffron/10 disabled:cursor-not-allowed disabled:opacity-40";
  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));

  return (
    <section aria-labelledby="catalog-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="catalog-heading" className="text-2xl font-extrabold text-ink">کاوش کتاب‌ها</h2>
          <p className="mt-1 text-sm text-ink-soft">کتاب مورد علاقه‌تان را در تمام کاتالوگ پیدا کنید.</p>
        </div>
        <Link href="/search" className="text-sm font-bold text-turquoise underline">مشاهده کاتالوگ کامل</Link>
      </div>

      <div className="space-y-4 rounded-2xl border border-saffron/20 bg-parchment p-4 shadow-sm shadow-ink/5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="min-w-50 flex-1 text-sm font-bold text-ink-soft">
            جستجو
            <input type="search" value={filters.q} maxLength={150} onChange={(e) => update("q", e.target.value)} placeholder="عنوان، نویسنده، ناشر یا توضیحات…" className={fieldClass} />
          </label>
          <div className="space-y-1">
            <span className="text-sm font-bold text-ink-soft">نوع کتاب</span>
            <div role="group" aria-label="نوع کتاب" className="flex gap-1">
              {FORMAT_OPTIONS.map((option) => (
                <button key={option.value} type="button" aria-pressed={filters.format === option.value} onClick={() => update("format", option.value)} className={`rounded-xl px-3 py-2 text-sm font-bold transition-colors ${filters.format === option.value ? "bg-linear-to-l from-saffron to-lacquer text-on-accent" : "bg-paper text-ink-soft hover:bg-saffron/15"}`}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <label className="text-sm font-bold text-ink-soft">
            مرتب‌سازی
            <select value={filters.ordering} onChange={(e) => update("ordering", e.target.value as Sort)} className={fieldClass}>
              <option value="relevance">مرتبط‌ترین</option>
              <option value="-created_at">جدیدترین</option>
              <option value="price">ارزان‌ترین</option>
              <option value="-price">گران‌ترین</option>
              <option value="-published_year">سال انتشار</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-end gap-3 border-t border-saffron/15 pt-4">
          <label className="w-36 text-sm font-bold text-ink-soft">
            حداقل قیمت (تومان)
            <input type="number" min="0" step="1" inputMode="numeric" value={filters.minPrice} onChange={(e) => update("minPrice", e.target.value)} className={fieldClass} />
          </label>
          <label className="w-36 text-sm font-bold text-ink-soft">
            حداکثر قیمت (تومان)
            <input type="number" min="0" step="1" inputMode="numeric" value={filters.maxPrice} onChange={(e) => update("maxPrice", e.target.value)} className={fieldClass} />
          </label>
          <label className="flex items-center gap-2 py-2 text-sm font-bold text-ink-soft">
            <input type="checkbox" checked={filters.inStock} onChange={(e) => update("inStock", e.target.checked)} className="h-4 w-4 accent-saffron" />
            فقط کتاب‌های موجود
          </label>
          {dirty && <button type="button" onClick={reset} className="rounded-xl px-3 py-2 text-sm font-bold text-lacquer underline">پاک‌کردن فیلترها</button>}
        </div>
      </div>

      {invalidPrices ? (
        <p role="alert" className="mt-4 rounded-xl border border-danger/25 bg-parchment p-4 text-sm text-danger">قیمت‌ها باید عدد صحیح نامنفی باشند و حداقل قیمت نباید بیشتر از حداکثر باشد.</p>
      ) : failed ? (
        <div role="alert" className="mt-4 rounded-xl border border-danger/25 bg-parchment p-6 text-center">
          <p className="text-sm font-bold text-danger">دریافت کتاب‌ها با مشکل مواجه شد.</p>
          <button type="button" onClick={() => setRetry((old) => old + 1)} className="mt-3 rounded-xl bg-saffron px-4 py-2 text-sm font-bold text-on-accent">تلاش دوباره</button>
        </div>
      ) : loading ? (
        <div role="status" aria-live="polite" className="mt-4">
          <p className="text-sm text-ink-soft">در حال دریافت کتاب‌ها…</p>
          <div aria-hidden="true" className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: PAGE_SIZE }, (_, index) => <div key={index} className="animate-pulse rounded-xl border border-saffron/15 bg-parchment p-3"><div className="aspect-2/3 rounded-lg bg-saffron/10" /><div className="mt-4 h-4 rounded bg-saffron/10" /><div className="mt-2 h-3 w-2/3 rounded bg-saffron/10" /></div>)}
          </div>
        </div>
      ) : data ? (
        <div>
          <p aria-live="polite" className="mt-4 text-sm font-bold text-ink-soft">{fa.format(data.count)} کتاب یافت شد</p>
          {data.results.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-saffron/30 bg-parchment p-12 text-center text-ink-soft">
              <p>کتابی با این مشخصات پیدا نشد.</p>
              <button type="button" onClick={reset} className="mt-3 font-bold text-saffron-deep underline">پاک‌کردن فیلترها</button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {data.results.map((book, index) => <BookCard key={book.id} book={book} index={index} />)}
            </div>
          )}
          {(data.next || data.previous || page > 1) && (
            <nav aria-label="صفحه‌بندی کاتالوگ" className="mt-6 flex items-center justify-center gap-3">
              <button type="button" className={pageButtonClass} disabled={!data.previous} onClick={() => movePage(page - 1)}>قبلی</button>
              <span className="text-sm text-ink-soft">صفحه {fa.format(page)} از {fa.format(totalPages)}</span>
              <button type="button" className={pageButtonClass} disabled={!data.next} onClick={() => movePage(page + 1)}>بعدی</button>
            </nav>
          )}
          {dirty && <div className="mt-4 text-center"><Link href={`/search?${query}`} className="text-sm font-bold text-turquoise underline">باز کردن همین نتایج در صفحه جستجو</Link></div>}
        </div>
      ) : null}
    </section>
  );
}
