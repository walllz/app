# SEO - راهنمای ثبت سایت در Google و Bing (SEO step 1)

این مرحله‌ها فقط با حساب شما انجام می‌شود؛ کد نمی‌تواند به جای شما وارد Search Console یا Bing شود.
دامنه‌ی یکتای سایت: **https://wallzz.ir** (همه‌ی صفحه‌ها، canonical، sitemap و robots به همین آدرس اشاره می‌کنند).

## 1. مالکیت دامنه در Google Search Console
1. در https://search.google.com/search-console یک **Domain property** با نام `wallzz.ir` بسازید (نه URL prefix). این روش همه‌ی زیردامنه‌ها و http/https را پوشش می‌دهد.
2. Google یک رکورد **TXT** نشان می‌دهد. آن را در پنل DNS دامنه اضافه کنید و بعد «Verify» را بزنید.
3. اگر دامنه در Cloudflare است، رکورد TXT را همان‌جا اضافه کنید (Proxy لازم نیست).

## 2. ارسال sitemap
1. در منوی **Sitemaps** آدرس `sitemap.xml` را وارد کنید (`https://wallzz.ir/sitemap.xml`).
2. اگر کاتالوگ بیش از ۴۵٬۰۰۰ آدرس شود، `sitemap.xml` فهرست است و به `sitemap-1.xml`، `sitemap-2.xml` و ... اشاره می‌کند. همین فهرست را ارسال کنید؛ بقیه خودکار خوانده می‌شوند.
3. بعد از هر انتشار، در بخش Sitemaps تعداد «Discovered URLs» و خطاها را نگاه کنید.

## 3. بررسی پوشش (Coverage / Pages)
- بعد از چند روز، گزارش **Pages** را ببینید. صفحه‌های `/w/`، `/c/`، `/a/` و `/collection/` باید «Indexed» شوند.
- صفحه‌های «Crawled - currently not indexed» یا «Duplicate» را بررسی کنید. پیشنهاد: عنوان‌ها و توضیح‌های تکراری را در گزارش `build-pages.py` (هشدارهای `report_duplicates`) نگاه کنید.
- برای چند صفحه‌ی مهم (صفحه‌ی اصلی، دسته‌های اصلی، چند والپیپر پربازدید) از **URL Inspection** → «Request indexing» استفاده کنید. این کار را بیشتر از ۱۰ بار در روز انجام ندهید.

## 4. Bing Webmaster Tools
1. در https://www.bing.com/webmasters سایت را اضافه کنید. ساده‌ترین راه: **Import from Google Search Console** (تأیید خودکار با حساب Google).
2. sitemap را در Bing هم ثبت کنید: `https://wallzz.ir/sitemap.xml`.
3. در بخش SEO Reports، هشدارهای مربوط به عنوان، توضیح و لینک‌های خراب را دنبال کنید.

## 5. هر بار بعد از انتشار
- `pages.yml` صفحه‌ها و sitemap را دوباره می‌سازد؛ لازم نیست کاری در Search Console انجام دهید.
- اگر ساختار آدرس‌ها عوض شد (مثلاً slug مجموعه‌ها)، از `tools/redirects.json` استفاده کنید تا آدرس قدیمی به صفحه‌ی جدید برود.

## 6. موارد باز (خارج از این مرحله)
- **تأیید دامنه و ثبت sitemap** فقط با حساب شما ممکن است.
- **slug مجموعه‌ها:** مجموعه‌های ادمین بدون slug هستند، پس آدرس‌ها `/collection/col-1/` می‌شوند. بهتر است در ادمین slug انگلیسی بدهید تا آدرس‌ها خوانا باشند.
- **IndexNow (Bing و ...):** فعلاً پیاده‌سازی نشده است.
