import { randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const slug = 'e2e-book';
const title = 'کتاب آزمایشی مرورگر';
const password = 'E2e!Read-A-Book-6729';
const address = 'آدرس کاملاً ساختگی آزمون، خیابان نمونه، پلاک ۱۲، کد پستی ۱۲۳۴۵۶۷۸۹۰';

async function bookData(request) {
  const response = await request.get(`/api/v1/books/${slug}/`);
  expect(response.ok(), 'Run only against the isolated E2E fixture server').toBeTruthy();
  const book = await response.json();
  expect(book.title).toBe(title);
  return book;
}

async function printStock(request) {
  const book = await bookData(request);
  return book.editions.find((edition) => edition.format === 'print').stock;
}

// Check the real API response before checking navigation, so failures distinguish
// authentication errors from form hydration or client-side routing errors.
async function submitAuth(page, action, label, expectedStatus) {
  const button = page.getByRole('button', { name: label, exact: true });
  await expect(button).toBeEnabled();
  const responsePromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === `/api/v1/auth/${action}/` &&
    response.request().method() === 'POST', { timeout: 20_000 });
  const [response] = await Promise.all([responsePromise, button.click()]).catch(async (error) => {
    const alerts = await page.getByRole('alert').allTextContents();
    throw new Error(`${action}: no completed POST; form alerts: ${alerts.join(' | ') || '(none)'}`, { cause: error });
  });
  const status = response.status();
  // Log only a failure response, not cookies or successful authentication data.
  const detail = status === expectedStatus ? '' : (await response.text()).slice(0, 1000);
  expect(status, `${action}: HTTP ${status} ${detail}`).toBe(expectedStatus);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('heading', { name: 'حساب من', exact: true })).toBeVisible();
}

async function registerAndLogin(page) {
  const phone = `09${randomInt(100_000_000, 1_000_000_000)}`;
  await page.goto('/register');
  await page.getByLabel('نام', { exact: true }).fill('آزمون');
  await page.getByLabel('نام خانوادگی').fill('مرورگر');
  await page.getByLabel('شماره موبایل').fill(phone);
  await page.getByLabel('گذرواژه', { exact: true }).fill(password);
  await page.getByLabel('تکرار گذرواژه').fill(password);
  await submitAuth(page, 'register', 'ثبت‌نام', 201);
  await page.locator('header').getByRole('button', { name: /خروج/ }).filter({ visible: true }).click();
  await expect(page.getByRole('link', { name: 'ورود', exact: true }).filter({ visible: true }).first()).toBeVisible();
  await page.goto('/login');
  await page.getByLabel('شماره موبایل').fill(phone);
  await page.getByLabel('گذرواژه', { exact: true }).fill(password);
  await submitAuth(page, 'login', 'ورود', 200);
}

async function searchBook(page) {
  await page.goto('/');
  const search = page.getByRole('combobox', { name: 'جستجوی کتاب، نویسنده و ناشر' }).filter({ visible: true });
  // A hard navigation initializes auth and remounts the cart subtree. Wait
  // for the authenticated header and enabled input before typing.
  await expect(page.locator('header').getByRole('button', { name: /خروج/ }).filter({ visible: true })).toBeVisible();
  await expect(search).toBeEnabled();
  const query = 'كتاب آزمايشي';
  const responsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === '/api/v1/books/' && url.searchParams.get('q') === query &&
      url.searchParams.get('page_size') === '6' && response.request().method() === 'GET';
  }, { timeout: 20_000 });
  const [response] = await Promise.all([responsePromise, search.fill(query)]).catch(async (error) => {
    throw new Error(`Autocomplete: no completed request; input value: ${await search.inputValue()}`, { cause: error });
  });
  expect(response.ok(), `Autocomplete HTTP ${response.status()}`).toBeTruthy();
  const data = await response.json();
  expect(data.results, 'Persian search API must return the fixture').toEqual(expect.arrayContaining([
    expect.objectContaining({ slug, title }),
  ]));
  await expect(search).toHaveValue(query);
  const suggestion = page.getByRole('option').filter({ hasText: title });
  await expect(suggestion).toBeVisible();
  await suggestion.click();
  await expect(page).toHaveURL(/\/book\/e2e-book$/);
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
}

async function checkout(page, format) {
  const edition = page.getByRole('region', { name: 'نسخه‌ها' })
    .getByRole('listitem').filter({ hasText: format });
  const add = edition.getByRole('button', { name: 'افزودن به سبد' });
  await expect(add).toBeEnabled();
  await add.click();
  await expect(edition.getByRole('status')).toHaveText('به سبد اضافه شد.');
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'ادامه به تسویه حساب' }).click();
  const shipping = page.locator('#shipping-address');
  if (format === 'چاپی') {
    await shipping.fill(address);
  } else {
    await expect(shipping).toHaveCount(0);
  }
  await page.getByRole('button', { name: 'ادامه به پرداخت آزمایشی' }).click();
  await expect(page.getByRole('button', { name: 'شبیه‌سازی پرداخت موفق' })).toBeEnabled();
}

test.beforeEach(async ({ request }) => { await bookData(request); });

test('Persian search and physical book purchase', async ({ page }) => {
  await registerAndLogin(page);
  await searchBook(page);
  await checkout(page, 'چاپی');
  await page.getByRole('button', { name: 'شبیه‌سازی پرداخت موفق' }).click();
  await expect(page.getByRole('heading', { name: 'پرداخت موفق' })).toBeVisible();
  await expect(page.getByText('وضعیت ارسال: در حال آماده‌سازی')).toBeVisible();
  await expect(page.getByText(`آدرس ارسال: ${address}`)).toBeVisible();
  await page.getByRole('link', { name: 'سفارش‌های من' }).click();
  await expect(page.getByText('پرداخت‌شده', { exact: true })).toBeVisible();
  await expect(page.getByText(`آدرس: ${address}`)).toBeVisible();
});

test('Electronic book purchase and real private EPUB download', async ({ page }) => {
  await registerAndLogin(page);
  await page.goto(`/book/${slug}`);
  await checkout(page, 'الکترونیکی');
  await page.getByRole('button', { name: 'شبیه‌سازی پرداخت موفق' }).click();
  await expect(page.getByRole('heading', { name: 'پرداخت موفق' })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: `دانلود ${title}` }).click();
  const download = await downloadPromise;
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toBe('e2e-fixture.epub');
  const content = await readFile(await download.path());
  expect(content.subarray(0, 4).toString('hex')).toBe('504b0304');
  expect(content.includes(Buffer.from('Ketabkadeh E2E fixture'))).toBeTruthy();
});

test('Failed payment releases reserved print inventory', async ({ page, request }) => {
  const before = await printStock(request);
  await registerAndLogin(page);
  await page.goto(`/book/${slug}`);
  await checkout(page, 'چاپی');
  expect(await printStock(request)).toBe(before - 1);
  await page.getByRole('button', { name: 'شبیه‌سازی پرداخت ناموفق' }).click();
  await expect(page.getByRole('heading', { name: 'سفارش لغو شد' })).toBeVisible();
  expect(await printStock(request)).toBe(before);
  await expect(page.getByRole('button', { name: /^دانلود/ })).toHaveCount(0);
});
