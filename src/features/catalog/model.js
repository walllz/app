/**
 * Catalog model (step 3, slice 3). Mirrors `sanCat` and `applyCatalog` in app.js
 * (lines 1246-1269). The original reads a catalog and writes about ten globals
 * (MEDIA, cache, walls, CCOV, CATS, AU, AUS, AUV, COL, COLX) and the saved
 * state S. Here the same work is split in two pure steps:
 *
 *   buildCatalogModel(catalog, { fa, isOwn })  -> model | null
 *   pruneState(S, model)                        -> new S without removed items
 *
 * The caller assigns the model to its own globals and saves. Nothing here
 * touches window, the DOM or storage. `fa` formats digits; `isOwn(id)` says
 * whether a wallpaper belongs to the signed-in user (cloud catalogs only).
 */
import { san } from '../../core/escape.js';

const TYPES = ['img', 'video', '24h', 'dual', 'battery'];

/** Strip < > and turn " into a typographic quote in every text field once. */
export function sanCat(c) {
  const o = Object.assign({}, c);
  const cp = (a, f) =>
    (Array.isArray(a) ? a : []).map((x) => {
      const y = Object.assign({}, x);
      f.forEach((k) => {
        if (y[k] != null) y[k] = san(y[k]);
      });
      return y;
    });
  o.categories = cp(c.categories, ['name', 'nameEn']);
  o.authors = cp(c.authors, ['name', 'nameEn']);
  o.wallpapers = cp(c.wallpapers, ['title']);
  o.collections = cp(c.collections, ['title', 'titleEn', 'emoji']);
  return o;
}

const wcats = (w) => (w.cats && w.cats.length ? w.cats : [w.cat]);
const inCat = (w, s) => wcats(w).includes(s);

export function buildCatalogModel(input, { fa, isOwn, colourOn = true, colourOff = [], smartGroupKeys = [] } = {}) {
  if (
    !input ||
    !Array.isArray(input.wallpapers) ||
    !input.wallpapers.length ||
    !Array.isArray(input.categories) ||
    !input.categories.length
  )
    return null;
  const c = sanCat(input);
  const au = c.authors && c.authors.length ? c.authors : [{ slug: 'walls', name: 'Wallzz', verified: true }];
  const aN = {};
  au.forEach((a) => (aN[a.slug] = a));
  const cm = {};
  c.categories.forEach((x) => (cm[x.slug] = x));
  const OTH = '_other';
  const UA = { slug: '_walls', name: 'Wallzz', verified: true };
  if (c.wallpapers.some((x) => !cm[x.category])) cm[OTH] = { slug: OTH, name: 'سایر', h1: 200, h2: 260 };

  const media = {};
  const W = [];
  c.wallpapers.forEach((x, i) => {
    const xl = (Array.isArray(x.categories) && x.categories.length ? x.categories : [x.category]).filter((s) => cm[s]);
    const ct = cm[x.category] || cm[xl[0]] || cm[OTH];
    if (!ct) return;
    const cl = [...new Set([ct.slug, ...xl])];
    const m = x.media || {};
    const a = aN[x.author] || au.find((z) => z.name === UA.name) || UA;
    const id = String(x.id || x.slug || 'w' + (i + 1));
    const ty = TYPES.includes(x.type) ? x.type : 'img';
    const L = x.likes || {};
    media[id] = {
      video: m.video || undefined,
      preview: m.preview || undefined,
      day: m.day || m.main,
      night: m.night || undefined,
      lock: m.lock || m.main,
      home: m.home || undefined,
    };
    const t = {
      id,
      cat: ct.slug,
      cats: cl,
      type: ty,
      dom: x.dom || '',
      author: a.name,
      ver: !!a.verified,
      title: x.title || ct.name + ' ' + fa(i + 1),
      tags: [ct.name],
      seed: i + 1,
      h: [ct.h1 == null ? 200 : ct.h1, ct.h2 == null ? 260 : ct.h2],
      likes: { week: +L.week || 0, month: +L.month || 0, all: +L.all || 0 },
      pop: x.pop ? { week: +x.pop.week || 0, month: +x.pop.month || 0, all: +x.pop.all || 0, dl: +x.pop.dl || 0 } : null,
    };
    const s = m.thumb || m.main || m.day || m.lock || m.poster || '';
    const f = m.main || m.day || m.lock || m.thumb || '';
    if (s) t.src = s;
    if (f) t.full = f;
    if (x.added) t.date = x.added;
    if (x.uid) t.uid = x.uid;
    if (c._cloud && isOwn && isOwn(id)) t.own = 1;
    W.push(t);
  });
  if (!W.length) return null;

  const ccov = {};
  c.categories.forEach((x) => {
    if (x.cover) ccov[x.slug] = x.cover;
  });
  const used = new Set(W.flatMap((w) => w.cats));
  const cats = [...c.categories, ...(cm[OTH] ? [cm[OTH]] : [])]
    .filter((x) => used.has(x.slug) && !(x.slug === OTH || /^(سایر|other|others)$/i.test(String(x.name || '').trim()) || /^(other|others)$/i.test(String(x.nameEn || '').trim())))
    .map((x) => [x.slug, x.name, x.h1 == null ? 200 : x.h1, x.h2 == null ? 260 : x.h2]);
  const nameEn = [...c.categories.filter((x) => x.nameEn).map((x) => [x.name, x.nameEn]),
    ...c.authors.filter((x) => x.nameEn).map((x) => [x.name, x.nameEn]),
    ...c.collections.filter((x) => x.title && x.titleEn).map((x) => [x.title, x.titleEn])];

  const auUsed = (au.some((a) => a.name === UA.name) ? au : [...au, UA]).filter((a) => W.some((w) => w.author === a.name));
  const authors = auUsed.map((a) => a.name);
  const authorSlugs = auUsed.map((a) => a.slug || '');
  const authorVerified = auUsed.map((a) => !!a.verified);

  const cols = (c.collections || [])
    .filter(x => {
      const slug = String(x.slug || '');
      if (!slug.startsWith('colour-')) return true;
      const raw = slug.slice(7), key = raw.startsWith('mood-') ? 'mood:' + raw.slice(5) : raw;
      return colourOn && !colourOff.includes(key) && !smartGroupKeys.includes(key);
    })
    .map((x, xi) => {
      const cs = (x.categories || []).filter((s) => used.has(s));
      const ws = x.wallIds
        ? x.wallIds.map((id) => W.find((w) => w.id === id)).filter(Boolean)
        : W.filter((w) => cs.some((s) => inCat(w, s)));
      if (!ws.length) return null;
      const a = aN[x.author];
      const nm = a && W.some((w) => w.author === a.name) ? a.name : ws[0].author;
      return {
        c: [x.title, cs, x.color || '#4f7cff', x.wallIds ? ws.map((w) => w.id) : null],
        x: [x.emoji || '', nm, x.uid || '', x.slug || ('col-' + (xi + 1)), x.cid || ''],
      };
    })
    .filter(Boolean);

  return {
    walls: W,
    media,
    ccov,
    cats,
    nameEn,
    authors,
    authorSlugs,
    authorVerified,
    col: cols.map((o) => o.c),
    colx: cols.map((o) => o.x),
    used,
  };
}

/** Remove ids and categories that no longer exist. Returns a new state object. */
export function pruneState(S, model) {
  const ok = (id) => model.walls.some((w) => w.id === id);
  const next = {
    ...S,
    favs: S.favs.filter(ok),
    cols: S.cols.map((x) => ({ ...x, ids: x.ids.filter(ok) })),
    dl: S.dl.filter(ok),
    recent: S.recent.filter(ok),
    cfav: S.cfav.filter((i) => model.col[i]),
    prefs: S.prefs.filter((s) => model.used.has(s)),
    auto: { ...S.auto },
  };
  if (S.auto.last && !ok(S.auto.last)) next.auto.last = '';
  return next;
}
