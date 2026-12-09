
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import FilterBar from "@/components/FilterBar";
import BookResults from "@/components/BookResults";

import {
  flattenParams,
  getPublisher,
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
  const publisher = await getPublisher(decodeSlug(slug));

  if (!publisher) {
    return {
      title: "ناشر پیدا نشد",
      robots: { index: false },
    };
  }

  return listingMetadata({
    title: `کتاب‌های ${publisher.name}`,
    description:
      `معرفی ${publisher.name} و مشاهده کتاب‌های چاپی و الکترونیکی منتشرشده توسط این ناشر در کتاب‌کده.`,
    path: `/publisher/${publisher.slug}`,
    values: flattenParams(await searchParams),
    image: null,
    indexable: true,
  });
}

export default async function PublisherPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const values = flattenParams(sp);

  const publisher = await getPublisher(decodeSlug(slug));

  if (!publisher) {
    notFound();
  }

  const publisherPath = `/publisher/${publisher.slug}`;

  const data = await getBooksFiltered({
    ...sp,
    publisher: publisher.slug,
  });

  const publisherLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: publisher.name,
    url: absoluteUrl(publisherPath),
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(publisherLd),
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

          <li aria-hidden="true">/</li>

          <li aria-current="page" className="font-bold text-ink">
            {publisher.name}
          </li>
        </ol>
      </nav>

      <header className="mt-4">
        <p className="text-sm font-bold text-saffron-deep">
          ناشر
        </p>

        <h1 className="mt-2 text-3xl font-extrabold">
          {publisher.name}
        </h1>

        <p className="mt-3 max-w-3xl leading-8 text-ink-soft">
          کتاب‌های چاپی و الکترونیکی منتشرشده توسط
          {" "}
          {publisher.name}
          {" "}
          را در کتاب‌کده مشاهده و بررسی کنید.
        </p>
      </header>

      <div className="mt-6">
        <FilterBar
          action={publisherPath}
          values={values}
        />
      </div>

      <BookResults
        data={data}
        basePath={publisherPath}
        query={values}
      />
    </main>
  );
}
