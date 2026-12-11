#!/usr/bin/env node
// Checks commit subjects in a range follow conventional commits.
//   node tools/commit-lint.mjs <base>..<head>      (CI: base = PR base sha)
// Allowed types: feat fix perf refactor docs security revert test build ci chore
import { execFileSync } from 'node:child_process';

export const TYPES = ['feat', 'fix', 'perf', 'refactor', 'docs', 'security', 'revert', 'test', 'build', 'ci', 'chore'];
const RE = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9._/-]+\\))?!?: .{3,100}$`);

/** returns a list of problems for the given subjects (empty = ok). Merge and revert commits are skipped. */
export function lint(subjects) {
  const problems = [];
  for (const s of subjects) {
    if (/^Merge /.test(s) || /^Revert "/.test(s)) continue;
    if (!RE.test(s)) problems.push(`"${s}" does not match <type>(<scope>)?: <description>, type one of ${TYPES.join(', ')}`);
  }
  return problems;
}

function main() {
  const range = process.argv[2];
  if (!range || !range.includes('..')) {
    console.error('usage: node tools/commit-lint.mjs <base>..<head>');
    process.exit(2);
  }
  const out = execFileSync('git', ['log', range, '--no-merges', '--format=%s'], { encoding: 'utf8' });
  const subjects = out.split('\n').filter(Boolean);
  const problems = lint(subjects);
  for (const p of problems) console.log('ERROR ' + p);
  console.log(`${subjects.length} commit(s) checked, ${problems.length} problem(s)`);
  process.exit(problems.length ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
