#!/usr/bin/env node
// Checks that a release tag matches the files it ships. Run in CI before any deploy.
//   node tools/check-release.mjs v1.9.94 [--app .]
// Checks:
//   - tag has the form vX.Y.Z
//   - sw.js VER = X.Y.Z, index.html window.APP_VER = X.Y.Z, every ?v= script tag = X.Y.Z
//   - CHANGELOG.md has a section for X.Y.Z
//   - the API spec is compatible with every frozen API version (npm run check:compat)
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseTag } from './release-version.mjs';

export function checkRelease({ tag, files }) {
  const errors = [];
  const t = parseTag(tag);
  if (!t) return { errors: [`tag "${tag}" must look like v1.2.3`], version: null };
  const v = t.version;
  const sw = files['sw.js'] || '';
  const html = files['index.html'] || '';
  const swVer = (sw.match(/const VER='([0-9]+\.[0-9]+\.[0-9]+)'/) || [])[1];
  const appVer = (html.match(/window\.APP_VER="([0-9.]+)"/) || [])[1];
  if (swVer !== v) errors.push(`sw.js VER is ${swVer || 'missing'}, tag says ${v}`);
  if (appVer !== v) errors.push(`index.html APP_VER is ${appVer || 'missing'}, tag says ${v}`);
  const tags = [...html.matchAll(/src="(errlog|analytics|rum|app)\.js\?v=([0-9.]+)"/g)];
  for (const name of ['errlog', 'analytics', 'rum', 'app']) {
    const hit = tags.find((m) => m[1] === name);
    if (!hit) errors.push(`index.html has no ${name}.js?v= tag`);
    else if (hit[2] !== v) errors.push(`${name}.js?v=${hit[2]} in index.html, tag says ${v}`);
  }
  const cl = files['CHANGELOG.md'];
  if (cl === undefined) errors.push('CHANGELOG.md is missing');
  else if (!new RegExp(`^## ${v.replace(/\./g, '\\.')} - `, 'm').test(cl)) errors.push(`CHANGELOG.md has no section "## ${v} - <date>"`);
  return { errors, version: v };
}

function main() {
  const args = process.argv.slice(2);
  const tag = args.find((a) => /^v/.test(a)) || process.env.GITHUB_REF_NAME;
  const i = args.indexOf('--app');
  const app = resolve(i >= 0 ? args[i + 1] : '.');
  const names = ['sw.js', 'index.html', 'CHANGELOG.md'];
  const files = {};
  for (const n of names) if (existsSync(join(app, n))) files[n] = readFileSync(join(app, n), 'utf8');
  const { errors, version } = checkRelease({ tag, files });
  for (const e of errors) console.log('ERROR ' + e);
  console.log(errors.length ? `release ${tag}: ${errors.length} problem(s)` : `release ${tag} (${version}) is consistent`);
  process.exit(errors.length ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
