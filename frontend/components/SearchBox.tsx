"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Hit = { slug: string; title: string };

export default function SearchBox() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/v1/books/?search=${encodeURIComponent(q.trim())}&page_size=6`);
      if (res.ok) {
        const data = await res.json();
        setHits(data.results ?? []);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function go(slug?: string) {
    setOpen(false);
    if (slug) router.push(`/book/${slug}`);
    else if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <div ref={boxRef} className="relative min-w-0 max-w-md flex-1">
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, hits.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, -1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            go(active >= 0 ? hits[active]?.slug : undefined);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        placeholder="جستجوی زندهٔ کتاب…"
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls="search-listbox"
        aria-autocomplete="list"
        aria-label="جستجوی کتاب"
        className="w-full rounded-xl border border-saffron/25 bg-paper px-4 py-2 text-sm focus:border-saffron focus:outline-none"
      />
      {open && hits.length > 0 && (
        <ul
          id="search-listbox"
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-saffron/25 bg-parchment shadow-xl"
        >
          {hits.map((h, i) => (
            <li key={h.slug} role="option" aria-selected={i === active}>
              <Link
                href={`/book/${h.slug}`}
                onClick={() => setOpen(false)}
                className={`block px-4 py-2 text-sm font-bold ${
                  i === active ? "bg-saffron/15 text-saffron-deep" : "text-ink hover:bg-saffron/10"
                }`}
              >
                {h.title}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => go()}
              className="block w-full px-4 py-2 text-start text-xs font-bold text-turquoise hover:bg-turquoise/10"
            >
              همهٔ نتایج برای «{q}»
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}