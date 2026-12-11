#!/usr/bin/env node
// Static audit of a built site (the dist/ folder that pages.yml uploads), or of the app folder.
//   node tools/audit-assets.mjs --dir dist [--own wallzz.ir,walllz.github.io] [--json] [--max-warnings 20]
//
// It reads .html, .css and .js text and the files on disk. It does not run a browser, so it cannot see
// what scripts add later. Because the app builds its cards from JavaScript strings, <img> tags are also
// searched inside .js files (marked "template"). Everything is a heuristic: a finding is a place to look.
//
// Each finding has a rule id, a severity (warn / info) and the checklist item it belongs to.
// Exit code 1 only when --max-warnings is given and exceeded.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { ASSETS } from '../config/perf-budget.mjs';

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*(?:=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=[\\s/>]|$)`, 'i'));
  return m ? (m[1] ?? m[2] ?? m[3] ?? '') : null;
};
const isData = (s) => /^data:/i.test(s || '');
const ext = (u) => extname(String(u || '').split(/[?#]/)[0]).toLowerCase();
const hostOf = (u) => {
  const m = String(u || '').match(/^(?:https?:)?\/\/([^/:?#]+)/i);
  return m ? m[1].toLowerCase() : '';
};

export function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (n === 'node_modules' || n.startsWith('.git')) continue;
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push({ path: p, size: st.size });
  }
  return out;
}

export function auditText(text, { file, kind, own = [] }) {
  const f = [];
  const add = (rule, severity, item, message) => f.push({ rule, severity, item, file, message });
  const where = kind === 'js' ? ' (template)' : '';

  // images
  const imgs = text.match(/<img\b[^>]*>/gi) || [];
  imgs.forEach((tag, i) => {
    const src = attr(tag, 'src') || attr(tag, 'data-src') || '';
    if (isData(src) || ext(src) === '.svg') return;
    const loading = (attr(tag, 'loading') || '').toLowerCase();
    const first = i === 0 && kind === 'html';
    if (attr(tag, 'width') === null || attr(tag, 'height') === null) add('img-size', 'warn', 'CLS', `<img> without width and height${where}: layout shifts while it loads`);
    if (first && loading === 'lazy') add('lcp-lazy', 'warn', 'LCP', 'the first image is lazy-loaded; if it is the main image this delays LCP');
    if (!first && loading !== 'lazy' && loading !== 'eager') add('img-lazy', 'warn', 'Lazy Loading', `<img> without loading="lazy"${where}`);
    if (attr(tag, 'srcset') === null) add('img-srcset', 'info', 'Responsive Images', `<img> without srcset${where}`);
    if (src && !/\$\{/.test(src) && !['.webp', '.avif'].includes(ext(src))) add('img-format', 'info', 'AVIF/WebP', `<img> source is ${ext(src) || 'unknown'}, not webp or avif${where}`);
  });

  if (kind === 'html') {
    const head = (text.match(/<head[\s\S]*?<\/head>/i) || [''])[0];
    const scripts = head.match(/<script\b[^>]*>/gi) || [];
    for (const s of scripts) {
      const src = attr(s, 'src');
      if (src && attr(s, 'defer') === null && attr(s, 'async') === null && (attr(s, 'type') || '').toLowerCase() !== 'module') add('script-blocking', 'warn', 'Render blocking', `script in <head> without defer or async: ${src}`);
    }
    // third parties: any absolute URL in script/link/img/iframe that is not ours
    const urls = [...text.matchAll(/<(?:script|link|iframe|img)\b[^>]*?(?:src|href)\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi)].map((m) => m[1]);
    const hosts = new Set(urls.map(hostOf).filter((h) => h && !own.includes(h) && !own.some((o) => h.endsWith('.' + o))));
    for (const h of hosts) add('third-party', 'info', 'Third-party', `external host: ${h}`);
    if (!/<link\b[^>]*rel\s*=\s*["']?preload/i.test(head)) add('no-preload', 'info', 'Preload', 'no <link rel="preload"> in <head>');
    for (const h of hosts) if (!new RegExp(`<link\\b[^>]*rel\\s*=\\s*["'](?:preconnect|dns-prefetch)["'][^>]*${h.replace(/\./g, '\\.')}`, 'i').test(head)) add('no-preconnect', 'info', 'Preload', `no preconnect for ${h}`);
    for (const m of text.matchAll(/<link\b[^>]*href\s*=\s*["']([^"']*fonts\.googleapis\.com[^"']*)["'][^>]*>/gi)) if (!/display=swap|display=optional/.test(m[1])) add('font-display', 'warn', 'Fonts', 'Google Fonts link without display=swap');
  }

  if (kind === 'html' || kind === 'css') {
    for (const m of text.matchAll(/@font-face\s*\{[^}]*\}/gi)) if (!/font-display\s*:/i.test(m[0])) add('font-display', 'warn', 'Fonts', '@font-face without font-display');
  }
  return f;
}

export function looksMinified(text) {
  const { minLines, maxAvgLine } = ASSETS.minify;
  const lines = text.split('\n');
  if (lines.length <= minLines) return true;
  return text.length / lines.length > maxAvgLine;
}

export function auditDir(dir, { own = [] } = {}) {
  const files = walk(dir);
  const findings = [];
  const rel = (p) => relative(dir, p);
  const names = new Set(files.map((x) => x.path));
  let bytes = { js: 0, css: 0, img: 0 };
  for (const { path, size } of files) {
    const e = ext(path);
    const file = rel(path);
    if (e === '.html' || e === '.css' || e === '.js' || e === '.mjs') {
      const text = readFileSync(path, 'utf8');
      const kind = e === '.html' ? 'html' : e === '.css' ? 'css' : 'js';
      findings.push(...auditText(text, { file, kind, own }));
      if (kind === 'js') bytes.js += size;
      if (kind === 'css') bytes.css += size;
      if (kind !== 'html') {
        const limit = (kind === 'js' ? ASSETS.jsFileKb : ASSETS.cssFileKb) * 1024;
        if (size > limit) findings.push({ rule: 'file-size', severity: 'warn', item: 'Unused code', file, message: `${(size / 1024).toFixed(0)} KB, over the ${limit / 1024} KB limit: check what can be removed or split` });
        if (size >= ASSETS.minify.minBytes && !/\.min\.(js|css)$/.test(path) && !looksMinified(text)) findings.push({ rule: 'not-minified', severity: 'warn', item: 'Minification', file, message: 'looks unminified (many short lines)' });
      }
    } else if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif'].includes(e)) {
      bytes.img += size;
      if (['.png', '.jpg', '.jpeg', '.gif'].includes(e)) {
        const base = path.slice(0, -e.length);
        const hasModern = names.has(base + '.webp') || names.has(base + '.avif');
        if (!hasModern) findings.push({ rule: 'image-legacy', severity: 'info', item: 'AVIF/WebP', file, message: `${e} with no .webp or .avif next to it` });
        if (size > ASSETS.imageKb * 1024) findings.push({ rule: 'image-size', severity: 'warn', item: 'AVIF/WebP', file, message: `${(size / 1024).toFixed(0)} KB, over the ${ASSETS.imageKb} KB limit` });
      }
    }
  }
  return { findings, totals: { files: files.length, ...Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k + '_kb', Math.round(v / 1024)])) } };
}

export function summarize(findings) {
  const by = new Map();
  for (const x of findings) {
    const k = x.item;
    if (!by.has(k)) by.set(k, { item: k, warn: 0, info: 0, rules: new Map() });
    const g = by.get(k);
    g[x.severity]++;
    g.rules.set(x.rule, (g.rules.get(x.rule) || 0) + 1);
  }
  return [...by.values()].sort((a, b) => b.warn - a.warn || b.info - a.info || a.item.localeCompare(b.item));
}

function main() {
  const args = process.argv.slice(2);
  const val = (n) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const dir = val('--dir');
  if (!dir) {
    console.error('usage: audit-assets.mjs --dir <folder> [--own host1,host2] [--json] [--max-warnings N]');
    process.exit(2);
  }
  const own = (val('--own') || 'wallzz.ir,walllz.github.io').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const { findings, totals } = auditDir(dir, { own });
  const warns = findings.filter((x) => x.severity === 'warn').length;
  if (args.includes('--json')) console.log(JSON.stringify({ totals, findings }, null, 2));
  else {
    console.log(`${totals.files} files, JS ${totals.js_kb} KB, CSS ${totals.css_kb} KB, images ${totals.img_kb} KB\n`);
    for (const g of summarize(findings)) console.log(`${g.item.padEnd(20)} warn ${String(g.warn).padStart(3)}  info ${String(g.info).padStart(3)}   ${[...g.rules].map(([r, n]) => `${r}×${n}`).join(' ')}`);
    const shown = findings.filter((x) => x.severity === 'warn').slice(0, 30);
    if (shown.length) console.log('\nFirst warnings:');
    for (const x of shown) console.log(`  ${x.file}: ${x.message}`);
    if (warns > shown.length) console.log(`  … and ${warns - shown.length} more (use --json)`);
  }
  const max = val('--max-warnings');
  if (max !== undefined && warns > Number(max)) {
    console.error(`\n${warns} warnings, more than --max-warnings ${max}`);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (e) {
    console.error('cannot audit: ' + e.message.split('\n')[0]);
    process.exit(2);
  }
}
