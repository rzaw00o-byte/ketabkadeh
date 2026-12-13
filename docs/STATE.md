# وضعیت پروژه کتاب‌کده

آخرین به‌روزرسانی: ۲۰۲۶-۱۲-۱۳

## پیاده‌سازی انجام‌شده
- [x] معماری Headless: Django 5.2 LTS / DRF، PostgreSQL 16، Redis 7، Next.js App Router، TypeScript و Tailwind
- [x] کاربر سفارشی با موبایل ایرانی، Argon2، JWT در کوکی HttpOnly و CSRF؛ بررسی نشست مهمان بدون Refresh اضافی
- [x] کاتالوگ، دسته درختی، کتاب و نسخه‌ها، ناشر، نویسنده، جست‌وجو، فیلتر و صفحه‌بندی
- [x] سبد، سفارش و آدرس ارسال، قیمت لحظه خرید، پرداخت Sandbox، بازگشت موجودی و وضعیت مستقل ارسال
- [x] فایل خصوصی MinIO و Presigned URL، ثبت نظر و تأیید مدیر
- [x] SEO شامل Metadata، Canonical، Open Graph، JSON-LD، Sitemap، robots، noindex و ریدایرکت ۳۰۱ کتاب/نویسنده/دسته
- [x] جست‌وجوی Full-text فارسی و Autocomplete، حالت تاریک و PWA، Playwright
- [x] Compose برای Development، Staging، Production، Clean Test و E2E؛ CI و OpenAPI

## شواهد آخرین اجراهای گزارش‌شده
- Development: ۱۵۷ تست بک‌اند در ۳۳٫۹۶ ثانیه؛ Ruff Check/Format، TypeScript و ESLint موفق.
- Playwright: سه سناریوی خرید چاپی، دانلود EPUB واقعی و پرداخت ناموفق در ۱۷ ثانیه موفق.
- Lighthouse: شش گزارش بدون هشدار؛ Performance و SEO صفحه کتاب ۱۰۰؛ [خلاصه](lighthouse/summary.md).
- CI: موفقیت اجرای شماره ۴۰ برای `d36efd1` گزارش شد.
- نصب PWA روی ویندوز، صفحه آفلاین و بازگشت به آنلاین دستی تأیید شده‌اند؛ نصب گوشی واقعی هنوز بررسی نشده است.

## باقی‌مانده
- [ ] بازآزمایی قرارداد OpenAPI و کنترل HTML/JSON-LD و Sitemap در نسخه نهایی.
- [ ] ثبت شواهد به‌روز Staging و Production محلی و بررسی کوکی‌ها، در صورت نیاز.
- [ ] بررسی محرمانگی فایل‌ها و تاریخچه Git؛ کنترل مجوز داده‌ها و جلدهای نمونه.
- [ ] گزارش فارسی ۲۵ تا ۳۵ صفحه‌ای، ویدئوی ۵ تا ۸ دقیقه‌ای و اسلاید دفاع.
- [ ] Google Search Console و VPS: موکول به نزدیک دفاع (اختیاری / خارج از الزام استقرار عمومی).

## تصمیم‌های فنی
- واحد پول تومان صحیح، تاریخ UTC در دیتابیس و نمایش شمسی.
- MinIO از نسخه مشخص upstream با Go و Dockerfile چندمرحله‌ای ساخته می‌شود.
- Sandbox در Production غیرفعال است؛ استقرار عمومی و پرداخت واقعی انجام نشده است.
- استفاده از ابزارهای هوش مصنوعی در README مستند شده است.
- مرجع جزئیات: [CONTRACT](CONTRACT.md)، [ERD](ERD.md)، [ENVIRONMENTS](ENVIRONMENTS.md)، [چک‌لیست تحویل](FINAL-CHECKLIST.md).
