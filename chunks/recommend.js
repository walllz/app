/* Wallzz For You: deterministic, privacy-friendly recommendations.
 * It uses only catalog metadata and signals already stored by the app:
 * selected categories, favorites, downloads and recently viewed wallpapers.
 * No new tracking endpoint or personal-data upload is required.
 */
const asArray = value => Array.isArray(value) ? value : value == null ? [] : [value];
const toSet = value => new Set(asArray(value).map(x => String(x || '')).filter(Boolean));
const add = (map, key, value) => {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + value);
};
const normalizeText = value => String(value || '').toLowerCase().normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F\u0670]/g, '').replace(/[\u200c\u200d\s]+/g, ' ').trim();
const readDate = value => {
  if (value == null || value === '') return 0;
  const n = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(n) ? n : 0;
};
const catsOf = wall => {
  const source = wall && (Array.isArray(wall.categories) && wall.categories.length ? wall.categories : Array.isArray(wall.cats) && wall.cats.length ? wall.cats : wall.cat);
  return [...new Set(asArray(source).map(String).filter(Boolean))];
};
const tagsOf = wall => new Set(asArray(wall && wall.tags).map(x => String(x).trim().toLowerCase()).filter(Boolean));
const likesOf = wall => Math.max(0, ...['week', 'month', 'all'].map(key => Number(wall && wall.likes && wall.likes[key]) || 0));

export function createRecommendationEngine(defaults = {}) {
  const maxSeedItems = Math.max(10, Math.min(100, Number(defaults.maxSeedItems) || 48));

  function recommend(items, signals = {}, options = {}) {
    signals = signals && typeof signals === 'object' ? signals : {};
    options = options && typeof options === 'object' ? options : {};
    const english = options.language === 'en';
    const reasonText = key => ({
      popular: english ? 'Popular with the community' : 'محبوب بین کاربران',
      preference: english ? 'From your interests' : 'از دسته‌های موردعلاقه‌ات',
      taste: english ? 'Based on your taste' : 'بر اساس سلیقه‌ات',
      creator: english ? 'From creators you like' : 'از سازنده‌های موردعلاقه‌ات',
      similar: english ? 'Similar to wallpapers you viewed' : 'شبیه والپیپرهایی که دیدی',
      fresh: english ? 'Recently added' : 'تازه اضافه‌شده'
    })[key];
    const source = Array.isArray(items) ? items.filter(w => w && w.id != null) : [];
    const limit = Math.max(1, Math.min(100, Number(options.limit) || 36));
    const now = Number(options.now) || Date.now();
    const byId = new Map(source.map(w => [String(w.id), w]));
    const preferences = toSet(signals.preferences);
    const customPreferences = [...new Set(asArray(signals.customPreferences).map(normalizeText).filter(x => x.length >= 2))].slice(0, 20);
    const favorites = toSet(signals.favorites);
    const downloads = toSet(signals.downloads);
    const recent = [...new Set(asArray(signals.recent).map(String).filter(Boolean))].slice(0, maxSeedItems);
    const interacted = new Set([...favorites, ...downloads, ...recent]);
    const categoryWeights = new Map();
    const categorySources = new Map();
    const authorWeights = new Map();
    const typeWeights = new Map();
    const seedWeights = new Map();

    function categorySignal(slug, value, sourceName) {
      if (!slug) return;
      add(categoryWeights, slug, value);
      const old = categorySources.get(slug);
      if (!old || value > old.weight) categorySources.set(slug, { source: sourceName, weight: value });
    }
    function seedSignal(id, weight) {
      const wall = byId.get(String(id));
      if (!wall) return;
      const key = String(id);
      seedWeights.set(key, Math.max(seedWeights.get(key) || 0, weight));
      for (const slug of catsOf(wall)) categorySignal(slug, weight, 'interaction');
      add(authorWeights, String(wall.author || ''), weight * 0.42);
      add(typeWeights, String(wall.type || ''), weight * 0.3);
    }

    for (const slug of preferences) categorySignal(slug, 7.5, 'preference');
    for (const id of favorites) seedSignal(id, 6.2);
    for (const id of downloads) seedSignal(id, 4.1);
    recent.forEach((id, index) => seedSignal(id, 3.6 / (1 + index * 0.32)));

    const seeds = [...seedWeights.entries()]
      .map(([id, weight]) => ({ wall: byId.get(id), weight }))
      .filter(x => x.wall)
      .slice(0, maxSeedItems);
    const maxLikes = Math.max(1, ...source.map(likesOf));
    const candidates = [];

    for (let index = 0; index < source.length; index++) {
      const wall = source[index];
      const id = String(wall.id);
      // Do not recommend already-saved or downloaded wallpapers. Recently viewed
      // items remain eligible, but receive a small novelty penalty.
      if (favorites.has(id) || downloads.has(id)) continue;

      const categories = catsOf(wall);
      const bestCategory = categories
        .map(slug => ({ slug, weight: categoryWeights.get(slug) || 0, source: categorySources.get(slug)?.source || '' }))
        .sort((a, b) => b.weight - a.weight || a.slug.localeCompare(b.slug))[0];
      const categoryScore = bestCategory ? bestCategory.weight : 0;
      const authorScore = authorWeights.get(String(wall.author || '')) || 0;
      const typeScore = typeWeights.get(String(wall.type || '')) || 0;
      const searchableText = normalizeText([wall.title, wall.author, wall.type, ...categories, ...tagsOf(wall)].join(' '));
      const customScore = customPreferences.reduce((score, phrase) => score + (searchableText.includes(phrase) ? 2.5 : 0), 0);

      let similarity = 0;
      const wallTags = tagsOf(wall);
      for (const seed of seeds) {
        if (String(seed.wall.id) === id) continue;
        let match = 0;
        const seedCats = catsOf(seed.wall);
        if (categories.some(slug => seedCats.includes(slug))) match += 1.8;
        if (wall.type && wall.type === seed.wall.type) match += 0.35;
        if (wall.author && wall.author === seed.wall.author) match += 0.55;
        if (wallTags.size) {
          let overlap = 0;
          for (const tag of tagsOf(seed.wall)) if (wallTags.has(tag)) overlap++;
          match += Math.min(0.9, overlap * 0.3);
        }
        similarity = Math.max(similarity, match * Math.min(1.25, seed.weight / 5));
      }

      const popularity = Math.log1p(likesOf(wall)) / Math.log1p(maxLikes) * 1.8;
      const addedAt = readDate(wall.added || wall.date || wall.created_at);
      const ageDays = addedAt ? Math.max(0, (now - addedAt) / 86400000) : Infinity;
      const freshness = Number.isFinite(ageDays) ? Math.max(0, 1 - ageDays / 45) * 0.8 : 0;
      const recentlySeenPenalty = recent.includes(id) ? 1.4 : 0;
      const score = categoryScore * 0.82 + authorScore * 0.72 + typeScore * 0.58 + customScore * 1.25 + similarity + popularity + freshness - recentlySeenPenalty;

      let reason = reasonText('popular');
      if (bestCategory && bestCategory.weight >= 3) {
        reason = reasonText(bestCategory.source === 'preference' ? 'preference' : 'taste');
      } else if (customScore >= 2.5) reason = english ? 'Matches your interests' : 'مطابق با علاقه‌مندی‌هایت';
      else if (authorScore >= 1.5) reason = reasonText('creator');
      else if (similarity >= 1.3) reason = reasonText('similar');
      else if (freshness > 0.25) reason = reasonText('fresh');

      candidates.push({ wallpaper: wall, score, reason, categories, popularity, freshness, order: index });
    }

    // Greedy category balancing prevents the first screen from being filled by
    // one category while keeping relevance as the dominant ranking signal.
    const remaining = candidates.slice();
    const selected = [];
    const categoryCounts = new Map();
    while (remaining.length && selected.length < limit) {
      let bestIndex = 0;
      let bestScore = -Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const row = remaining[i];
        const concentration = row.categories.reduce((max, slug) => Math.max(max, categoryCounts.get(slug) || 0), 0);
        const diversifiedScore = row.score - concentration * 1.15;
        if (diversifiedScore > bestScore || (diversifiedScore === bestScore && row.order < remaining[bestIndex].order)) {
          bestScore = diversifiedScore;
          bestIndex = i;
        }
      }
      const [picked] = remaining.splice(bestIndex, 1);
      selected.push({ ...picked, rankScore: bestScore });
      for (const slug of picked.categories) categoryCounts.set(slug, (categoryCounts.get(slug) || 0) + 1);
    }

    const categoryRows = [...categoryWeights.entries()]
      .map(([slug, score]) => ({ slug, score, source: categorySources.get(slug)?.source || 'interaction' }))
      .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
    const personalized = preferences.size + customPreferences.length + favorites.size + downloads.size + recent.length > 0;
    return {
      items: selected,
      categories: categoryRows,
      categoryScores: Object.fromEntries(categoryRows.map(row => [row.slug, row.score])),
      personalized,
      coldStart: !personalized,
      signalCounts: { preferences: preferences.size, customPreferences: customPreferences.length, favorites: favorites.size, downloads: downloads.size, recent: recent.length }
    };
  }

  return { recommend };
}

/** Build the For You page without coupling the ranking engine to application globals. */
export function buildRecommendationPage(engine, context = {}) {
  const {
    walls = [], signals = {}, categories = [], collections = [], language = 'fa',
    limit = 36, esc = String, categoryName = slug => slug, sparkleHTML = () => '✦',
    cardHTML = () => '', collectionHTML = () => '', emptyHTML = () => ''
  } = context;
  const english = language === 'en';
  const result = engine.recommend(walls, signals, { limit, language });
  const rows = result.items;
  const categoryList = result.categories.length
    ? result.categories.map(row => row.slug)
    : categories.map(row => row[0]).filter(slug => walls.some(wall => catsOf(wall).includes(slug))).slice(0, 8);
  const categoryHtml = categoryList.slice(0, 8).map(slug => {
    const category = categories.find(row => row[0] === slug);
    return category ? `<button class="chip" data-pick="${esc(slug)}">${esc(categoryName(category))}</button>` : '';
  }).join('');
  const collectionRanks = collections.map((collection, index) => {
    const categorySlugs = Array.isArray(collection[1]) ? collection[1] : [];
    const score = categorySlugs.reduce((total, slug) => total + (result.categoryScores[slug] || 0), 0);
    return { index, score };
  }).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 3);
  const relatedCollections = collectionRanks.map(row => collectionHTML(row.index)).join('');
  const grid = rows.length
    ? `<div class="grid rec-grid">${rows.map((row, index) => cardHTML(row.wallpaper, index, row.reason)).join('')}</div>`
    : emptyHTML();
  const title = english ? 'Recommended for you' : 'پیشنهادهای مخصوص تو';
  const intro = result.personalized
    ? (english
      ? 'Based on your interests, saved wallpapers, downloads and recent views.'
      : 'با توجه به دسته‌های موردعلاقه، علاقه‌مندی‌ها، دانلودها و بازدیدهای اخیرت مرتب شده‌اند.')
    : (english
      ? 'Popular picks to get started. Save or view wallpapers and choose categories to personalize this feed.'
      : 'فعلاً پیشنهادهای محبوب را می‌بینی. با انتخاب دسته‌ها، ذخیره و مشاهده‌ی والپیپرها، این صفحه شخصی‌تر می‌شود.');
  const html = `<div class="fy-head"><div class="fy-icon">${sparkleHTML()}</div><div><h1>${english ? 'For You' : 'برای تو'}</h1><p>${esc(intro)}</p></div></div>`
    + (!result.personalized
      ? `<div class="fy-setup"><b>${english ? 'Tune your feed' : 'سلیقه‌ات را مشخص کن'}</b><span>${english ? 'Choose categories to improve your recommendations.' : 'چند دسته‌ی موردعلاقه انتخاب کن تا پیشنهادها دقیق‌تر شوند.'}</span><button class="btn" data-go="prefs">${english ? 'Choose interests' : 'انتخاب علاقه‌مندی‌ها'}</button></div>`
      : '')
    + `<div class="sh"><h3>${title}</h3></div>${grid}`
    + (categoryHtml ? `<div class="sh"><h3>${english ? 'Topics you may like' : 'موضوع‌های نزدیک به سلیقه‌ات'}</h3></div><div class="chips fy-chips">${categoryHtml}</div>` : '')
    + (relatedCollections ? `<div class="sh"><h3>${english ? 'Related collections' : 'مجموعه‌های مرتبط'}</h3></div><div class="hrow">${relatedCollections}</div>` : '');
  return { html, items: rows.map(row => row.wallpaper), result };
}
