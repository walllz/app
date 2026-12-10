# کیفیت و پایش Wallzz — پیشرفت مرحله به مرحله

این پوشه در سایت منتشر نمی‌شود (در `pages.yml` از `dist` کنار گذاشته شده). ترتیب از سبک‌ترین به سنگین‌ترین است.

| # | مورد | وضعیت |
|---|---|---|
| 1 | Lighthouse CI | ✅ v1.9.88 |
| 2 | Error Tracking | ✅ v1.9.89 (migration 008، ادمین v2.17.0) |
| 3 | Analytics | ⚙️ کد + تست واحد (v1.9.90، migration 009) |
| 4 | Real User Monitoring (RUM) | ⚙️ کد + تست واحد (v1.9.90، migration 010) |
| 5 | Performance Monitoring | ⚙️ کد + workflow (هر ۶ ساعت) |
| 6 | تست Offline و Cache | ⚙️ تست‌های Playwright نوشته شد (اولین اجرا در CI) |
| 7 | تست Cross-browser | ⚙️ ۵ پروفایل (Chrome، Firefox، Safari، Android، iPhone) |
| 8 | تست Load و Stress | ⚙️ اسکریپت k6 + workflow دستی (فقط staging) |
| 9 | تست امنیتی دوره‌ای | ⚙️ workflow هفتگی (gitleaks، Semgrep، ZAP، هدرها، ممیزی DB) |
| 10 | تست روی دستگاه واقعی Android و iOS | ⏳ (دستی؛ چک‌لیست در مرحله‌ی خودش) |

---

## مرحله ۱ — Lighthouse CI (v1.9.88)

### چه چیزی اضافه شد
- `.github/workflows/lighthouse.yml`: روی هر Pull Request و Push، سایت را مثل deploy جمع می‌کند و با Lighthouse (موبایل و دسکتاپ، هر کدام ۳ بار، میانه) می‌سنجد. هر دوشنبه هم سایت **زنده** را می‌سنجد. دستی هم قابل اجراست (`Run workflow` → `build` یا `live`).
- `quality/lighthouserc.cjs`: صفحه‌ها و آستانه‌ها.
- `quality/lh-summary.py`: جدول امتیازها (Perf / A11y / BP / SEO / LCP / CLS / TBT / حجم JS) را در **Summary** همان اجرا در GitHub Actions می‌گذارد.
- گزارش کامل HTML هر اجرا به‌صورت Artifact ۳۰ روز نگه‌داری می‌شود.
- `pages.yml` فقط یک تغییر دارد: پوشه‌ی `quality` از سایت منتشرشده کنار گذاشته می‌شود. منطق deploy دست نخورده است.

### صفحه‌هایی که سنجیده می‌شوند
`index.html`، `privacy.html`، `terms.html` و (اگر ساخت صفحه‌های SEO از Supabase موفق باشد) یک صفحه‌ی والپیپر و یک صفحه‌ی دسته. `offline.html` عمداً نیست (meta description ندارد و صفحه‌ی خطاست).

### دو نوع آستانه
- **error (ساخت را قرمز می‌کند)**: چیزهایی که همین حالا برقرارند و نباید خراب شوند: HTTPS، viewport، title، meta description، `lang` معتبر.
- **warn (فقط هشدار)**: امتیاز دسته‌ها (Perf ≥ 70، بقیه ≥ 90)، LCP ≤ 3 s، CLS ≤ 0.1، TBT ≤ 300 ms، FCP ≤ 2 s، حجم JS ≤ 350 KB، سند ≤ 220 KB، فونت ≤ 120 KB، حداکثر ۱۰ درخواست شخص ثالث، بدون خطای کنسول. این‌ها عدد شروع‌اند (از بودجه‌ی `ARCHITECTURE.md`)، نه اندازه‌گیری.

### بعد از اولین اجرا
1. Actions → Lighthouse CI → اجرای اول → Summary را ببینید.
2. هر آستانه‌ی warn که ۲–۳ اجرا پشت‌سرهم سبز بود را در `lighthouserc.cjs` از `warn` به `error` ببرید و عدد را کمی بالاتر از وضعیت واقعی بگذارید (مثلاً امتیاز فعلی منهای ۳).
3. برای آزمایش محلی (نیاز به Chrome): `python3 tools/build-pages.py` (اختیاری) و کپی سایت در `dist/`، بعد `npx @lhci/cli@0.15.1 autorun --config=quality/lighthouserc.cjs`.

### محدودیت‌ها (صادقانه)
- **اجرا نشده**: در محیط ساخت این بسته Chrome نبود، پس Lighthouse واقعاً اجرا نشد. پیکربندی با ابزار خود lhci (`lhci assert`) روی یک گزارش نمونه اعتبارسنجی شد و جدول خلاصه روی همان تست شد؛ امتیازهای واقعی را اولین اجرای GitHub می‌دهد.
- Lighthouse فقط `/` را می‌بیند؛ مسیرهای `#w-…` داخل اپ را نه. صفحه‌ی اسپلش و رندر با جاوااسکریپت ممکن است LCP را بدبینانه نشان دهد.
- روی ساخت محلی، آزمون‌های gzip / HTTP2 / cache-header خاموش‌اند (سرور آزمایشی ندارد)؛ فقط روی سایت زنده سنجیده می‌شوند.
- نسخه‌ی `@lhci/cli` روی `0.15.1` سنجاق شده است.

---

## مرحله ۲ — Error Tracking (v1.9.89)

### چه چیزی اضافه شد
- `errlog.js` (حدود ۶ KB، بدون وابستگی): قبل از `app.js` بارگذاری می‌شود و این‌ها را گزارش می‌کند: خطای جاوااسکریپت، Promise رد‌شده‌ی بدون catch، تصویر/اسکریپتِ ناموفقِ خود سایت و Supabase، پاسخ 5xx از API (از `supabase-lite.js`) و شکست ثبت Service Worker. از کد می‌توان دستی هم گزارش داد: `WZERR.report('api', 'متن')`.
- `supabase/migrations/008_error_tracking.sql`: جدول `client_errors` + RLS (همه فقط می‌نویسند، فقط ادمین می‌خواند/پاک می‌کند) + همه‌ی ستون‌ها با CHECK + Rate limit (هر آدرس ۲۰ در ۱۰ دقیقه و ۲۰۰ در روز؛ کل سایت ۳۰۰ در ساعت و ۳۰۰۰ در روز) + پاک‌شدن خودکار بعد از ۱۴ روز + تابع `error_summary()`.
- ادمین v2.17.0: بخش **Errors** (فارسی/انگلیسی): خطاهای هم‌شکل در یک ردیف با تعداد، نسخه‌ها و آخرین زمان؛ ۳۰ گزارش آخر با stack؛ دکمه‌ی حذف همه.
- `privacy.html` (فارسی و انگلیسی) و تاریخ «آخرین بروزرسانی» به‌روز شد.
- `supabase/checks/error-tracking-test.sql` و `quality/tests/errlog.test.js` + workflow `tests.yml` (هر PR).

### حریم خصوصی (طراحی)
بدون شناسه‌ی کاربر، IP، ایمیل و رشته‌ی کامل User-Agent. آدرس‌ها بدون query و hash؛ توکن، JWT، کلیدها و ایمیل از متن و stack پاک می‌شوند؛ از hash فقط نام مسیر (`#w`, `#me`…) می‌ماند. با Do Not Track / Global Privacy Control، روی localhost، در `?preview=1` و آفلاین چیزی فرستاده نمی‌شود. اسکریپت‌های دامنه‌های دیگر (تبلیغ‌ها، افزونه‌ها) نادیده گرفته می‌شوند.

### حجم
هر خطا در هر دستگاه روزی یک بار، حداکثر ۵ تا در هر بار باز شدن صفحه. بدترین حالت پایگاه داده: ۱۴ روز × ۳۰۰۰ ردیف (چند ده مگابایت).

### کار شما
1. `008_error_tracking.sql` را یک بار در Supabase > SQL Editor اجرا کنید (بعد از 006). سپس `checks/error-tracking-test.sql` را اجرا کنید؛ باید این چهار پیام بیاید: `insert ok`، `bad rows refused = 3 of 3`، `accepted=19 refused=6 sqlstate=PT429`، `anon can read = denied`.
2. نسخه‌ی جدید را deploy کنید و در ادمین > Errors ببینید.
3. خودتان یک خطای آزمایشی بسازید: در کنسول مرورگر روی سایت زنده `WZERR.report('error','test from console')` را اجرا کنید؛ چند ثانیه بعد باید در Errors ببینید. (روی localhost عمداً کار نمی‌کند.)

### محدودیت‌ها (صادقانه)
- **تأیید شده**: SQL روی PostgreSQL 16 محلی با نقش‌های شبیه‌سازی‌شده‌ی Supabase اجرا شد (اجرای مجدد، CHECKها، rate limit، دسترسی ادمین/غیرادمین، `error_summary`)؛ منطق `errlog.js` با ۹ تست Node؛ نمای ادمین با داده‌ی ساختگی (از جمله escape شدن HTML).
- **تأیید نشده**: ارسال واقعی از مرورگر به پروژه‌ی Supabase شما، و تفاوت‌های جزئی Supabase واقعی (مثلاً هدر `cf-connecting-ip`) با شبیه‌سازی. گام ۳ بالا همین را می‌سنجد.
- گزارش از کاربرانی که DNT/GPC دارند یا آفلاین‌اند نمی‌آید؛ خطای شبکه‌ی ساده («Failed to fetch») عمداً نادیده گرفته می‌شود (نویز است)، ولی 5xx ثبت می‌شود.
- یک حمله‌ی سیل می‌تواند سهمیه‌ی روزانه‌ی ۳۰۰۰ را پر کند و گزارش‌های واقعی آن روز را بیندازد؛ در عوض پایگاه داده پر نمی‌شود.
- اگر در آینده Sentry خواستید، فقط `post()` در `errlog.js` را عوض کنید.


---

## وضعیت واقعی (بخوانید)

«⚙️» یعنی کد و تست نوشته شده و در این بسته فقط تست‌های واحد اجرا شده‌اند (`analytics-rum`، `version-sync`، `errlog`، بررسی HTTPS و نحو همه‌ی فایل‌ها). **هیچ‌کدام روی پروژه‌ی Supabase، GitHub Actions یا مرورگر واقعی اجرا نشده‌اند.** اولین اجرای هر workflow مشخص می‌کند چه چیزی باید اصلاح شود. تا زمانی که کدی به «✅» نرسیده، آن را تأییدشده حساب نکنید.

---

## مرحله ۳ — Analytics (v1.9.90)

### چه چیزی اضافه شد
- `analytics.js` (بدون وابستگی، ES5): شمارش ناشناس رویدادها. هر رویداد فقط یک عدد در جدول روزانه را زیاد می‌کند. داده‌ی ذخیره‌شده: نام رویداد، **نام** مسیر (بدون شناسه‌ی والپیپر)، کلاس دستگاه (phone/tablet/desktop) و روز. شناسه‌ی کاربر، IP، کوکی و هیچ شناسه‌ی ذخیره‌سازی‌ای ارسال نمی‌شود.
- رویدادهای فعلی: `open` (باز شدن)، `view` (مشاهده‌ی والپیپر)، `download`، `like`، `share`، `search`، `set_wall` (تنظیم والپیپر). در `app.js` با یک خط `wzEv(...)` (زیرِ شرط ایمنی) متصل شده‌اند.
- `supabase/migrations/009_analytics.sql`: جدول `analytics_daily` با RLS، تابع `track_event` (تنها مسیر نوشتن، با فهرست مجاز رویداد و مسیر، و محدودیت نرخ)، و `analytics_summary` (فقط ادمین).
- `supabase/checks/monitoring-queries.sql` (بلوک A و B): گزارش‌های آماده در SQL Editor. **داشبورد در ادمین ساخته نشد**؛ این گام بعدی است.

### حریم خصوصی
خاموش در localhost، `?preview=1`، `?noanalytics=1`، Do Not Track و Global Privacy Control، و آفلاین. حداکثر ۳۰ رویداد در هر بار باز شدن صفحه.

### کار شما
1. `009_analytics.sql` را در SQL Editor اجرا کنید (بعد از 006 و 008).
2. **privacy.html را به‌روز کنید** (بخش ۵). متن پیشنهادی: «برای سنجش استفاده‌ی کلی، شمارش ناشناس تعداد باز شدن و کارهای اصلی در اپ ثبت می‌شود (بدون شناسه‌ی کاربر یا IP). این شمارش‌ها هیچ‌گاه به حساب یا ایمیل شما وصل نمی‌شوند.» تا این کار انجام نشود، حریم خصوصی گفته‌شده با رفتار واقعی جور نیست.
3. نسخه‌ی جدید را deploy کنید و یک بار `open` را در `analytics_daily` بررسی کنید.

### محدودیت‌ها
- عدد `open` شامل بازدیدهای تکراری یک نفر است؛ «کاربر یکتا» نیست.
- تعداد رویدادها روی دستگاه‌های با DNT/GPC یا آفلاین ثبت نمی‌شود، پس عددها کمتر از واقعیت‌اند.
- رویداد `install` در فهرست هست ولی هنوز به هیچ نقطه‌ای متصل نشده.

---

## مرحله ۴ — Real User Monitoring (v1.9.90)

### چه چیزی اضافه شد
- `rum.js`: Core Web Vitals از بازدیدهای واقعی با `PerformanceObserver` و بدون کتابخانه: **LCP، INP، CLS، FCP، TTFB**. فقط حدود **۱ بازدید از ۵** (نمونه‌برداری ۲۰٪) اندازه‌گیری می‌شود تا داده و هزینه کم بماند.
- نتیجه‌ها یک‌بار در هر بازدید، وقتی صفحه پنهان یا بسته می‌شود، با RPC `rum_track` (دسته‌ی حداکثر ۱۰ مقدار) فرستاده می‌شوند. هر مقدار با آستانه‌های رسمی web.dev رتبه می‌گیرد (good / needs-improvement / poor).
- `supabase/migrations/010_rum.sql`: جدول `rum_samples` (نگه‌داری ۳۰ روز)، `rum_track`، و `rum_summary` (درصدهای p50/p75/p95 به تفکیک معیار، مسیر و دستگاه، فقط برای ادمین).
- `supabase/checks/monitoring-queries.sql` (بلوک C و D): p75 و درصد good به تفکیک دستگاه و مسیر.

### تفاوت با web-vitals رسمی (صادقانه)
- CLS جمع ساده‌ی شیفت‌ها است، نه قانون «پنجره‌ی نشست» رسمی. در صفحه‌های طولانی ممکن است کمی بیشتر باشد.
- INP تقریب web-vitals است (بدترین تعامل، با کنار گذاشتن یکی از هر ۵۰ تعامل). مقدار برای کمتر از ۵۰ تعامل همان بیشترین است.

### کار شما
1. `010_rum.sql` را بعد از 006 اجرا کنید.
2. نسخه‌ی جدید را deploy کنید. با اجرای ۱۰ بار بازکردن صفحه روی یک گوشی (با یک بار 1 از 5 نمونه‌برداری ممکن است چیزی نفرستد)، باید در `rum_samples` ردیف ببینید.

### محدودیت‌ها
- نمونه‌برداری ۲۰٪ تصادفی است، پس برای مسیرهای کم‌بازدید عددها کم‌پشتوانه‌اند؛ `n` را همیشه کنار درصد بخوانید.
- کاربرانی که DNT/GPC یا فقط PerformanceObserver ندارند (بعضی iOS قدیمی) در داده نیستند.

---

## مرحله ۵ — Performance Monitoring (v1.9.90)

Lighthouse (مرحله ۱) هفته‌ای یک‌بار و در مرورگر آزمایشگاهی اجرا می‌شود؛ این مرحله چیزی را می‌سنجد که Lighthouse نمی‌بیند: **زمان پاسخ نقطه‌های عمومی خواندن** و **اندازه‌ی پاسخ‌ها**، از بیرون، هر ۶ ساعت.

- `quality/synthetic/api-latency.mjs`: هر کدام از `catalog_json`، `wallpaper_page`، `sitemap_entries`، `wallpaper_by_slug` (اختیاری با `SLUG`) و صفحه‌ی اصلی را ۱۰ بار (پشت‌سرهم) می‌زند و p50/p95 و اندازه را با بودجه‌ها مقایسه می‌کند. **فقط خواندن است.**
- بودجه‌ها (p95): صفحه‌ی اصلی ۸۰۰ ms، صفحه‌ی والپیپر ۸۰۰ ms، نقشه‌ی سایت ۱۵۰۰ ms، کل کاتالوگ ۱۵۰۰ ms و حجم آن ۱ MB. بودجه‌ها از `ARCHITECTURE.md` آمده‌اند و عدد شروع‌اند.
- `.github/workflows/synthetic.yml`: هر ۶ ساعت، خلاصه در Summary، نتیجه‌ی JSON در Artifact (۳۰ روز). به‌صورت پیش‌فرض فقط هشدار می‌دهد؛ با اجرای دستی و `fail_on_budget` می‌تواند ساخت را قرمز کند.
- گزارش‌های SQL (بلوک‌های C تا E در `monitoring-queries.sql`) بخش RUM سمت کاربر را پوشش می‌دهند.

### کار شما
1. (اختیاری) `vars.MONITOR_SLUG` را در GitHub با slug یک والپیپر پر کنید تا `wallpaper_by_slug` هم سنجیده شود.
2. بعد از ۲ هفته، p95 واقعی را ببینید و بودجه‌ها را در `api-latency.mjs` با عدد واقعی تنظیم کنید. اگر `catalog_json` از ۱ MB گذشت، همان هشدار است که باید به Phase 2 (`wallpaper_page` در اپ) برسد.

### محدودیت‌ها
- زمان‌ها از سرور GitHub اندازه‌گیری می‌شوند، نه از گوشی ایرانی. عدد مطلق با کاربر واقعی فرق دارد؛ **روند** مهم است.
- `site: home` فقط زمان هدرها را می‌سنجد (بدنه دانلود نمی‌شود).

---

## مرحله ۶ — تست Offline و Cache (v1.9.90)

- `quality/e2e/tests/offline.spec.mjs` با Playwright. سناریوها:
  1. اپ بعد از **یک بازدید آنلاین** بدون شبکه باز می‌شود (شل از کش).
  2. یک آدرس عمیق که هرگز باز نشده، صفحه‌ی آفلاین (`offline.html`) را نشان می‌دهد، نه خطای مرورگر.
  3. بعد از انتشار نسخه‌ی جدید، فقط کش نسخه‌ی فعلی (از `sw.js`) می‌ماند.
  4. فایل‌های precache (`app.js`، `errlog.js`، `analytics.js`، `rum.js`) در حالت آفلاین ۲۰۰ برمی‌گردانند.
- در همه‌ی تست‌ها Supabase عمداً ۵۰۳ برمی‌گرداند، تا اپ با کاتالوگ خودش کار کند (همان مسیر ابر خراب).
- اجرا: `cd quality/e2e && npm install && npx playwright install --with-deps && npm run test:offline`.

### کار شما (دستی، بعد از اولین اجرای CI)
- اگر تست آفلاین روی اولین بار ناکام شد، ابتدا `#nav` و `#splash` را در `index.html` بررسی کنید؛ این دو شناسه‌های فرض‌شده‌اند.

### محدودیت‌ها
- Background Sync (صف گزارش‌های آفلاین) در این تست‌ها نیست؛ Safari و Firefox آن را ندارند و Chromium آن را جدا نمی‌آزماید.
- تست واقعی «بدون شبکه روی گوشی» دستی است (مرحله ۱۰).

---

## مرحله ۷ — تست Cross-browser (v1.9.90)

- `quality/e2e/playwright.config.mjs` پنج پروفایل دارد: **Desktop Chrome، Desktop Firefox، Desktop Safari (موتور WebKit)، Pixel 7 (Android Chrome)، iPhone 13 (WebKit لمسی)**.
- `quality/e2e/tests/smoke.spec.mjs` (همان تست‌ها در همه‌ی پروفایل‌ها):
  - بارگذاری بدون خطای JavaScript؛ تب‌ها و آدرس‌های عمیق بدون خطا.
  - هیچ درخواستی به میزبان شخص ثالث نمی‌رود (همان وعده‌ی privacy.html).
  - نوار ناوبری داخل صفحه است و از عرض صفحه بیرون نمی‌زند.
  - گزارش قابلیت‌های مرورگر (Vibration، Push، Background Sync و…) برای دیدن تفاوت‌ها؛ این‌ها فقط گزارش می‌شوند.
- `.github/workflows/e2e.yml`: روی هر PR و هفتگی.

### محدودیت‌ها
- Firefox و Safari در Playwright موتورهای خودشان هستند، ولی **همان مرورگرهای کاربر نیستند** (مثلاً نسخه‌ی iOS واقعی). تست روی گوشی واقعی در مرحله‌ی ۱۰ است.
- Firefox نصب اپ (PWA) را ندارد؛ این تست نصب را نمی‌آزماید.

---

## مرحله ۸ — تست Load و Stress (v1.9.90)

- `quality/load/k6-reads.js` با k6. سه پروفایل:
  - **smoke**: ۱ کاربر، ۱ دقیقه.
  - **load**: ۵۰ کاربر، حدود ۸ دقیقه.
  - **stress**: تا ۴۰۰ کاربر، حدود ۱۰ دقیقه.
- فقط مسیر **خواندن** را می‌زند: صفحه‌ی اصلی، `wallpaper_page` با صفحه‌های مختلف، `wallpaper_by_slug`، `sitemap_entries` (۲۰٪) و `catalog_json` (۱۰٪، سنگین‌ترین). آستانه‌ها: خطا زیر ۱٪، و p95 هر نقطه طبق بودجه‌ی مرحله‌ی ۵.
- **نوشتن (گزارش، اشتراک push، آمار، RUM) عمداً تست نمی‌شود.** این مسیرها با محدودیت نرخ در migrationهای 006 و 009 و 010 محافظت شده‌اند و `supabase/checks/rate-limit-test.sql` آن را می‌آزماید.
- `.github/workflows/load.yml`: **فقط دستی** و در محیط `staging`، با secret های staging. پروژه‌ی production در این workflow نیست.

### قوانین (مهم)
1. فقط روی یک پروژه‌ی **staging** (یک کپی از دیتابیس). اجرا روی production بدون اعلام قبلی یعنی خرابی برای کاربران واقعی و هزینه‌ی Supabase.
2. Supabase در پلن رایگان سقف درخواست دارد؛ `stress` را با پلن پولی یا روی staging اجرا کنید.
3. قبل از `stress`، `load` را سبز ببینید.
4. اگر `catalog_json` در `load` شکست خورد، این همان نقطه‌ی ضعف شناخته‌شده است (ARCHITECTURE.md، بخش ۱). راه‌حل: Phase 2 (صفحه‌بندی در اپ) و Cloudflare Rate Limiting برای `/rest/v1/rpc/*`.

### کار شما
1. در GitHub → Settings → Environments یک محیط به نام `staging` بسازید و `STAGING_SUPABASE_URL` و `STAGING_SUPABASE_KEY` (کلید publishable همان پروژه‌ی staging) را اضافه کنید. `STAGING_SITE_URL` و `STAGING_SLUG` اختیاری‌اند.
2. `k6` را در `load.yml` با `profile = smoke` اجرا کنید.

### محدودیت‌ها
- k6 در این بسته اجرا نشد (در محیط ساخت نصب نیست). اسکریپت باید در اولین اجرا بررسی شود.
- نتیجه‌ی تست از IPهای GitHub می‌آید؛ IP واقعی کاربر و اپراتورهای ایران را محدود بازتاب می‌دهد.

---

## مرحله ۹ — تست امنیتی دوره‌ای (v1.9.90)

- `.github/workflows/security.yml`: **هر دوشنبه** (و دستی). پنج کار مستقل:
  1. **Secret scan** (gitleaks روی کل تاریخچه‌ی git، با `.gitleaks.toml`): این کار ساخت را قرمز می‌کند. کلید `sb_publishable_…` عمومی است و در allowlist است؛ کلید `sb_secret_…` و `service_role` هرگز نباید در مخزن باشند.
  2. **Static analysis** (Semgrep با قوانین JavaScript و OWASP Top 10): نتیجه به صورت SARIF در تب Security گیتهاب. گزارش می‌کند، ساخت را قرمز نمی‌کند.
  3. **Live headers** (`tools/check-security-headers.py`): HSTS، CSP، `nosniff`، Referrer-Policy، Permissions-Policy، محافظت در برابر clickjacking، و ریدایرکت HTTP→HTTPS. GitHub Pages هدر سفارشی نمی‌فرستد، پس کمبودها هشدارند و `--strict` آن‌ها را شکست حساب می‌کند.
  4. **OWASP ZAP baseline** روی سایت زنده: اسکن **غیرفعال** (فقط بررسی پاسخ‌های عمومی، بدون حمله). گزارش HTML در Artifact.
  5. **ممیزی دیتابیس** (`rbac-audit.sql`، `input-audit.sql`، `monitoring-queries.sql`): فقط SELECT هستند (بررسی شد). به یک secret با نام `SUPABASE_AUDIT_DB_URL` نیاز دارد.

### کار شما
1. **یک role فقط‌خواندنی در Supabase بسازید** (نه postgres یا service_role) و اتصال آن را به‌صورت `SUPABASE_AUDIT_DB_URL` در GitHub Secrets بگذارید:
   ```sql
   create role wallzz_audit login password '<long-random>';
   grant usage on schema public to wallzz_audit;
   grant select on all tables in schema public to wallzz_audit;
   grant execute on function is_admin() to wallzz_audit;  -- برای بعضی بلوک‌ها
   ```
   (`is_admin()` وابسته به `auth.uid()` است؛ بعضی بلوک‌های ممیزی به‌جای آن ستون‌های جدول را می‌خوانند. اولین اجرا نشان می‌دهد کدام لازم است.)
2. برای هدرها: دامنه را پشت Cloudflare بگذارید و در **Rules → Transform Rules → Response Header** هدرهای HSTS، `X-Content-Type-Options`، `Referrer-Policy` و `Permissions-Policy` را اضافه کنید. CSP کامل فقط با هدر ممکن است؛ meta tag کافی نیست.
3. **هر سه ماه یک بار** (دستی، ثبت در این فایل): کلیدها را بچرخانید (rotate)، لیست `admins` را مرور کنید، Audit log و Auth logs را بررسی کنید، و Supabase Advisors (Security) را ببینید.

### محدودیت‌ها
- این workflow **اجرا نشد**. اولین اجرا ممکن است به تنظیم نیاز داشته باشد (مثلاً نسخه‌ی gitleaks یا مجوز Semgrep).
- ZAP فقط passive scan است و فرم‌ها، ورود و API را کامل نمی‌آزماید. تست نفوذ کامل یک سرویس خارجی یا بررسی دستی لازم است.
- `rbac-audit.sql` بلوک‌هایی دارد که خروجی را با «expected» مقایسه می‌کنند؛ اولین اجرای CI همان خروجی را در Summary می‌گذارد و شما باید آن را با expected بسنجید.

---

## کارهای مشترک بعد از این بسته
1. `supabase/migrations/009_analytics.sql` و `010_rum.sql` را اجرا کنید (بعد از 008).
2. **privacy.html** را برای آمار ناشناس به‌روز کنید (مرحله ۳).
3. Workflowهای `tests.yml` (روی هر PR)، `e2e.yml`، `synthetic.yml` و `security.yml` را یک بار دستی اجرا کنید و خروجی‌ها را در این فایل ثبت کنید.
4. `quality/e2e/package-lock.json` تولید شد؛ آن را commit کنید.
5. نسخه: `1.9.90` در `sw.js` (VER)، `index.html` (APP_VER و ?v= همه‌ی اسکریپت‌ها)، و `quality/tests/version-sync.test.js` این را تضمین می‌کند.
