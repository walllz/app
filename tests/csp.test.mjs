import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PLACEHOLDER, inlineScripts, inlineHandlers, buildPolicy, applyCsp, hashOf } from '../tools/csp-build.mjs';

const page = (body) => `<!doctype html><html><head><meta charset="utf-8">${PLACEHOLDER}<script>var a=1;</script>${body}</head></html>`;

test('inlineScripts: executable inline scripts only; src and JSON-LD are skipped', () => {
  const html = `<script>x()</script><script src="a.js"></script><script type="application/ld+json">{"a":1}</script><script type="module">y()</script>`;
  const s = inlineScripts(html).map((x) => x.text);
  assert.deepEqual(s, ['x()', 'y()']);
});

test('hashOf matches an independent sha256 of the exact text', () => {
  const text = 'var a = 1;\n';
  const expected = "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
  assert.equal(hashOf(text), expected);
});

test('policy: no unsafe-inline or unsafe-eval in script-src, object-src none, upgrade kept', () => {
  const p = buildPolicy(["'sha256-abc='"]);
  const script = /script-src ([^;]*)/.exec(p)[1];
  assert.ok(!script.includes('unsafe-inline'));
  assert.ok(!script.includes('unsafe-eval'));
  assert.ok(script.includes("'sha256-abc='"));
  assert.ok(script.includes('https://cdn.yektanet.ir'));
  assert.ok(p.includes("object-src 'none'"));
  assert.ok(p.includes('upgrade-insecure-requests'));
});

test('applyCsp: writes a meta policy with the hash of each inline script', () => {
  const r = applyCsp(page('<p>hi</p>'), 'p.html');
  assert.equal(r.error, null);
  assert.ok(r.html.includes(hashOf('var a=1;')));
  assert.ok(!r.html.includes('content="upgrade-insecure-requests"'));
});

test('applyCsp: refuses inline on*= handler attributes', () => {
  const r = applyCsp(page('<button onclick="x()">a</button>'), 'p.html');
  assert.match(r.error, /inline handler/);
});

test('applyCsp: refuses a page without the placeholder', () => {
  const r = applyCsp('<html><head></head></html>', 'p.html');
  assert.match(r.error, /placeholder/);
});

test('inlineHandlers: attributes inside text are not handlers', () => {
  assert.deepEqual(inlineHandlers('<p>onclick="x"</p>'), []);
  assert.deepEqual(inlineHandlers('<a href="#" onfocus="y">z</a>'), ['onfocus']);
});
