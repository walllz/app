#!/usr/bin/env node
// Static audit of configuration use. Stdlib only.
//   node tools/check-env.mjs --app /path/to/walls-pwa
//
// Errors (exit 1):
//   - code reads an environment variable that is not in config/env.schema.mjs
//   - a secret-looking value (sb_secret_, service_role JWT) appears in client files
//   - .gitignore does not exclude .env files
//   - .env.example is missing a schema variable
// Warnings:
//   - a legacy variable name is used (rename it)
//   - a schema variable is never read by any file
//   - the Supabase project URL is written in a client file instead of coming from the build
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VARS, BY_NAME, CI_SECRETS, CI_SECRET_NAMES } from '../config/env.schema.mjs';
import { looksSecret } from '../config/env.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const PACKAGE = join(here, '..');

const CLIENT_FILES = ['index.html', 'app.js', 'admin.html', 'errlog.js', 'rum.js', 'analytics.js', 'supabase-lite.js', 'sw.js', 'content.js', 'offline.html', '404.html'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'quality', 'tests']);

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const READ_PATTERNS = [
  /process\.env\.([A-Z][A-Z0-9_]*)/g,
  /process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]/g,
  /Deno\.env\.get\(\s*['"]([A-Z][A-Z0-9_]*)['"]/g,
  /\benv\(\s*['"]([A-Z][A-Z0-9_]*)['"]\s*\)/g,
  /os\.environ(?:\.get)?\(?\[?['"]([A-Z][A-Z0-9_]*)['"]/g,
  /getenv\(\s*['"]([A-Z][A-Z0-9_]*)['"]/g,
  /secrets\.([A-Z][A-Z0-9_]*)/g,
  /__ENV\.([A-Z][A-Z0-9_]*)/g,
  /__ENV\[['"]([A-Z][A-Z0-9_]*)['"]\]/g,
];

export function scan(app, pkg = PACKAGE) {
  const errors = [];
  const warnings = [];
  const reads = new Map(); // name -> Set(file)

  const files = [
    ...walk(app).filter((f) => /\.(js|mjs|cjs|ts|py|html|yml|yaml|sh)$/.test(f) && !f.includes(join(app, 'supabase', 'checks'))),
    ...walk(join(pkg, 'api')).concat(walk(join(pkg, 'src')), walk(join(pkg, 'tools')), walk(join(pkg, 'config'))).filter((f) => /\.(js|mjs|ts|py)$/.test(f)),
  ];
  const seen = new Set();
  for (const f of files) {
    if (seen.has(f)) continue;
    seen.add(f);
    const text = readFileSync(f, 'utf8');
    const rel = relative(f.startsWith(pkg) ? pkg : app, f);
    if (f.endsWith('check-env.mjs') || f.endsWith('env.schema.mjs') || f.endsWith('env.mjs')) continue;
    for (const re of READ_PATTERNS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        const name = m[1];
        if (!reads.has(name)) reads.set(name, new Set());
        reads.get(name).add(rel);
      }
    }
    // client files: no credentials, ever
    const isClient = CLIENT_FILES.includes(relative(app, f)) || (f.startsWith(app) && f.endsWith('cloud-config.js'));
    if (isClient) {
      for (const tok of text.match(/sb_secret_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+/g) || []) {
        if (looksSecret(tok)) errors.push(`${rel}: contains a secret-looking key (${tok.slice(0, 12)}...)`);
      }
      if (/https:\/\/[a-z0-9]{20}\.supabase\.co/.test(text)) {
        warnings.push(`${rel}: a Supabase project URL is written in the file; generate it with tools/build-config.mjs instead`);
      }
    }
  }

  // reads must be known
  for (const [name, where] of reads) {
    if (CI_SECRET_NAMES.has(name)) continue; // GitHub secret names, checked below
    if (!BY_NAME.has(name)) {
      if (name.startsWith('GITHUB_') || name === 'CI' || name === 'HOME' || name === 'PATH') continue;
      errors.push(`${name} is read in ${[...where].join(', ')} but is not in config/env.schema.mjs`);
    } else {
      const v = BY_NAME.get(name);
      if (v.name !== name) warnings.push(`${name} is a legacy name for ${v.name} (used in ${[...where].join(', ')})`);
    }
  }
  // schema: every file listed in 'used' must exist and mention the variable (or its legacy name)
  const findFile = (rel) => [app, pkg].map((r) => join(r, rel)).find((p) => existsSync(p));
  for (const v of [...VARS, ...CI_SECRETS]) {
    const names = [v.name, ...(v.legacy || [])];
    for (const rel of v.used || []) {
      const p = findFile(rel);
      if (!p) {
        errors.push(`${v.name}: listed as used in ${rel}, but that file does not exist`);
        continue;
      }
      const text = readFileSync(p, 'utf8');
      if (!names.some((n) => new RegExp(`\\b${n}\\b`).test(text))) errors.push(`${v.name}: ${rel} does not mention it (schema is out of date)`);
    }
    if (!v.used?.length) warnings.push(`${v.name}: no files are listed in 'used'`);
  }

  // .gitignore must keep env files out of git (checked in the app folder)
  const gi = join(app, '.gitignore');
  const giText = existsSync(gi) ? readFileSync(gi, 'utf8') : '';
  const ignoresEnv = giText.split('\n').some((l) => /^\s*\.env(\*|\.\*)?\s*$/.test(l));
  if (!ignoresEnv) errors.push('.gitignore does not exclude .env files (add ".env" and ".env.*")');

  // .env.example documents every variable (names only, no values)
  const ex = join(pkg, '.env.example');
  if (!existsSync(ex)) errors.push('.env.example is missing');
  else {
    const exText = readFileSync(ex, 'utf8');
    for (const v of VARS) {
      if (!new RegExp(`^#?\\s*${v.name}=`, 'm').test(exText)) errors.push(`.env.example does not list ${v.name}`);
    }
    for (const line of exText.split('\n')) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m && BY_NAME.get(m[1])?.kind === 'secret' && m[2].trim() !== '') errors.push(`.env.example sets a value for secret ${m[1]}`);
    }
  }
  return { errors, warnings, reads };
}

function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--app');
  const app = i >= 0 ? resolve(args[i + 1]) : null;
  if (!app) {
    console.error('usage: node tools/check-env.mjs --app <walls-pwa folder>');
    process.exit(2);
  }
  const { errors, warnings, reads } = scan(app);
  for (const e of errors) console.log('ERROR   ' + e);
  for (const w of warnings) console.log('WARN    ' + w);
  console.log(`\n${reads.size} variable(s) read; ${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(errors.length ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
