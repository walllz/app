# ساخت APK و AAB اندروید Wallzz با TWA

این پروژه PWA است؛ خروجی Android از نوع Trusted Web Activity (TWA) ساخته می‌شود، نه اپلیکیشن Native. این روش از Bubblewrap استفاده می‌کند.

## تنظیمات ثابت Wallzz

- آدرس سایت: `https://wallzz.ir`
- Web Manifest: `https://wallzz.ir/manifest.webmanifest`
- Package ID: `ir.wallzz.twa`
- نسخه فعلی وب: `1.9.160`
- Target SDK موردنیاز Google Play در تاریخ این راهنما: API 36 (Android 16)
- Bubblewrap CLI: `1.27.0` (نسخه pin شده برای build تکرارپذیر)

## پیش‌نیازها

1. Node.js نسخه 18 یا بالاتر و npm
2. JDK 17 (مستندات فعلی Bubblewrap استفاده از JDK بالاتر از 17 را برای Android command-line tools ناسازگار اعلام می‌کنند)
3. Android SDK و این بسته‌ها:
   - Android SDK Platform 36
   - Android SDK Build-Tools 36.0.0
   - Android SDK Platform-Tools
   - Android SDK Command-line Tools
4. دسترسی شبکه از سیستم سازنده به `wallzz.ir` و npm registry

در Android Studio از مسیر **Settings / Preferences → Languages & Frameworks → Android SDK → SDK Platforms**، Android 16 / API 36 را نصب کنید. از زبانه SDK Tools نیز Android SDK Build-Tools 36.0.0، Platform-Tools و Command-line Tools را انتخاب کنید.

در macOS معمولاً مسیر SDK این است:

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
```

مسیر JDK 17 را در `JAVA_HOME` قرار دهید. برای نمونه اگر Temurin 17 نصب است، مسیر دقیق آن را از سیستم خود بردارید؛ مسیر آن در هر نصب یکسان نیست.

مجوزهای SDK را هم بپذیرید:

```bash
sdkmanager --licenses
```

## اجرا

در ریشه پروژه:

```bash
./android-build/build-twa.sh
```

در اولین اجرا، Bubblewrap چند پرسش تعاملی دارد. این مقادیر را تأیید کنید:

- Package ID: `ir.wallzz.twa`
- App name: `Wallzz`
- Version name: `1.9.160`
- Display mode: مقدار پیش‌فرض مبتنی بر PWA را حفظ کنید؛ مگر اینکه عمداً بخواهید status/navigation bars پنهان شوند.
- Signing key: برای اپ جدید، یک keystore جدید بسازید.

**Keystore را داخل پوشه‌ی مخزن Git قرار ندهید.** مسیر پیشنهادی خارج از مخزن:

```text
~/.android/wallzz-release.keystore
```

رمز keystore و key را در Password Manager نگه دارید. از فایل keystore و رمز آن نسخه پشتیبان رمزگذاری‌شده تهیه کنید. این فایل برای همه به‌روزرسانی‌های بعدی با همین Package ID حیاتی است؛ گم‌شدن آن می‌تواند انتشار به‌روزرسانی با همان کلید را ناممکن کند.

در پایان، دو فایل در مسیر `android-release/` تولید می‌شود:

- `Wallzz-1.9.160-signed.apk` برای نصب و تست مستقیم
- `Wallzz-1.9.160-play.aab` برای Google Play

## تأیید امضای Digital Asset Links

فایل فعلی پروژه در `.well-known/assetlinks.json` دارای Package ID و یک fingerprint است، اما تا زمانی که با گواهی keystore واقعی مقایسه نشده، نباید معتبر فرض شود.

اثر انگشت گواهی کلید امضا را با این دستور به دست آورید (مسیر keystore و alias را مطابق `android-twa/twa-manifest.json` قرار دهید):

```bash
keytool -list -v -keystore "$HOME/.android/wallzz-release.keystore" -alias wallzz
```

SHA-256 چاپ‌شده باید دقیقاً با یکی از مقادیر `sha256_cert_fingerprints` در فایل منتشرشده زیر برابر باشد:

```text
https://wallzz.ir/.well-known/assetlinks.json
```

برای انتشار از طریق Google Play با Play App Signing، fingerprint گواهی **App signing key certificate** را نیز از Play Console به همین آرایه اضافه کنید. Upload key fingerprint جایگزین App signing key نیست.

پس از آپلود فایل `assetlinks.json`، مطمئن شوید URL بالا بدون redirect و با HTTP 200 فایل JSON معتبر برمی‌گرداند. سپس Digital Asset Links را با ابزار رسمی Google بررسی کنید و در دستگاه واقعی اجرای تمام‌صفحه را تست کنید.

## نکات مهم

- اسکریپت قبل از build دسترسی به manifest و assetlinks را بررسی می‌کند.
- اسکریپت پس از تولید پروژه، وجود `targetSdk=36` را در Gradle بررسی می‌کند و در صورت کمتر بودن، build را متوقف می‌کند.
- اسکریپت رمزهای کلید را در فایل یا مخزن ذخیره نمی‌کند؛ Bubblewrap هنگام build آن‌ها را می‌پرسد.
- اگر برنامه قبلاً در Google Play منتشر شده، قبل از build مقدار `appVersionCode` را مطابق آخرین نسخه منتشرشده افزایش دهید. آن را به عدد پایین‌تر برنگردانید.
- APK/AAB ساخته‌شده، بدون تست روی دستگاه واقعی، تأیید انتشار محسوب نمی‌شود.

## مستندات رسمی

- Bubblewrap CLI: https://github.com/GoogleChromeLabs/bubblewrap
- PWABuilder Android packaging: https://github.com/pwa-builder/PWABuilder/blob/main/docs/builder/android.md
- Google Play Target API requirements: https://support.google.com/googleplay/android-developer/answer/11926878
