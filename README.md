# کتاب‌کده | Ketabkadeh

فروشگاه دانشگاهی کتاب چاپی و الکترونیکی با معماری Headless، رابط فارسی و تمرکز بر فرانت‌اند، SEO و کارایی.

[قرارداد فنی](docs/CONTRACT.md) · [ERD](docs/ERD.md) · [راهنمای محیط‌های اجرایی](docs/ENVIRONMENTS.md) · [راهبرد رندر](docs/rendering-strategy.md) · [مستندات SEO](docs/seo-stage-06.md) · [GitHub Actions](https://github.com/rzaw00o-byte/ketabkadeh/actions)

آخرین به‌روزرسانی مستند: ۱۰ دسامبر ۲۰۲۶. آزمون‌های نهایی محلی در بازه ۹ تا ۱۰ دسامبر ۲۰۲۶ انجام شدند. این مستند وضعیت توسعه و آزمون‌های انجام‌شده را توضیح می‌دهد؛ ادعای استقرار عمومی یا آمادگی کامل برای فروش واقعی ندارد.

## ۱. معرفی و امکانات

کتاب‌کده برای بررسی عملی معماری Headless، لایه‌های فرانت‌اند، مسیریابی فایل‌محور و بهینه‌سازی موتورهای جست‌وجو توسعه یافته است. منطق تجاری در Django و نمایش صفحات در Next.js قرار دارد.

| نقش | امکانات |
|---|---|
| بازدیدکننده | مشاهده کتاب، نویسنده، ناشر و دسته‌بندی درختی؛ جست‌وجو، پیشنهاد هنگام تایپ، فیلتر، مرتب‌سازی، صفحه‌بندی و مشاهده نظرات |
| مشتری | ثبت‌نام و ورود با موبایل ایرانی، پروفایل، سبد خرید، سفارش، آدرس ارسال، پرداخت آزمایشی، تاریخچه سفارش، دریافت لینک کتاب الکترونیکی و ثبت نظر |
| مدیر | مدیریت کاربران، کاتالوگ، نسخه‌ها، قیمت و موجودی، تصاویر، سفارش‌ها، پرداخت‌ها، نظرات، مجوزهای دانلود و فیلدهای SEO از Django Admin |

رابط فارسی و راست‌به‌چپ است. تاریخ و زمان با UTC ذخیره و در نمایش به شمسی تبدیل می‌شوند. مبالغ طبق قرارداد پروژه به تومان و بدون رقم اعشار هستند.

## ۲. فناوری‌ها

| لایه | فناوری |
|---|---|
| فرانت‌اند | Next.js App Router، TypeScript strict، Tailwind CSS، Node.js 22 |
| بک‌اند | Python 3.12، Django، Django REST Framework، Django ORM |
| پایگاه داده | PostgreSQL 16 |
| کش و محدودسازی درخواست | Redis 7، django-redis |
| احراز هویت | مدل سفارشی User، SimpleJWT، کوکی HttpOnly، Argon2 |
| ذخیره‌سازی | MinIO (کد منبع `RELEASE.2025-10-15T17-29-55Z`)، django-storages، API سازگار با S3 |
| سرویس‌دهی | Gunicorn، WhiteNoise، Nginx |
| زیرساخت | Docker، Docker Compose، GitHub Actions |
| مستند API | drf-spectacular، OpenAPI، Swagger UI |
| آزمون و کیفیت | pytest-django، Ruff، TypeScript، ESLint، npm audit، Gitleaks |
| ارزیابی فرانت‌اند | Lighthouse، اعتبارسنجی JSON-LD |

نسخه دقیق وابستگی‌ها در `backend/requirements/` و `frontend/package-lock.json` نگهداری می‌شود.

## ۳. معماری سیستم

```mermaid
flowchart TD
    U[Browser] --> N[Nginx]
    N --> F[Next.js]
    N --> B[Django REST Framework]
    F --> B
    B --> P[PostgreSQL]
    B --> R[Redis]
    B --> M[MinIO]
    F -->|Cover proxy| M
    U -.->|Presigned download| M
```

Next.js به پایگاه داده متصل نمی‌شود و داده‌ها را از API دریافت می‌کند. Django مسئول احراز هویت، اعتبارسنجی، کنترل مالکیت، قیمت، موجودی و سفارش است. Nginx مسیرهای عمومی را به فرانت‌اند و API و پنل مدیریت را به بک‌اند هدایت می‌کند. تصاویر جلد از مسیر واسط فرانت‌اند قابل بهینه‌سازی‌اند؛ فایل‌های خصوصی کتاب با لینک امضاشده ارائه می‌شوند. نمودار بالا نمای کلی Development است؛ در Production محلی، TLS در Nginx خاتمه می‌یابد، Next.js از مسیر داخلی `http://nginx:8080/api/v1` به API متصل می‌شود و مرورگر برای دانلود امضاشده از پورت HTTPS ذخیره‌ساز روی Nginx استفاده می‌کند. پایگاه داده، Redis، بک‌اند، فرانت‌اند و MinIO مستقیماً روی پورت میزبان منتشر نمی‌شوند.

## ۴. ساختار مخزن

```text
ketabkadeh/
├── backend/
│   ├── apps/
│   │   ├── accounts/
│   │   ├── catalog/
│   │   ├── cart/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── reviews/
│   │   └── seo/
│   ├── config/settings/
│   │   ├── base.py
│   │   ├── development.py
│   │   ├── staging.py
│   │   └── production.py
│   ├── requirements/
│   ├── scripts/
│   ├── tests/
│   ├── Dockerfile
│   └── manage.py
├── frontend/
│   ├── app/
│   ├── components/
│   ├── lib/api/
│   ├── lib/seo/
│   ├── lib/cover.ts
│   ├── public/
│   ├── next.config.ts
│   └── Dockerfile
├── docs/
│   ├── CONTRACT.md
│   ├── ERD.md
│   ├── ENVIRONMENTS.md
│   ├── create_env.py
│   ├── STATE.md
│   ├── api-samples.json
│   ├── rendering-strategy.md
│   ├── seo-stage-06.md
│   └── lighthouse/
├── minio/
│   └── Dockerfile
├── nginx/
│   ├── nginx.conf
│   ├── nginx.staging.conf
│   └── nginx.production.conf
├── .github/workflows/ci.yml
├── .env.example
├── .gitignore
├── docker-compose.yml
├── docker-compose.clean-test.yml
├── docker-compose.staging.yml
├── docker-compose.production.yml
└── README.md
```

## ۵. نصب و اجرا

پیش‌نیاز: Git، Docker Desktop یا Docker Engine، Docker Compose نسخه ۲ با پشتیبانی از `!override`، اینترنت برای دریافت وابستگی‌ها و فضای کافی برای داده‌ها. نصب جداگانه Python و Node.js برای اجرای کانتینری ضروری نیست.

```bash
git clone https://github.com/rzaw00o-byte/ketabkadeh.git
cd ketabkadeh
```

فقط برای نخستین اجرا، فایل نمونه را به `.env` کپی کنید. اگر فایل `.env` موجود است، آن را بازنویسی نکنید.

Windows CMD:

```cmd
copy .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

مقادیر نمونه را تغییر دهید. برای نصب جدید، `MINIO_DATA_VOLUME` را خالی بگذارید تا Compose یک Volume متناسب با نام پروژه بسازد. اگر داده قبلی دارید، پیش از اجرای Compose جدید بخش مهاجرت و پشتیبان‌گیری MinIO را مطالعه کنید. در صورت نصب Python روی میزبان، برای تولید کلید امن می‌توان از دستور زیر استفاده کرد؛ برای SECRET_KEY و JWT_SIGNING_KEY جداگانه اجرا شود.

```bash
python -c "import secrets; print(secrets.token_urlsafe(64))"
```

فایل‌های دارای کلید واقعی نباید در Git قرار بگیرند.

```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

در پیکربندی فعلی، شروع بک‌اند شامل ایجاد Bucket، Migration و جمع‌آوری فایل‌های استاتیک است. ساخت مدیر سیستم پس از آماده شدن سرویس‌ها:

```bash
docker compose exec backend python manage.py createsuperuser
```

در نصب جدید، داده‌های نمونه محیط توسعه قبلی خودکار منتقل نمی‌شوند؛ مدیر باید کاتالوگ و نسخه‌های قابل خرید را ایجاد کند.

### ساخت MinIO از کد منبع

دریافت Image قدیمی `minio/minio:latest` در CI و بررسی Registry با خطا روبه‌رو شد. برای حذف وابستگی مستقیم به دریافت این Image، فایل [`minio/Dockerfile`](minio/Dockerfile) و سرویس MinIO در Compose اصلاح شدند. ساخت محلی و CI هر دو به کد منبع `RELEASE.2025-10-15T17-29-55Z` ارجاع می‌دهند.

| جزء | تنظیم فعلی |
|---|---|
| مرحله ساخت | `golang:1.24-bookworm` |
| روش ساخت | `go install` با نسخه مشخص upstream و `CGO_ENABLED=0` |
| دریافت وابستگی | Go proxy با fallback مستقیم (`direct`) |
| مرحله اجرا | `debian:bookworm-slim`، باینری MinIO و گواهی CA |
| Image محلی | `ketabkadeh/minio:RELEASE.2025-10-15T17-29-55Z` |
| سیاست Compose | `pull_policy: build` |
| مسیر داده در کانتینر | `/data` |
| پورت‌های محلی | API: 9000؛ Console: 9001 |

ساخت Image به‌صورت جداگانه (در صورت نیاز):

```bash
docker compose build minio
docker run --rm ketabkadeh/minio:RELEASE.2025-10-15T17-29-55Z --version
```

خروجی نسخه باینری ساخته‌شده با `go install` در آزمون محلی `DEVELOPMENT.GOGET` بود؛ این خروجی نام Release رسمی باینری توزیع‌شده upstream نیست. نسخه منبع از آرگومان Build و لاگ دریافت کد تعیین می‌شود. در Image جدید ابزار `mc` نصب نشده است؛ عملیات مدیریتی را با Console یا یک MinIO Client سازگار و جداگانه انجام دهید.

### آزمون ساخت بدون کش MinIO

```bash
docker build --no-cache -t ketabkadeh/minio:clean-build-test ./minio
docker run --rm ketabkadeh/minio:clean-build-test --version
```

ساخت جداگانه MinIO بدون کش لایه‌های Build در آزمون محلی موفق بود (۱۰ مرحله، حدود ۵۴۵٫۶ ثانیه). باینری `DEVELOPMENT.GOGET` با Go 1.24.13 گزارش شد. Image آزمایشی با فضای موقت tmpfs و پورت‌های مستقل اجرا شد و Health Check پاسخ 200 داد. کانتینر آزمایشی متوقف شد. این آزمون به Volumeهای اصلی دست نزد.

**محدودیت راه‌اندازی:** دریافت بعضی وابستگی‌ها در تلاش‌های اولیه با خطای 403 مواجه بود. ساخت بدون کش MinIO روی همین سیستم موفق شد، اما Base Imageها از قبل موجود بودند و با Digest ثابت نشده‌اند. این نتیجه به معنی بازتولید بایت‌به‌بایت، ساخت کامل همه Imageها بدون کش روی ماشین تازه یا آزمون مهاجرت داده‌ها با همین Image آزمایشی نیست. دسترسی شبکه به Registryهای Base Image و منابع وابستگی Go، Python و npm همچنان ضروری است.

### مهاجرت، پشتیبان‌گیری و حفظ داده‌های MinIO

در Compose جدید، کلید Volume سرویس MinIO برابر `miniodata_v2` است. نام Volume واقعی از این عبارت تعیین می‌شود:

```yaml
volumes:
  miniodata_v2:
    name: "${MINIO_DATA_VOLUME:-${COMPOSE_PROJECT_NAME}_miniodata_v2}"
```

برای نصب تازه، مقدار `MINIO_DATA_VOLUME` را خالی بگذارید. برای ارتقا یا بازیابی، نام Volume معتبر و بررسی‌شده را در `.env` انتخاب کنید. تغییر نام Volume می‌تواند سرویس را به فضای ذخیره‌سازی خالی یا متفاوت متصل کند؛ پیش از شروع سرویس، نام واقعی Volume و وجود داده‌های مورد انتظار را بررسی کنید.

مهاجرت محلی در ۹ دسامبر ۲۰۲۶ از Image قدیمی با نسخه `RELEASE.2025-09-07T16-13-09Z` به Image ساخته‌شده از منبع جدید انجام شد:

| بررسی | نتیجه ثبت‌شده |
|---|---|
| نسخه پشتیبان از Volume قدیمی | آرشیو tar.gz حدود ۶٫۵ مگابایت؛ بررسی فهرست آرشیو موفق |
| بازیابی در Volume جداگانه | مقایسه بازگشتی فایل‌ها پس از بازیابی موفق |
| سازگاری تنظیمات LDAP | کلید قدیمی `sts_trusted_proxies` در تنظیمات LDAP ناسازگار بود؛ تنظیم LDAP فقط روی نسخه آزمایشی Reset و سرویس Restart شد |
| مقایسه اشیای Bucket | هر ۸ شیء، نام، اندازه و SHA-256 منطبق |
| سیاست Bucket | JSON سیاست یکسان |
| متادیتا | فیلدهای بررسی‌شده شامل ContentType، ContentLength، ContentDisposition، ContentEncoding، CacheControl و Metadata منطبق |
| بررسی مستقل دسترسی | بارگذاری، دریافت، لینک امضاشده، جلد عمومی و کتاب خصوصی موفق |
| پس از جابه‌جایی سرویس اصلی | Health Check موفق، خواندن ۸ شیء، نمایش جلد، دریافت EPUB و ورود به Console موفق |

Volume اولیه `ketabkadeh_miniodata` و Image قبلی حفظ شدند. در سیستم توسعه فعلی، `.env` به Volume مهاجرت‌یافته `ketabkadeh_miniodata_upgrade_test` اشاره می‌کند. این نام فقط مربوط به مهاجرت انجام‌شده است و نباید در نصب تازه یا فایل نمونه به‌عنوان مقدار پیش‌فرض وارد شود. آرشیو پشتیبان محلی در `%USERPROFILE%\ketabkadeh-backups\miniodata-20261209.tar.gz` نگهداری شده است و جزو مخزن نیست.

**روش ایمن پشتیبان‌گیری و بازیابی:**

1. نوشتن داده را متوقف کنید و از پایگاه داده و Volume ذخیره‌سازی در وضعیت سازگار نسخه پشتیبان بگیرید. در مهاجرت ثبت‌شده، بک‌اند و MinIO هنگام تهیه آرشیو MinIO متوقف شدند؛ پشتیبان مستقل PostgreSQL در این آزمون ثبت نشده است.
2. نام Volume متصل را با `docker compose config` و `docker volume inspect` بررسی کنید. خروجی کامل Compose ممکن است کلیدهای محرمانه داشته باشد؛ آن را منتشر نکنید.
3. Volume اصلی را فقط خواندنی به کانتینر ابزار پشتیبان‌گیری متصل کنید، آرشیو را خارج از مخزن نگه دارید و قابلیت خواندن آن را بررسی کنید.
4. ابتدا آرشیو را در Volume جدید بازیابی کنید، نه روی داده اصلی. سرویس آزمایشی را با نام و شبکه/پورت مناسب و بدون دسترسی به Volume اصلی اجرا کنید.
5. محتوا، هش، سیاست Bucket، متادیتا، لینک‌های امضاشده و دسترسی برنامه را مقایسه کنید. اصلاح تنظیم LDAP فقط در صورت مشاهده همان ناسازگاری و پس از بررسی نیازهای احراز هویت انجام شود.
6. پس از تأیید و توقف نوشتن در سرویس اصلی، Volume تأییدشده را انتخاب و سرویس را راه‌اندازی کنید. برای بازگشت، داده‌های جدید پس از مهاجرت باید با نسخه قبلی سازگار یا بازیابی شوند؛ Volume قدیمی لزوماً آخرین وضعیت را ندارد.

در مهاجرت فعلی، Compose درباره Volume از قبل ایجادشده و خارج از مدیریت خود هشدار داد. این هشدار مانع اجرای ثبت‌شده نشد؛ Volume دستی به‌عنوان `external: true` تعریف نشده است. از `docker compose down -v`، حذف Volume و پاک‌سازی بی‌بررسی Volumeهای Docker خودداری کنید. آرشیوها، داده‌ها و کلیدها نباید در Git قرار گیرند.

### نشانی‌های محلی

| بخش | نشانی |
|---|---|
| فروشگاه | http://localhost/ |
| مدیریت | http://localhost/admin/ |
| Swagger UI | http://localhost/api/v1/docs/ |
| OpenAPI Schema | http://localhost/api/v1/schema/ |
| Health Check | http://localhost/api/v1/health/ |
| Sitemap | http://localhost/sitemap.xml |
| Robots | http://localhost/robots.txt |
| MinIO API | http://localhost:9000/ |
| MinIO Console | http://localhost:9001/ |
| Build آزمایشی فرانت‌اند | http://localhost:3001/ (profile audit) |

### توقف، اجرای مجدد و عیب‌یابی

```bash
docker compose --profile audit stop
docker compose up -d
docker compose ps -a
docker compose logs --tail=100 backend
docker compose logs --tail=100 frontend
```

Volumeهای PostgreSQL و MinIO داده‌های پایدار را نگه می‌دارند. از `docker compose down -v` یا حذف Volumeها در محیط دارای داده مهم خودداری کنید. برای بررسی تداخل پورت‌های MinIO در Windows:

```cmd
netsh interface ipv4 show excludedportrange protocol=tcp
```

پیش از تغییر شبکه علت تداخل را بررسی کنید. برای آزمون سلامت API:

```bash
curl http://localhost/api/v1/health/
```

## ۶. تنظیمات محیطی

مرجع نمونه: [.env.example](.env.example). این فایل مقادیر غیرمحرمانه نمونه دارد. برای Staging و Production از [اسکریپت تولید تنظیمات](docs/create_env.py) و [راهنمای محیط‌ها](docs/ENVIRONMENTS.md) استفاده کنید. فایل‌های `.env`، `staging.env` و `production.env` واقعی نباید ثبت شوند.

| گروه | متغیرها |
|---|---|
| Django | DJANGO_SETTINGS_MODULE، SECRET_KEY، ALLOWED_HOSTS |
| PostgreSQL | POSTGRES_DB، POSTGRES_USER، POSTGRES_PASSWORD، POSTGRES_HOST، POSTGRES_PORT |
| Redis | REDIS_URL |
| MinIO | MINIO_ENDPOINT، MINIO_PUBLIC_URL، MINIO_PUBLIC_ENDPOINT، MINIO_ACCESS_KEY، MINIO_SECRET_KEY، MINIO_BUCKET، MINIO_DATA_VOLUME (اختیاری) |
| JWT | JWT_SIGNING_KEY، JWT_ACCESS_MINUTES، JWT_REFRESH_DAYS، AUTH_COOKIE_SECURE |
| پرداخت | PAYMENT_SANDBOX_ENABLED |
| HTTPS و HSTS | SECURE_SSL_REDIRECT، SECURE_HSTS_INCLUDE_SUBDOMAINS، SECURE_HSTS_PRELOAD |
| مسیر گواهی محلی | PRODUCTION_TLS_DIR (فقط Production) |
| تنظیمات فرانت‌اند | NEXT_PUBLIC_SITE_URL، API_INTERNAL_URL، USE_MOCK_API، NEXT_PUBLIC_MINIO_BUCKET، NEXT_PUBLIC_MINIO_PUBLIC_URL |

پیکربندی Next.js در محیط اجرای فرانت‌اند و Compose انجام می‌شود. مقادیر محلی مورد استفاده در آزمون‌ها:

```env
NEXT_PUBLIC_SITE_URL=http://localhost
API_INTERNAL_URL=http://backend:8000/api/v1
USE_MOCK_API=false
```

متغیرهای عمومی MinIO در Compose از `MINIO_BUCKET` و `MINIO_PUBLIC_URL` تأمین می‌شوند. `frontend/lib/cover.ts` مسیر جلدهای متعلق به Bucket و مبدأ مجاز را به `/media/covers/` تبدیل می‌کند. `frontend/next.config.ts` مسیر API را از `API_INTERNAL_URL` و مسیر جلد را از Bucket محیط می‌سازد. فایل‌های محیطی از زمینه Build بک‌اند و فرانت‌اند مستثنا شده‌اند؛ این تغییر Imageهای قدیمی را پاک نمی‌کند. برای استقرار عمومی، دامنه واقعی HTTPS، تنظیمات مبدأ مجاز، نشانی عمومی ذخیره‌ساز و مقدار URL سایت در Build و Run باید متناسب با محیط تعیین شوند.

## ۷. سه محیط اجرایی

راهنمای کامل تولید کلیدها، گواهی TLS، نصب و آزمون: **[docs/ENVIRONMENTS.md](docs/ENVIRONMENTS.md)**.

| ویژگی | Development | Staging | Production محلی |
|---|---|---|---|
| فایل Compose تکمیلی | ندارد | `docker-compose.staging.yml` | `docker-compose.production.yml` |
| فایل تنظیمات | `.env` | `staging.env` | `production.env` |
| تنظیمات Django | development | staging | production |
| DEBUG | فعال | غیرفعال | غیرفعال |
| Next.js | Development | Production Build | Production Build |
| Gunicorn | Reload | بدون Reload | دو Worker، بدون Reload |
| نشانی فروشگاه | http://localhost | http://127.0.0.1:18081 | https://127.0.0.1:18443 |
| MinIO عمومی | http://localhost:9000 | http://127.0.0.1:19002 | https://127.0.0.1:19004 |
| پرداخت آزمایشی | فعال | فعال در آزمون | غیرفعال |
| کوکی امن | غیرفعال در آزمون | غیرفعال در آزمون HTTP | اجباری |
| HTTPS Redirect | الزامی نیست | غیرفعال در آزمون HTTP | فعال |
| HSTS | غیرفعال | غیرفعال | یک سال؛ زیردامنه و Preload اختیاری |

Staging و Production در آزمون‌های ثبت‌شده شبکه، Volumeهای PostgreSQL و MinIO و کلیدهای مستقل داشتند. هر دو محیط با کاتالوگ خالی شروع شدند و کد برنامه در Image قرار گرفت، نه Bind Mount کد میزبان.

### Staging

در Windows CMD پس از آماده‌سازی فایل تنظیمات Development و در صورت نبود فایل `staging.env`:

```cmd
py -3 docs\create_env.py staging
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml config --quiet
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml up -d --build backend
```

پس از آماده‌شدن Gunicorn و تکمیل Migrationها:

```cmd
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml up -d --build nginx frontend
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml exec backend pytest -q --ds=config.settings.staging
```

نتیجه ثبت‌شده: `135 passed in 15.47s`. ثبت‌نام، ورود، خروج، پنل مدیریت، ایجاد کتاب و نمایش جلد در رابط کاربری بررسی شدند. مسیر بهینه‌سازی تصویر WebP و AVIF نیز پاسخ موفق داد. خرید کامل در مرورگر Staging و HTTPS در این محیط آزمایش نشدند.

### Production محلی با HTTPS

در Windows CMD در صورت نبود فایل `production.env`:

```cmd
py -3 docs\create_env.py production --tls-dir "%USERPROFILE%\ketabkadeh-production-tls"
```

پیش از راه‌اندازی، مطابق [راهنمای محیط‌ها](docs/ENVIRONMENTS.md) گواهی `server.crt` و کلید `server.key` را خارج از مخزن بسازید و اعتبار گواهی و تطابق IP را بررسی کنید. گواهی محلی ۳۰روزه و Self-signed است. اگر گواهی موجود یا منقضی است، بدون بررسی آن را بازنویسی نکنید.

```cmd
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml config --quiet
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml up -d --build backend
```

پس از آماده‌شدن Gunicorn:

```cmd
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml up -d --build nginx frontend
```

| آزمون Production محلی | نتیجه ثبت‌شده |
|---|---|
| شبکه و Volume مستقل، هر شش سرویس | موفق |
| Migration، collectstatic و Gunicorn | موفق؛ ۱۵۴ فایل استاتیک و دو Worker |
| Next.js Build | موفق؛ تولید ۱۳ از ۱۳ صفحه استاتیک |
| فروشگاه HTTPS | 200 با `curl --cacert` |
| هدایت HTTP روی پورت 18082 | 308 به HTTPS |
| MinIO HTTPS | Health 200 |
| API عمومی و مسیر داخلی Next.js | 200 |
| هدرهای امنیتی فروشگاه و API | HSTS، nosniff، DENY، Referrer-Policy و COOP |
| کوکی CSRF مدیریت | Secure و SameSite=Lax |
| ثبت‌نام، ورود، حفظ نشست در Refresh، خروج | موفق طبق آزمون دستی کاربر |
| دانلود امضاشده HTTPS | موفق طبق تأیید کاربر؛ لاگ کامل دریافت نشد |
| تصویر عمومی، Rewrite و Next Image | 200، 200، 200 image/webp |
| مسدودسازی Sandbox | هر سه View پاسخ 403 با کد sandbox_disabled |
| `check --deploy` | بدون خطا؛ دو هشدار W005 و W021 |

در آزمون دانلود، تابع واقعی ساخت لینک به کار رفت؛ فرایند کامل خرید در Production آزمایش نشد. آزمون Sandbox با APIRequestFactory و احراز هویت اجباری در سطح View انجام شد، نه یک خرید HTTP انتهابه‌انتها. تنظیم Secure برای JWT بررسی شد، اما ویژگی‌های واقعی کوکی JWT در مرورگر مستقیماً اندازه‌گیری نشدند.

فقط Nginx روی Loopback میزبان منتشر می‌شود. درگاه داخلی API روی 8080 منتشر نمی‌شود و Nginx مقدار `X-Forwarded-Proto` را خودش تعیین می‌کند. MinIO Console در Production منتشر نشده است. ثبت Access Log عمومی Nginx برای مسیر MinIO غیرفعال شده است تا query لینک‌های امضاشده در آن ثبت نشود؛ این اقدام تضمین نمی‌کند که لینک در هیچ لاگ دیگری وجود نداشته باشد.

```cmd
curl.exe --cacert "%USERPROFILE%\ketabkadeh-production-tls\server.crt" -I https://127.0.0.1:18443/
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml exec backend python manage.py check --deploy
```

هشدارهای HSTS زیردامنه‌ها و Preload عمداً باقی مانده‌اند؛ مرورگر ممکن است به گواهی محلی اعتماد نکند و HSTS عموماً روی IP اعمال نمی‌شود. آزمون HTTPS با گواهی محلی و اعتبارسنجی صریح انجام شد. این محیط استقرار عمومی نیست؛ پرداخت واقعی نیز پیاده‌سازی نشده است.

### توقف محیط‌های مستقل

```cmd
docker compose --env-file staging.env -p ketabkadeh-staging -f docker-compose.yml -f docker-compose.staging.yml down
docker compose --env-file production.env -p ketabkadeh-production -f docker-compose.yml -f docker-compose.production.yml down
```

هر دو محیط در پایان آزمون متوقف شدند. در هر مورد شش کانتینر و شبکه حذف شدند و Volumeها با استفاده از `down` بدون `-v` حفظ شدند. اسکریپت تولید تنظیمات برای نصب‌های آینده تهیه شده و ساخت فایل‌های آن طبق تأیید کاربر انجام شده است؛ خروجی کامل آزمون اعتبارسنجی اسکریپت در دسترس نیست. از بازتولید کلیدها روی Volumeهای موجود خودداری کنید.

## ۸. قرارداد API و Swagger

پیشوند API برابر `/api/v1/` است. داده اصلی به‌صورت JSON عرضه می‌شود؛ درگاه آزمایشی می‌تواند HTML برگرداند. نسخه مستندات 1.0.0 است.

- [Swagger UI محلی](http://localhost/api/v1/docs/)
- [OpenAPI Schema محلی](http://localhost/api/v1/schema/)
- [قرارداد فنی](docs/CONTRACT.md)
- [نمونه‌های تاریخی API](docs/api-samples.json)

| گروه | عملیات مستندشده |
|---|---:|
| Accounts | 7 |
| Authors | 1 |
| Books | 2 |
| Cart | 5 |
| Categories | 2 |
| Downloads | 1 |
| Orders | 4 |
| Payments | 3 |
| Publishers | 1 |
| Reviews | 2 |
| SEO | 2 |
| مجموع | 30 |

نمونه مسیرهای عمومی تأییدشده: `/api/v1/books/`، `/api/v1/books/{slug}/`، `/api/v1/publishers/{slug}/`، `/api/v1/reviews/{slug}/`، `/api/v1/seo/sitemap/`. برای همه عملیات، مسیر، متد، پارامترها و بدنه درخواست از Schema جاری خوانده شود؛ نمونه‌های قدیمی جایگزین آن نیستند.

```bash
docker compose exec backend python manage.py spectacular --validate --fail-on-warn --file /tmp/ketabkadeh-schema.yml
```

آخرین اعتبارسنجی بدون خطا و هشدار بود. Swagger UI نیز نمایش داده شد. احراز هویت مبتنی بر کوکی HttpOnly و CSRF است؛ نمایش Authorize به معنای آزمون مستقل تمام عملیات محافظت‌شده نیست. ساختار پاسخ خطا ممکن است بر اساس View یا Exception تفاوت داشته باشد.

## ۹. معماری فرانت‌اند و راهبرد رندر

| مسیر | راهبرد | دلیل |
|---|---|---|
| `/` | ISR با بازاعتبارسنجی ۶۰ ثانیه، تعامل کاتالوگ سمت Client | سرعت HTML عمومی و تازگی دوره‌ای |
| `/book/[slug]` | SSG برحسب درخواست همراه ISR، ۶۰ ثانیه | HTML و متادیتای قابل نمایه‌سازی |
| `/author/[slug]` | SSR | اطلاعات و فیلتر پویا |
| `/publisher/[slug]` | SSR | کتاب‌های ناشر و Query String |
| `/category/[...slug]` | SSR | دسته درختی، فیلتر و صفحه‌بندی |
| `/search` | SSR همراه تعامل Client | وابسته به عبارت جست‌وجو، noindex |
| `/cart` | پوسته استاتیک و CSR | وضعیت خصوصی سبد |
| `/account` و `/account/orders` | پوسته استاتیک و CSR | داده وابسته به نشست |
| `/account/checkout` | پوسته استاتیک و CSR | فرم و فرایند خرید؛ Suspense |
| `/login` و `/register` | پوسته استاتیک و فرم تعاملی | احراز هویت و اعتبارسنجی |
| `/sitemap.xml` | پویا | فهرست جاری صفحات عمومی |
| `/robots.txt` | استاتیک | سیاست عمومی خزش |

ISR به معنای بازتولید وابسته به درخواست است، نه تازه‌سازی قطعی رأس هر دقیقه. اطلاعات خصوصی در کش عمومی قرار نمی‌گیرند. جزئیات راهبردها، لایه‌ها و سیاست کش در [مستند رندر](docs/rendering-strategy.md) توضیح داده شده است.

## ۱۰. SEO و دسترس‌پذیری

- متادیتای پویا: Title، Description، Canonical و Open Graph از داده API برای صفحات عمومی کتاب، نویسنده، دسته و ناشر.
- JSON-LD: Book، Offer، AggregateRating در صورت وجود داده مناسب، BreadcrumbList و Organization برای ناشر.
- Sitemap پویا با کتاب، نویسنده، ناشر، دسته و صفحه اصلی؛ حذف کتاب‌های غیرفعال یا غیرقابل نمایه‌شدن.
- robots.txt و سیاست noindex برای صفحات خصوصی و نتایج فیلترشده؛ noindex جایگزین امنیت نیست.
- اسلاگ فارسی خوانا و هدایت ۳۰۱ برای تغییر اسلاگ کتاب، نویسنده و دسته؛ مدیریت زنجیره و بازگشت به اسلاگ قبلی.
- Query String برای جست‌وجو، فیلتر و صفحه‌بندی، همراه سیاست Canonical/noindex.
- فیلدهای مدیریتی `seo_title`، `seo_description`، `cover_alt` و `is_indexable`.
- صفحه ۴۰۴ فارسی با وضعیت HTTP مناسب؛ حفظ صفحه کتاب فعالِ ناموجود و غیرفعال‌کردن خرید نسخه ناموجود.
- بهینه‌سازی تصویر با Next Image، AVIF/WebP، ابعاد جلد، اولویت تصاویر مهم و فونت محلی.

آزمون JSON-LD صفحه کتاب بدون خطا و هشدار گزارش شد. این نتیجه به نمونه آزمون محدود است. جزئیات شواهد در [SEO Stage 06](docs/seo-stage-06.md) ثبت شده‌اند.

### جست‌وجوی تمام‌متن فارسی (امتیاز اختیاری)

در `backend/apps/catalog/search.py` جستجو با `SearchVector`، `SearchQuery` و `SearchRank` خود PostgreSQL انجام می‌شود.
عنوان، نویسنده/مترجم، ناشر و توضیحات به‌ترتیب وزن A، B، C و D دارند. حالت `simple` به‌همراه
یکسان‌سازی حروف فارسی/عربی، رقم‌ها، اعراب و نیم‌فاصله، بدون وابستگی به افزونه زبان فارسی استفاده شده است.
همه واژه‌ها باید تطبیق داشته باشند؛ آخرین واژه از دو نویسه به بالا به‌صورت پیشوند نیز تطبیق می‌خورد.
پیشنهادهای هنگام تایپ از همان API استفاده می‌کنند. مرتب‌سازی پیش‌فرض جستجو بر اساس ارتباط است.

در `SearchBox` درخواست پیشنهاد پس از ۲۵۰ میلی‌ثانیه توقف تایپ ارسال می‌شود.
نتایج موفق (حتی نتیجه خالی) تا ۳۰ ثانیه در حافظه همان مؤلفه و حداکثر برای ۳۰ عبارت نگهداری می‌شوند؛
درخواست قبلی با تغییر عبارت یا بسته شدن پیشنهادها لغو می‌شود. خطاها کش نمی‌شوند و امکان تلاش مجدد وجود دارد.
تایپ ترکیبی (IME) تا پایان ترکیب درخواست نمی‌فرستد؛ انتخاب پیشنهاد با صفحه‌کلید و لمس امکان‌پذیر است.
آزمون کش: `docker compose exec frontend node --experimental-strip-types --test tests/search-cache.test.mjs`.
بردار جستجو هنگام درخواست محاسبه می‌شود تا تغییر نام نویسنده یا ناشر فوراً در نتایج قابل مشاهده باشد.
برای کاتالوگ بزرگ، بردار ذخیره‌شده و شاخص GIN گزینه توسعه بعدی هستند؛ این نسخه ریشه‌یابی فارسی یا اصلاح غلط املایی ندارد.
آزمون‌های جدید جستجو در `backend/tests/test_catalog_api.py` قرار دارند و نتیجه باید در محیط PostgreSQL تأیید شود.

### حالت تاریک (امتیاز اختیاری)

در سربرگ فروشگاه سه حالت سیستم، روشن و تاریک وجود دارد. انتخاب صریح کاربر با کلید `ketabkadeh-theme` در `localStorage` ذخیره می‌شود؛ انتخاب سیستم آن را حذف می‌کند. CSS از `prefers-color-scheme` برای حالت سیستم استفاده می‌کند و تغییرات سیستم بدون درخواست شبکه اعمال می‌شوند. اسکریپت ثابت `themeBootstrap` در `app/layout.tsx` انتخاب ذخیره‌شده را پیش از نمایش صفحه اعمال می‌کند؛ `ThemeSwitch` با `useSyncExternalStore` وضعیت را پس از hydration و بین زبانه‌ها هماهنگ می‌کند.

رنگ‌ها در `app/globals.css` تعریف شده‌اند؛ رنگ زمینه، متن، فرم‌ها، دکمه‌ها و صفحه کتاب به متغیرهای معنایی متصل‌اند. تصاویر جلد بدون فیلتر باقی می‌مانند. این قابلیت فقط فرانت‌اند است و معماری رندر، API و پایگاه داده را تغییر نمی‌دهد.

آزمون: `docker compose exec frontend node --experimental-strip-types --test tests/theme.test.mjs tests/search-cache.test.mjs`. تغییر تم، ماندگاری بعد از Refresh، پیروی از تنظیم سیستم و خوانایی صفحات اصلی، کتاب، حساب و سبد خرید باید در مرورگر نیز بررسی شوند.

### برنامه وب پیش‌رونده (PWA، امتیاز اختیاری)

`app/manifest.ts` نام، زبان فارسی، راست‌به‌چپ، محدوده و آیکون‌های PNG با اندازه ۱۹۲ و ۵۱۲ (به‌همراه نسخه maskable) را تعریف می‌کند. `PwaRegistration` در مرورگرهای پشتیبان و بستر امن (HTTPS معتبر یا localhost) فایل `public/sw.js` را ثبت می‌کند. نصب از منوی مرورگر در صورت پشتیبانی دستگاه امکان‌پذیر است.

سیاست Service Worker عمداً محدود است: فقط `offline.html` ثابت در Cache Storage ذخیره می‌شود. در ناوبری مستقیم صفحات عمومی (خانه، کتاب، نویسنده، ناشر، دسته و جستجو) ابتدا شبکه استفاده می‌شود و در صورت شکست اتصال، صفحه آفلاین با وضعیت ۵۰۳ نمایش داده می‌شود. پاسخ‌های API، فایل دانلود، حساب، سبد و پرداخت، HTML شخصی و دارایی‌های Next.js در Cache Storage ذخیره نمی‌شوند. خطاهای HTTP مانند ۴۰۴ جایگزین نمی‌شوند. این نسخه کاتالوگ آفلاین یا خرید آفلاین ارائه نمی‌دهد. با تغییر محتوای آفلاین باید نسخه کش در `sw.js` افزایش یابد؛ هنگام فعال‌سازی فقط کش‌های قدیمی با پیشوند خود پروژه حذف می‌شوند.

آزمون خودکار: `docker compose exec frontend node --experimental-strip-types --test tests/*.test.mjs`. آزمون دستی: در Chrome روی `http://localhost` از DevTools > Application وضعیت Manifest، Service Workers و Cache Storage را بررسی کنید؛ پس از فعال شدن Worker با Offline و Refresh معمولی یک صفحه عمومی، صفحه آفلاین باید ظاهر شود. سپس شبکه را وصل کنید و صفحه را دوباره بارگذاری کنید. نصب روی موبایل نیازمند HTTPS معتبر (یا محیط localhost همان دستگاه) است. در صورت عدم نیاز به PWA در توسعه می‌توان Worker را از DevTools لغو ثبت کرد؛ با باز کردن مجدد سایت ثبت می‌شود.

## ۱۱. کارایی و Lighthouse

آزمون دستی موبایل صفحه کتاب «بوف کور» پس از آخرین اصلاحات فرانت‌اند، روی Build بهینه‌شده پورت ۳۰۰۱ متصل به بک‌اند Development در شب ۹ تا ۱۰ دسامبر ۲۰۲۶ تکرار شد.

| معیار | آزمون ۸ دسامبر | آزمون نهایی دستی |
|---|---:|---:|
| Performance | 97 | 97 |
| Accessibility | 100 | 100 |
| Best Practices | 96 | 96 |
| SEO | 100 | 100 |
| FCP | 0.8 s | 0.8 s |
| LCP | 2.7 s | 2.7 s |
| TBT | 30 ms | 40 ms |
| CLS | 0 | 0.001 |
| Speed Index | 0.8 s | 0.8 s |

امتیازهای ثبت‌شده Performance و SEO از حداقل عددی ۹۰ دانشگاه بالاترند. LCP هنوز بالاتر از هدف ۲٫۵ ثانیه است. گزارش نهایی دستی هشدار محدودیت زمانی Lighthouse دارد؛ احتمال ناقص بودن نتایج وجود دارد. مشاهده درخواست‌های Network در شرایط عادی کندی جدی نشان نداد، اما علت قطعی هشدار تعیین نشد. این اعداد معیار آزمایشگاهی یک صفحه‌اند، نه داده کاربران واقعی یا تضمین کارایی کل فروشگاه.

### اجرای دستی و خودکار

```bash
docker compose --profile audit up -d --build --no-deps web-prod
docker compose --profile audit logs --tail=80 web-prod
```

پس از آماده‌شدن Next.js، صفحه `http://localhost:3001/book/بوف-کور` را در Chrome باز کنید و در DevTools > Lighthouse حالت Navigation و Mobile و چهار دسته ارزیابی را انتخاب کنید. گزارش HTML را ذخیره کنید و پیش از انتشار آن از نظر اطلاعات شخصی و محرمانه بررسی کنید.

برای اجرای خودکار:

```bash
docker compose --profile audit run --rm --no-deps lighthouse
```

اجرای اخیر خودکار پس از نصب Chromium و Lighthouse با خطای Interstitial هنگام بارگذاری `http://localhost/` متوقف شد. اسکریپت [`run-audit.mjs`](docs/lighthouse/run-audit.mjs) اکنون به‌طور پیش‌فرض از `http://web-prod:3001` در شبکه Docker استفاده می‌کند، امکان تعیین `AUDIT_BASE_URL` و `AUDIT_BOOK_SLUG` را دارد، پاسخ API را کنترل می‌کند و هشدارها و گزارش‌ها را در `docs/lighthouse/runs/` با زیرپوشه تاریخ‌دار ذخیره می‌کند. Syntax اسکریپت با `node --check` تأیید شد؛ اجرای کامل نسخه اصلاح‌شده هنوز آزمایش نشده و رفع Interstitial قطعی نیست. نصب Chromium و Lighthouse به اینترنت نیاز دارد و نسخه Lighthouse در این روش ثابت نشده است.

[پوشه گزارش‌ها](docs/lighthouse/). گزارش دستی نهایی طبق تأیید کاربر با نام `book-mobile-final.report.html` ذخیره شده است؛ محتوای فایل برای انتشار هنوز مستقیماً بررسی نشده است. گزارش قبلی `localhost_3001-20261208T234913.html` نیز نیازمند بازبینی پیش از انتشار است. گزارش‌های جدید را بدون بررسی محتوای HTML و JSON وارد Git نکنید.

```bash
docker compose --profile audit stop web-prod
```

سرویس web-prod معادل استقرار کامل HTTPS Production نیست. برای جزئیات بیشتر [راهنمای محیط‌ها](docs/ENVIRONMENTS.md) را ببینید.

## ۱۲. خرید، پرداخت و امنیت دانلود

```mermaid
flowchart TD
    A[Select edition] --> B[Cart]
    B --> C[Create order]
    C --> D[Sandbox payment]
    D --> E{Verify result}
    E -->|Success| F[Paid order]
    E -->|Failure| G[Failure handling]
    F --> H[Print fulfillment]
    F --> I[Ebook grant]
    I --> J[Presigned URL]
```

قیمت واحد در OrderItem ثبت می‌شود تا تغییر قیمت نسخه، خرید قبلی را تغییر ندهد. موجودی چاپی در فرایند ثبت سفارش و لغو مطابق منطق بک‌اند مدیریت می‌شود. وضعیت سفارش `pending`، `paid` یا `cancelled` و وضعیت پرداخت `pending`، `ok` یا `nok` است. وضعیت مستقل `shipping_status` پس از پرداخت سفارش چاپی به `preparing` می‌رسد و مدیر در فهرست سفارش‌ها با عملیات گروهی به‌ترتیب آن را به `shipped` و `delivered` تغییر می‌دهد. سفارش دیجیتال یا پرداخت‌نشده در `not_started` می‌ماند. وضعیت پرداخت و مجوز دانلود تغییر نمی‌کنند. Migration سفارش‌های چاپی پرداخت‌شده قدیمی را به `preparing` منتقل می‌کند؛ مدیر باید وضعیت واقعی ارسال‌های قدیمی را بررسی کند.

پس از پرداخت موفق، مجوز دانلود به Order و Edition مرتبط می‌شود. مالک از طریق `Order.user` مشخص می‌شود. فایل الکترونیکی خصوصی است.

| سیاست دانلود | مقدار پیش‌فرض |
|---|---|
| اعتبار مجوز | ۷ روز |
| حداکثر صدور لینک | ۳ مرتبه |
| اعتبار لینک امضاشده | ۵ دقیقه |

مالکیت، پرداخت موفق، زمان انقضا، تعداد صدور و وجود فایل در فرایند دانلود کنترل می‌شوند. قفل تراکنشی برای صدور هم‌زمان استفاده می‌شود. پاسخ لینک خصوصی و بدون کش عمومی است. سقف سه مرتبه مربوط به صدور لینک است، نه شمارش واقعی دانلود فایل؛ لینک تا پایان اعتبار می‌تواند مجدداً استفاده شود.

## ۱۳. امنیت و حریم خصوصی

- مدل User سفارشی، هش گذرواژه با Argon2، JWT در کوکی HttpOnly، Access Token پیش‌فرض ۱۵ دقیقه و Refresh Token هفت روز.
- کنترل CSRF برای درخواست‌های حساس، اعتبارسنجی سمت سرور و محدودسازی نرخ درخواست.
- کنترل مالکیت سبد، سفارش و مجوز دانلود.
- اصلاحیه مدیریت نظرات و noindex جست‌وجو: آزمون‌های جدید اضافه شده‌اند؛ نتایج ثبت‌شده قبلی مربوط به قبل از این اصلاحیه‌اند و اجرای مجدد CI لازم است.
- نظرات جدید و ویرایش‌شده تا تأیید مدیر در Django Admin عمومی نیستند و در میانگین امتیاز محاسبه نمی‌شوند. نظرات قبلی در Migration به‌عنوان نظرات منتشرشده حفظ می‌شوند. امتیاز صفحه کتاب با چرخه ISR به‌روز می‌شود.
- نام نمایشی نظر از نام کوچک کاربر استخراج می‌شود؛ در نبود نام، «کاربر کتابکده» نمایش داده می‌شود و موبایل به‌عنوان نام جایگزین منتشر نمی‌شود.
- فایل‌های واقعی `.env`، `staging.env` و `production.env` باید از Git خارج بمانند؛ گواهی و کلید خصوصی TLS خارج از مخزن نگهداری می‌شوند. الگوهای .dockerignore از ورود فایل‌های محیطی به Build جدید جلوگیری می‌کنند. آزمون Stage با Gitleaks جایگزین ممیزی کامل تاریخچه یا امنیت نیست.
- امنیت محیط عملیاتی به HTTPS، پیکربندی دامنه، کلیدهای امن و سیاست نگهداری داده وابسته است.

## ۱۴. مدل داده و ERD

مدل واقعی پروژه دارای ۱۵ مدل اصلی غیرانتزاعی در هفت ماژول است. `SlugModel` انتزاعی است و جدول مستقل ندارد. تمام PKهای مدل‌ها `BigAutoField` هستند. جدول‌های داخلی Django و روابط گروه‌ها و مجوزها خارج از دامنه نمودار فروشگاه هستند.

```mermaid
erDiagram
    accounts_user ||--o| cart_cart : owns
    accounts_user ||--o{ orders_order : places
    accounts_user ||--o{ reviews_review : writes
    catalog_publisher ||--o{ catalog_book : publishes
    catalog_category ||--o{ catalog_book : classifies
    catalog_category o|--o{ catalog_category : parent_of
    catalog_book ||--o{ catalog_bookauthor : has
    catalog_author ||--o{ catalog_bookauthor : contributes
    catalog_book ||--o{ catalog_edition : includes
    catalog_book ||--o{ reviews_review : receives
    cart_cart ||--o{ cart_cartitem : contains
    catalog_edition ||--o{ cart_cartitem : selected_in
    orders_order ||--o{ orders_orderitem : contains
    catalog_edition ||--o{ orders_orderitem : purchased_as
    orders_order ||--o| payments_payment : has
    orders_order ||--o{ payments_downloadgrant : grants
    catalog_edition ||--o{ payments_downloadgrant : authorizes
    seo_slugredirect {
        bigint id PK
        varchar(500) old_path UK
        varchar(500) new_path
        datetime created_at
    }
```

**[ERD کامل با فیلدها، نام جدول‌ها، کلیدها، قیود و سیاست حذف](docs/ERD.md)**

### نتیجه اعتبارسنجی ساختاری PostgreSQL (۹ دسامبر ۲۰۲۶)

| بررسی | نتیجه |
|---|---|
| مدل‌های اصلی و جدول‌های موردانتظار | ۱۵ از ۱۵ |
| PK در متادیتای Django | ۱۵ BigAutoField |
| جدول مفقود | صفر |
| قیود صریح نام‌گذاری‌شده | ۷ از ۷ |
| کلید خارجی منطبق | ۱۷ از ۱۷ |
| کلید خارجی مفقود یا غیرمنتظره | صفر |

این آزمون‌ها خواندنی بودند و داده‌ای را تغییر ندادند. وجود نام قیود و تطابق ستون و جدول مبدأ/مقصد FK تأیید شده است؛ اجرای عملی تمام قیود، انواع فیزیکی همه ستون‌ها، یکتایی‌های ضمنی و نمایش GitHub Mermaid هنوز جداگانه بررسی نشده‌اند.

### تفاوت‌های طراحی با مدل پیشنهادی دانشگاه

| تصمیم یا تفاوت | دلیل یا اثر |
|---|---|
| Book جدا از Edition | قیمت، موجودی و فایل مستقل نسخه |
| BookAuthor با role | رابطه چندبه‌چند؛ تفکیک نویسنده و مترجم، یکتایی کتاب/نویسنده/نقش |
| Category.parent | درخت ساده با والد اختیاری و PROTECT |
| cover_alt، ابعاد جلد و زمان ایجاد/ویرایش | SEO، کاهش CLS، مرتب‌سازی و lastmod |
| Cart یک‌به‌یک با User | حداکثر یک سبد برای کاربر |
| Order.code، subtotal و shipping؛ OrderItem.title و format | شناسه سفارش، تفکیک مبلغ و نگهداری اطلاعات خرید |
| Payment یک‌به‌یک با Order و بدون gateway/ref_id | مدل ساده پرداخت شبیه‌سازی‌شده |
| DownloadGrant متصل به Order و Edition، بدون FK مستقل User یا OrderItem | مالکیت از سفارش؛ token و شمارنده صدور |
| Review دارای comment، created_at و is_approved | نظرات جدید یا ویرایش‌شده پس از تأیید مدیر عمومی می‌شوند |
| SlugRedirect مستقل و بدون FK | نگاشت مسیرهای عمومی انواع صفحات |
| Edition.price عدد صحیح و مبالغ سفارش/پرداخت DecimalField(12,0) | محاسبه پولی دقیق و بدون رقم اعشار |
| سال انتشار شمسی | اطلاعات کتاب ایرانی، مستقل از زمان UTC |

جزئیات تفاوت‌ها در ERD مستند شده‌اند. این تصمیم‌ها توضیح فنی‌اند و به معنی تأیید استاد نیستند. در صورت نیاز به تغییر دامنه، هماهنگی با استاد لازم است. حذف برخی رکوردها به دلیل CASCADE ممکن است داده‌های وابسته را حذف کند؛ حذف نسخه دارای OrderItem با PROTECT محدود شده است.

## ۱۵. آزمون‌ها و کنترل کیفیت

```bash
docker compose exec backend pytest -q
docker compose exec backend ruff check .
docker compose exec backend ruff format --check .
docker compose exec backend python manage.py check
docker compose exec backend python manage.py makemigrations --check --dry-run
docker compose exec frontend npx tsc --noEmit
docker compose exec frontend npx eslint . --max-warnings=0
docker compose exec frontend npm audit
```

اجرای نهایی Development پس از تغییرات سه محیط و فرانت‌اند: `135 passed in 32.29s`؛ Ruff Lint بدون خطا، ۸۷ فایل مطابق قالب Ruff، Django Check بدون خطا، Migration Check بدون تغییر ثبت‌نشده و TypeScript و ESLint موفق بودند. Staging نیز `135 passed in 15.47s` و Clean Test `135 passed in 32.73s` ثبت کردند. آزمون کامل Pytest در Production اجرا نشد؛ در آن محیط آزمون‌های اختصاصی امنیت و عملکرد اجرا شدند. چهار آزمون اختصاصی حریم خصوصی نظرات نیز موفق بودند. آزمون‌ها حوزه‌های حساب کاربری، کاتالوگ، سبد، سفارش، پرداخت، دانلود، مجوزها و SEO را پوشش می‌دهند. نتیجه npm audit در آخرین بررسی بدون آسیب‌پذیری گزارش‌شده بود؛ این نتیجه با گذر زمان تغییر می‌کند. ممیزی مستقل وابستگی‌های Python انجام نشده است.

برای بررسی تغییرات Stage شده در Windows CMD:

```cmd
docker run --rm -v "%cd%:/repo" -w /repo zricethezav/gitleaks:latest git --staged --redact
```

در بررسی ثبت‌شده Commit `a3db605` موردی شناسایی نشد. تغییرات جاری هنوز نیازمند اسکن Stage هستند. این دستور فقط تغییرات Stage شده را بررسی می‌کند.

### آزمون راه‌اندازی مستقل با داده‌های خالی (Clean Test)

این آزمون در ۹ دسامبر ۲۰۲۶ با فایل [`docker-compose.clean-test.yml`](docker-compose.clean-test.yml) و نام پروژه `ketabkadeh-clean` انجام شد. شبکه و Volumeهای PostgreSQL و MinIO از محیط اصلی مستقل بودند. فایل تنظیمات `.env` و کد منبع میزبان مشترک بودند؛ بنابراین آزمون جایگزین نصب روی یک ماشین کاملاً تازه یا محیط Staging/Production نیست.

| جزء | محیط Clean Test |
|---|---|
| نام پروژه | `ketabkadeh-clean` |
| شبکه | `ketabkadeh-clean_default` |
| Volume پایگاه داده | `ketabkadeh-clean_pgdata` |
| Volume MinIO | `ketabkadeh_clean_miniodata_v2` |
| نشانی فروشگاه | http://localhost:18080/ |
| MinIO API / Console | http://localhost:19000/ و http://localhost:19001/ |

پیش از آزمون ثبت‌شده، نبود هر دو Volume آزمایشی تأیید شد. دستورهای زیر ترتیب اجرای همان آزمون را نشان می‌دهند. برای تکرار آزمون از صفر باید ابتدا از مستقل و خالی بودن Volumeهای آزمایشی اطمینان حاصل شود. دستورهای زیر به Imageهای موجود نیاز دارند و ساخت بدون کش را آزمایش نمی‌کنند.

```bash
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml config --quiet
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml up -d --no-build --pull never db redis minio
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml up -d --build --no-deps backend
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml logs --no-color backend
```

پس از آماده‌شدن بک‌اند:

```bash
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml exec backend python -c "import urllib.request; r=urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health/',timeout=10); print('HTTP Status:',r.status); print(r.read().decode()); assert r.status==200"
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml up -d --build --no-deps frontend nginx
```

پس از مشاهده فروشگاه روی پورت 18080، آزمون‌ها اجرا و محیط آزمایشی متوقف شد:

```bash
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml exec backend pytest -q
docker compose -p ketabkadeh-clean -f docker-compose.yml -f docker-compose.clean-test.yml down
```

| آزمون | نتیجه |
|---|---|
| اعتبارسنجی Compose آزمایشی | موفق |
| ساخت شبکه و Volumeهای خالی | موفق |
| راه‌اندازی PostgreSQL، Redis و MinIO | موفق |
| ایجاد Bucket، همه Migrationها و collectstatic | موفق |
| Gunicorn و Health API | HTTP 200، `{"status": "ok"}` |
| فرانت‌اند و Nginx | نمایش صفحه فارسی و کاتالوگ خالی مطابق انتظار |
| تست‌های بک‌اند | `135 passed in 32.73s` |
| جمع‌آوری | هر شش کانتینر و شبکه آزمایشی حذف شدند؛ Volumeها و Imageها باقی ماندند |

این آزمون ۹ مرحله برنامه‌ریزی‌شده Clean Test را تکمیل کرد. وابستگی‌های Python و npm از کش Build استفاده کردند؛ فایل‌های استاتیک میزبان نیز از قبل وجود داشتند. آزمون رابط کاربری با کاتالوگ خالی انجام شد، نه یک سناریوی خرید کامل در محیط آزمایشی. کارکرد خرید و دانلود در آزمون‌های قبلی محیط اصلی بررسی شده بود. اجرای مجدد با همین Volumeها لزوماً آزمون از صفر نیست. نام پروژه و هر دو فایل Compose را در تمام دستورهای مربوط به محیط آزمایشی حفظ کنید؛ از حذف Volume اصلی خودداری کنید. پس از تغییر تنظیمات جلد فرانت‌اند، Clean Test با کاتالوگ دارای جلد دوباره اجرا نشده است؛ هنگام تکرار، انطباق نشانی عمومی MinIO فرانت‌اند با پورت 19000 را نیز بررسی کنید.

## ۱۶. GitHub Actions

[Workflow](.github/workflows/ci.yml) با Push و Pull Request اجرا می‌شود: آماده‌سازی PostgreSQL و Redis، نصب وابستگی‌ها، Build و راه‌اندازی MinIO، ایجاد Bucket، Ruff، بررسی Django و Migration، Pytest، TypeScript، ESLint، npm audit و Build فرانت‌اند با API موقت.

در CI برای رفع خطای دریافت Image MinIO، نسخه `RELEASE.2025-10-15T17-29-55Z` از کد منبع upstream با Go ساخته می‌شود. ایجاد Bucket توسط `backend/scripts/create_bucket.py` انجام می‌شود. Compose محلی نیز اکنون با Dockerfile چندمرحله‌ای از همان نسخه منبع MinIO استفاده می‌کند. CI باینری را مستقیماً با Go می‌سازد و لزوماً ساخت Dockerfile محلی را آزمایش نمی‌کند.

آخرین اجرای موفق گزارش‌شده پیش از تغییرات جاری: Workflow شماره ۲۹، Succeeded (حدود ۲ دقیقه و ۵۲ ثانیه). [نتایج CI](https://github.com/rzaw00o-byte/ketabkadeh/actions). تغییرات جدید Staging/Production، تصاویر، اسکریپت Lighthouse و مستندات هنوز نیازمند Commit/Push و اجرای CI جدید هستند. موفقیت محلی جایگزین نتیجه CI برای Commit نهایی نیست.

## ۱۷. تصمیم‌های معماری و فنی

| انتخاب | دلیل و موازنه |
|---|---|
| Headless و DRF | جداسازی نمایش و منطق تجاری؛ نیازمند قرارداد API هماهنگ |
| Django ORM در برابر Prisma | هماهنگی با Python/Django و Migration؛ ORM پروژه در بک‌اند است |
| PostgreSQL به جای SQLite | تراکنش و روابط پایدار، اجرای واقعی روی سرویس مستقل |
| Redis | کش و محدودسازی درخواست؛ سرویس زیرساختی اضافه |
| Next.js App Router | ترکیب ISR، SSR و CSR، مسیریابی فایل‌محور و Metadata؛ ضرورت کنترل تازگی داده |
| TypeScript strict | تشخیص ناسازگاری نوع داده پیش از اجرا؛ جایگزین اعتبارسنجی سرور نیست |
| MinIO | تفکیک فایل از برنامه، S3 و Presigned URL؛ ساخت از نسخه منبع مشخص به جای Image قدیمی؛ وابستگی به شبکه و Build، نیازمند سیاست Bucket و حفاظت از Volume |
| JWT در کوکی HttpOnly | کاهش دسترسی مستقیم JavaScript به توکن؛ ضرورت محافظت CSRF |
| Argon2 | هش گذرواژه به‌جای ذخیره متن ساده |
| Sandbox | آزمون Verify و مسیر خرید بدون تراکنش مالی واقعی؛ غیرفعال در Production |
| Compose مستقل برای Staging و Production | شبکه، کلید و Volume مستقل؛ آزمون محلی بدون دست‌زدن به داده‌های Development |
| TLS و Reverse Proxy در Production | HTTPS عمومی محلی و API داخلی روی شبکه Docker؛ نیازمند اعتماد به گواهی و پیکربندی دامنه در استقرار عمومی |
| مسیر مشترک جلد | حذف وابستگی به نام ثابت Bucket و استفاده از بهینه‌سازی Next Image |

## ۱۸. استفاده از هوش مصنوعی

در توسعه پروژه از ChatGPT برای کمک به تحلیل نیازمندی‌ها، پیشنهاد و اصلاح کد، عیب‌یابی Docker و Next.js، توسعه آزمون‌ها، SEO، امنیت، Swagger و نگارش مستندات فنی استفاده شده است. کدهای پیشنهادی در محیط توسعه بررسی و اجرا شده‌اند و خطاها و نتایج آزمون در اصلاحات بعدی به کار رفته‌اند. مسئولیت بررسی نهایی، اعتبار نتایج و توانایی توضیح کدها و تصمیم‌ها در جلسه دفاع بر عهده توسعه‌دهنده است.

## ۱۹. مستندات و موارد باقی‌مانده

| مستند | کاربرد |
|---|---|
| [CONTRACT.md](docs/CONTRACT.md) | قرارداد فنی و محدودیت‌ها |
| [ERD.md](docs/ERD.md) | ساختار مدل‌ها و اعتبارسنجی PostgreSQL |
| [ENVIRONMENTS.md](docs/ENVIRONMENTS.md) | راه‌اندازی مستقل سه محیط، TLS و آزمون‌ها |
| [create_env.py](docs/create_env.py) | تولید فایل محیطی مستقل با کلیدهای تصادفی |
| [rendering-strategy.md](docs/rendering-strategy.md) | راهبرد هر صفحه و کش |
| [seo-stage-06.md](docs/seo-stage-06.md) | پیاده‌سازی و آزمون‌های SEO |
| [api-samples.json](docs/api-samples.json) | نمونه‌های تاریخی پاسخ API |
| [STATE.md](docs/STATE.md) | یادداشت‌های وضعیت پروژه |
| [lighthouse](docs/lighthouse/) | گزارش‌های ارزیابی کارایی |

### وضعیت فعلی و موارد باقی‌مانده

در کاتالوگ Development پنج کتاب آزمایشی نامناسب (شناسه‌های ۹ تا ۱۳) پس از بررسی نبود OrderItem وابسته، غیرفعال و غیرقابل نمایه‌سازی شدند. ۸ کتاب فعال از مجموع ۱۳ کتاب باقی ماندند. هیچ کتاب یا سفارشی حذف دائمی نشد. این تغییر در پایگاه داده محلی است و از طریق Git به نصب تازه منتقل نمی‌شود.

- بررسی نهایی فایل‌های Stage شده، اسکن اطلاعات محرمانه، Commit/Push و تأیید CI مربوط به Commit نهایی.
- بررسی محتوای گزارش‌های HTML/JSON پیش از انتشار؛ اجرای کامل اسکریپت اصلاح‌شده Lighthouse و بررسی علت هشدار زمانی در صورت امکان. گزارش دستی موجود از حداقل عددی دانشگاه عبور کرده، اما بدون هشدار نیست.
- ساخت کامل همه Imageها روی ماشین تازه هنوز آزمایش نشده است؛ ساخت بدون کش MinIO روی سیستم فعلی و راه‌اندازی با Volumeهای خالی موفق بوده‌اند.
- آزمون کامل خرید Staging و مشاهده مستقیم ویژگی‌های کوکی JWT در Production انجام نشده‌اند. Production محلی با گواهی Self-signed و دو هشدار اختیاری HSTS آزموده شد؛ پرداخت واقعی و استقرار عمومی خارج از پیاده‌سازی فعلی هستند.
- بازبینی Markdown و Mermaid در GitHub، تطبیق نمونه‌های تاریخی API با Schema جاری و بررسی مناسب بودن و مجوز استفاده از جلدها و داده‌های نمایشی برای ارائه.
- تکمیل گزارش دانشگاهی ۲۵ تا ۳۵ صفحه‌ای، اسلایدهای دفاع و ویدئوی معرفی پروژه. محدودیت صدور لینک به‌جای شمارش واقعی دانلود در مدل فعلی مستند شده است.

---

مخزن: https://github.com/rzaw00o-byte/ketabkadeh

### آزمون سرتاسری مرورگر (Playwright)

مسیرهای خرید چاپی، خرید و دانلود الکترونیکی و لغو پرداخت با Chromium و API واقعی
آزموده می‌شوند. داده‌ها و فایل EPUB ساختگی در محیط مستقل و درگاه Sandbox ساخته می‌شوند.
دستورهای اجرای محلی، پاک‌سازی محیط تست و مشاهده گزارش در [راهنمای E2E](e2e/README.md) آمده است.
