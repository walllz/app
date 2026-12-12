/* Optional installation guidance and diagnostics. Loaded only when the install sheet is opened. */
export function installHelp(PLAT, framedOverride) {
  let framed = typeof framedOverride === 'boolean' ? framedOverride : false;
  if (typeof framedOverride !== 'boolean') {
    try { framed = top !== self; } catch (e) { framed = true; }
  }
  if (framed) return 'این صفحه داخل یک قاب باز شده؛ آدرس سایت را در تب خود مرورگر باز کنید، بعد دوباره «نصب» را بزنید.';
  if (PLAT.ios && PLAT.ioschr) return 'در این مرورگر دکمه‌ی اشتراک‌گذاری را بزنید و «Add to Home Screen» (افزودن به صفحه‌ی اصلی) را انتخاب کنید. اگر گزینه را ندیدید، والز را در Safari باز کنید.';
  if (PLAT.ios) return 'در Safari دکمه‌ی اشتراک‌گذاری (مربع با فلش رو به بالا) را بزنید، «Add to Home Screen» (افزودن به صفحه‌ی اصلی) و بعد «Add». برنامه با آیکون خودش و تمام‌صفحه باز می‌شود.';
  if (PLAT.android && PLAT.ff) return 'در Firefox منوی ⋮ را باز کنید و «Install» (نصب) را بزنید تا آیکون برنامه به صفحه‌ی اصلی اضافه شود.';
  if (PLAT.android && PLAT.sam) return 'در Samsung Internet منو را باز کنید و «افزودن صفحه به» ← «صفحه‌ی اصلی» یا «نصب» را بزنید.';
  if (PLAT.android) return 'از منوی مرورگر (⋮) گزینه‌ی «Install app» یا «Add to Home screen» را بزنید. اگر دکمه‌ی نصب بالا فعال نبود، چند ثانیه بعد از باز شدن صفحه دوباره امتحان کنید.';
  if (PLAT.mac && PLAT.safari) return 'در Safari از منوی File گزینه‌ی «Add to Dock» را بزنید؛ والز مثل یک برنامه‌ی مک در Dock و Launchpad می‌آید.';
  if (PLAT.ff) return 'Firefox روی کامپیوتر نصب برنامه‌ی وب را پشتیبانی نمی‌کند. با Chrome یا Edge' + (PLAT.mac ? ' (یا Safari)' : '') + ' باز کنید و آیکون نصب نوار آدرس را بزنید.';
  if (PLAT.edge) return 'در Edge آیکون نصب (مانیتور با علامت +) را در نوار آدرس بزنید، یا منوی ⋯ ← «Apps» ← «Install this site as an app». والز در پنجره‌ی جداگانه باز می‌شود.';
  if (PLAT.chrome && PLAT.mac) return 'در Chrome آیکون نصب (مانیتور با فلش) را در سمت راست نوار آدرس بزنید، یا منوی ⋮ ← «Save and share» ← «Install page as app». والز در پنجره‌ی جداگانه باز می‌شود و در Dock و Launchpad می‌آید.';
  return 'آیکون نصب (مانیتور با فلش) در سمت راست نوار آدرس یا منوی ⋮ ← «Install والز» را بزنید؛ برنامه در پنجره‌ی جداگانه و بدون نوار مرورگر باز می‌شود.';
}

export async function installDiagnostics({ SWERR, PW, isStandalone, esc }) {
  const el = document.getElementById('idg');
  if (!el) return;
  const row = (ok, message) => `<div class="dgr ${ok ? 'y' : 'n'}"><i>${ok ? '✓' : '✕'}</i><span>${message}</span></div>`;
  let html = '';
  const secure = !!window.isSecureContext;
  html += row(secure, secure ? 'اتصال امن (HTTPS) است' : 'اتصال امن نیست؛ نصب فقط روی HTTPS یا localhost کار می‌کند');
  let manifestFound = false;
  let iconsFound = false;
  try {
    const link = document.querySelector('link[rel="manifest"]');
    if (link && link.href) {
      const response = await fetch(link.href, { cache: 'no-store' });
      if (response.ok) {
        const manifest = await response.json();
        const icons = manifest.icons || [];
        manifestFound = !!(manifest.name && manifest.start_url && /standalone|fullscreen|minimal-ui/.test(manifest.display || ''));
        iconsFound = icons.some((icon) => /192/.test(icon.sizes || '')) && icons.some((icon) => /512/.test(icon.sizes || ''));
      }
    }
  } catch (e) {}
  html += row(manifestFound, manifestFound ? 'فایل manifest درست خوانده شد' : 'فایل manifest پیدا یا خوانده نشد');
  html += row(iconsFound, iconsFound ? 'آیکن‌های ۱۹۲ و ۵۱۲ تعریف شده‌اند' : 'آیکن ۱۹۲ یا ۵۱۲ در manifest نیست');
  let serviceWorker = false;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    serviceWorker = !!(registration && (registration.active || registration.waiting || registration.installing));
  } catch (e) {}
  html += row(serviceWorker, serviceWorker ? 'Service Worker فعال است' : 'Service Worker فعال نیست' + (SWERR ? ' (' + esc(SWERR) + ')' : ''));
  const standalone = isStandalone();
  html += row(!standalone, standalone ? 'همین حالا به‌صورت برنامه‌ی نصب‌شده باز است' : 'در حالت برنامه‌ی نصب‌شده نیست');
  html += row(!!PW, PW ? 'مرورگر پیشنهاد نصب را فرستاده است' : 'مرورگر هنوز پیشنهاد نصب نفرستاده');
  if (secure && manifestFound && iconsFound && serviceWorker && !PW && !standalone) {
    html += '<p class="sub">همه‌ی شرط‌ها درست است. وقتی Chrome پیشنهاد نمی‌دهد معمولاً علتش یکی از این‌هاست: همین برنامه قبلاً (حتی با نسخه‌ی قدیمی) نصب شده، حالت ناشناس، یا پیشنهاد را چند بار رد کرده‌اید. از منوی ⋮ گزینه‌ی «Install app» را بزنید، یا داده‌ی سایت را از تنظیمات Chrome پاک کنید و دوباره باز کنید.</p>';
  }
  const target = document.getElementById('idg');
  if (target) target.innerHTML = html;
}
