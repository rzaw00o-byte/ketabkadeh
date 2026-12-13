"use client";

import { useSyncExternalStore } from "react";
import { getTheme, parseTheme, setTheme, subscribeTheme, type ThemePreference } from "@/lib/theme";

const serverTheme = (): ThemePreference => "system";

export default function ThemeSwitch() {
  const preference = useSyncExternalStore(subscribeTheme, getTheme, serverTheme);
  return (
    <select
      aria-label="حالت نمایش فروشگاه"
      title="حالت نمایش فروشگاه"
      value={preference}
      onChange={(event) => setTheme(parseTheme(event.target.value))}
      className="max-w-24 shrink-0 rounded-lg border border-saffron/30 bg-parchment px-1.5 py-2 text-xs font-bold text-ink focus-visible:outline-2 focus-visible:outline-saffron"
    >
      <option value="system">سیستم</option>
      <option value="light">روشن</option>
      <option value="dark">تاریک</option>
    </select>
  );
}
