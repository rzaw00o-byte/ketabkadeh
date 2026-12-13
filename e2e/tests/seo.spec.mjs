import { expect, test } from '@playwright/test';

const bookPath = '/book/e2e-book';

async function readHtml(page, request, path) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  const html = await response.text();
  // Parse the server response without executing scripts or relying on hydration.
  return page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    const attr = (selector, name) => doc.querySelector(selector)?.getAttribute(name) ?? null;
    return {
      lang: doc.documentElement.lang,
      dir: doc.documentElement.dir,
      title: doc.title,
      description: attr('meta[name="description"]', 'content'),
      canonical: attr('link[rel="canonical"]', 'href'),
      robots: attr('meta[name="robots"]', 'content'),
      ogTitle: attr('meta[property="og:title"]', 'content'),
      ogUrl: attr('meta[property="og:url"]', 'content'),
      jsonLd: Array.from(doc.querySelectorAll('script[type="application/ld+json"]'),
        (script) => JSON.parse(script.textContent)),
    };
  }, html);
}

test.beforeEach(async ({ request }) => {
  const fixture = await request.get('/api/v1/books/e2e-book/');
  expect(fixture.ok(), 'Run on the isolated E2E fixture server').toBeTruthy();
  expect((await fixture.json()).title).toBe('کتاب آزمایشی مرورگر');
});

test('Book SEO metadata and JSON-LD match catalogue data', async ({ page, request, baseURL }) => {
  const book = await (await request.get('/api/v1/books/e2e-book/')).json();
  const expectedUrl = new URL(bookPath, baseURL).href;
  const html = await readHtml(page, request, bookPath);
  expect(html.lang).toBe('fa');
  expect(html.dir).toBe('rtl');
  expect(html.title).toContain(book.seo.title);
  expect(html.description).toBeTruthy();
  expect(html.canonical).toBe(expectedUrl);
  expect(html.ogTitle).toBe(book.seo.title);
  expect(html.ogUrl).toBe(expectedUrl);
  expect(html.robots ?? '').not.toContain('noindex');

  const schema = html.jsonLd.find((node) => node['@type'] === 'Book');
  expect(schema).toBeDefined();
  expect(schema['@context']).toBe('https://schema.org');
  expect(schema.name).toBe(book.title);
  expect(schema.url).toBe(expectedUrl);
  expect(schema.offers).toHaveLength(book.editions.length);
  for (const edition of book.editions) {
    expect(schema.offers).toEqual(expect.arrayContaining([expect.objectContaining({
      '@type': 'Offer',
      price: edition.price * 10,
      priceCurrency: 'IRR',
      availability: `https://schema.org/${edition.in_stock ? 'InStock' : 'OutOfStock'}`,
      url: expectedUrl,
    })]));
  }
  if (book.rating.count > 0) {
    expect(schema.aggregateRating.ratingValue).toBe(book.rating.average);
    expect(schema.aggregateRating.reviewCount).toBe(book.rating.count);
  } else {
    expect(schema.aggregateRating).toBeUndefined();
  }

  const crumbs = html.jsonLd.find((node) => node['@type'] === 'BreadcrumbList');
  expect(crumbs).toBeDefined();
  expect(crumbs.itemListElement).toHaveLength(book.category.breadcrumb.length + 2);
  for (const [i, item] of crumbs.itemListElement.entries()) {
    expect(item.position).toBe(i + 1);
    expect(item.name).toBeTruthy();
    expect(new URL(item.item).origin).toBe(new URL(baseURL).origin);
  }
  expect(crumbs.itemListElement.at(-1).item).toBe(expectedUrl);
});

test('Public listings and private routes follow index policy', async ({ page, request, baseURL }) => {
  for (const path of ['/author/e2e-author', '/category/e2e-category', '/publisher/e2e-publisher']) {
    const html = await readHtml(page, request, path);
    const canonical = new URL(path, baseURL).href;
    expect(html.canonical, path).toBe(canonical);
    expect(html.ogUrl, path).toBe(canonical);
    expect(html.ogTitle, path).toBeTruthy();
    expect(html.description, path).toBeTruthy();
    expect(html.robots ?? '', path).not.toContain('noindex');
    const filtered = await readHtml(page, request, `${path}?format=ebook`);
    expect(filtered.canonical, path).toBe(canonical);
    expect(filtered.robots, path).toContain('noindex');
  }
  for (const path of ['/search', '/search?format=ebook', '/cart', '/account',
    '/account/checkout', '/account/orders', '/login', '/register']) {
    const html = await readHtml(page, request, path);
    expect(html.robots, path).toContain('noindex');
  }
});

test('Sitemap, robots, permanent redirect and not-found status', async ({ request, baseURL }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  for (const path of ['/', bookPath, '/author/e2e-author', '/category/e2e-category', '/publisher/e2e-publisher']) {
    expect(xml).toContain(`<loc>${new URL(path, baseURL).href}</loc>`);
  }
  for (const path of ['/account', '/cart', '/search', '/login', '/register', '/book/e2e-old-book']) {
    expect(xml).not.toContain(`<loc>${new URL(path, baseURL).href}</loc>`);
  }
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const text = await robots.text();
  expect(text).toContain('Disallow: /api/');
  expect(text).toContain('Disallow: /admin/');
  expect(text).toContain(`Sitemap: ${new URL('/sitemap.xml', baseURL).href}`);

  const redirect = await request.get('/book/e2e-old-book?from=test', { maxRedirects: 0 });
  expect(redirect.status()).toBe(301);
  const destination = new URL(redirect.headers().location, baseURL);
  expect(destination.href).toBe(new URL(`${bookPath}?from=test`, baseURL).href);
  expect((await request.get(destination.href)).status()).toBe(200);
  expect((await request.get('/book/e2e-nonexistent-404', { maxRedirects: 0 })).status()).toBe(404);
});
