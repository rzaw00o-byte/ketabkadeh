"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { BookListItem, Paginated } from "@/lib/api/types";
import { formatToman } from "@/lib/format";

export default function SearchBox() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<BookListItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setItems([]);
      setOpen(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      try {
        const res = await fetch(`/api/v1/books/?q=${encodeURIComponent(term)}&page_size=6`, { signal: ac.signal });
        if (res.ok) {
          const data = (await res.json()) as Paginated<BookListItem>;
          setItems(data.results);
          setOpen(true);
          setActive(-1);
        }
      } catch {
        // درخواست لغو شد یا شبکه خطا داد؛ حالت فعلی حفظ می‌شود
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function go(slug: string) {
    setOpen(false);
    setQ("");
    router.push(`/book/${slug}`);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (active >= 0 && items[active]) go(items[active].slug);
      else if (q.trim()) {
        setOpen(false);
        router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      }
    }
  }

  return (
    <div ref={boxRef} className="relative min-w-50 max-w-md flex-1">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => { if (items.length) setOpen(true); }}
        placeholder="جستجوی زندهٔ کتاب…"
        role="combobox"
        aria-expanded={open}
        aria-controls="search-listbox"
        aria-autocomplete="list"
        aria-label="جستجوی کتاب"
        className="w-full rounded-xl border border-saffron/25 bg-paper px-4 py-2 text-sm text-ink placeholder:text-ink-soft/50 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/25"
      />
      {loading && (
        <span aria-hidden className="absolute left-3 top-2.5 h-4 w-4 animate-spin rounded-full border-2 border-saffron border-t-transparent" />
      )}
      {open && (
        <ul id="search-listbox" role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-saffron/20 bg-parchment shadow-xl">
          {items.length === 0 ? (
            <li className="px-4 py-3 text-sm text-ink-soft">نتیجه‌ای برای «{q}» نیست.</li>
          ) : (
            items.map((b, i) => (
              <li
                key={b.id}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => { e.preventDefault(); go(b.slug); }}
                className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm ${i === active ? "bg-saffron/15" : ""}`}
              >
                <span className="font-bold text-ink">{b.title}</span>
                <span className="text-xs text-ink-soft">{b.authors.map((a) => a.name).join("، ")}</span>
                <span className="whitespace-nowrap text-xs font-bold text-saffron-deep">{b.price_from === null ? "—" : formatToman(b.price_from)}</span>
              </li>
            ))
          )}
          <li className="border-t border-saffron/15">
            <Link href={`/search?q=${encodeURIComponent(q.trim())}`} onMouseDown={() => setOpen(false)} className="block px-4 py-2 text-sm font-bold text-turquoise hover:bg-turquoise/10">
              همه نتایج برای «{q}»
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}