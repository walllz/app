import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const importSource = async (path) => {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
};
const [installModule, avatarModule, shareModule, celebrationModule, wallpaperModule, searchModule, recommendModule] = await Promise.all([
  importSource('../chunks/install.js'),
  importSource('../chunks/avatar.js'),
  importSource('../chunks/share.js'),
  importSource('../chunks/celebrate.js'),
  importSource('../chunks/wallpaper-tools.js'),
  importSource('../chunks/search.js'),
  importSource('../chunks/recommend.js')
]);
const { installHelp } = installModule;
const { processAvatar } = avatarModule;

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const optionalChunks = ['share', 'celebrate', 'avatar', 'wallpaper-tools', 'install', 'search', 'recommend'];

test('optional feature modules are loaded dynamically with the current release version', () => {
  for (const chunk of optionalChunks) {
    assert.ok(app.includes(`import('./chunks/${chunk}.js?v='+APP_VER)`), `${chunk} lazy import exists`);
    assert.ok(sw.includes(`'chunks/${chunk}.js?v='+VER`), `${chunk} is a best-effort precache asset`);
  }
  assert.match(sw, /const CORE=\[[^\]]*chunks\/me\.js/);
  assert.match(sw, /const MORE=\[[^\]]*chunks\/share\.js/);
  assert.doesNotMatch(sw.match(/const CORE=\[[^\]]*\]/)?.[0] || '', /chunks\/(share|celebrate|avatar|wallpaper-tools|install)\.js/);
});

test('release cache keys agree between the app, HTML and service worker', () => {
  const version = (html.match(/window\.APP_VER="([0-9.]+)"/) || [])[1];
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.match(sw, new RegExp(`const VER='${version.replace(/\./g, '\\.')}'`));
  for (const name of ['errlog', 'analytics', 'rum', 'app']) assert.ok(html.includes(`${name}.js?v=${version}`));
});

test('rarely used interaction code is no longer embedded in the startup bundle', () => {
  assert.doesNotMatch(app, /function shareSheet\(/);
  assert.doesNotMatch(app, /function wallFile\(/);
  assert.doesNotMatch(app, /function instHelp\(/);
  assert.doesNotMatch(app, /const avProc=file=>/);
  assert.ok(statSync(new URL('../app.js', import.meta.url)).size < 260_000, 'startup JavaScript stays below the 260 KB guardrail');
});

test('install help keeps platform-specific guidance', () => {
  assert.match(installHelp({ ios: true, ioschr: false }, false), /Safari/);
  assert.match(installHelp({ android: true, ff: true }, false), /Firefox/);
  assert.match(installHelp({ edge: true }, false), /Edge/);
});

test('avatar processor rejects invalid and oversized files before touching browser APIs', async () => {
  await assert.rejects(processAvatar(null), (error) => error === 'type');
  await assert.rejects(processAvatar({ type: 'text/plain', name: 'notes.txt', size: 12 }), (error) => error === 'type');
  await assert.rejects(processAvatar({ type: 'image/png', name: 'large.png', size: 26 * 1048576 }), (error) => error === 'big');
});

test('optional feature modules expose small dependency-injected interfaces', () => {
  const sharing = shareModule.createShareTools({ PLAT: {}, ic: () => '', toast: () => {}, copyText: async () => true, fullUrl: () => '' });
  assert.equal(typeof sharing.shareAny, 'function');
  assert.equal(typeof sharing.prepareShare, 'function');
  assert.equal(typeof sharing.preparedFile, 'function');
  const celebration = celebrationModule.createCelebration({ PN: [], mosRows: () => ({ rows: [], cnt: 0, stride: 0 }), esc: String, art: () => '', ic: () => '', hap: () => {} });
  assert.equal(typeof celebration.celebrate, 'function');
  assert.equal(typeof celebration.close, 'function');
  assert.equal(celebration.isOpen(), false);
  const wallpaper = wallpaperModule.createWallpaperTools({ PLAT: {}, fullUrl: () => '', dl: async () => {}, toast: () => {}, wzEv: () => {} });
  assert.equal(typeof wallpaper.setWall, 'function');
});

test('npm test includes the code splitting regression suite', () => {
  assert.match(packageJson.scripts.test, /tests\/code-splitting\.test\.mjs/);
});

test('advanced search chunk is a lazy-loaded independent module', () => {
  assert.match(app, /import\('\.\/chunks\/search\.js\?v='\+APP_VER\)/);
  assert.equal(typeof searchModule.normalizeSearch, 'function');
  assert.equal(typeof searchModule.createSearchEngine, 'function');
  assert.equal(typeof searchModule.createSearchController, 'function');
  assert.equal(typeof searchModule.renderSearchResults, 'function');
  assert.doesNotMatch(sw.match(/const CORE=\[[^\]]*\]/)?.[0] || '', /chunks\/search\.js/);
  assert.match(app, /srretry/);
  assert.match(app, /a==='srretry'/);
});

test('For You recommendations are a lazy-loaded optional feature', () => {
  assert.match(app, /import\('\.\/chunks\/recommend\.js\?v='\+APP_VER\)/);
  assert.match(app, /'for-you':\(\)=>recommendationBody\(\)/);
  assert.match(app, /const NAV=.*'for-you'/);
  assert.match(app, /\^\(for-you\|popular\|categories\|favs\|me\)\$/);
  assert.match(app, /ui\.tab==='for-you'/);
  assert.match(app, /recommendGate\(\)/);
  assert.equal(typeof recommendModule.createRecommendationEngine, 'function');
  assert.equal(typeof recommendModule.buildRecommendationPage, 'function');
  assert.doesNotMatch(sw.match(/const CORE=\[[^\]]*\]/)?.[0] || '', /chunks\/recommend\.js/);
});
