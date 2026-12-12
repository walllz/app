/* Wallzz search index: loaded only after the user submits a search.
   Keeps one normalized document per wallpaper object and updates the index
   when later catalog pages add more objects. */
const DIGITS = '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩';
const DIGIT_MAP = '01234567890123456789';
const MARKS = /[\u064B-\u065F\u0670\u0640]/g;
const PUNCT = /[^\p{L}\p{N}]+/gu;

export function normalizeSearch(value) {
  let text = String(value == null ? '' : value);
  try { text = text.normalize('NFKC'); } catch (_) {}
  text = text.replace(/[۰-۹٠-٩]/g, ch => DIGIT_MAP[DIGITS.indexOf(ch)] || ch);
  return text
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(MARKS, '')
    .replace(/[\u200c\u200e\u200f\ufeff]/g, ' ')
    .toLowerCase()
    .replace(PUNCT, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

const asArray = value => Array.isArray(value) ? value : value == null ? [] : [value];
const safeDate = value => {
  if (value == null || value === '') return 0;
  const n = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(n) ? n : 0;
};

export function createSearchEngine() {
  const index = new WeakMap();
  let indexedCount = 0;
  const indexed = new WeakSet();

  function documentFor(wallpaper, options) {
    const localeKey = String(options.localeKey || 'default');
    const cached = index.get(wallpaper);
    if (cached && cached.localeKey === localeKey) return cached.doc;
    const categoryNames = typeof options.categoryNames === 'function'
      ? options.categoryNames(wallpaper)
      : asArray(wallpaper.categories || wallpaper.cats || wallpaper.cat);
    const tags = asArray(wallpaper.tags);
    const translate = typeof options.translate === 'function' ? options.translate : value => value;
    const localized = values => values.map(value => {
      const translated = translate(value);
      return translated && translated !== value ? `${value} ${translated}` : value;
    }).join(' ');
    const fields = {
      title: normalizeSearch(localized([wallpaper.title || ''])),
      tags: normalizeSearch(localized(tags)),
      author: normalizeSearch(localized([wallpaper.author || ''])),
      categories: normalizeSearch(localized(categoryNames)),
      all: ''
    };
    fields.all = [fields.title, fields.tags, fields.author, fields.categories].filter(Boolean).join(' ');
    const doc = { wallpaper, fields, tokens: [...new Set(fields.all.split(' ').filter(Boolean))] };
    index.set(wallpaper, { localeKey, doc });
    if (!indexed.has(wallpaper)) { indexed.add(wallpaper); indexedCount++; }
    return doc;
  }

  function search(items, query, options = {}) {
    const q = normalizeSearch(query);
    if (!q) return [];
    const terms = [...new Set(q.split(' ').filter(Boolean))];
    const type = options.type && options.type !== 'all' ? options.type : '';
    const category = options.category && options.category !== 'all' ? options.category : '';
    const author = options.author && options.author !== 'all' ? normalizeSearch(options.author) : '';
    const sort = options.sort || 'relevance';
    const matches = [];

    for (let i = 0; i < items.length; i++) {
      const wallpaper = items[i];
      if (!wallpaper) continue;
      if (type && wallpaper.type !== type) continue;
      const cats = asArray(wallpaper.cats || wallpaper.cat).map(String);
      if (category && !cats.includes(String(category))) continue;
      if (author && normalizeSearch(wallpaper.author) !== author) continue;

      const doc = documentFor(wallpaper, options);
      if (!terms.every(term => doc.fields.all.includes(term))) continue;

      let score = 0;
      if (doc.fields.title === q) score += 1000;
      else if (doc.fields.title.startsWith(q)) score += 500;
      else if (doc.fields.title.includes(q)) score += 300;
      if (doc.fields.tags === q) score += 240;
      else if (doc.fields.tags.includes(q)) score += 180;
      if (doc.fields.categories.includes(q)) score += 100;
      if (doc.fields.author.includes(q)) score += 80;
      for (const term of terms) {
        if (doc.fields.title.includes(term)) score += 20;
        if (doc.fields.tags.includes(term)) score += 12;
        if (doc.fields.categories.includes(term)) score += 7;
        if (doc.fields.author.includes(term)) score += 5;
      }
      const recent = typeof options.recentValue === 'function'
        ? Number(options.recentValue(wallpaper)) || 0
        : safeDate(wallpaper.date || wallpaper.added) || Number(wallpaper.seed) || 0;
      matches.push({ wallpaper, score, recent, popularity: Number(wallpaper.likes && wallpaper.likes.week) || 0, order: i });
    }

    if (sort === 'recent') matches.sort((a, b) => b.recent - a.recent || b.popularity - a.popularity || a.order - b.order);
    else if (sort === 'popular') matches.sort((a, b) => b.popularity - a.popularity || b.recent - a.recent || a.order - b.order);
    else matches.sort((a, b) => b.score - a.score || b.popularity - a.popularity || a.order - b.order);
    return matches.map(item => item.wallpaper);
  }

  return {
    search,
    getIndexedCount: () => indexedCount,
    normalize: normalizeSearch
  };
}

/* Search orchestration lives beside the search engine so the full search flow is
   downloaded only when the user enters search. Dependencies are injected to keep
   this module independent from the app's global state and easy to test. */
export function createSearchController(deps = {}) {
  const ui = deps.ui || {};
  const DB = deps.DB || {};
  const getCloudMeta = deps.getCloudMeta || (() => null);
  const isPreview = deps.isPreview || (() => false);
  const getWalls = deps.getWalls || (() => []);
  const appendPage = deps.appendPage || (() => 0);
  const byId = deps.byId || (() => null);
  const ensureAllCatalog = deps.ensureAllCatalog || (async () => 0);
  const getCategories = deps.getCategories || (() => []);
  const getCategorySlugs = deps.getCategorySlugs || (wallpaper => asArray(wallpaper.cats || wallpaper.cat));
  const translate = deps.translate || (value => value);
  const recentValue = deps.recentValue || (wallpaper => safeDate(wallpaper.date || wallpaper.added) || Number(wallpaper.seed) || 0);
  const getLocaleKey = deps.getLocaleKey || (() => 'default');
  const isOnline = deps.isOnline || (() => true);
  const render = deps.render || (() => {});
  const engine = createSearchEngine();
  let requestSequence = 0;

  async function run(reset) {
    if (ui.sub !== 'sres' || !ui.rq) return;
    if (!reset && ui.srLoading) return;
    const request = reset ? ++requestSequence : requestSequence;
    if (reset) {
      ui.srItems = [];
      ui.srOffset = 0;
      ui.srTotal = 0;
      ui.srHasMore = false;
      ui.srCounts = {};
      ui.srLimited = false;
    }
    ui.srLoading = true;
    if (!reset) render(0);
    const filters = {
      type: ui.rt || 'all',
      category: ui.srCat || 'all',
      author: ui.srAuthor || 'all',
      sort: ui.srSort || 'relevance'
    };

    try {
      let remote = false;
      if (typeof DB.cloudOn === 'function' && DB.cloudOn() && getCloudMeta() && !isPreview()) {
        try {
          const result = await DB.searchPage(ui.rq, filters, ui.srOffset || 0);
          if (request !== requestSequence) return;
          const rows = Array.isArray(result && result.rows) ? result.rows : [];
          const total = Math.max(0, Number(result && result.total) || 0);
          /* An empty page while the server reports more matches usually means the
             RPC/schema is not aligned yet. Fall back instead of showing false empty. */
          const expectedRows = total > (ui.srOffset || 0);
          if (rows.length || !expectedRows) {
            appendPage(rows);
            const page = rows.map(row => byId(String(row.id || row.slug || ''))).filter(Boolean);
            if (reset) ui.srItems = page;
            else {
              const have = new Set((ui.srItems || []).map(wallpaper => wallpaper.id));
              page.forEach(wallpaper => {
                if (!have.has(wallpaper.id)) {
                  have.add(wallpaper.id);
                  ui.srItems.push(wallpaper);
                }
              });
            }
            ui.srCounts = result.counts || {};
            ui.srTotal = total;
            ui.srOffset = (ui.srOffset || 0) + rows.length;
            ui.srHasMore = rows.length > 0 && ui.srOffset < ui.srTotal;
            remote = true;
          }
        } catch (_) {
          /* Search RPC is optional until the matching migration is deployed. */
        }
      }

      if (!remote) {
        if (DB.paged && typeof DB.hasMore === 'function' && DB.hasMore() && isOnline()) {
          try { await ensureAllCatalog(); } catch (_) {}
        }
        if (request !== requestSequence) return;
        const categoryNames = wallpaper => getCategorySlugs(wallpaper).map(slug => {
          const category = getCategories().find(item => item[0] === slug);
          return category ? category[1] : slug;
        });
        const author = filters.author === 'all' ? '' : filters.author;
        const base = engine.search(getWalls(), ui.rq, {
          category: filters.category,
          author,
          sort: filters.sort,
          categoryNames,
          translate,
          localeKey: getLocaleKey(),
          recentValue
        });
        const counts = { all: base.length, img: 0, video: 0, battery: 0, dual: 0, '24h': 0 };
        base.forEach(wallpaper => { if (counts[wallpaper.type] != null) counts[wallpaper.type]++; });
        ui.srItems = base.filter(wallpaper => filters.type === 'all' || wallpaper.type === filters.type);
        ui.srCounts = counts;
        ui.srTotal = ui.srItems.length;
        ui.srOffset = ui.srTotal;
        ui.srHasMore = false;
        ui.srLimited = !!(DB.paged && typeof DB.hasMore === 'function' && DB.hasMore());
      }
    } catch (_) {
      if (request !== requestSequence) return;
      ui.srItems = [];
      ui.srTotal = 0;
      ui.srCounts = {};
      ui.srHasMore = false;
    } finally {
      if (request === requestSequence) {
        ui.srLoading = false;
        if (ui.sub === 'sres') render(0);
      }
    }
  }

  return { run };
}

export function renderSearchResults(options = {}) {
  const {
    query = '', items = [], type = 'all', counts = {}, categories = [], authors = [],
    category = 'all', author = 'all', sort = 'relevance', sortOptions = [], types = [],
    language = 'fa', loading = false, hasMore = false, isMoreLoading = false,
    limited = false, esc = String, icon = () => '', countLabel = String,
    grid = () => '', empty = () => '', ad = () => ''
  } = options;
  const en = language === 'en';
  const allCount = Number(counts.all) || 0;
  const hasResult = allCount > 0;
  const makeSelect = (key, value, choices, label) => `<label class="srfilter"><span>${label}</span><select data-${key} aria-label="${label}">${choices.map(item => `<option value="${esc(item[0])}" ${value === item[0] ? 'selected' : ''}>${esc(item[1])}</option>`).join('')}</select></label>`;
  const categoryChoices = [['all', en ? 'All categories' : 'همه‌ی دسته‌ها'], ...categories];
  const authorChoices = [['all', en ? 'All creators' : 'همه‌ی سازنده‌ها'], ...authors];
  const filters = `<div class="sfilters">${makeSelect('srcat', category, categoryChoices, en ? 'Category' : 'دسته')}${makeSelect('srauthor', author, authorChoices, en ? 'Creator' : 'سازنده')}${makeSelect('srsort', sort, sortOptions, en ? 'Sort' : 'مرتب‌سازی')}</div>`;
  const active = (category !== 'all') || (author !== 'all') || (sort !== 'relevance');
  const typeTabs = types.map(item => `<button class="rtab ${type === item[0] ? 'on' : ''} ${(Number(counts[item[0]]) || 0) ? '' : 'z'}" data-rt="${item[0]}">${icon(item[2])}<b>${countLabel(Number(counts[item[0]]) || 0)}</b>${item[1]}</button>`).join('');
  const heading = loading && !items.length
    ? (en ? 'Searching…' : 'در حال جستجو…')
    : hasResult ? (en ? 'Search results' : 'نتایج جستجو')
      : (en ? 'No results found' : 'نتیجه‌ای پیدا نشد');
  let body = '';
  if (loading && !items.length) body = `<div class="srloading">${en ? 'Loading search results…' : 'در حال دریافت نتایج جستجو…'}</div>`;
  else if (items.length) body = `<div class="zg">${grid(items)}</div>`;
  else if (hasResult) body = empty('image', en ? 'No items in this filter' : 'موردی در این فیلتر نیست', en ? 'Try another type or clear the filters.' : 'نوع دیگری را انتخاب کنید یا فیلترها را پاک کنید.');
  else body = empty('search', en ? `No wallpapers found for “${query}”` : `نتیجه‌ای برای «${query}» پیدا نشد`, en ? 'Try another phrase or browse categories.' : 'عبارت دیگری را امتحان کنید یا دسته‌ها را مرور کنید.', ['Browse categories', 'scats']);
  return `<div class="pgw" style="padding-top:0"><div class="srb has"><button class="ib2" data-act="sback" aria-label="${en ? 'Back' : 'بازگشت'}">${icon('back')}</button><button class="sf" data-act="sedit" style="text-align:start;height:44px;font-size:17px"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(query)}</span></button><button class="ib2 go" data-act="sedit" aria-label="${en ? 'New search' : 'جستجوی تازه'}">${icon('search')}</button></div><div class="rt">${heading}</div><div class="rtabs">${typeTabs}</div>${filters}${active ? `<button class="srreset" data-act="srreset">${en ? 'Clear filters' : 'پاک کردن فیلترها'}</button>` : ''}${hasResult && items.length ? ad('search') : ''}${body}${limited ? `<p class="srnote">${en ? 'Only the catalog currently available on this device was searched.' : 'فقط محتوای موجود روی این دستگاه جستجو شد؛ اتصال را بررسی کنید.'}</p>` : ''}${hasMore ? `<button class="srmore" data-act="srmore" ${isMoreLoading ? 'disabled' : ''}>${isMoreLoading ? (en ? 'Loading…' : 'در حال دریافت…') : (en ? 'Load more' : 'نمایش بیشتر')}</button>` : ''}</div>`;
}
