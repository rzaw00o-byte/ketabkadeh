# کتاب‌کده | Ketabkadeh

فروشگاه دانشگاهی کتاب چاپی و الکترونیکی با معماری Headless، رابط فارسی و تمرکز بر فرانت‌اند، SEO و کارایی.

[قرارداد فنی](docs/CONTRACT.md) · [ERD](docs/ERD.md) · [راهبرد رندر](docs/rendering-strategy.md) · [مستندات SEO](docs/seo-stage-06.md) · [GitHub Actions](https://github.com/rzaw00o-byte/ketabkadeh/actions)

آخرین نتایج اعتبارسنجی ثبت‌شده: ۹ دسامبر ۲۰۲۶. این مستند وضعیت توسعه و آزمون‌های انجام‌شده را توضیح می‌دهد؛ ادعای استقرار عمومی یا آمادگی کامل برای فروش واقعی ندارد.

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

Next.js به پایگاه داده متصل نمی‌شود و داده‌ها را از API دریافت می‌کند. Django مسئول احراز هویت، اعتبارسنجی، کنترل مالکیت، قیمت، موجودی و سفارش است. Nginx مسیرهای عمومی را به فرانت‌اند و API و پنل مدیریت را به بک‌اند هدایت می‌کند. تصاویر جلد از مسیر واسط فرانت‌اند قابل بهینه‌سازی‌اند؛ فایل‌های خصوصی کتاب با لینک امضاشده ارائه می‌شوند.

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
│   ├── public/
│   ├── next.config.ts
│   └── Dockerfile
├── docs/
│   ├── CONTRACT.md
│   ├── ERD.md
│   ├── STATE.md
│   ├── api-samples.json
│   ├── rendering-strategy.md
│   ├── seo-stage-06.md
│   └── lighthouse/
├── minio/
│   └── Dockerfile
├── nginx/nginx.conf
├── .github/workflows/ci.yml
├── .env.example
├── .gitignore
├── docker-compose.yml
├── docker-compose.clean-test.yml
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

**محدودیت راه‌اندازی:** ساخت محلی Image نهایتاً موفق شد، اما دریافت بعضی وابستگی‌ها در تلاش‌های اولیه با خطای 403 مواجه بود و آخرین Build موفق از کش استفاده کرد. آزمون راه‌اندازی با Volumeهای خالی موفق است؛ ساخت کامل بدون کش روی سیستم تازه هنوز تأیید نشده است. Base Imageها نیز با Digest ثابت نشده‌اند. نسخه منبع مشخص است، اما بازتولید بایت‌به‌بایت Image تضمین نمی‌شود. دسترسی شبکه به Registryهای Base Image و منابع وابستگی Go، Python و npm همچنان ضروری است.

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

مرجع نمونه: [.env.example](.env.example). این فایل مقادیر غیرمحرمانه نمونه دارد؛ `.env` واقعی نباید ثبت شود.

| گروه | متغیرها |
|---|---|
| Django | DJANGO_SETTINGS_MODULE، SECRET_KEY، ALLOWED_HOSTS |
| PostgreSQL | POSTGRES_DB، POSTGRES_USER، POSTGRES_PASSWORD، POSTGRES_HOST، POSTGRES_PORT |
| Redis | REDIS_URL |
| MinIO | MINIO_ENDPOINT، MINIO_PUBLIC_URL، MINIO_PUBLIC_ENDPOINT، MINIO_ACCESS_KEY، MINIO_SECRET_KEY، MINIO_BUCKET، MINIO_DATA_VOLUME (اختیاری) |
| JWT | JWT_SIGNING_KEY، JWT_ACCESS_MINUTES، JWT_REFRESH_DAYS، AUTH_COOKIE_SECURE |
| پرداخت | PAYMENT_SANDBOX_ENABLED |
| HTTPS و HSTS | SECURE_SSL_REDIRECT، SECURE_HSTS_INCLUDE_SUBDOMAINS، SECURE_HSTS_PRELOAD |

پیکربندی Next.js در محیط اجرای فرانت‌اند و Compose انجام می‌شود. مقادیر محلی مورد استفاده در آزمون‌ها:

```env
NEXT_PUBLIC_SITE_URL=http://localhost
API_INTERNAL_URL=http://backend:8000/api/v1
USE_MOCK_API=false
```

برای استقرار عمومی، دامنه واقعی HTTPS، تنظیمات مبدأ مجاز، نشانی عمومی ذخیره‌ساز و مقدار URL سایت در Build و Run باید متناسب با محیط تعیین شوند.

## ۷. سه محیط اجرایی

| ویژگی | Development | Staging | Production |
|---|---|---|---|
| DJANGO_SETTINGS_MODULE | config.settings.development | config.settings.staging | config.settings.production |
| DEBUG | فعال | غیرفعال | غیرفعال |
| پرداخت آزمایشی | فعال | قابل تنظیم | غیرفعال |
| کوکی امن | مطابق تنظیمات توسعه | قابل تنظیم | اجباری |
| HTTPS Redirect | الزامی نیست | وابسته به استقرار | پیش‌فرض فعال |
| HSTS | غیرفعال | غیرفعال | یک سال؛ زیردامنه و Preload اختیاری |

```bash
docker compose exec backend python manage.py check --settings=config.settings.development
docker compose exec backend python manage.py check --settings=config.settings.staging
```

آزمون ثبت‌شده Production با کلیدهای موقت مستقل و سیاست کامل HSTS (بدون تغییر `.env`):

```cmd
docker compose exec backend python -c "import os,secrets,subprocess,sys; e=os.environ.copy(); e.update(SECRET_KEY=secrets.token_urlsafe(64),JWT_SIGNING_KEY=secrets.token_urlsafe(64),SECURE_HSTS_INCLUDE_SUBDOMAINS='true',SECURE_HSTS_PRELOAD='true',SECURE_SSL_REDIRECT='true'); sys.exit(subprocess.call([sys.executable,'manage.py','check','--deploy','--settings=config.settings.production'],env=e))"
```

هر سه بررسی موفق بودند؛ آزمون Production در شرایط فوق بدون هشدار بود. فعال‌سازی زیردامنه‌ها و Preload برای دامنه واقعی فقط پس از بررسی HTTPS مجاز است؛ فعال بودن آن‌ها در آزمون به معنای آمادگی دامنه نیست.

Compose فعلی محیط توسعه را اجرا می‌کند. انتخاب فایل تنظیمات Django به‌تنهایی یک استقرار مستقل نیست. Staging و Production برای اجرای مستقل به Compose یا تنظیمات استقرار جداگانه، داده‌ها و کلیدهای مستقل، Build مناسب فرانت‌اند و HTTPS نیاز دارند. استقرار کامل مستقل هنوز آزمایش نشده است. پرداخت واقعی خارج از دامنه پروژه است و Sandbox در Production غیرفعال است.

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

## ۱۱. کارایی و Lighthouse

نتیجه ثبت‌شده آزمون موبایل صفحه کتاب «بوف کور» در ۸ دسامبر ۲۰۲۶ روی Build عملیاتی فرانت‌اند (پورت ۳۰۰۱):

| معیار | نتیجه |
|---|---:|
| Performance | 97 |
| Accessibility | 100 |
| Best Practices | 96 |
| SEO | 100 |
| FCP | 0.8 s |
| LCP | 2.7 s |
| TBT | 30 ms |
| CLS | 0 |
| Speed Index | 0.8 s |

حداقل دانشگاه برای Performance و SEO برابر ۹۰ است و این نمونه از هر دو حد عبور کرده است. LCP هنوز بالاتر از هدف ۲٫۵ ثانیه است. نتایج مربوط به شرایط آزمایشگاهی یک صفحه‌اند، نه همه صفحات یا کاربران واقعی. پس از تغییرات مؤثر باید آزمون تکرار شود.

```bash
docker compose --profile audit up -d --build web-prod
docker compose --profile audit logs --tail=80 web-prod
```

آدرس آزمون `http://localhost:3001/` است. سرویس web-prod به بک‌اند محلی متصل است و معادل استقرار کامل Production نیست. اجرای آزمون باید روی کتاب معتبر موجود در کاتالوگ انجام شود.

[پوشه گزارش‌ها](docs/lighthouse/)؛ آخرین گزارش HTML محلی هنوز برای انتشار بررسی نشده است: `docs/lighthouse/localhost_3001-20261208T234913.html`.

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

قیمت واحد در OrderItem ثبت می‌شود تا تغییر قیمت نسخه، خرید قبلی را تغییر ندهد. موجودی چاپی در فرایند ثبت سفارش و لغو مطابق منطق بک‌اند مدیریت می‌شود. وضعیت سفارش `pending`، `paid` یا `cancelled` و وضعیت پرداخت `pending`، `ok` یا `nok` است.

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
- نام نمایشی نظر از نام کوچک کاربر استخراج می‌شود؛ در نبود نام، «کاربر کتابکده» نمایش داده می‌شود و موبایل به‌عنوان نام جایگزین منتشر نمی‌شود.
- کلیدهای واقعی در `.env` قرار می‌گیرند و فایل در Git فعلی ثبت نشده است. آزمون Stage با Gitleaks جایگزین ممیزی کامل تاریخچه یا امنیت نیست.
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
| Review دارای comment و created_at، بدون is_approved | مدل فعلی تأیید مستقل نظر ندارد |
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

اجرای کامل پیش از مهاجرت MinIO در ۹ دسامبر ۲۰۲۶: `135 passed in 27.58s`؛ Ruff بدون خطا و ۸۷ فایل قالب‌بندی‌شده. چهار آزمون اختصاصی حریم خصوصی نظرات نیز موفق بودند. آزمون‌ها حوزه‌های حساب کاربری، کاتالوگ، سبد، سفارش، پرداخت، دانلود، مجوزها و SEO را پوشش می‌دهند. نتیجه npm audit در آخرین بررسی بدون آسیب‌پذیری گزارش‌شده بود؛ این نتیجه با گذر زمان تغییر می‌کند. ممیزی مستقل وابستگی‌های Python انجام نشده است.

برای بررسی تغییرات Stage شده در Windows CMD:

```cmd
docker run --rm -v "%cd%:/repo" -w /repo zricethezav/gitleaks:latest git --staged --redact
```

در آخرین بررسی Commit `a3db605` موردی شناسایی نشد. این دستور فقط تغییرات Stage شده را بررسی می‌کند.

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

این آزمون ۹ مرحله برنامه‌ریزی‌شده Clean Test را تکمیل کرد. وابستگی‌های Python و npm از کش Build استفاده کردند؛ فایل‌های استاتیک میزبان نیز از قبل وجود داشتند. آزمون رابط کاربری با کاتالوگ خالی انجام شد، نه یک سناریوی خرید کامل در محیط آزمایشی. کارکرد خرید و دانلود در آزمون‌های قبلی محیط اصلی بررسی شده بود. اجرای مجدد با همین Volumeها لزوماً آزمون از صفر نیست. نام پروژه و هر دو فایل Compose را در تمام دستورهای مربوط به محیط آزمایشی حفظ کنید؛ از حذف Volume اصلی خودداری کنید.

## ۱۶. GitHub Actions

[Workflow](.github/workflows/ci.yml) با Push و Pull Request اجرا می‌شود: آماده‌سازی PostgreSQL و Redis، نصب وابستگی‌ها، Build و راه‌اندازی MinIO، ایجاد Bucket، Ruff، بررسی Django و Migration، Pytest، TypeScript، ESLint، npm audit و Build فرانت‌اند با API موقت.

در CI برای رفع خطای دریافت Image MinIO، نسخه `RELEASE.2025-10-15T17-29-55Z` از کد منبع upstream با Go ساخته می‌شود. ایجاد Bucket توسط `backend/scripts/create_bucket.py` انجام می‌شود. Compose محلی نیز اکنون با Dockerfile چندمرحله‌ای از همان نسخه منبع MinIO استفاده می‌کند. CI باینری را مستقیماً با Go می‌سازد و لزوماً ساخت Dockerfile محلی را آزمایش نمی‌کند.

آخرین اجرای موفق ثبت‌شده: Workflow شماره ۲۸، Commit `a3db605`، نتیجه Succeeded. [نتایج CI](https://github.com/rzaw00o-byte/ketabkadeh/actions). تغییرات جاری Compose، Dockerfile MinIO، محیط Clean Test و مستندات هنوز Commit/Push و اجرای CI جدید ندارند.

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
| Sandbox | آزمون Verify و مسیر خرید بدون تراکنش مالی واقعی |

## ۱۸. استفاده از هوش مصنوعی

در توسعه پروژه از ChatGPT برای کمک به تحلیل نیازمندی‌ها، پیشنهاد و اصلاح کد، عیب‌یابی Docker و Next.js، توسعه آزمون‌ها، SEO، امنیت، Swagger و نگارش مستندات فنی استفاده شده است. کدهای پیشنهادی در محیط توسعه بررسی و اجرا شده‌اند و خطاها و نتایج آزمون در اصلاحات بعدی به کار رفته‌اند. مسئولیت بررسی نهایی، اعتبار نتایج و توانایی توضیح کدها و تصمیم‌ها در جلسه دفاع بر عهده توسعه‌دهنده است.

## ۱۹. مستندات و موارد باقی‌مانده

| مستند | کاربرد |
|---|---|
| [CONTRACT.md](docs/CONTRACT.md) | قرارداد فنی و محدودیت‌ها |
| [ERD.md](docs/ERD.md) | ساختار مدل‌ها و اعتبارسنجی PostgreSQL |
| [rendering-strategy.md](docs/rendering-strategy.md) | راهبرد هر صفحه و کش |
| [seo-stage-06.md](docs/seo-stage-06.md) | پیاده‌سازی و آزمون‌های SEO |
| [api-samples.json](docs/api-samples.json) | نمونه‌های تاریخی پاسخ API |
| [STATE.md](docs/STATE.md) | یادداشت‌های وضعیت پروژه |
| [lighthouse](docs/lighthouse/) | گزارش‌های ارزیابی کارایی |

موارد نیازمند بررسی پیش از تحویل: ساخت کامل Imageها بدون کش روی سیستم تازه (راه‌اندازی با Volumeهای مستقل و خالی و ۱۳۵ تست موفق بوده است)؛ ثبت تغییرات جاری در Git و بررسی CI جدید؛ اجرای مستقل Staging و Production در صورت نیاز؛ بررسی انتشار گزارش HTML اخیر Lighthouse و تکرار آزمون پس از تغییرات مؤثر؛ بازبینی داده‌های نمایشی؛ نمایش Markdown و Mermaid در GitHub و تطبیق جزئیات API با Schema جاری؛ تکمیل گزارش دانشگاه، اسلاید و ویدئو. پرداخت واقعی و استقرار روی سرور عمومی انجام نشده‌اند. نبود فیلد تأیید مستقل نظرات و محدودیت صدور لینک به‌جای شمارش واقعی دانلود در مدل فعلی مستند شده‌اند.

---

مخزن: https://github.com/rzaw00o-byte/ketabkadeh
