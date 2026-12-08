import type { Metadata } from "next";

export const SITE_NAME = "کتابکده";
export const SITE_URL = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost").origin;

export function absoluteUrl(path: string) {
  return new URL(path, SITE_URL).href;
}

// جلوگیری از خروج دادهٔ کاربر از تگ script در JSON-LD
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function listingMetadata({ title, description, path, values, image, indexable = true }: {
  title: string;
  description: string;
  path: string;
  values: Record<string, string | undefined>;
  image?: string | null;
  indexable?: boolean;
}): Metadata {
  // صفحه‌بندی بدون فیلتر، canonical مستقل دارد؛ فیلترها noindex می‌شوند.
  const filtered = ["q", "format", "min_price", "max_price", "in_stock", "ordering", "category", "author", "publisher", "page_size"].some(
    (key) => !!values[key] && !(key === "ordering" && values[key] === "-created_at"),
  );
  const page = Number(values.page ?? "1");
  const canonical = absoluteUrl(!filtered && Number.isSafeInteger(page) && page > 1 ? `${path}?page=${page}` : path);
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index: indexable && !filtered, follow: true },
    openGraph: {
      type: "website", title, description, url: canonical,
      siteName: SITE_NAME, locale: "fa_IR",
      ...(image ? { images: [{ url: absoluteUrl(image), alt: title }] } : {}),
    },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "خانه", path: "/" }, ...items].map((item, i) => ({
      "@type": "ListItem", position: i + 1, name: item.name, item: absoluteUrl(item.path),
    })),
  };
}
