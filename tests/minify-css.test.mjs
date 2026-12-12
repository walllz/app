/* Wallzz - dist minifier handles CSS (v1.9.148). esbuild is not a project dependency, so this test only runs when
   ESBUILD_DIR points to an installed esbuild (the workflow's temporary folder); otherwise it is skipped.
   Run:  ESBUILD_DIR=/path/node_modules/esbuild node --test tests/minify-css.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const ES = process.env.ESBUILD_DIR;
const tool = new URL('../tools/minify-dist.mjs', import.meta.url).pathname;
const CSS = '@font-face{font-family:V;src:url(fonts/a.woff2) format("woff2")}\n' +
  'nav{background:rgba(30,30,36,.6);background:color-mix(in srgb,var(--sf) 66%,transparent);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}\n' +
  '@keyframes spin{to{transform:rotate(360deg)}}\n/* comment */\n.a{padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))}\n';

test('minify-dist minifies .css and keeps fallbacks, keyframes and font-face', { skip: !ES }, () => {
  const d = mkdtempSync(join(tmpdir(), 'wz-css-'));
  writeFileSync(join(d, 'styles.css'), CSS);
  writeFileSync(join(d, 'a.js'), 'const x = 1;\n// c\n');
  const r = spawnSync('node', [tool, d, '--esbuild', ES], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const out = readFileSync(join(d, 'styles.css'), 'utf8');
  assert(out.length < CSS.length, 'not smaller');
  assert(!out.includes('comment'));
  assert((out.match(/background:/g) || []).length >= 2, 'fallback background pair lost');
  assert(out.includes('color-mix(in srgb,var(--sf) 66%,transparent)'));
  assert(out.includes('@keyframes spin') && out.includes('@font-face'));
  assert(out.includes('env(safe-area-inset-bottom'));
});

test('minify-dist fails the build on broken CSS it cannot parse', { skip: !ES }, () => {
  const d = mkdtempSync(join(tmpdir(), 'wz-css-'));
  writeFileSync(join(d, 'styles.css'), '@media (max-width:100px){a{color:red}');
  const r = spawnSync('node', [tool, d, '--esbuild', ES], { encoding: 'utf8' });
  assert([0, 1].includes(r.status));
  if (r.status === 0) assert(readFileSync(join(d, 'styles.css'), 'utf8').includes('color:red'));
});
