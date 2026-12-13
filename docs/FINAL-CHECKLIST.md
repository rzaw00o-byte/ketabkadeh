# چک‌لیست تحویل نهایی کتاب‌کده

مبنای ارزیابی: سند پروژه الف، کتاب‌کده (۸ صفحه). وضعیت زیر به نسخه تا `c3938cf` و شواهد اجراهای گزارش‌شده در ۱۳ دسامبر ۲۰۲۶ مربوط است. وجود کد به معنی تأیید مستقل اجرای تمام سناریوها نیست.

| بند دانشگاه | محل پیاده‌سازی / شواهد | وضعیت |
|---|---|---|
| فناوری‌های الزامی، PostgreSQL، Redis، Argon2، JWT، MinIO، Docker و CI | `backend/config/settings/`، `frontend/package.json`، Compose، `minio/Dockerfile` و Workflow | موجود |
| ثبت‌نام، ورود، خروج، رفرش، پروفایل و موبایل ایرانی | `backend/apps/accounts/`، تست‌های auth و Playwright | اجراهای موفق گزارش شده‌اند |
| کاتالوگ درختی، جست‌وجو، فیلتر و صفحه‌بندی | `backend/apps/catalog/`، صفحات عمومی Next.js | تست‌های API و جست‌وجوی مرورگری موفق |
| سبد، سفارش، قیمت لحظه خرید، آدرس و Verify | `backend/apps/cart/`، `orders/`، `payments/` | سه سناریوی خرید E2E موفق |
| پنل مدیریت و فیلدهای سئو | فایل‌های `admin.py` اپ‌ها؛ نظرات و وضعیت ارسال | موجود؛ بازآزمایی دستی نهایی مفید است |
| فارسی، RTL، فونت و نمایش تاریخ | `frontend/app/layout.tsx`، `lib/format.ts` و صفحه سفارش‌ها | موجود؛ بررسی دستی نهایی |
| سه محیط و env.example | Compose، `docs/create_env.py` و راهنمای محیط‌ها | بازآزمایی محلی هر دو محیط موفق؛ محدودیت‌های TLS در ادامه |
| حداقل ۱۵ تست خودکار | ۱۵۷ تست بک‌اند در Development و Staging؛ ۶ E2E | تأمین حداقل |
| README فارسی، ERD و OpenAPI | `README.md`، `docs/ERD.md` و `/api/v1/docs/` | موجود؛ اعتبارسنجی OpenAPI بدون هشدار گزارش شد |
| راهبرد رندر | `docs/rendering-strategy.md` و خروجی Build ۱۳ دسامبر | موجود |
| Metadata و Open Graph کتاب/نویسنده/دسته | `frontend/lib/seo/metadata.ts` و صفحات عمومی | تست مرورگری SEO موفق |
| Book، Offer، AggregateRating و BreadcrumbList | صفحه کتاب و `backend/apps/catalog/serializers.py` | تست E2E موفق؛ Schema.org: دو آیتم، بدون خطا و هشدار؛ Book دارای Offer و AggregateRating تو‌در‌تو است |
| Sitemap و robots | `frontend/app/sitemap.ts`، `robots.ts`، `backend/apps/seo/views.py` | تست مرورگری SEO موفق |
| اسلاگ و ۳۰۱ | `frontend/proxy.ts`، `backend/apps/seo/signals.py` | موجود برای کتاب/نویسنده/دسته؛ سناریوی HTTP ریدایرکت ۳۰۱ در E2E موفق |
| فیلتر و محتوای تکراری | `listingMetadata`، noindex جست‌وجو | موجود |
| Performance و SEO حداقل ۹۰ صفحه کتاب | `docs/lighthouse/runs/2026-12-13T16-58-43-441Z/` | هر دو ۱۰۰، بدون هشدار |
| ۴۰۴ و کتاب ناموجود | `frontend/app/not-found.tsx` و `AddToCartButton.tsx` | موجود؛ تست HTTP ۴۰۴ موفق؛ کنترل دستی UI کتاب ناموجود مفید است |
| TypeScript strict، مدیریت وضعیت، کش و فرم | `frontend/tsconfig.json`، `CartProvider`، `AuthProvider` و API | موجود |
| لینک موقت و امضاشده MinIO | `DownloadView`، تست دانلود خصوصی Playwright | موفق |
| دسترس‌پذیری | Lighthouse هر ۶ صفحه: ۱۰۰؛ کنترل صفحه‌کلید Autocomplete | آزمون آزمایشگاهی موفق؛ بازبینی دستی کامل نیست |
| Full-text فارسی و Autocomplete | `backend/apps/catalog/search.py`، `SearchBox.tsx` | اختیاری؛ پیاده شده |
| Dark Mode و PWA | تم، Manifest، Service Worker و صفحه آفلاین | اختیاری؛ نصب ویندوز و آفلاین دستی موفق |
| Playwright خرید | `e2e/tests/purchase.spec.mjs` | اختیاری؛ ۳ تست خرید و ۳ تست SEO موفق |
| Google Search Console | نیازمند آدرس عمومی و تأیید مالکیت | اختیاری؛ موکول به دفاع |
| تاریخچه Git | مخزن GitHub | Gitleaks: ۴۷ کامیت، ۲۰٫۰۵ MB، بدون مورد شناسایی‌شده |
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

آزمون جدید SEO در `e2e/tests/seo.spec.mjs` ساختار HTML سمت سرور، Canonical، Open Graph، JSON-LD، Sitemap، robots، noindex، ۳۰۱ و ۴۰۴ را بررسی می‌کند. این آزمون، اعتبارسنجی معنایی رسمی Schema.org یا آزمون Google Rich Results نیست. هر ۶ تست Playwright در ۱۶٫۲ ثانیه موفق شدند. اعتبارسنجی خارجی به‌صورت جداگانه با ورودی HTML انجام شد.

## شواهد نهایی گزارش‌شده در ۱۳ دسامبر ۲۰۲۶

| کنترل | نتیجه |
|---|---|
| CI | [اجرای ۴۲](https://github.com/rzaw00o-byte/ketabkadeh/actions/runs/49143890419)، `c3938cf`، موفق در ۳ دقیقه و ۴۲ ثانیه؛ هشدار قبلی upload-artifact دیگر نمایش داده نشد. |
| OpenAPI | `spectacular --validate --fail-on-warn` بدون خطا یا هشدار گزارش‌شده |
| Gitleaks | اسکن تاریخچه قابل دسترس (`--all`)، ۴۷ کامیت، ۲۰٫۰۵ MB، ۲۰٫۵ ثانیه، `no leaks found`؛ تضمین امنیت کامل نیست. |
| Staging | شش سرویس فعال؛ Migration و Build موفق؛ چهار مسیر HTTP با ۲۰۰؛ Django check بدون مشکل؛ ۱۵۷ تست در ۱۵٫۷۵ ثانیه |
| Production محلی | HTTPS با گواهی محلی و `curl --cacert`، ریدایرکت ۳۰۸، MinIO و API با ۲۰۰، HSTS یک‌ساله؛ DEBUG خاموش، کوکی‌های امن و Sandbox غیرفعال |
| احراز هویت Production | ثبت‌نام ۲۰۱؛ صدور Access و Refresh با Secure، HttpOnly و SameSite=Lax؛ اعتبار ۱۵ دقیقه و ۷ روز؛ پاسخ `sandbox_disabled` و نشست مهمان بعد از خروج تأیید شد. |
| Schema Markup Validator | سورس HTML کتاب «بوف کور» از Development: Book و BreadcrumbList، صفر خطا و صفر هشدار |
| Google Rich Results Test | همان HTML: دو آیتم معتبر، Breadcrumbs و Review snippets؛ تضمین نمایش یا نمایه‌سازی واقعی نیست. |

طبق بند داده ساختاریافته صفحه ۴ سند استاد، Book یا Product کافی است. در کد صفحه کتاب، Offer و AggregateRating (در صورت وجود نظر تأییدشده) درون Book قرار دارند؛ Product مستقل الزامی نیست. آزمون E2E داده‌ها را با API تطبیق می‌دهد.

## محدودیت‌های باقی‌مانده

- Production محلی است و گواهی self-signed مورد اعتماد Chrome نیست؛ ثبت Service Worker در این محیط به علت خطای گواهی موفق نشد. نصب و آفلاین PWA قبلاً در Development تأیید شده است.
- هشدارهای `security.W005` و `security.W021` باقی هستند؛ تصمیم درباره HSTS زیردامنه‌ها و Preload بعد از تعیین دامنه واقعی انجام می‌شود.
- کد وضعیت پاسخ Sandbox در تصویر مرورگر دیده نمی‌شود؛ بدنه پاسخ مسدودسازی تأیید شده است. خطاهای ۴۰۰ تلاش‌های اولیه ورود/ثبت‌نام علت‌یابی نشده‌اند؛ ثبت‌نام نهایی موفق بوده است.
- کاتالوگ Production محلی خالی بود؛ اعتبارسنجی داده ساختاریافته با HTML محیط Development انجام شد. تست کامل خرید در محیط E2E انجام شده، نه Production.
- پیش از دفاع، جلدهای نمونه را با تصاویر مناسب و مجاز جایگزین کنید. داده‌ها و کلیدهای صریحاً آزمایشی E2E نباید در Production استفاده شوند.
- استقرار VPS، HTTPS معتبر و Search Console نزدیک دفاع؛ پرداخت واقعی الزامی نیست و Sandbox در Production غیرفعال است.
- آماده‌سازی گزارش تحقیق، اسلاید، ویدئو و منابع دانشگاه.
