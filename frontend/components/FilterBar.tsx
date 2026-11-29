type Props = {
  action: string;
  values: Record<string, string | undefined>;
  showQuery?: boolean;
};

export default function FilterBar({ action, values, showQuery }: Props) {
  return (
    <form action={action} method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-saffron/20 bg-parchment p-4 shadow-sm">
      {showQuery && (
        <label className="min-w-[200px] flex-1">
          <span className="text-sm font-bold text-ink-soft">Ø¬Ø³ØªØ¬Ùˆ</span>
          <input name="q" defaultValue={values.q} placeholder="Ø¹Ù†ÙˆØ§Ù† ÛŒØ§ Ù†ÙˆÛŒØ³Ù†Ø¯Ù‡â€¦" className="mt-1 w-full rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none" />
        </label>
      )}
      <label>
        <span className="text-sm font-bold text-ink-soft">Ù‚Ø§Ù„Ø¨</span>
        <select name="format" defaultValue={values.format ?? ""} className="mt-1 block rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none">
          <option value="">Ù‡Ù…Ù‡</option>
          <option value="print">Ú†Ø§Ù¾ÛŒ</option>
          <option value="ebook">Ø§Ù„Ú©ØªØ±ÙˆÙ†ÛŒÚ©ÛŒ</option>
        </select>
      </label>
      <label>
        <span className="text-sm font-bold text-ink-soft">Ù…Ø±ØªØ¨â€ŒØ³Ø§Ø²ÛŒ</span>
        <select name="ordering" defaultValue={values.ordering ?? "-created_at"} className="mt-1 block rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none">
          <option value="-created_at">Ø¬Ø¯ÛŒØ¯ØªØ±ÛŒÙ†</option>
          <option value="price">Ø§Ø±Ø²Ø§Ù†â€ŒØªØ±ÛŒÙ†</option>
          <option value="-price">Ú¯Ø±Ø§Ù†â€ŒØªØ±ÛŒÙ†</option>
          <option value="-published_year">Ø³Ø§Ù„ Ø§Ù†ØªØ´Ø§Ø±</option>
        </select>
      </label>
      <label>
        <span className="text-sm font-bold text-ink-soft">Ø­Ø¯Ø§Ù‚Ù„ Ù‚ÛŒÙ…Øª</span>
        <input name="min_price" type="number" min={0} defaultValue={values.min_price} className="mt-1 block w-28 rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none" />
      </label>
      <label>
        <span className="text-sm font-bold text-ink-soft">Ø­Ø¯Ø§Ú©Ø«Ø± Ù‚ÛŒÙ…Øª</span>
        <input name="max_price" type="number" min={0} defaultValue={values.max_price} className="mt-1 block w-28 rounded-lg border border-saffron/25 bg-paper px-3 py-2 focus:border-saffron focus:outline-none" />
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm font-bold text-ink-soft">
        <input type="checkbox" name="in_stock" value="true" defaultChecked={values.in_stock === "true"} className="h-4 w-4 accent-saffron" />
        ÙÙ‚Ø· Ù…ÙˆØ¬ÙˆØ¯
      </label>
      <button type="submit" className="rounded-lg bg-saffron px-5 py-2 font-extrabold text-white hover:bg-saffron-deep">Ø§Ø¹Ù…Ø§Ù„</button>
      <a href={action} className="rounded-lg px-3 py-2 text-sm font-bold text-lacquer underline hover:text-danger">Ù¾Ø§Ú©â€ŒÚ©Ø±Ø¯Ù†</a>
    </form>
  );
}