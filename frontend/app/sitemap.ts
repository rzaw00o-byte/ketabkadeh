
import type { MetadataRoute } from "next";
import { apiFetch } from "@/lib/api/client";
import { absoluteUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

type SitemapItem = {
  path: string;
  lastmod: string | null;
  kind: "book" | "author" | "category" | "publisher";
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // در خطای API، sitemap ناقص با وضعیت ۲۰۰ تولید نمی‌کنیم.
  const items = await apiFetch<SitemapItem[]>("/seo/sitemap/", {
    cache: "no-store",
  });

  return [
    { url: absoluteUrl("/") },
    ...items
      .filter((item) =>
        /^\/(book|author|category|publisher)\//.test(item.path),
      )
      .map((item) => ({
        url: absoluteUrl(item.path),
        ...(item.lastmod ? { lastModified: item.lastmod } : {}),
      })),
  ];
}
