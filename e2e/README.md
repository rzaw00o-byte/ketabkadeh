# آزمون سرتاسری با Playwright

سه سناریوی Chromium، بدون mock برای مسیرهای خرید:

- ثبت‌نام، خروج، ورود، پیشنهاد جست‌وجوی فارسی/عربی، خرید چاپی و آدرس ارسال و رسید سفارش.
- خرید الکترونیکی و دریافت واقعی EPUB ساختگی از MinIO با URL امضاشده.
- پرداخت ناموفق و مقایسه موجودی پیش و پس از لغو سفارش.

## اجرای محلی در Windows CMD

پیش‌نیاز: Node.js 22+، npm، Docker Compose و دسترسی اینترنت برای نصب ابزار.
از ریشه مخزن اجرا کنید:

```cmd
cd e2e
npm install
npx playwright install chromium
cd ..
docker compose -p ketabkadeh-e2e -f docker-compose.e2e.yml up -d --build --wait
cd e2e
npm test
npm run report
```

فایل `e2e/package-lock.json` حاصل `npm install` باید همراه کد کامیت شود تا CI با `npm ci` اجرا کند.
اگر پورت 3001 یا 19000 اشغال است، ابتدا سرویس اشغال‌کننده را بررسی کنید؛ سرویس‌های اصلی فروشگاه روی پورت 80 و 9000 را لازم نیست متوقف کنید.
پروژه Compose مستقل، دیتابیس `ketabkadeh_e2e` و Volumeهای مجزا دارد و `.env` اصلی را برای سرویس‌ها استفاده نمی‌کند.
دستور `seed_e2e` فقط در محیط توسعه با فعال بودن درگاه آزمایشی، فلگ صریح E2E و دیتابیس مجاز کار می‌کند.
بعد از پایان تست از ریشه مخزن **فقط محیط آزمایشی** را پاک کنید:

```cmd
docker compose -p ketabkadeh-e2e -f docker-compose.e2e.yml down -v
```

در GitHub Actions همان داده‌های ساختگی در سرویس‌های موقت CI ساخته شده و مرورگر روی build تولیدی اجرا می‌شود. گزارش HTML و Trace خطا به‌صورت Artifact موقت قابل دریافت است. در این suite Service Worker عمداً غیرفعال است تا تست خرید از کش تأثیر نگیرد؛ تست آفلاین جداگانه است. شماره‌های موبایل و فایل EPUB آزمایشی‌اند و هیچ پرداخت واقعی انجام نمی‌شود.

## آزمون‌های تکمیلی SEO

`npm test` علاوه بر سه سناریوی خرید، آزمون‌های `tests/seo.spec.mjs` را نیز اجرا می‌کند. پس از تغییر fixture، محیط مستقل را با `docker compose -p ketabkadeh-e2e -f docker-compose.e2e.yml up -d --build --wait` (از ریشه مخزن) به‌روز کنید. آزمون SEO تنها به داده ساختگی محیط E2E وابسته است و بررسی محلی ساختار JSON-LD جایگزین اعتبارسنجی رسمی Schema.org نیست.
