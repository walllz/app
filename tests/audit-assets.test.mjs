import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { auditText, auditDir, looksMinified, summarize } from '../tools/audit-assets.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const rules = (f) => f.map((x) => x.rule).sort();
const html = (head, body) => `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;

test('img: missing size, lazy and srcset are found; a complete modern tag has no findings', () => {
  const bad = auditText(html('', '<img src="a.jpg"><img src="b.jpg">'), { file: 'i.html', kind: 'html' });
  assert.deepEqual(rules(bad.filter((x) => x.rule.startsWith('img'))), ['img-format', 'img-format', 'img-lazy', 'img-size', 'img-size', 'img-srcset', 'img-srcset']);
  const good = auditText(html('', '<img src="a.webp" width="10" height="10" srcset="a.webp 1x" loading="eager"><img src="b.avif" width="1" height="1" srcset="b.avif 1x" loading="lazy">'), { file: 'i.html', kind: 'html' });
  assert.deepEqual(good.filter((x) => x.rule.startsWith('img')), []);
});

test('img: the first image lazy-loaded is flagged for LCP; data: and svg images are skipped', () => {
  const f = auditText(html('', '<img src="hero.webp" width="1" height="1" srcset="x" loading="lazy">'), { file: 'i.html', kind: 'html' });
  assert.ok(f.some((x) => x.rule === 'lcp-lazy'));
  assert.deepEqual(auditText(html('', '<img src="data:image/png;base64,AAA"><img src="logo.svg">'), { file: 'i.html', kind: 'html' }).filter((x) => x.rule.startsWith('img')), []);
});

test('img inside JavaScript template strings is audited and labelled', () => {
  const js = 'const t = `<button><img src="${w.thumb}" alt="x"></button>`;';
  const f = auditText(js, { file: 'app.js', kind: 'js' });
  assert.ok(f.some((x) => x.rule === 'img-size' && /template/.test(x.message)));
  assert.ok(!f.some((x) => x.rule === 'img-format')); // a ${} source has no known extension
});

test('scripts: blocking script in head is flagged; defer, async and module are not', () => {
  const f = auditText(html('<script src="a.js"></script><script src="b.js" defer></script><script src="c.js" async></script><script type="module" src="d.js"></script>', ''), { file: 'i.html', kind: 'html' });
  const blocking = f.filter((x) => x.rule === 'script-blocking');
  assert.equal(blocking.length, 1);
  assert.match(blocking[0].message, /a\.js/);
});

test('third parties: foreign hosts listed once each, own hosts and subdomains ignored, preconnect noticed', () => {
  const head = '<link rel="preconnect" href="https://ads.example.com"><script src="https://ads.example.com/x.js" defer></script><script src="https://wallzz.ir/a.js" defer></script><script src="https://cdn.wallzz.ir/b.js" defer></script><img src="https://img.other.net/a.webp" width="1" height="1" loading="lazy" srcset="a">';
  const f = auditText(html(head, ''), { file: 'i.html', kind: 'html', own: ['wallzz.ir'] });
  assert.deepEqual(f.filter((x) => x.rule === 'third-party').map((x) => x.message).sort(), ['external host: ads.example.com', 'external host: img.other.net']);
  assert.deepEqual(f.filter((x) => x.rule === 'no-preconnect').map((x) => x.message), ['no preconnect for img.other.net']);
});

test('preload: reported when absent, quiet when present', () => {
  assert.ok(auditText(html('', ''), { file: 'i.html', kind: 'html' }).some((x) => x.rule === 'no-preload'));
  assert.ok(!auditText(html('<link rel="preload" href="a.woff2" as="font">', ''), { file: 'i.html', kind: 'html' }).some((x) => x.rule === 'no-preload'));
});

test('fonts: @font-face and Google Fonts without display are flagged', () => {
  const css = '@font-face{font-family:A;src:url(a.woff2)}@font-face{font-family:B;src:url(b.woff2);font-display:swap}';
  assert.equal(auditText(css, { file: 'a.css', kind: 'css' }).filter((x) => x.rule === 'font-display').length, 1);
  const f = auditText(html('<link href="https://fonts.googleapis.com/css2?family=Vazirmatn" rel="stylesheet"><link href="https://fonts.googleapis.com/css2?family=X&display=swap" rel="stylesheet">', ''), { file: 'i.html', kind: 'html' });
  assert.equal(f.filter((x) => x.rule === 'font-display').length, 1);
});

test('looksMinified: one long line is minified, many short lines are not, small files pass', () => {
  assert.equal(looksMinified('a'.repeat(5000)), true);
  assert.equal(looksMinified('var a = 1;\n'.repeat(200)), false);
  assert.equal(looksMinified('x\ny'), true);
});

function site() {
  const d = mkdtempSync(join(tmpdir(), 'aud-'));
  mkdirSync(join(d, 'img'));
  writeFileSync(join(d, 'index.html'), html('<script src="app.js"></script>', '<img src="img/a.png">'));
  writeFileSync(join(d, 'app.js'), 'function f() {\n  return 1;\n}\n'.repeat(400)); // ~11 KB, many short lines
  writeFileSync(join(d, 'big.js'), 'a'.repeat(200 * 1024));
  writeFileSync(join(d, 'img/a.png'), Buffer.alloc(150 * 1024));
  writeFileSync(join(d, 'img/b.png'), Buffer.alloc(10));
  writeFileSync(join(d, 'img/b.webp'), Buffer.alloc(10));
  return d;
}

test('auditDir: size limits, minify, legacy images with and without a modern sibling', () => {
  const { findings, totals } = auditDir(site());
  const has = (rule, file) => findings.some((x) => x.rule === rule && (!file || x.file === file));
  assert.ok(has('file-size', 'big.js'));
  assert.ok(!has('file-size', 'app.js'));
  assert.ok(has('not-minified', 'app.js'));
  assert.ok(!has('not-minified', 'big.js'));
  assert.ok(has('image-size', 'img/a.png'));
  assert.ok(has('image-legacy', 'img/a.png'));
  assert.ok(!has('image-legacy', 'img/b.png'));
  assert.ok(totals.js_kb >= 200 && totals.img_kb >= 150);
});

test('summarize groups by checklist item, worst first', () => {
  const s = summarize([{ rule: 'a', severity: 'info', item: 'X' }, { rule: 'b', severity: 'warn', item: 'Y' }, { rule: 'b', severity: 'warn', item: 'Y' }]);
  assert.equal(s[0].item, 'Y');
  assert.equal(s[0].warn, 2);
});

test('CLI: report exits 0; --max-warnings fails when exceeded; no --dir or a missing folder exits 2', () => {
  const run = (...a) => spawnSync(process.execPath, [join(here, '../tools/audit-assets.mjs'), ...a], { encoding: 'utf8' });
  const d = site();
  const ok = run('--dir', d);
  assert.equal(ok.status, 0);
  assert.match(ok.stdout, /Minification/);
  assert.equal(run('--dir', d, '--max-warnings', '1').status, 1);
  assert.equal(run('--dir', d, '--max-warnings', '999').status, 0);
  assert.equal(JSON.parse(run('--dir', d, '--json').stdout).findings.length > 0, true);
  assert.equal(run().status, 2);
  assert.equal(run('--dir', join(d, 'nope')).status, 2);
});
