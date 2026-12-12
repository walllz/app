/* Optional sharing feature. Loaded only when a user shares a wallpaper or collection. */
export function createShareTools({ PLAT, ic, toast, copyText, fullUrl }) {
  const files = new Map();
  const pending = new Map();

  const canNative = () => {
    try {
      return typeof navigator.share === 'function' && window.isSecureContext !== false;
    } catch (e) {
      return false;
    }
  };

  async function prepareShare(w) {
    if (!w || w.id == null) return null;
    if (files.has(w.id)) return files.get(w.id);
    if (pending.has(w.id)) return pending.get(w.id);

    files.set(w.id, null);
    const task = (async () => {
      try {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.src = fullUrl(w);
        await im.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 720;
        canvas.height = 1280;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(im, 0, 0, 720, 1280);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
        if (!blob) return null;
        const file = new File([blob], `wallzz-${w.id}.jpg`, { type: 'image/jpeg' });
        files.set(w.id, file);
        return file;
      } catch (e) {
        return null;
      } finally {
        pending.delete(w.id);
      }
    })();
    pending.set(w.id, task);
    return task;
  }

  const preparedFile = (w) => w && files.get(w.id) || undefined;

  async function shareAny(o) {
    const text = (o.text || o.title) + '\n' + o.url;
    const http = /^https?:/i.test(o.url);
    const mobile = PLAT.ios || PLAT.android;

    if (canNative()) {
      const data = { title: o.title, text: http ? (o.text || o.title) : text };
      if (http) data.url = o.url;
      try {
        if (mobile && o.file && navigator.canShare && navigator.canShare({ files: [o.file] })) {
          await navigator.share({ files: [o.file], title: o.title, text });
          return;
        }
        if (!navigator.canShare || navigator.canShare(data)) {
          await navigator.share(data);
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    shareSheet(o, text);
  }

  function shareSheet(o, text) {
    const q = encodeURIComponent;
    const u = q(o.url);
    const t = q(text);
    const old = document.getElementById('shs');
    if (old) old.remove();
    const links = [
      ['t', 'تلگرام', '#2aa3df', 'https://t.me/share/url?url=' + u + '&text=' + q(o.text || o.title)],
      ['w', 'واتس‌اپ', '#25b866', 'https://wa.me/?text=' + t],
      ['x', 'X', '#111', 'https://x.com/intent/post?text=' + q(o.text || o.title) + '&url=' + u],
      ['@', 'ایمیل', '#6b7280', 'mailto:?subject=' + q(o.title) + '&body=' + t],
      [PLAT.mac || PLAT.ios ? '💬' : '✉', PLAT.mac || PLAT.ios ? 'پیام‌ها (iMessage)' : 'پیامک', '#16a34a', 'sms:' + (PLAT.ios || PLAT.mac ? '&' : '?') + 'body=' + t]
    ];
    const el = document.createElement('div');
    el.id = 'shs';
    el.className = 'sheet';
    el.style.cssText = 'position:fixed;inset:0;z-index:200';
    const help = canNative() || PLAT.ios || PLAT.android ? '' : '<p class="sub" style="padding:6px 16px 0">' +
      (PLAT.mac && PLAT.chrome
        ? 'برای اشتراک‌گذاری مستقیم با AirDrop و برنامه‌های مک، والز را در Safari باز کنید؛ در Chrome از منوی ⋮ ← «Save and share» هم می‌توانید پیوند را بفرستید.'
        : PLAT.mac
          ? 'برای AirDrop از دکمه‌ی اشتراک‌گذاری Safari استفاده کنید.'
          : 'مرورگر شما اشتراک‌گذاری سیستم را ندارد؛ پیوند را کپی کنید یا از یکی از برنامه‌های بالا بفرستید.') + '</p>';
    el.innerHTML = '<div><i class="gb"></i><b>اشتراک‌گذاری' + (PLAT.win ? ' (ویندوز)' : PLAT.mac ? ' (مک)' : '') +
      '</b><button data-c="1">' + ic('share') + 'کپی پیوند</button>' +
      links.map((x) => '<a class="shl" ' + (/^https/.test(x[3]) ? 'target="_blank" rel="noopener noreferrer" ' : '') +
        'href="' + x[3] + '"><span class="dot" style="background:' + x[2] + '">' + x[0] + '</span>' + x[1] + '</a>').join('') + help + '</div>';
    el.addEventListener('click', async (e) => {
      const button = e.target.closest('[data-c]');
      if (button) {
        const ok = await copyText(o.url);
        el.remove();
        toast(ok ? 'پیوند کپی شد' : 'کپی ممکن نشد', null, null, !ok);
        return;
      }
      if (e.target === el || e.target.closest('a.shl')) el.remove();
    });
    document.body.append(el);
  }

  return { prepareShare, preparedFile, shareAny };
}
