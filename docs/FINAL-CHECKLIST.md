# چک‌لیست تحویل نهایی کتاب‌کده

مبنای ارزیابی: سند پروژه الف، کتاب‌کده (۸ صفحه). وضعیت زیر به نسخه پس از `d36efd1` و شواهد اجراهای گزارش‌شده در ۱۳ دسامبر ۲۰۲۶ مربوط است. وجود کد به معنی تأیید مستقل اجرای تمام سناریوها نیست.

| بند دانشگاه | محل پیاده‌سازی / شواهد | وضعیت |
|---|---|---|
| فناوری‌های الزامی، PostgreSQL، Redis، Argon2، JWT، MinIO، Docker و CI | `backend/config/settings/`، `frontend/package.json`، Compose، `minio/Dockerfile` و Workflow | موجود |
| ثبت‌نام، ورود، خروج، رفرش، پروفایل و موبایل ایرانی | `backend/apps/accounts/`، تست‌های auth و Playwright | اجراهای موفق گزارش شده‌اند |
| کاتالوگ درختی، جست‌وجو، فیلتر و صفحه‌بندی | `backend/apps/catalog/`، صفحات عمومی Next.js | تست‌های API و جست‌وجوی مرورگری موفق |
| سبد، سفارش، قیمت لحظه خرید، آدرس و Verify | `backend/apps/cart/`، `orders/`، `payments/` | سه سناریوی خرید E2E موفق |
| پنل مدیریت و فیلدهای سئو | فایل‌های `admin.py` اپ‌ها؛ نظرات و وضعیت ارسال | موجود؛ بازآزمایی دستی نهایی مفید است |
| فارسی، RTL، فونت و نمایش تاریخ | `frontend/app/layout.tsx`، `lib/format.ts` و صفحه سفارش‌ها | موجود؛ بررسی دستی نهایی |
| سه محیط و env.example | Compose، `docs/create_env.py` و راهنمای محیط‌ها | موجود؛ نتایج Staging/Production قبلی تاریخی‌اند |
| حداقل ۱۵ تست خودکار | ۱۵۷ تست بک‌اند موفق گزارش شده‌اند؛ ۳ E2E خرید | تأمین حداقل |
| README فارسی، ERD و OpenAPI | `README.md`، `docs/ERD.md` و `/api/v1/docs/` | موجود؛ اعتبارسنجی Schema جاری باقی است |
| راهبرد رندر | `docs/rendering-strategy.md` و خروجی Build ۱۳ دسامبر | موجود |
| Metadata و Open Graph کتاب/نویسنده/دسته | `frontend/lib/seo/metadata.ts` و صفحات عمومی | موجود؛ تست مرورگری جدید برای تأیید |
| Book، Offer، AggregateRating و BreadcrumbList | صفحه کتاب و `backend/apps/catalog/serializers.py` | موجود؛ اعتبارسنجی مستقل Schema.org باقی است |
| Sitemap و robots | `frontend/app/sitemap.ts`، `robots.ts`، `backend/apps/seo/views.py` | موجود؛ تست مرورگری جدید برای تأیید |
| اسلاگ و ۳۰۱ | `frontend/proxy.ts`، `backend/apps/seo/signals.py` | موجود برای کتاب/نویسنده/دسته؛ تست HTTP جدید |
| فیلتر و محتوای تکراری | `listingMetadata`، noindex جست‌وجو | موجود |
| Performance و SEO حداقل ۹۰ صفحه کتاب | `docs/lighthouse/runs/2026-12-13T16-58-43-441Z/` | هر دو ۱۰۰، بدون هشدار |
| ۴۰۴ و کتاب ناموجود | `frontend/app/not-found.tsx` و `AddToCartButton.tsx` | موجود؛ بررسی HTTP و UI |
| TypeScript strict، مدیریت وضعیت، کش و فرم | `frontend/tsconfig.json`، `CartProvider`، `AuthProvider` و API | موجود |
| لینک موقت و امضاشده MinIO | `DownloadView`، تست دانلود خصوصی Playwright | موفق |
| دسترس‌پذیری | Lighthouse هر ۶ صفحه: ۱۰۰؛ کنترل صفحه‌کلید Autocomplete | آزمون آزمایشگاهی موفق؛ بازبینی دستی کامل نیست |
| Full-text فارسی و Autocomplete | `backend/apps/catalog/search.py`، `SearchBox.tsx` | اختیاری؛ پیاده شده |
| Dark Mode و PWA | تم، Manifest، Service Worker و صفحه آفلاین | اختیاری؛ نصب ویندوز و آفلاین دستی موفق |
| Playwright خرید | `e2e/tests/purchase.spec.mjs` | اختیاری؛ ۳ تست موفق |
| Google Search Console | نیازمند آدرس عمومی و تأیید مالکیت | اختیاری؛ موکول به دفاع |
| تاریخچه Git | مخزن GitHub | ZIP تاریخچه ندارد؛ بررسی در Git |
| گزارش تحقیق ۲۵ تا ۳۵ صفحه، ۵ منبع معتبر برای هر موضوع، ویدئو و اسلاید دفاع | تحویل دانشگاه | باقی‌مانده |

## بازآزمایی محلی

```bash
docker compose exec backend python manage.py check
docker compose exec backend python manage.py makemigrations --check --dry-run
docker compose exec backend python manage.py spectacular --validate --fail-on-warn --file /tmp/ketabkadeh-schema.yml
docker compose exec backend ruff check .
docker compose exec backend ruff format --check .
docker compose exec backend pytest -q
docker compose exec frontend npx tsc --noEmit
docker compose exec frontend npx eslint . --max-warnings=0
docker compose exec frontend node --experimental-strip-types --test tests/*.test.mjs
docker compose --profile audit stop web-prod
docker compose -p ketabkadeh-e2e -f docker-compose.e2e.yml up -d --build --wait
cd e2e
npm test
```

آزمون جدید SEO در `e2e/tests/seo.spec.mjs` ساختار HTML سمت سرور، Canonical، Open Graph، JSON-LD، Sitemap، robots، noindex، ۳۰۱ و ۴۰۴ را بررسی می‌کند. این آزمون، اعتبارسنجی معنایی رسمی Schema.org یا آزمون Google Rich Results نیست. نتایج اجرای آن را بعد از اجرا ثبت کنید.

## محدودیت‌های باقی‌مانده

- بازآزمایی Staging و Production محلی با فایل env و TLS مستقل؛ بررسی Secure/HttpOnly/SameSite و مجوزها بدون انتشار کوکی‌ها.
- بررسی محرمانگی تاریخچه Git و محتوای گزارش‌ها؛ ZIP فاقد فایل env واقعی و تاریخچه Git است. داده‌ها و کلیدهای صریحاً آزمایشی E2E نباید در Production استفاده شوند.
- اعتبارسنجی مستقل JSON-LD با Schema Markup Validator (ورودی کد) در صورت دسترسی؛ Rich Results Test تنها برای ویژگی‌های پشتیبانی‌شده گوگل.
- استقرار VPS، HTTPS معتبر و Search Console نزدیک دفاع؛ پرداخت واقعی الزامی نیست و Sandbox در Production غیرفعال است.
- آماده‌سازی گزارش تحقیق، اسلاید، ویدئو و منابع دانشگاه.
