# ERD — نمودار روابط موجودیت‌های کتاب‌کده

این مستند از هفت فایل `models.py` پروژه استخراج شده و با متادیتای Django و ساختار PostgreSQL محیط توسعه تطبیق داده شده است.

آخرین بررسی اجرایی: ۹ دسامبر ۲۰۲۶؛ فیلد تأیید نظر در اصلاحیه بعدی از روی کد به‌روز شد و نیازمند اجرای Migration است.

## ۱. محدوده و راهنمای نمودار

- پایگاه داده: PostgreSQL؛ ORM: Django ORM.
- ۱۵ مدل اصلی غیرانتزاعی در هفت ماژول.
- همه کلیدهای اصلی مدل‌ها `BigAutoField` هستند؛ نوع متناظر در PostgreSQL، `bigint` است.
- `PK` کلید اصلی، `FK` کلید خارجی، `UK` قید یکتایی تک‌فیلدی است.
- علامت `||` دقیقاً یک، `o|` صفر یا یک و `o{` صفر یا چند را نشان می‌دهد.
- نام موجودیت‌ها در نمودار، نام واقعی جدول‌های گزارش‌شده توسط Django است.
- نوع داده‌ها در نمودار ساده‌شده‌اند؛ `datetime` بیانگر فیلد زمانی و `decimal` برای مبالغ سفارش و پرداخت با دقت ۱۲ و مقیاس صفر است.
- جدول‌های داخلی Django، جدول‌های واسط گروه‌ها و مجوزها، Sessionها، توکن‌های زیرساختی و Migrationها خارج از محدوده نمودار دامنه فروشگاه هستند.
- `SlugModel` انتزاعی است و جدول مستقل ندارد. ویژگی‌های محاسباتی مانند `Edition.in_stock` و `Category.path` ستون پایگاه داده نیستند.

## ۲. نمودار کامل مدل‌های اصلی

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

    accounts_user {
        bigint id PK
        varchar(11) phone UK
        varchar(150) first_name
        varchar(150) last_name
        boolean is_active
        boolean is_staff
        boolean is_superuser
        varchar password
        datetime last_login "nullable"
        datetime date_joined
    }
    catalog_author {
        bigint id PK
        varchar(200) slug UK
        varchar(200) name
        text bio
        varchar photo
    }
    catalog_publisher {
        bigint id PK
        varchar(200) slug UK
        varchar(200) name
    }
    catalog_category {
        bigint id PK
        varchar(200) slug UK
        varchar(200) name
        bigint parent_id FK "nullable"
    }
    catalog_book {
        bigint id PK
        varchar(200) slug UK
        varchar(300) title
        varchar(17) isbn UK "nullable"
        text description
        bigint publisher_id FK
        bigint category_id FK
        integer pages "nullable"
        smallint published_year "nullable"
        varchar cover
        integer cover_width "nullable"
        integer cover_height "nullable"
        varchar(200) cover_alt
        varchar(70) seo_title
        varchar(200) seo_description
        boolean is_indexable
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    catalog_bookauthor {
        bigint id PK
        bigint book_id FK
        bigint author_id FK
        varchar(20) role
    }
    catalog_edition {
        bigint id PK
        bigint book_id FK
        varchar(10) format
        integer price
        integer stock "nullable"
        varchar(500) file_key
    }
    cart_cart {
        bigint id PK
        bigint user_id FK, UK
    }
    cart_cartitem {
        bigint id PK
        bigint cart_id FK
        bigint edition_id FK
        smallint qty
    }
    orders_order {
        bigint id PK
        bigint user_id FK
        varchar(32) code UK
        varchar(10) status
        varchar(12) shipping_status
        decimal subtotal "precision 12 scale 0"
        decimal shipping "precision 12 scale 0"
        decimal total "precision 12 scale 0"
        varchar(500) address
        datetime created_at
    }
    orders_orderitem {
        bigint id PK
        bigint order_id FK
        bigint edition_id FK
        varchar(300) title
        varchar(10) format
        decimal unit_price "precision 12 scale 0"
        smallint qty
    }
    payments_payment {
        bigint id PK
        bigint order_id FK, UK
        varchar(32) authority UK
        decimal amount "precision 12 scale 0"
        varchar(10) status
    }
    payments_downloadgrant {
        bigint id PK
        bigint order_id FK
        bigint edition_id FK
        varchar(32) token UK
        datetime expires_at
        smallint max_downloads
        smallint used
    }
    reviews_review {
        bigint id PK
        bigint book_id FK
        bigint user_id FK
        smallint rating
        text comment
        boolean is_approved
        datetime created_at
    }
    seo_slugredirect {
        bigint id PK
        varchar(500) old_path UK
        varchar(500) new_path
        datetime created_at
    }
```

## ۳. مدل‌ها و نام جدول‌ها

| ماژول | مدل | جدول | کلید اصلی Django |
|---|---|---|---|
| accounts | User | `accounts_user` | BigAutoField |
| catalog | Author | `catalog_author` | BigAutoField |
| catalog | Publisher | `catalog_publisher` | BigAutoField |
| catalog | Category | `catalog_category` | BigAutoField |
| catalog | Book | `catalog_book` | BigAutoField |
| catalog | BookAuthor | `catalog_bookauthor` | BigAutoField |
| catalog | Edition | `catalog_edition` | BigAutoField |
| cart | Cart | `cart_cart` | BigAutoField |
| cart | CartItem | `cart_cartitem` | BigAutoField |
| orders | Order | `orders_order` | BigAutoField |
| orders | OrderItem | `orders_orderitem` | BigAutoField |
| payments | Payment | `payments_payment` | BigAutoField |
| payments | DownloadGrant | `payments_downloadgrant` | BigAutoField |
| reviews | Review | `reviews_review` | BigAutoField |
| seo | SlugRedirect | `seo_slugredirect` | BigAutoField |

## ۴. شرح مدل‌ها و تصمیم‌های طراحی

### حساب کاربری

`User` از `AbstractBaseUser` و `PermissionsMixin` ارث می‌برد؛ شماره موبایل یکتا و شناسه ورود است. الگوی اعتبارسنجی `^09\d{9}$` است. `first_name` و `last_name` می‌توانند خالی باشند؛ `is_active` به‌صورت پیش‌فرض True و `is_staff` برابر False است. فیلدهای `password`، `last_login`، `is_superuser` و روابط گروه‌ها و مجوزها از کلاس‌های پایه به ارث می‌رسند. گذرواژه با `set_password` هش می‌شود.

### کاتالوگ

`SlugModel` فیلد یکتای `slug` با طول ۲۰۰، پشتیبانی Unicode و تولید خودکار هنگام خالی بودن را میان چهار مدل `Book`، `Author`، `Publisher` و `Category` به اشتراک می‌گذارد.

`Author` اطلاعات نویسنده و مترجم را نگهداری می‌کند؛ `photo` یک ImageField با مسیر `authors/%Y/%m` است. `Publisher` اطلاعات ناشر را نگهداری می‌کند. `Category` از FK اختیاری `parent` برای ساخت درخت استفاده می‌کند؛ متد `clean` برای جلوگیری از قرار گرفتن دسته در زنجیره والدهای خودش تعریف شده است. این اعتبارسنجی در سطح مدل است، نه قید مستقل SQL برای همه حلقه‌ها.

`Book` به یک ناشر و یک دسته وابسته است. ISBN خالی در `save` به `None` تبدیل می‌شود. رابطه نویسندگان از طریق `BookAuthor` تعریف شده است. `cover` از نوع ImageField با مسیر `covers/%Y/%m` است؛ ابعاد تصویر و متن جایگزین برای کارایی و دسترس‌پذیری نگهداری می‌شوند. فیلدهای `seo_title`، `seo_description` و `is_indexable` برای SEO هستند. `is_active` و `is_indexable` پیش‌فرض True دارند. `created_at` هنگام ایجاد و `updated_at` هنگام ذخیره معمول مدل تنظیم می‌شود. مدل دارای Index ترکیبی روی `is_active` و `-created_at` است. `published_year` عدد سال انتشار شمسی است، نه تاریخ زمانی UTC.

`BookAuthor` رابطه چندبه‌چند کتاب و نویسنده را با نقش `author` یا `translator` پیاده می‌کند. پیش‌فرض نقش `author` است و ترکیب کتاب، نویسنده و نقش یکتا است.

`Edition` نسخه قابل خرید را از اطلاعات محتوایی کتاب جدا می‌کند. نوع نسخه `print` یا `ebook` است. قیمت از نوع PositiveIntegerField و موجودی از نوع PositiveIntegerField اختیاری است. برای نسخه چاپی موجودی غیر NULL و برای نسخه الکترونیکی موجودی NULL است. `file_key` کلید شیء در MinIO است، نه فایل باینری یا لینک دانلود. ویژگی `in_stock` برای چاپی از مثبت بودن موجودی و برای الکترونیکی از غیرخالی بودن `file_key` محاسبه می‌شود؛ این ویژگی به تنهایی وجود شیء در MinIO را بررسی نمی‌کند.

### سبد خرید

`Cart` با `OneToOneField` به کاربر وابسته است؛ هر کاربر حداکثر یک سبد دارد. `CartItem` به سبد و نسخه وابسته است؛ ترکیب این دو یکتا و پیش‌فرض `qty` برابر یک است.

### سفارش

`Order` به کاربر وابسته است و وضعیت `pending`، `paid` یا `cancelled` دارد. پیش‌فرض `pending` است. فیلد `shipping_status` مستقل است: `not_started`، `preparing`، `shipped`، `delivered`. `code` رشته یکتای ۳۲ نویسه‌ای است که هنگام خالی بودن با `uuid.uuid4().hex` تولید می‌شود. مبالغ `subtotal`، `shipping` و `total` پیش‌فرض صفر دارند. آدرس ارسال می‌تواند خالی باشد.

`OrderItem` عنوان، نوع نسخه، قیمت واحد و تعداد را نگهداری می‌کند تا اطلاعات زمان خرید مستقل از تغییرات بعدی کاتالوگ ثبت شوند. `qty` پیش‌فرض یک دارد. ارتباط با `Edition` از نوع PROTECT است؛ نسخه‌ای که قلم سفارش به آن ارجاع داده است از طریق ORM قابل حذف نیست.

### پرداخت و دانلود

`Payment` با `OneToOneField` به سفارش وابسته است. وضعیت‌های آن `pending`، `ok` و `nok` با پیش‌فرض `pending` هستند. مبلغ پیش‌فرض صفر است. `authority` رشته یکتای ۳۲ نویسه‌ای است که هنگام خالی بودن با UUID hex تولید می‌شود. مدل فعلی فیلدهای `gateway` و `ref_id` ندارد.

`DownloadGrant` به `Order` و `Edition` وابسته است و مالکیت آن از `Order.user` به دست می‌آید. `token` رشته یکتای ۳۲ نویسه‌ای، `expires_at` زمان پایان اعتبار، `max_downloads` پیش‌فرض ۳ و `used` پیش‌فرض صفر دارد. کنترل پرداخت، انقضا، مالکیت و سقف صدور لینک در منطق تجاری انجام می‌شود. محدودیت ۳ بار مربوط به صدور لینک است، نه شمارش قطعی دریافت فایل. مدل قید صریح `used <= max_downloads` یا یکتایی ترکیب `order, edition` ندارد. توکن مجوز با Presigned URL متفاوت است.

### نظرات

`Review` به کاربر و کتاب وابسته است و ترکیب این دو یکتا است. `rating` از نوع PositiveSmallIntegerField با Validatorهای ۱ و ۵ است؛ قید CheckConstraint مستقل برای بازه ۱ تا ۵ در Meta تعریف نشده است. `comment` می‌تواند خالی باشد. `created_at` زمان ایجاد نظر است و ترتیب پیش‌فرض نظرات نزولی است. فیلد `is_approved` وضعیت انتشار نظر را تعیین می‌کند؛ مقدار پیش‌فرض False است و فقط نظرات تأییدشده عمومی هستند. نام عمومی کاربر در Serializer تعیین می‌شود؛ شماره موبایل به عنوان نام جایگزین نمایش داده نمی‌شود.

### SEO

`SlugRedirect` نگاشت مستقل `old_path` به `new_path` را با تاریخ ایجاد ذخیره می‌کند و FK ندارد. مسیر قدیمی یکتا است و نمی‌تواند با مسیر جدید یکسان باشد. تابع `record_redirect` بازگشت به نشانی قبلی و کوتاه کردن زنجیره هدایت را مدیریت می‌کند؛ قید SQL صرفاً هدایت مستقیم به خود را منع می‌کند.

## ۵. روابط و سیاست حذف

`CASCADE` و `PROTECT` رفتار حذف در Django ORM را مشخص می‌کنند؛ این جدول ادعای وجود همان دستورهای ON DELETE در SQL ندارد.

| مدل وابسته | فیلد | مدل مرجع | نوع رابطه | on_delete |
|---|---|---|---|---|
| Category | parent | Category | چند به یک، اختیاری | PROTECT |
| Book | publisher | Publisher | چند به یک | PROTECT |
| Book | category | Category | چند به یک | PROTECT |
| BookAuthor | book | Book | چند به یک | CASCADE |
| BookAuthor | author | Author | چند به یک | PROTECT |
| Edition | book | Book | چند به یک | CASCADE |
| Cart | user | User | یک به یک | CASCADE |
| CartItem | cart | Cart | چند به یک | CASCADE |
| CartItem | edition | Edition | چند به یک | CASCADE |
| Order | user | User | چند به یک | CASCADE |
| OrderItem | order | Order | چند به یک | CASCADE |
| OrderItem | edition | Edition | چند به یک | PROTECT |
| Payment | order | Order | یک به یک | CASCADE |
| DownloadGrant | order | Order | چند به یک | CASCADE |
| DownloadGrant | edition | Edition | چند به یک | CASCADE |
| Review | book | Book | چند به یک | CASCADE |
| Review | user | User | چند به یک | CASCADE |

رابطه Book و Author از طریق BookAuthor چندبه‌چند است. حذف کاربر ممکن است باعث حذف سبد، سفارش‌ها، پرداخت‌ها، مجوزها و نظرات وابسته شود؛ برای داده عملیاتی باید سیاست نگهداری سوابق و پشتیبان‌گیری در نظر گرفته شود.

## ۶. یکتایی و قیود صریح

### یکتایی تک‌فیلدی در مدل‌ها

| مدل | فیلدهای یکتا (هر کدام مستقل) |
|---|---|
| User | phone |
| Author | slug |
| Publisher | slug |
| Category | slug |
| Book | slug، isbn |
| Cart | user |
| Order | code |
| Payment | order، authority |
| DownloadGrant | token |
| SlugRedirect | old_path |

کلید اصلی `id` نیز در هر مدل یکتا است.

### قیود نام‌گذاری‌شده

| جدول | نام قید | نوع و شرط تعریف‌شده در مدل | وجود در PostgreSQL |
|---|---|---|---|
| catalog_bookauthor | `uniq_book_author_role` | Unique: book, author, role | OK |
| catalog_edition | `uniq_book_format` | Unique: book, format | OK |
| catalog_edition | `edition_print_requires_stock` | Check: ebook یا stock غیر NULL | OK |
| catalog_edition | `edition_ebook_has_no_stock` | Check: print یا stock برابر NULL | OK |
| cart_cartitem | `unique_cart_edition` | Unique: cart, edition | OK |
| reviews_review | `unique_review_per_book_user` | Unique: book, user | OK |
| seo_slugredirect | `seo_redirect_old_differs_from_new` | Check: old_path با new_path متفاوت | OK |

شرط‌های دقیق CheckConstraint در کد مدل‌ها:

```python
Q(format="ebook") | Q(stock__isnull=False)
Q(format="print") | Q(stock__isnull=True)
~Q(old_path=F("new_path"))
```

برای قالب‌های مجاز print و ebook، دو شرط Edition تفکیک موجودی فیزیکی را تضمین می‌کنند. اعتبارسنجی choices و Validatorها با قیود صریح پایگاه داده یکسان نیست.

## ۷. نمودار خلاصه کاتالوگ

```mermaid
erDiagram
    PUBLISHER ||--o{ BOOK : publishes
    CATEGORY ||--o{ BOOK : classifies
    CATEGORY o|--o{ CATEGORY : parent_of
    BOOK ||--o{ BOOK_AUTHOR : has
    AUTHOR ||--o{ BOOK_AUTHOR : contributes
    BOOK ||--o{ EDITION : includes
    BOOK ||--o{ REVIEW : receives
    USER ||--o{ REVIEW : writes
```

## ۸. نمودار خلاصه خرید و پرداخت

```mermaid
erDiagram
    USER ||--o| CART : owns
    CART ||--o{ CART_ITEM : contains
    EDITION ||--o{ CART_ITEM : selected_in
    USER ||--o{ ORDER : places
    ORDER ||--o{ ORDER_ITEM : contains
    EDITION ||--o{ ORDER_ITEM : purchased_as
    ORDER ||--o| PAYMENT : has
    ORDER ||--o{ DOWNLOAD_GRANT : grants
    EDITION ||--o{ DOWNLOAD_GRANT : authorizes
```

## ۹. نوع داده مبالغ و تاریخ

| مدل | فیلد | نوع Django |
|---|---|---|
| Edition | price | PositiveIntegerField |
| Order | subtotal, shipping, total | DecimalField(12, 0) |
| OrderItem | unit_price | DecimalField(12, 0) |
| Payment | amount | DecimalField(12, 0) |

واحد مبالغ طبق قرارداد پروژه تومان است. DecimalField با مقیاس صفر رقم اعشاری ذخیره نمی‌کند و با FloatField متفاوت است. تاریخ و زمان طبق تنظیمات پروژه با UTC ذخیره و در نمایش به شمسی تبدیل می‌شوند. سال انتشار کتاب از این قاعده زمانی مستقل است.

## ۱۰. تفاوت با طرح پیشنهادی اولیه

| موضوع | پیاده‌سازی واقعی و دلیل طراحی |
|---|---|
| User | مدل سفارشی، ورود با شماره موبایل |
| SlugModel | اشتراک منطق تولید اسلاگ، بدون جدول مستقل |
| Book | ابعاد و alt جلد، فیلدهای SEO و تاریخ ایجاد/ویرایش |
| Category | درخت ساده parent و اسلاگ یکتا |
| BookAuthor | یکتایی کتاب، نویسنده و نقش برای تفکیک نویسنده و مترجم |
| Edition | قیمت مستقل نسخه و قیود موجودی چاپی/الکترونیکی |
| Cart | رابطه یک‌به‌یک با User |
| CartItem و OrderItem | نام فیلد تعداد qty |
| Order | code، subtotal و shipping برای شناسه و تفکیک مبلغ |
| OrderItem | title و format برای ثبت اطلاعات تاریخی خرید |
| Payment | رابطه یک‌به‌یک با Order، بدون gateway و ref_id؛ مدل پرداخت آزمایشی |
| DownloadGrant | FK به Order و Edition به‌جای user و order_item؛ مالکیت از سفارش |
| DownloadGrant | token، max_downloads و used برای کنترل صدور لینک |
| Review | comment و created_at؛ is_approved برای تأیید مستقل نظر |
| SlugRedirect | نگاشت مستقل مسیرها بدون FK |

تفاوت‌ها از مقایسه مدل‌های واقعی با طرح اولیه ثبت شده‌اند؛ دلیل‌های طراحی توضیح فنی هستند و به معنای تأیید استاد نیستند. نبود فیلد تأیید نظر و مدل ساده پرداخت از محدودیت‌های قابل توضیح در دفاع هستند.

## ۱۱. اعتبارسنجی ساختاری انجام‌شده

نتایج اجرای دستورات خواندنی Django در کانتینر backend در تاریخ ۹ دسامبر ۲۰۲۶:

| بررسی | نتیجه |
|---|---|
| تعداد مدل‌های اصلی | ۱۵ |
| نوع PK مدل‌ها در متادیتای Django | ۱۵ BigAutoField |
| نوع پایگاه داده | postgresql |
| وجود جدول‌های موردانتظار | ۱۵ از ۱۵ |
| جدول مفقود | صفر |
| وجود قیود صریح نام‌گذاری‌شده | ۷ از ۷ |
| کلیدهای خارجی موردانتظار | ۱۷ |
| کلیدهای خارجی منطبق | ۱۷ از ۱۷ |
| کلید خارجی مفقود یا غیرمنتظره در جدول‌های بررسی‌شده | صفر |

```text
Database: postgresql
Expected tables: 15
Existing tables: 15
Missing tables: []
Verified: 7 / 7
Expected foreign keys: 17
Verified foreign keys: 17
Missing foreign keys: []
Unexpected foreign keys: []
```

آزمون کلید خارجی، نام جدول و ستون مبدأ و مقصد را مقایسه کرده است. آزمون قیود، وجود نام هفت قید را تأیید کرده است، نه اجرای عملی همه شرایط آن‌ها یا تطبیق عبارت SQL. نوع تمام ستون‌های فیزیکی، همه قیود ضمنی، همه Indexها و یکتایی‌های تک‌فیلدی، و جدول‌های داخلی Django در این آزمون‌ها مستقلاً بررسی نشده‌اند. نمایش نمودار Mermaid در GitHub نیز باید جداگانه بررسی شود. هیچ داده‌ای برای این اعتبارسنجی تغییر داده نشده است.

## ۱۲. منابع داخلی

- [مدل حساب کاربری](../backend/apps/accounts/models.py)
- [مدل‌های کاتالوگ](../backend/apps/catalog/models.py)
- [مدل‌های سبد خرید](../backend/apps/cart/models.py)
- [مدل‌های سفارش](../backend/apps/orders/models.py)
- [مدل‌های پرداخت و دانلود](../backend/apps/payments/models.py)
- [مدل نظرات](../backend/apps/reviews/models.py)
- [مدل SEO](../backend/apps/seo/models.py)
- [README](../README.md)
- [قرارداد فنی](CONTRACT.md)
- [راهبرد رندر](rendering-strategy.md)
- [مستندات SEO](seo-stage-06.md)
