
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import FilterBar from "@/components/FilterBar";
import BookResults from "@/components/BookResults";

import {
  flattenParams,
  getAuthor,
  getBooksFiltered,
  type SearchParams,
} from "@/lib/api/books";

import {
  absoluteUrl,
  jsonLd,
  listingMetadata,
} from "@/lib/seo/metadata";

type Props = {
  params: Promise<{ slug: string }>;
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
  const author = await getAuthor(decodeSlug(slug));

  if (!author) {
    return {
      title: "نویسنده پیدا نشد",
      robots: { index: false },
    };
  }

  return listingMetadata({
    title: author.seo.title || author.name,
    description:
      author.seo.description ||
      `معرفی ${author.name} و کتاب‌های او در کتابکده.`,
    path: author.seo.canonical_path,
    values: flattenParams(await searchParams),
    image: author.photo,
    indexable: author.seo.is_indexable,
  });
}

export default async function AuthorPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const values = flattenParams(sp);

  const decodedSlug = decodeSlug(slug);
  const author = await getAuthor(decodedSlug);

  if (!author) {
    notFound();
  }

  const authorPath = `/author/${author.slug}`;

  const data = await getBooksFiltered({
    ...sp,
    author: author.slug,
  });

  const personLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    description: author.bio,
    url: absoluteUrl(author.seo.canonical_path),
    ...(author.photo ? { image: author.photo } : {}),
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(personLd),
        }}
      />

      <nav
        aria-label="مسیر صفحه"
        className="text-sm text-ink-soft"
      >
        <ol className="flex gap-2">
          <li>
            <Link
              href="/"
              className="underline hover:text-saffron-deep"
            >
              خانه
            </Link>
          </li>

          <li aria-hidden="true">/</li>

          <li
            aria-current="page"
            className="font-bold text-ink"
          >
            {author.name}
          </li>
        </ol>
      </nav>

      <h1 className="mt-4 text-3xl font-extrabold">
        {author.name}
      </h1>

      {author.bio && (
        <p className="mt-3 max-w-3xl leading-8 text-ink-soft">
          {author.bio}
        </p>
      )}

      <div className="mt-6">
        <FilterBar
          action={authorPath}
          values={values}
        />
      </div>

      <BookResults
        data={data}
        basePath={authorPath}
        query={values}
      />
    </main>
  );
}
