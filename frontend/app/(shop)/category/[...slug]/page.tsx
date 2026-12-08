
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import FilterBar from "@/components/FilterBar";
import BookResults from "@/components/BookResults";

import {
  flattenParams,
  getCategory,
  getBooksFiltered,
  type SearchParams,
} from "@/lib/api/books";

import {
  breadcrumbSchema,
  jsonLd,
  listingMetadata,
} from "@/lib/seo/metadata";

type Props = {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<SearchParams>;
};

function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { slug } = await params;

  const decodedSlugs = slug.map(decodeSlug);
  const lastSlug = decodedSlugs[decodedSlugs.length - 1];

  const cat = await getCategory(lastSlug);
  const requestedPath = `/category/${decodedSlugs.join("/")}`;

  if (!cat || cat.path !== requestedPath) {
    return {
      title: "دسته پیدا نشد",
      robots: { index: false },
    };
  }

  return listingMetadata({
    title: cat.name,

    description:
      `خرید و بررسی کتاب‌های دسته ${cat.breadcrumb
        .map((c) => c.name)
        .join("، ")}؛ نسخه چاپی و الکترونیکی در کتابکده.`,

    path: cat.path,

    values: flattenParams(await searchParams),
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const values = flattenParams(sp);

  const decodedSlugs = slug.map(decodeSlug);
  const lastSlug = decodedSlugs[decodedSlugs.length - 1];

  const cat = await getCategory(lastSlug);

  if (!cat) {
    notFound();
  }

  const requestedPath = `/category/${decodedSlugs.join("/")}`;

  if (cat.path !== requestedPath) {
    notFound();
  }

  const data = await getBooksFiltered({
    ...sp,
    category: cat.slug,
  });

  const breadcrumbLd = breadcrumbSchema(
    cat.breadcrumb.map((c, i) => ({
      name: c.name,

      path: `/category/${cat.breadcrumb
        .slice(0, i + 1)
        .map((part) => part.slug)
        .join("/")}`,
    }))
  );

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(breadcrumbLd),
        }}
      />

      <nav
        aria-label="مسیر صفحه"
        className="text-sm text-ink-soft"
      >
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link
              href="/"
              className="underline hover:text-saffron-deep"
            >
              خانه
            </Link>
          </li>

          {cat.breadcrumb.map((c, i) => (
            <li key={c.slug} className="flex gap-2">
              <span aria-hidden="true">/</span>

              {i === cat.breadcrumb.length - 1 ? (
                <span
                  aria-current="page"
                  className="font-bold text-ink"
                >
                  {c.name}
                </span>
              ) : (
                <Link
                  href={`/category/${cat.breadcrumb
                    .slice(0, i + 1)
                    .map((x) => x.slug)
                    .join("/")}`}
                  className="underline hover:text-saffron-deep"
                >
                  {c.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <h1 className="mt-4 text-3xl font-extrabold">
        {cat.name}
      </h1>

      {cat.children.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {cat.children.map((c) => (
            <Link
              key={c.slug}
              href={`${cat.path}/${c.slug}`}
              className="rounded-full bg-turquoise/10 px-3 py-1 text-sm font-bold text-turquoise hover:bg-turquoise/20"
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6">
        <FilterBar
          action={cat.path}
          values={values}
        />
      </div>

      <BookResults
        data={data}
        basePath={cat.path}
        query={values}
      />
    </main>
  );
}
