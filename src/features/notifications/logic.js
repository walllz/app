/**
 * Notifications: the pure rules (step 3, slice 2). Mirrors the `NT` object in
 * app.js (lines 145-180). Nothing here reads globals, the DOM or the clock:
 * `now`, the saved state `nr` ({read, del, known, init, sys}) and the helpers
 * are passed in. Side effects (save, toast, system notification, service
 * worker message) stay with the caller and are driven by the plan returned
 * from planSync().
 */

export const NOTIF_TYPES = [
  ['info', 'اطلاعیه'],
  ['update', 'بروزرسانی'],
  ['promo', 'پیشنهاد'],
  ['wallpaper', 'والپیپر جدید'],
  ['premium', 'والز+'],
];

/** Unknown types are shown as plain info. Mirrors NT.tyOf. */
export const notifType = (n) => (NOTIF_TYPES.some((t) => t[0] === n.type) ? n.type : 'info');

/** Keep items with an id and some text; ids become strings. Mirrors the filter in NT.set. */
export const normalizeNotifications = (a) =>
  Array.isArray(a)
    ? a
        .filter((n) => n && n.id && (n.title || n.body))
        .map((n) => Object.assign({}, n, { id: String(n.id) }))
    : [];

/**
 * What this user can see now, newest first: not future-dated, not expired,
 * audience matches, not deleted on this device. Mirrors NT.vis.
 */
export function visibleNotifications(raw, { now, nr, premium }) {
  return raw
    .filter((n) => {
      const d = n.date ? Date.parse(n.date) : 0;
      if (d && d > now) return false;
      if (n.exp && Date.parse(n.exp) < now) return false;
      if (n.aud === 'premium' && !premium) return false;
      if (n.aud === 'free' && premium) return false;
      return !nr.del.includes(n.id);
    })
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
}

/** Mirrors NT.unread (takes the already filtered list). */
export const unreadCount = (visible, nr) => visible.filter((n) => !nr.read.includes(n.id)).length;

/**
 * Work out what a new list of notifications means for this device. Pure:
 * returns the next `nr` and a mode, never changes its arguments.
 *   mode 'init'  : first run. Old unseen items (> 14 days) are marked read and
 *                  everything is marked known. No toast.
 *   mode 'fresh' : new items since last time. Caller raises the toast / ring /
 *                  system notifications for `fresh`.
 *   mode 'none'  : nothing new.
 * Mirrors NT.sync. `visible` must be computed from the state before pruning.
 */
export function planSync(raw, visible, nr, now) {
  const R = { ...nr, read: [...nr.read], del: [...nr.del], known: [...nr.known] };
  const fresh = visible.filter((n) => !R.known.includes(n.id));
  if (raw.length) {
    const all = new Set(raw.map((n) => n.id));
    R.read = R.read.filter((i) => all.has(i));
    R.del = R.del.filter((i) => all.has(i));
  }
  let mode = 'none';
  if (!R.init) {
    R.init = true;
    const lim = now - 14 * 864e5;
    fresh.forEach((n) => {
      if ((Date.parse(n.date) || 0) < lim && !R.read.includes(n.id)) R.read.push(n.id);
    });
    R.known = [...new Set([...R.known, ...fresh.map((n) => n.id)])];
    mode = 'init';
  } else if (fresh.length) {
    R.known = [...new Set([...R.known, ...fresh.map((n) => n.id)])];
    mode = 'fresh';
  }
  return { nr: R, fresh, mode };
}

/** "5m ago" / "۵ دقیقه پیش". `fa` formats digits for Persian. Mirrors NT.ago. */
export function agoLabel(d, { now, en, fa }) {
  const t = Date.parse(d);
  if (!t) return '';
  const m = Math.floor((now - t) / 6e4);
  if (m < 1) return en ? 'Just now' : 'همین الان';
  if (m < 60) return en ? m + 'm ago' : fa(m) + ' دقیقه پیش';
  const h = Math.floor(m / 60);
  if (h < 24) return en ? h + 'h ago' : fa(h) + ' ساعت پیش';
  const dd = Math.floor(h / 24);
  if (dd < 7) return en ? dd + 'd ago' : fa(dd) + ' روز پیش';
  try {
    return new Date(t).toLocaleDateString(en ? 'en-US' : 'fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch (e) {
    return '';
  }
}

/** One notification card. `read` = n is already read. Mirrors NT.card. */
export function notificationCard(n, { read, ic, esc, ago }) {
  const un = !read;
  const i0 = { update: 'refresh', promo: 'gift', wallpaper: 'image', premium: 'crown' }[n.type] || 'bell';
  return `<div class="nc ${un ? 'un' : ''}" data-nopen="${esc(n.id)}" role="button" tabindex="0"><span class="ni">${ic(i0)}</span><div class="nb2"><b>${esc(n.title || '')}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}<time>${ago(n.date)}</time></div>${un ? '<i class="nu"></i>' : `<button class="nx" data-ndel="${esc(n.id)}" aria-label="حذف">${ic('x')}</button>`}</div>`;
}

/* ---- v1.9.183: smart local notifications (new wallpapers + come-back reminder) ----
   Mirrors NW.check in app.js and checkLife / checkWalls in sw.js. */

/** Days away that trigger a come-back reminder, one reminder per step. */
export const AWAY_STEPS = [3, 7, 14, 30];

/** No background notifications at night (local hour). */
export const isQuietHour = (h) => h < 9 || h >= 22;

/**
 * Which come-back step is due: the highest step reached that was not shown yet
 * for this absence (`sent` = steps already shown), or -1. Mirrors checkLife.
 */
export function awayStep(last, now, sent = []) {
  if (!last) return -1;
  const d = (now - last) / 864e5;
  let k = -1;
  AWAY_STEPS.forEach((x, i) => {
    if (d >= x) k = i;
  });
  return k >= 0 && !sent.includes(k) ? k : -1;
}

/**
 * Compare the ids of the catalog that was just loaded with what this device
 * knows. `st` = {init, kind, ids, fresh}; `kind` = 'cloud' | 'local'.
 *   mode 'init'  : first run, or the catalog came from another kind of source
 *                  (ids differ): learn everything silently.
 *   mode 'fresh' : ids not known before; they are added to `fresh` (unseen).
 *   mode 'none'  : nothing new.
 * Known ids are only ever added (a catalog that is briefly smaller must not
 * make wallpapers "new" again). `exists(id)` drops fresh ids that are gone.
 */
export function planNewWalls(st, ids, kind, exists = () => true) {
  const R = { ...st, ids: [...st.ids], fresh: [...st.fresh] };
  let nu = [];
  let mode = 'none';
  if (!R.init || R.kind !== kind) {
    R.init = 1;
    R.kind = kind;
    R.ids = ids.slice(-6000);
    R.fresh = [];
    mode = 'init';
  } else {
    const k = new Set(R.ids);
    nu = ids.filter((i) => !k.has(i));
    if (nu.length) {
      R.ids = [...R.ids, ...nu].slice(-6000);
      R.fresh = [...new Set([...R.fresh, ...nu])];
      mode = 'fresh';
    }
  }
  R.fresh = R.fresh.filter(exists);
  return { st: R, nu, mode };
}
