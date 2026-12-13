
# راهنمای محیط‌های اجرایی کتابکده

## ۱. معماری محیط‌ها

کتابکده دارای سه محیط اجرایی مستقل است:

| ویژگی | Development | Staging | Production |
|---|---|---|---|
| تنظیمات Django | development | staging | production |
| DEBUG | فعال | غیرفعال | غیرفعال |
| اجرای Django | Gunicorn با Reload | Gunicorn | Gunicorn با دو Worker |
| اجرای Next.js | Development | Production Build | Production Build |
| پروتکل عمومی | HTTP | HTTP | HTTPS |
| پرداخت آزمایشی | فعال | فعال | غیرفعال |
| کوکی امن | غیرفعال | غیرفعال | فعال |
| پایگاه داده مستقل | بله | بله | بله |
| فضای ذخیره‌سازی مستقل | بله | بله | بله |

محیط Production برای آزمون محلی تنظیم شده است و
به معنی استقرار عمومی و تجاری پروژه نیست.

## ۲. پیش‌نیازها

- Docker Desktop
- Docker Compose با پشتیبانی از !override
- Git
- اینترنت برای دریافت Imageها و وابستگی‌ها
- Python 3 برای اسکریپت اختیاری تولید تنظیمات

دستورهای این راهنما برای Windows CMD نوشته شده‌اند.

## ۳. محیط Development

در مسیر اصلی پروژه:

```cmd
copy .env.example .env
```

مقادیر نمونه را متناسب با محیط خود تنظیم کنید.
فایل موجود .env را بدون تهیه نسخه پشتیبان بازنویسی نکنید.

```cmd
docker compose up -d --build
```

نشانی‌ها:

- فروشگاه: http://localhost
- مدیریت: http://localhost/admin/
- MinIO API: http://localhost:9000
- MinIO Console: http://localhost:9001

ایجاد مدیر:

```cmd
docker compose exec backend python manage.py createsuperuser
```

## ۴. محیط Staging

تولید تنظیمات مستقل:

```cmd
py -3 docs\create_env.py staging
```

در صورت نصب نبودن Python روی میزبان:

```cmd
docker run --rm --mount "type=bind,source=%cd%,target=/project" python:3.12-slim python /project/docs/create_env.py staging
```

اعتبارسنجی:

```cmd
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml config --quiet
```

راه‌اندازی بک‌اند و زیرساخت:

```cmd
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml up -d --build backend
```

پس از تکمیل Migrationها و آماده شدن Gunicorn:

```cmd
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml up -d --build nginx frontend
```

نشانی‌ها:

- فروشگاه: http://127.0.0.1:18081
- MinIO API: http://127.0.0.1:19002
- MinIO Console: http://127.0.0.1:19003

Volumeهای مستقل:

- ketabkadeh_staging_pgdata
- ketabkadeh_staging_miniodata

اجرای تست‌ها:

```cmd
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml exec backend pytest -q --ds=config.settings.staging
```

توقف:

```cmd
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml down
```

## ۵. محیط Production محلی

تولید تنظیمات مستقل:

```cmd
py -3 docs\create_env.py production --tls-dir "%USERPROFILE%\ketabkadeh-production-tls"
```

در صورت نصب نبودن Python:

```cmd
docker run --rm --mount "type=bind,source=%cd%,target=/project" python:3.12-slim python /project/docs/create_env.py production --tls-dir "%USERPROFILE%\ketabkadeh-production-tls"
```

### تولید گواهی TLS محلی

ابتدا Image بک‌اند Development را بسازید:

```cmd
docker compose build backend
```

سپس پوشه گواهی را خارج از مخزن ایجاد کنید:

```cmd
if not exist "%USERPROFILE%\ketabkadeh-production-tls" mkdir "%USERPROFILE%\ketabkadeh-production-tls"
```

تولید گواهی Self-signed:

```cmd
if not exist "%USERPROFILE%\ketabkadeh-production-tls\server.key" if not exist "%USERPROFILE%\ketabkadeh-production-tls\server.crt" docker run --rm --mount "type=bind,source=%USERPROFILE%\ketabkadeh-production-tls,target=/tls" --entrypoint openssl ketabkadeh-backend:latest req -x509 -newkey rsa:2048 -sha256 -nodes -days 30 -keyout /tls/server.key -out /tls/server.crt -subj "/CN=127.0.0.1" -addext "subjectAltName=IP:127.0.0.1"
```

نام Image در دستور بالا بر اساس نام پیش‌فرض پروژه است.
در صورت تغییر نام پروژه Compose، نام Image را بررسی کنید.

گواهی و کلید خصوصی نباید وارد Git شوند.

### راه‌اندازی

```cmd
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml config --quiet
```

```cmd
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml up -d --build backend
```

پس از تکمیل Migrationها و آماده شدن Gunicorn:

```cmd
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml up -d --build nginx frontend
```

نشانی‌ها:

- فروشگاه: https://127.0.0.1:18443
- HTTP Redirect: http://127.0.0.1:18082
- مدیریت: https://127.0.0.1:18443/admin/
- MinIO HTTPS: https://127.0.0.1:19004

Volumeهای مستقل:

- ketabkadeh_production_pgdata
- ketabkadeh_production_miniodata

فقط پورت‌های Nginx روی Loopback میزبان منتشر می‌شوند.

مسیر داخلی API:

    http://nginx:8080/api/v1

Nginx پروتکل اصلی HTTPS را با هدر
X-Forwarded-Proto به Django اعلام می‌کند.

### آزمون HTTPS

```cmd
curl.exe --cacert "%USERPROFILE%\ketabkadeh-production-tls\server.crt" -I https://127.0.0.1:18443/
```

```cmd
curl.exe -I http://127.0.0.1:18082/
```

```cmd
curl.exe --cacert "%USERPROFILE%\ketabkadeh-production-tls\server.crt" -I https://127.0.0.1:19004/minio/health/live
```

پاسخ‌های مورد انتظار به ترتیب 200، 308 و 200 هستند.

بررسی امنیت Django:

```cmd
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml exec backend python manage.py check --deploy
```

### توقف

```cmd
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml down
```

## ۶. نتایج آزمون‌های انجام‌شده

| آزمون | نتیجه |
|---|---|
| Development Pytest | 135 passed |
| Clean Test | 135 passed |
| Staging Pytest | 135 passed |
| Ruff Lint | موفق |
| Ruff Format | 87 فایل صحیح |
| Django Check | بدون خطا |
| Migration Check | بدون تغییر ثبت‌نشده |
| TypeScript | موفق |
| ESLint | موفق |
| Production Build | موفق |
| Production HTTPS | 200 |
| HTTP Redirect | 308 |
| MinIO HTTPS | 200 |
| API داخلی | 200 |
| احراز هویت Production | موفق در آزمون دستی |
| دانلود امضاشده HTTPS | موفق طبق تأیید آزمون‌کننده |
| بهینه‌سازی تصویر Production | 200 image/webp |
| مسدودسازی Sandbox در Production | 403 |

## ۷. آزمون Lighthouse

آخرین اجرای معتبر خودکار: ۱۳ دسامبر ۲۰۲۶، Lighthouse 13.8.0، Build بهینه‌شده Next.js روی `http://web-prod:3001` و بک‌اند Development. هر شش گزارش بدون هشدار هستند.

| صفحه | حالت | Performance | SEO | Accessibility | Best Practices | هشدار |
|---|---|---:|---:|---:|---:|---|
| اصلی | موبایل / دسکتاپ | 100 | 100 | 100 | 78 | ندارد |
| کتاب | موبایل / دسکتاپ | 100 | 100 | 100 | 78 | ندارد |
| جست‌وجو | موبایل / دسکتاپ | 100 | 69 | 100 | 78 | ندارد |

در گزارش موبایل کتاب «نسخهی-فقط-الکترونیکی-نمونه»، FCP و LCP برابر ۰٫۷۷ ثانیه، TBT برابر ۵۲ میلی‌ثانیه و CLS برابر صفر است. حداقل دانشگاه (Performance و SEO صفحه کتاب ≥ ۹۰) تأمین شده است. دو آزمون امتیازدار ناموفق Best Practices مربوط به HTTPS و هدایت HTTP به HTTPS هستند؛ SEO جست‌وجو عمداً به دلیل `noindex, follow` برابر ۶۹ است. این آزمون آزمایشگاهی محلی است، نه اندازه‌گیری کاربران واقعی یا استقرار HTTPS عمومی.

[گزارش معتبر و فایل‌های خام](lighthouse/runs/2026-12-13T16-58-43-441Z/summary.md)

### اجرای خودکار

ابتدا محیط Development را راه‌اندازی کنید. محیط E2E و web-prod از پورت ۳۰۰۱ استفاده می‌کنند و نباید هم‌زمان روی آن فعال باشند.

```bash
docker compose -p ketabkadeh-e2e -f docker-compose.e2e.yml down
docker compose --profile audit up -d --build --no-deps web-prod
docker compose --profile audit logs --tail=80 web-prod
docker compose --profile audit build lighthouse
docker compose --profile audit run --rm --no-deps lighthouse
```

Image اختصاصی، Chromium و Lighthouse 13.8.0 را در خود دارد. ساخت اولیه به اینترنت نیاز دارد؛ اجرای بعدی از Image ساخته‌شده استفاده می‌کند. گزارش‌ها در `docs/lighthouse/runs/` با زیرپوشه تاریخ‌دار ذخیره می‌شوند. `AUDIT_BASE_URL` و `AUDIT_BOOK_SLUG` قابل تنظیم‌اند. پیش از انتشار گزارش‌ها محتوای آن‌ها را از نظر داده محرمانه بررسی کنید.

```bash
docker compose --profile audit stop web-prod
```

این سرویس معادل محیط کامل Production با HTTPS نیست.

## ۸. ملاحظات امنیتی و محدودیت‌ها

- کلیدهای محیط‌های مختلف باید مستقل باشند.
- فایل‌های .env، staging.env و production.env محرمانه هستند.
- گواهی TLS محلی Self-signed است.
- گواهی محلی ممکن است در مرورگر قابل اعتماد نباشد.
- برای استقرار عمومی باید گواهی معتبر و دامنه مناسب استفاده شود.
- هشدارهای W005 و W021 مربوط به HSTS عمداً باقی مانده‌اند.
- ویژگی‌های واقعی کوکی JWT مستقیماً اندازه‌گیری نشده‌اند.
- درگاه پرداخت واقعی پیاده‌سازی نشده است.
- پرداخت آزمایشی در Production غیرفعال است.
- توقف سرویس‌ها با down بدون گزینه -v داده‌ها را حفظ می‌کند.
- پیش از مهاجرت یا تغییر Volumeها نسخه پشتیبان تهیه کنید.
