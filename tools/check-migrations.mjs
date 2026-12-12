#!/usr/bin/env node
// Static verification of the database migration inventory and Supabase function entry points.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const root = process.cwd();
const dir = join(root, 'supabase', 'migrations');
const errors = [];
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const byVersion = new Map();
let legacyCount = 0;
let timestampCount = 0;
for (const file of files) {
  const legacy = file.match(/^(\d{3})_([a-z0-9_]+)\.sql$/);
  const timestamped = file.match(/^(\d{14})_([a-z0-9_]+)\.sql$/);
  if (!legacy && !timestamped) { errors.push(`invalid migration filename: ${file}`); continue; }
  const version = legacy ? legacy[1] : timestamped[1];
  if (legacy) legacyCount++; else timestampCount++;
  if (byVersion.has(version)) errors.push(`duplicate migration version ${version}: ${byVersion.get(version)} and ${file}`);
  byVersion.set(version, file);
}
if (legacyCount > 0 && timestampCount > 0) {
  errors.push('mixed legacy 3-digit and timestamped migration filenames; complete a reviewed history transition before adding timestamped migrations');
}
if (legacyCount > 0) {
  for (let version = 2; version <= 14; version++) {
    const key = String(version).padStart(3, '0');
    if (!byVersion.has(key)) errors.push(`missing legacy migration ${key}`);
  }
  for (const version of byVersion.keys()) {
<<<<<<< HEAD
    if (/^\d{3}$/.test(version) && (Number(version) < 2 || Number(version) > 24)) errors.push(`unexpected legacy migration version ${version}`);
=======
    if (/^\d{3}$/.test(version) && (Number(version) < 2 || Number(version) > 14)) errors.push(`unexpected legacy migration version ${version}`);
>>>>>>> parent of e771f38 (۱۶۴)
  }
}
if (files.length === 0) errors.push('no migration SQL files found');
const guide = readFileSync(join(root, 'supabase', 'MIGRATIONS.md'), 'utf8');
for (const file of files) if (!guide.includes(file)) errors.push(`migration guide does not list ${file}`);
const configPath = join(root, 'supabase', 'config.toml');
if (!existsSync(configPath)) errors.push('supabase/config.toml is missing');
else {
  const config = readFileSync(configPath, 'utf8');
  for (const fn of ['api', 'send-push']) {
    const block = config.split(`[functions.${fn}]`)[1]?.split(/\n\[/, 1)[0] || '';
    if (!block) errors.push(`supabase/config.toml has no [functions.${fn}] section`);
    else if (!/^\s*verify_jwt\s*=\s*false\s*$/m.test(block)) errors.push(`${fn}: verify_jwt must be explicitly false (handler performs authorization)`);
  }
}
const wrapper = join(root, 'supabase', 'functions', 'api', 'index.ts');
const implementation = join(root, 'api', 'edge', 'index.ts');
if (!existsSync(wrapper)) errors.push('Supabase api function wrapper is missing');
else {
  const source = readFileSync(wrapper, 'utf8');
  if (!source.includes('../../../api/edge/index.ts')) errors.push('api function wrapper does not import the canonical implementation');
  if (!existsSync(implementation)) errors.push('api/edge/index.ts implementation is missing');
}
for (const fn of ['api', 'send-push']) if (!existsSync(join(root, 'supabase', 'functions', fn, 'index.ts'))) errors.push(`function entry file is missing: ${fn}`);
if (errors.length) {
  console.error(`migration/config check failed (${errors.length}):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`migration/config check passed: ${files.length} migrations (${legacyCount} legacy 3-digit, ${timestampCount} timestamped), config.toml and Edge Function entry points verified`);
if (legacyCount) console.warn('WARNING: legacy 3-digit migration filenames are frozen for history compatibility. Supabase documents timestamped filenames; verify supabase migration list --remote and set WALLZZ_MIGRATION_HISTORY_VERIFIED=true before any db push.');
