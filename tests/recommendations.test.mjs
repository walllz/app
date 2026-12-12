import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../chunks/recommend.js', import.meta.url), 'utf8');
const module = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const { createRecommendationEngine, buildRecommendationPage } = module;
const engine = createRecommendationEngine();
const walls = [
  { id: 'fav-car', cat: 'car', cats: ['car'], type: 'img', author: 'Studio A', tags: ['supercar'], likes: { week: 2 } },
  { id: 'recent-car', cat: 'car', cats: ['car'], type: 'img', author: 'Studio A', tags: ['racing'], likes: { week: 3 } },
  { id: 'car-new', cat: 'car', cats: ['car'], type: 'img', author: 'Studio A', tags: ['supercar', 'racing'], likes: { week: 4 }, added: '2026-12-10' },
  { id: 'car-video', cat: 'car', cats: ['car'], type: 'video', author: 'Studio B', tags: ['drift'], likes: { week: 6 } },
  { id: 'nature', cat: 'nature', cats: ['nature'], type: 'img', author: 'Studio C', tags: ['forest'], likes: { week: 20 } },
  { id: 'space', cat: 'space', cats: ['space'], type: 'battery', author: 'Studio D', tags: ['galaxy'], likes: { week: 15 } },
  { id: 'downloaded', cat: 'abstract', cats: ['abstract'], type: 'img', author: 'Studio E', tags: ['shape'], likes: { week: 1 } },
];

test('recommendations prioritize selected categories and observed interests', () => {
  const result = engine.recommend(walls, {
    preferences: ['car'], favorites: ['fav-car'], downloads: [], recent: ['recent-car']
  }, { limit: 5, now: Date.parse('2026-12-12T00:00:00Z') });
  assert.equal(result.personalized, true);
  assert.equal(result.categories[0].slug, 'car');
  assert.equal(result.items[0].wallpaper.id, 'car-new');
  assert.match(result.items[0].reason, /موردعلاقه|سلیقه/);
});

test('saved and downloaded wallpapers are never recommended back to the same user', () => {
  const result = engine.recommend(walls, {
    preferences: [], favorites: ['fav-car'], downloads: ['downloaded'], recent: []
  }, { limit: 20 });
  const ids = result.items.map(x => x.wallpaper.id);
  assert.equal(ids.includes('fav-car'), false);
  assert.equal(ids.includes('downloaded'), false);
});

test('recent views contribute to affinity but remain eligible with a novelty penalty', () => {
  const result = engine.recommend(walls, {
    preferences: [], favorites: [], downloads: [], recent: ['recent-car']
  }, { limit: 20 });
  const ids = result.items.map(x => x.wallpaper.id);
  assert.equal(ids.includes('recent-car'), true);
  assert.equal(ids.includes('car-new'), true);
  assert.equal(result.categories[0].slug, 'car');
});

test('content similarity uses available category, type, creator and tag metadata', () => {
  const result = engine.recommend(walls, {
    preferences: [], favorites: ['fav-car'], downloads: [], recent: []
  }, { limit: 5 });
  const row = result.items.find(x => x.wallpaper.id === 'car-new');
  assert.ok(row);
  assert.match(row.reason, /سلیقه|موردعلاقه|شبیه/);
});

test('cold-start recommendations fall back to popular content without pretending to be personalized', () => {
  const result = engine.recommend(walls, {}, { limit: 4 });
  assert.equal(result.coldStart, true);
  assert.equal(result.personalized, false);
  assert.equal(result.items[0].wallpaper.id, 'nature');
  assert.equal(result.signalCounts.favorites, 0);
});

test('recommendation output is deterministic, bounded and does not mutate catalog items', () => {
  const input = walls.map(w => ({ ...w, tags: [...w.tags], likes: { ...w.likes } }));
  const before = JSON.stringify(input);
  const a = engine.recommend(input, { preferences: ['car'] }, { limit: 3 });
  const b = engine.recommend(input, { preferences: ['car'] }, { limit: 3 });
  assert.deepEqual(a.items.map(x => x.wallpaper.id), b.items.map(x => x.wallpaper.id));
  assert.equal(a.items.length, 3);
  assert.equal(JSON.stringify(input), before);
});

test('malformed items and empty signals are handled safely', () => {
  assert.deepEqual(engine.recommend(null).items, []);
  const result = engine.recommend([null, {}, { id: 'valid', cat: 'nature', likes: { week: 1 } }], null);
  assert.equal(result.items[0].wallpaper.id, 'valid');
});

test('reason labels follow the active language', () => {
  const result = engine.recommend(walls, { preferences: ['car'] }, { limit: 3, language: 'en' });
  assert.match(result.items[0].reason, /your interests|your taste/i);
});

test('For You page builder returns curated cards, topics and related collections', () => {
  const page = buildRecommendationPage(engine, {
    walls, signals: { preferences: ['car'] }, categories: [['car', 'Cars'], ['nature', 'Nature']],
    collections: [['Cars', ['car']], ['Nature', ['nature']]], language: 'en',
    categoryName: row => row[1], esc: value => String(value).replace(/[&<>\"']/g, ''),
    cardHTML: (wall, index, reason) => `<article>${wall.id}:${reason}</article>`,
    collectionHTML: index => `<aside>${index}</aside>`, sparkleHTML: () => '<svg></svg>'
  });
  assert.ok(page.items.length > 0);
  assert.match(page.html, /For You/);
  assert.match(page.html, /Cars/);
  assert.match(page.html, /<svg><\/svg>/);
  assert.match(page.html, /<article>/);
});

test('recommendation engine is local-only and uses no network or tracking API', () => {
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /signals:\{preferences:S\.prefs,customPreferences:S\.pcustom,favorites:S\.favs,downloads:S\.dl,recent:S\.recent\}/);
});

test('popularity uses the strongest available likes period and category fallbacks', () => {
  const input = [
    { id: 'zero-week', cats: [], cat: 'nature', likes: { week: 0, month: 18, all: 15 } },
    { id: 'small', cat: 'nature', likes: { week: 2, month: 2, all: 2 } }
  ];
  const result = engine.recommend(input, {}, { limit: 2 });
  assert.equal(result.items[0].wallpaper.id, 'zero-week');
  assert.equal(result.items[0].categories[0], 'nature');
});

test('custom Persian interests match normalized title and tags', () => {
  const input = [
    { id: 'cat-wall', cat: 'animals', title: 'گربه‌ی سفید', tags: ['گربه', 'مینیمال'], likes: { week: 1 } },
    { id: 'sea-wall', cat: 'nature', title: 'دریا', tags: ['موج'], likes: { week: 4 } }
  ];
  const result = engine.recommend(input, { customPreferences: ['گُربه'] }, { limit: 2 });
  assert.equal(result.personalized, true);
  assert.equal(result.items[0].wallpaper.id, 'cat-wall');
  assert.match(result.items[0].reason, /علاقه/);
  assert.equal(result.signalCounts.customPreferences, 1);
});
