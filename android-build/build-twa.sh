#!/usr/bin/env bash
# Build Wallzz Android APK + AAB using Bubblewrap TWA.
# Requires Node.js >=18, JDK 17, Android SDK Platform 36 and Build Tools 36.0.0.
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ANDROID_DIR="${WALLZZ_ANDROID_DIR:-$ROOT_DIR/android-twa}"
OUTPUT_DIR="${WALLZZ_ANDROID_OUTPUT_DIR:-$ROOT_DIR/android-release}"
SITE_URL="${WALLZZ_SITE_URL:-https://wallzz.ir}"
MANIFEST_URL="${WALLZZ_MANIFEST_URL:-$SITE_URL/manifest.webmanifest}"
PACKAGE_ID="${WALLZZ_ANDROID_PACKAGE_ID:-ir.wallzz.twa}"
APP_VERSION="${WALLZZ_ANDROID_VERSION:-1.9.152}"
BUBBLEWRAP_VERSION="1.27.0"

fail() { printf '\n[ERROR] %s\n' "$*" >&2; exit 1; }
info() { printf '\n[Wallzz Android] %s\n' "$*"; }

for cmd in node npm java curl; do
  command -v "$cmd" >/dev/null 2>&1 || fail "ابزار $cmd نصب نیست."
done

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
[ "$NODE_MAJOR" -ge 18 ] || fail "Node.js 18 یا بالاتر لازم است. نسخه فعلی: $(node --version)"

JAVA_MAJOR="$(java -version 2>&1 | sed -nE 's/.*version "([0-9]+).*/\1/p' | head -n1)"
[ "$JAVA_MAJOR" = "17" ] || fail "Bubblewrap برای Android Command-line Tools به JDK 17 نیاز دارد. نسخه فعلی: ${JAVA_MAJOR:-نامشخص}. JDK 17 را نصب و JAVA_HOME/PATH را اصلاح کنید."

SDK_PATH="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[ -n "$SDK_PATH" ] || fail "ANDROID_HOME یا ANDROID_SDK_ROOT تنظیم نشده است."
[ -d "$SDK_PATH/platforms/android-36" ] || fail "Android SDK Platform 36 پیدا نشد. در SDK Manager، Android 16 / API 36 را نصب کنید."
[ -d "$SDK_PATH/build-tools/36.0.0" ] || fail "Android Build Tools 36.0.0 پیدا نشد. در SDK Manager آن را نصب کنید."

SDKMANAGER=""
for candidate in "$SDK_PATH/cmdline-tools/latest/bin/sdkmanager" "$SDK_PATH/cmdline-tools/bin/sdkmanager" "$SDK_PATH/tools/bin/sdkmanager"; do
  if [ -x "$candidate" ]; then SDKMANAGER="$candidate"; break; fi
done
[ -n "$SDKMANAGER" ] || fail "sdkmanager پیدا نشد. Android SDK Command-line Tools را نصب کنید."

info "بررسی دسترسی دامنه و Web Manifest"
curl --fail --silent --show-error --location --max-time 25 "$MANIFEST_URL" -o "${TMPDIR:-/tmp}/wallzz-manifest-check.json" || fail "Web Manifest از $MANIFEST_URL در دسترس نیست. ابتدا نسخه‌ی وب را روی دامنه منتشر کنید."
node -e 'const fs=require("fs"); const m=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); if(!m.name || !m.start_url || !Array.isArray(m.icons) || !m.icons.some(i=>i.sizes && i.sizes.includes("512x512"))) process.exit(2);' "${TMPDIR:-/tmp}/wallzz-manifest-check.json" || fail "Web Manifest معتبر نیست یا name/start_url/icon 512x512 ندارد."

info "بررسی فایل Digital Asset Links منتشرشده"
curl --fail --silent --show-error --location --max-time 25 "$SITE_URL/.well-known/assetlinks.json" -o "${TMPDIR:-/tmp}/wallzz-assetlinks-check.json" || fail "فایل assetlinks.json از دامنه قابل دریافت نیست. آن را در مسیر /.well-known/ منتشر کنید."
node - "$PACKAGE_ID" "${TMPDIR:-/tmp}/wallzz-assetlinks-check.json" <<'NODE'
const fs = require('fs');
const pkg = process.argv[2];
const data = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
if (!Array.isArray(data)) throw new Error('assetlinks باید آرایه JSON باشد.');
const entry = data.find(x => x?.target?.namespace === 'android_app' && x?.target?.package_name === pkg);
if (!entry) throw new Error(`assetlinks شامل package_name=${pkg} نیست.`);
if (!entry.relation?.includes('delegate_permission/common.handle_all_urls')) throw new Error('relation استاندارد handle_all_urls در assetlinks وجود ندارد.');
const fps = entry.target.sha256_cert_fingerprints;
if (!Array.isArray(fps) || !fps.length || fps.some(x => !/^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/i.test(x))) {
  throw new Error('SHA-256 fingerprint در assetlinks نامعتبر یا خالی است.');
}
console.log(`Package ID پیدا شد؛ ${fps.length} fingerprint ثبت شده (تطبیق واقعی با keystore در مرحله بعد لازم است).`);
NODE

bubblewrap() {
  npx --yes --package="@bubblewrap/cli@$BUBBLEWRAP_VERSION" bubblewrap "$@"
}

info "اعتبارسنجی PWA با Bubblewrap $BUBBLEWRAP_VERSION"
bubblewrap validate --url="$SITE_URL"

mkdir -p "$ANDROID_DIR" "$OUTPUT_DIR"
if [ ! -f "$ANDROID_DIR/twa-manifest.json" ]; then
  info "ساخت پروژه TWA؛ در پرسش‌های Bubblewrap این موارد را وارد/تأیید کنید:"
  printf '  Package ID: %s\n  App name: Wallzz\n  Version: %s\n' "$PACKAGE_ID" "$APP_VERSION"
  printf '  مسیر Keystore را خارج از پوشه پروژه انتخاب کنید؛ مثال: %s/.android/wallzz-release.keystore\n' "$HOME"
  bubblewrap init --manifest="$MANIFEST_URL" --directory="$ANDROID_DIR"
fi

[ -f "$ANDROID_DIR/twa-manifest.json" ] || fail "twa-manifest.json ساخته نشد."

info "تثبیت شناسه و نسخه برنامه در تنظیمات TWA"
node - "$ANDROID_DIR/twa-manifest.json" "$PACKAGE_ID" "$APP_VERSION" <<'NODE'
const fs = require('fs');
const [file, packageId, appVersion] = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
cfg.packageId = packageId;
cfg.appVersion = appVersion;
if (!Number.isInteger(cfg.appVersionCode) || cfg.appVersionCode < 1) cfg.appVersionCode = 1;
if (!cfg.signingKey?.path || !cfg.signingKey?.alias) throw new Error('اطلاعات signingKey در twa-manifest کامل نیست.');
fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n');
console.log(`packageId=${cfg.packageId}; appVersion=${cfg.appVersion}; appVersionCode=${cfg.appVersionCode}`);
console.log(`Keystore path=${cfg.signingKey.path}; alias=${cfg.signingKey.alias}`);
NODE

# Prevent accidentally committing a private signing key inside the repository.
KEYSTORE_PATH="$(node -p 'const c=require(process.argv[1]); c.signingKey.path' "$ANDROID_DIR/twa-manifest.json")"
if [[ "$KEYSTORE_PATH" == /* ]]; then
  RESOLVED_KEYSTORE="$KEYSTORE_PATH"
elif [[ "$KEYSTORE_PATH" == "~/"* ]]; then
  RESOLVED_KEYSTORE="$HOME/${KEYSTORE_PATH:2}"
else
  RESOLVED_KEYSTORE="$ANDROID_DIR/$KEYSTORE_PATH"
fi
case "$RESOLVED_KEYSTORE" in
  "$ROOT_DIR"/*) fail "Keystore داخل پوشه مخزن قرار گرفته است. آن را به مسیر خارج از مخزن منتقل کنید و signingKey.path را به‌روزرسانی کنید: $RESOLVED_KEYSTORE" ;;
esac

info "بازسازی پروژه Android از twa-manifest"
bubblewrap update --manifest="$ANDROID_DIR" --skipVersionUpgrade

BUILD_GRADLE="$ANDROID_DIR/app/build.gradle"
[ -f "$BUILD_GRADLE" ] || fail "فایل app/build.gradle ساخته نشد."
grep -Eq 'targetSdkVersion[[:space:]]+36|targetSdk[[:space:]]+36' "$BUILD_GRADLE" || fail "قالب Bubblewrap targetSdk=36 تولید نکرد. فایل $BUILD_GRADLE را بررسی کنید؛ برای Google Play نسخه API 36 لازم است."

info "ساخت APK و AAB امضاشده"
(
  cd "$ANDROID_DIR"
  bubblewrap build --manifest="$ANDROID_DIR"
)

APK="$ANDROID_DIR/app-release-signed.apk"
AAB="$ANDROID_DIR/app-release-bundle.aab"
[ -s "$APK" ] || fail "APK امضاشده پیدا نشد: $APK"
[ -s "$AAB" ] || fail "AAB پیدا نشد: $AAB"

mkdir -p "$OUTPUT_DIR"
cp "$APK" "$OUTPUT_DIR/Wallzz-$APP_VERSION-signed.apk"
cp "$AAB" "$OUTPUT_DIR/Wallzz-$APP_VERSION-play.aab"
(
  cd "$OUTPUT_DIR"
  shasum -a 256 "Wallzz-$APP_VERSION-signed.apk" "Wallzz-$APP_VERSION-play.aab" > SHA256SUMS.txt
)

info "ساخت با موفقیت انجام شد"
printf 'APK: %s\nAAB: %s\n' "$OUTPUT_DIR/Wallzz-$APP_VERSION-signed.apk" "$OUTPUT_DIR/Wallzz-$APP_VERSION-play.aab"
printf '\nاکنون SHA-256 گواهی keystore را با fingerprint منتشرشده در assetlinks مقایسه کنید؛ وجود package id به‌تنهایی اثبات‌کننده تطبیق امضا نیست.\n'
