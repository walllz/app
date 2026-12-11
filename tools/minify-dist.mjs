#!/usr/bin/env node
// Step 8.6 - minify the JavaScript of the built site (the dist/ folder that pages.yml uploads).
//
// Scope, on purpose small:
//   * only *.js files in the built folder are rewritten, in place;
//   * whitespace and comments are removed and simple syntax is shortened;
//   * identifiers are NOT renamed and nothing is bundled, so globals used
//     across files (app.js, sw.js, rum.js, ...) keep working as before;
//   * the source tree in the repository is never touched.
//
// esbuild is not a dependency of this project. The workflow installs it into a
// temporary folder and passes that folder with --esbuild, so package.json and
// its lock file stay as they are.
//
// Usage:  node tools/minify-dist.mjs dist [--esbuild /path/to/node_modules/esbuild] [--json]
// Exit:   0 ok, 1 a file could not be minified (the build must stop), 2 bad usage.

import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const json = args.includes('--json');
const esbuildAt = args.includes('--esbuild') ? args[args.indexOf('--esbuild') + 1] : null;
const dirArg = args.find((a, i) => !a.startsWith('--') && (i === 0 || !['--esbuild'].includes(args[i - 1])));

if (!dirArg) {
  console.error('usage: node tools/minify-dist.mjs <dist-folder> [--esbuild <path>] [--json]');
  process.exit(2);
}

async function loadEsbuild() {
  if (esbuildAt) {
    const req = createRequire(pathToFileURL(resolve(esbuildAt, 'package.json')).href);
    return import(pathToFileURL(req.resolve('esbuild')).href);
  }
  try {
    return await import('esbuild');
  } catch {
    console.error('esbuild not found: pass --esbuild <node_modules/esbuild>');
    process.exit(2);
  }
}

// every .js below the folder, except already-minified *.min.js and the folder names that are never published
const SKIP = new Set(['.git', 'node_modules']);
async function walk(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else if (e.isFile() && e.name.endsWith('.js') && !e.name.endsWith('.min.js')) out.push(p);
  }
  return out;
}

const root = resolve(dirArg);
const st = await stat(root).catch(() => null);
if (!st || !st.isDirectory()) {
  console.error(`not a folder: ${dirArg}`);
  process.exit(2);
}

const esbuild = await loadEsbuild();
const files = await walk(root);
const report = [];
let failed = false;

for (const file of files) {
  const src = await readFile(file, 'utf8');
  const name = relative(root, file);
  try {
    const r = await esbuild.transform(src, {
      loader: 'js',
      minifyWhitespace: true,
      minifySyntax: true,
      minifyIdentifiers: false,
      legalComments: 'none',
      target: 'es2019',
      charset: 'utf8',
    });
    await writeFile(file, r.code, 'utf8');
    report.push({ file: name, before: Buffer.byteLength(src), after: Buffer.byteLength(r.code), ok: true });
  } catch (err) {
    failed = true;
    report.push({ file: name, before: Buffer.byteLength(src), after: null, ok: false, error: String(err.message || err).split('\n')[0] });
  }
}

const total = report.reduce((s, x) => s + x.before, 0);
const totalAfter = report.reduce((s, x) => s + (x.after ?? x.before), 0);
const summary = { folder: dirArg, files: report.length, bytes_before: total, bytes_after: totalAfter, saved_pct: total ? Math.round((1 - totalAfter / total) * 1000) / 10 : 0, failed };

if (json) {
  console.log(JSON.stringify({ summary, files: report }, null, 2));
} else {
  for (const x of report) {
    console.log(x.ok ? `  ok    ${x.file}  ${x.before} -> ${x.after} B` : `  FAIL  ${x.file}  ${x.error}`);
  }
  console.log(`minify: ${summary.files} js file(s), ${summary.bytes_before} -> ${summary.bytes_after} B (-${summary.saved_pct}%)`);
}
process.exit(failed ? 1 : 0);
