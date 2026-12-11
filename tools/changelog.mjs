#!/usr/bin/env node
// Builds a CHANGELOG section from conventional commits.
//   node tools/changelog.mjs --since v1.9.93 --version 1.9.94 [--date 2026-12-11]
// Reads `git log`. Prints the section; use --write to prepend it to CHANGELOG.md.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const TYPES = { feat: 'Added', fix: 'Fixed', perf: 'Performance', refactor: 'Changed', docs: 'Docs', security: 'Security', revert: 'Reverted' };
const HEADER = /^(\w+)(?:\(([^)]+)\))?(!)?:\s+(.+)$/;

/** parses one commit subject (+ body) into { type, scope, subject, breaking, raw } or null for non-conventional */
export function parseCommit(message) {
  const [subject = '', ...rest] = String(message).split('\n');
  const body = rest.join('\n');
  const m = subject.match(HEADER);
  const breaking = !!(m && m[3]) || /^BREAKING[ -]CHANGE:/m.test(body);
  if (!m) return { type: null, scope: null, subject, breaking, raw: subject };
  return { type: m[1].toLowerCase(), scope: m[2] || null, subject: m[4], breaking, raw: subject };
}

/** groups commits into sections; unknown types go to "Other"; breaking changes get their own section first */
export function renderSection({ version, date, commits }) {
  const lines = [`## ${version} - ${date}`, ''];
  const breaking = commits.filter((c) => c.breaking);
  if (breaking.length) {
    lines.push('### Breaking');
    for (const c of breaking) lines.push(`- ${c.scope ? `**${c.scope}:** ` : ''}${c.subject}`);
    lines.push('');
  }
  const groups = new Map();
  for (const c of commits) {
    if (c.breaking) continue; // listed once, under Breaking
    const title = TYPES[c.type] || 'Other';
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(c);
  }
  for (const title of [...Object.values(TYPES), 'Other']) {
    const items = groups.get(title);
    if (!items || !items.length) continue;
    lines.push(`### ${title}`);
    for (const c of items) lines.push(`- ${c.scope ? `**${c.scope}:** ` : ''}${c.subject}`);
    lines.push('');
  }
  if (!commits.length) lines.push('_No changes recorded._', '');
  return lines.join('\n');
}

function gitLog(since) {
  const range = since ? `${since}..HEAD` : 'HEAD';
  const out = execFileSync('git', ['log', range, '--no-merges', '--format=%B%x1e'], { encoding: 'utf8' });
  return out.split('\x1e').map((s) => s.trim()).filter(Boolean);
}

function main() {
  const args = process.argv.slice(2);
  const arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
  const version = arg('--version');
  if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
    console.error('usage: node tools/changelog.mjs --version X.Y.Z [--since vX.Y.Z] [--date YYYY-MM-DD] [--write]');
    process.exit(2);
  }
  const date = arg('--date') || new Date().toISOString().slice(0, 10);
  const commits = gitLog(arg('--since')).map(parseCommit).filter((c) => c.type !== null || c.breaking);
  const section = renderSection({ version, date, commits });
  if (args.includes('--write')) {
    const old = existsSync('CHANGELOG.md') ? readFileSync('CHANGELOG.md', 'utf8') : '# Changelog\n\n';
    const head = old.startsWith('# Changelog') ? old.replace(/^# Changelog\s*\n+/, '') : old;
    writeFileSync('CHANGELOG.md', `# Changelog\n\n${section}\n${head}`);
    console.log('updated CHANGELOG.md');
  } else {
    process.stdout.write(section);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
