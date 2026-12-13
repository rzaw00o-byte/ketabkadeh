"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { BookListItem, Paginated } from "@/lib/api/types";
import { SearchCache } from "@/lib/search-cache";
import { useAuth } from "@/components/AuthProvider";

type Hit = Pick<BookListItem, "slug" | "title" | "authors">;
type Result = { query: string; hits: Hit[]; error: boolean };

export default function SearchBox({ onNavigate }: { onNavigate?: () => void } = {}) {
  const router = useRouter();
  const { loading: authLoading } = useAuth();
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [result, setResult] = useState<Result | null>(null);
  const [composing, setComposing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [cache] = useState(() => new SearchCache<Hit[]>());

  const query = q.trim();
  const hits = result?.query === query ? result.hits : [];
  const loading = query.length >= 2 && result?.query !== query;
  const hasError = result?.query === query && result.error;
  const show = !authLoading && open && !composing && query.length >= 2;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  useEffect(() => {
    if (!show) return;
    const cached = cache.get(query);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (cached !== undefined) {
        setResult({ query, hits: cached, error: false });
        setActive(-1);
        return;
      }
      try {
        const params = new URLSearchParams({ q: query, page_size: "6" });
        const res = await fetch(`/api/v1/books/?${params}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as Paginated<Hit>;
        if (!controller.signal.aborted) {
          const nextHits = Array.isArray(data.results) ? data.results.slice(0, 6) : [];
          cache.set(query, nextHits);
          setResult({ query, hits: nextHits, error: false });
          setActive(-1);
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ query, hits: [], error: true });
          setActive(-1);
        }
      }
    }, cached !== undefined ? 0 : 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, show, composing, attempt, cache]);

  useEffect(() => {
    function outside(event: Event) {
      if (event.target instanceof Node && !boxRef.current?.contains(event.target)) {
        setOpen(false);
        setActive(-1);
      }
    }
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
    };
  }, []);

  useEffect(() => {
    if (show && active >= 0) {
      document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [show, active, listId]);

  function selectBook(book: Hit) {
    close();
    onNavigate?.();
    router.push(`/book/${encodeURIComponent(book.slug)}`);
  }

  function showAll() {
    if (!query || composing) return;
    close();
    onNavigate?.();
    router.push(`/search?${new URLSearchParams({ q: query })}`);
  }

  return (
    <div
      ref={boxRef}
      className="relative min-w-0 max-w-md flex-1"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open && !composing && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          inputRef.current?.focus();
          close();
        }
      }}
    >
      <input
        ref={inputRef}
        name="q"
        type="text"
        value={q}
        autoComplete="off"
        disabled={authLoading}
        maxLength={150}
        placeholder="جستجوی کتاب، نویسنده، ناشر…"
        role="combobox"
        aria-label="جستجوی کتاب، نویسنده و ناشر"
        aria-autocomplete="list"
        aria-expanded={show && hits.length > 0}
        aria-controls={show && hits.length > 0 ? listId : undefined}
        aria-activedescendant={show && active >= 0 && hits[active] ? `${listId}-${active}` : undefined}
        onChange={(event) => {
          const value = event.target.value;
          if (value.trim() !== query) setResult(null);
          setQ(value);
          setActive(-1);
          setOpen(true);
        }}
        onCompositionStart={() => {
          setComposing(true);
          setActive(-1);
        }}
        onCompositionEnd={(event) => {
          setQ(event.currentTarget.value);
          setResult(null);
          setComposing(false);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={(event) => {
          if (composing || event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            if (!hits.length) return;
            event.preventDefault();
            setOpen(true);
            const down = event.key === "ArrowDown";
            setActive((previous) => {
              if (!show || previous < 0) return down ? 0 : hits.length - 1;
              return (previous + (down ? 1 : -1) + hits.length) % hits.length;
            });
          } else if (event.key === "Enter") {
            event.preventDefault();
            if (show && active >= 0 && hits[active]) selectBook(hits[active]);
            else showAll();
          }
        }}
        className="w-full rounded-xl border border-saffron/25 bg-paper py-3 ps-4 pe-20 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20 disabled:opacity-60"
      />
      {q && (
        <button
          type="button"
          aria-label="پاک کردن جستجو"
          onClick={() => {
            setQ("");
            setResult(null);
            inputRef.current?.focus();
            close();
          }}
          className="absolute end-12 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-ink-soft hover:bg-saffron/10"
        >×</button>
      )}
      <button type="button" onClick={showAll} aria-label="جستجو" disabled={authLoading || !query || composing} className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg bg-saffron/10 p-2 text-saffron-deep hover:bg-saffron/20 disabled:opacity-40">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
      </button>

      {show && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-saffron/25 bg-parchment shadow-xl">
          {loading && <p role="status" className="p-4 text-center text-sm text-ink-soft">در حال جستجو…</p>}
          {hasError && (
            <div className="p-4 text-center text-sm text-lacquer">
              <p role="status">خطا در دریافت نتایج جستجو.</p>
              <button type="button" className="mt-2 font-bold underline" onClick={() => {
                inputRef.current?.focus();
                setResult(null);
                setAttempt((previous) => previous + 1);
              }}>تلاش مجدد</button>
            </div>
          )}
          {!loading && !hasError && !hits.length && <p role="status" className="p-4 text-center text-sm text-ink-soft">کتابی پیدا نشد.</p>}
          {hits.length > 0 && (
            <ul id={listId} role="listbox" aria-label="کتاب‌های پیشنهادی" className="max-h-80 overflow-y-auto">
              {hits.map((book, index) => (
                <li
                  key={book.slug}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={active === index}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectBook(book)}
                  className={`cursor-pointer border-b border-saffron/10 px-4 py-3 ${active === index ? "bg-saffron/20 text-saffron-deep" : "text-ink hover:bg-saffron/10"}`}
                >
                  <p className="truncate text-sm font-bold">{book.title}</p>
                  <p className="mt-1 truncate text-xs text-ink-soft">{book.authors.filter((author) => author.role === "author").map((author) => author.name).join("، ")}</p>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={showAll} className="block w-full border-t border-saffron/15 bg-turquoise/5 px-4 py-3 text-center text-xs font-bold text-turquoise hover:bg-turquoise/10 focus-visible:outline-2 focus-visible:outline-turquoise">
            مشاهده همه نتایج برای «{query}»
          </button>
        </div>
      )}
    </div>
  );
}
