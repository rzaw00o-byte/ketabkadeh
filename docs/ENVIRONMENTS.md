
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

ابتدا محیط Development را راه‌اندازی کنید.

سپس Build بهینه‌شده فرانت‌اند:

```cmd
docker compose --profile audit up -d --build --no-deps web-prod
```

پس از آماده شدن Next.js:

```cmd
docker compose --profile audit run --rm --no-deps lighthouse
```

اسکریپت جدید از نشانی داخلی زیر استفاده می‌کند:

    http://web-prod:3001

گزارش‌ها در زیرپوشه‌های تاریخ‌دار مسیر زیر ذخیره می‌شوند:

    docs/lighthouse/runs/

اسکریپت اصلاح‌شده از نظر Syntax بررسی شده است؛
اجرای کامل نسخه اصلاح‌شده هنوز تأیید نشده است.

آزمون دستی با Chrome DevTools نیز قابل انجام است:

    http://localhost:3001/book/بوف-کور

نتایج آزمون موبایل صفحه بوف کور در ۱۰ دسامبر ۲۰۲۶:

| معیار | نتیجه |
|---|---|
| Performance | 97 |
| Accessibility | 100 |
| Best Practices | 96 |
| SEO | 100 |
| FCP | 0.8 s |
| LCP | 2.7 s |
| TBT | 40 ms |
| CLS | 0.001 |
| Speed Index | 0.8 s |

معیار عددی دانشگاه برای Performance و SEO حداقل 90 است.

در گزارش نهایی دستی، Lighthouse هشدار محدودیت زمانی
نمایش داده است؛ بنابراین احتمال ناقص بودن نتایج وجود دارد.

در اجرای قبلی اسکریپت Docker نیز خطای Interstitial
مشاهده شد. مسیر اسکریپت اصلاح شده است، اما رفع قطعی
خطا به اجرای مجدد نیاز دارد.

توقف سرویس آزمون:

```cmd
docker compose --profile audit stop web-prod
```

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
