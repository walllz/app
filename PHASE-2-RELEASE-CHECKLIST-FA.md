# چک‌لیست مرحله دوم انتشار Wallzz — نسخه 1.9.152

این فایل وضعیت اصلاحات مرحله دوم را ثبت می‌کند. مواردی که به Secrets، پروژه Supabase یا محتوای زنده وابسته‌اند، عمداً از داخل سورس حدس زده یا جعل نشده‌اند.

## اصلاحات انجام‌شده در سورس

- کلید عمومی VAPID از GitHub Actions Variables به ساخت `cloud-config.js` و Workflowهای انتشار وصل شده است.
- مقدار VAPID پیش از انتشار با یک بررسی رمزنگاری‌شده P-256 اعتبارسنجی می‌شود. کلید خصوصی هرگز وارد GitHub Workflow یا فایل سمت مرورگر نمی‌شود.
- تست SEO مربوط به `alt` به‌جای شمارش ثابت عناصر تزئینی، ساختار معنایی تصاویر را بررسی می‌کند.
- ورودی استاندارد تابع `api` در `supabase/functions/api/index.ts` اضافه شده و پیاده‌سازی canonical در `api/edge/index.ts` باقی مانده است.
- `supabase/config.toml` برای توابع `api` و `send-push` اضافه شده است.
- Workflowها به Supabase CLI v3 و نحو صریح `--remote` / `--yes` به‌روزرسانی شده‌اند.
- وجود `SUPABASE_ACCESS_TOKEN` و `SUPABASE_DB_PASSWORD` در Environment قبل از عملیات دیتابیس بررسی می‌شود.
- تاریخچه Migrationهای قدیمی پیش از `db push` باید با متغیر ایمنی `WALLZZ_MIGRATION_HISTORY_VERIFIED=true` تأیید شود.
- صفحات SEO از کاتالوگ کامل ساخته می‌شوند؛ بسته آفلاین محدود به ۶۰ والپیپر جدیدتر و حداکثر ۵۱۲ KiB متادیتا است.
- Service Worker متادیتای کاتالوگ را کش می‌کند و حداکثر چهار تصویر کوچک تا ۴۵۰ KB را به‌صورت best-effort دریافت می‌کند.
- اگر کاتالوگ زنده خالی باشد، ساخت Pages متوقف می‌شود تا نسخه‌ی بدون محتوا منتشر نشود.
- اعلان‌های آزمایشی از Backupهای runtime حذف شده‌اند. Fixtureهای تست عمداً برای تست‌ها باقی مانده‌اند.
- ورود جعلی Google در حالت نبود تنظیمات Cloud حذف شده و مسیر Guest به‌صورت صریح استفاده می‌شود.

## تنظیمات موردنیاز خارج از مخزن

### GitHub Repository Variables

- `WALLZZ_SUPABASE_URL` — آدرس HTTPS پروژه Supabase
- `WALLZZ_APP_URL` — آدرس عمومی Wallzz
- `WALLZZ_VAPID_PUBLIC_KEY` — کلید عمومی VAPID که باید با کلید خصوصی فعلی جفت باشد

### GitHub Repository Secrets

- `WALLZZ_SUPABASE_PUBLISHABLE_KEY` — کلید عمومی/Publishable برای خواندن کاتالوگ عمومی در زمان ساخت Pages

### GitHub Environment: production و staging

Variables:
- `SUPABASE_PROJECT_REF`
- `PRODUCTION_API_URL` در production یا `STAGING_API_URL` در staging
- `WALLZZ_MIGRATION_HISTORY_VERIFIED` — تا پایان بررسی دستی تاریخچه باید `false` یا unset بماند
- در صورت نیاز `WALLZZ_VAPID_PUBLIC_KEY` سطح Environment می‌تواند مقدار Repository را برای آن محیط override کند.

Secrets:
- `SUPABASE_ACCESS_TOKEN`
- `SUPABASE_DB_PASSWORD`

### Supabase Function Secrets

- `VAPID_PRIVATE_KEY` — فقط در Supabase؛ هرگز در GitHub repository یا Browser config قرار نگیرد
- `VAPID_SUBJECT` — مانند `mailto:admin@wallzz.ir`
- `PUSH_SECRET` — مقدار تصادفی بلند برای فراخوانی زمان‌بندی‌شده

Workflow کلید عمومی را در Supabase با نام `VAPID_PUBLIC_KEY` همگام می‌کند. کلید عمومی و خصوصی باید از یک جفت کلید باشند؛ کلید جدید را بدون هماهنگی با کلید خصوصی فعلی جایگزین نکنید، چون Subscriptionهای موجود ممکن است دیگر کار نکنند.

## Migrationها — توقف ایمنی لازم

۱۳ فایل Migration فعلی با پیشوندهای سه‌رقمی `002` تا `014` نگهداری شده‌اند. Supabase در مستندات فعلی نام‌گذاری timestamp-based را برای Migrationهای جدید مستند می‌کند. تغییر نام فایل‌های قبلی بدون بررسی ledger دیتابیس ممکن است شناسه‌ی Migrationها را تغییر دهد یا باعث اجرای مجدد SQL شود.

پیش از فعال‌کردن Push:

1. با Supabase CLI v3 پروژه‌ی مربوطه را link کنید.
2. `supabase migration list --remote` را اجرا کنید.
3. نسخه‌های Local و Remote را موردبه‌مورد تطبیق دهید و بررسی کنید CLI فایل‌های فعلی را درست parse می‌کند.
4. اگر mismatch یا عدم پشتیبانی مشاهده شد، `WALLZZ_MIGRATION_HISTORY_VERIFIED` را فعال نکنید؛ ابتدا باید یک طرح انتقال تاریخچه تهیه شود.
5. فقط پس از تطبیق کامل، متغیر Environment را برای همان پروژه روی `true` قرار دهید.

Checker محلی ترکیب فایل‌های Legacy و Timestamped را رد می‌کند تا Migration جدید به‌صورت نیمه‌انتقال‌یافته اضافه نشود.

## محدودیت‌های تأییدشده

- در ZIP سورس فعلی، `data/catalog.json` و `admin-backup.json` فاقد والپیپر واقعی‌اند. این داده‌ها جعل نشده‌اند. Pages در زمان انتشار، کاتالوگ واقعی را از RPC عمومی `catalog_json()` دریافت و بسته‌ی آفلاین را تولید می‌کند.
- تا زمانی که متغیرها و Secrets بالا در GitHub/Supabase تنظیم نشوند، VAPID و انتشار زنده‌ی کاتالوگ فعال نیستند.
- هیچ Deploy واقعی به Supabase یا GitHub Pages در این بسته اجرا نشده است.

## تست‌های اجراشده در نسخه 1.9.152

- Node: 223 passed، صفر failed، سه skipped.
- تست‌های کیفیتی: تمام ۲۴ فایل تست موفق.
- Release consistency، OpenAPI، API compatibility، Migration/config check، YAML و TOML syntax: موفق.
- Migration/config checker عمداً هشدار Legacy migration naming را حفظ می‌کند.
