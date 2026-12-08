"use client";

import { useState } from "react";

export const inputClass = "mt-1 w-full rounded-lg border border-saffron/25 bg-paper px-3 py-3 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20";

export function PhoneField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-ink-soft">شماره موبایل</span>
      <input type="tel" name="phone" autoComplete="username" inputMode="tel" dir="ltr"
        maxLength={32} placeholder="09123456789" required value={value}
        onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </label>
  );
}

export function PasswordField({ label = "گذرواژه", value, onChange, newPassword = false, name = "password" }: {
  label?: string; value: string; onChange: (value: string) => void; newPassword?: boolean; name?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label className="block">
        <span className="text-sm font-bold text-ink-soft">{label}</span>
        <input type={visible ? "text" : "password"} name={name} dir="ltr" required maxLength={128}
          autoComplete={newPassword ? "new-password" : "current-password"}
          value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      </label>
      <button type="button" aria-pressed={visible} onClick={() => setVisible((v) => !v)}
        className="mt-1 text-xs font-bold text-turquoise underline underline-offset-2">
        {visible ? "مخفی کردن گذرواژه" : "نمایش گذرواژه"}
      </button>
    </div>
  );
}
