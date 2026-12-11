import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import http2 from 'node:http2';
import zlib from 'node:zlib';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, execFile } from 'node:child_process';
import { parseCacheControl, classify, analyze, check } from '../tools/check-delivery.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const rules = (r, sev) => r.findings.filter((x) => !sev || x.severity === sev).map((x) => x.rule).sort();
const A = (over) => analyze({ url: 'https://wallzz.ir/app.js', status: 200, headers: { 'content-type': 'application/javascript', 'cache-control': 'public, max-age=600', etag: '"x"' }, alpn: 'h2', bodyBytes: 500, ...over });

test('parseCacheControl: numbers and flags, case and spaces', () => {
  const c = parseCacheControl('Public, Max-Age=31536000, s-maxage=60, IMMUTABLE');
  assert.equal(c.maxAge, 31536000);
  assert.equal(c.sMaxAge, 60);
  assert.ok(c.flags.has('immutable') && c.flags.has('public'));
  assert.equal(parseCacheControl('').maxAge, null);
});

test('classify: page, hashed asset, plain asset, API', () => {
  assert.equal(classify('https://wallzz.ir/', 'text/html'), 'html');
  assert.equal(classify('https://wallzz.ir/app.3f9a1c2b.js'), 'asset-hashed');
  assert.equal(classify('https://wallzz.ir/app.js'), 'asset');
  assert.equal(classify('https://p.supabase.co/functions/v1/api/v1/wallpapers', 'application/json'), 'api');
  assert.equal(classify('https://wallzz.ir/font.woff2'), 'asset');
});

test('http version: http/1.1 warns, h2 is quiet, h3 in Alt-Svc is noted', () => {
  assert.ok(rules(A({ alpn: 'http/1.1' }), 'warn').includes('http-version'));
  assert.ok(!rules(A({ alpn: 'h2' })).includes('http-version'));
  assert.ok(rules(A({ headers: { 'alt-svc': 'h3=":443"', 'content-type': 'text/css', 'cache-control': 'max-age=600' } })).includes('http3'));
});

test('compression: big text without encoding warns; small, compressed and binary do not; Vary is required with encoding', () => {
  const big = { 'content-type': 'text/css', 'cache-control': 'max-age=600' };
  assert.ok(rules(A({ headers: big, bodyBytes: 5000 }), 'warn').includes('compression'));
  assert.ok(!rules(A({ headers: big, bodyBytes: 500 })).includes('compression'));
  assert.ok(!rules(A({ headers: { ...big, 'content-encoding': 'br', vary: 'Accept-Encoding' }, bodyBytes: 5000 })).includes('compression'));
  assert.ok(!rules(A({ headers: { 'content-type': 'image/webp', 'cache-control': 'max-age=600' }, bodyBytes: 90000 })).includes('compression'));
  assert.ok(rules(A({ headers: { ...big, 'content-encoding': 'gzip' }, bodyBytes: 5000 }), 'warn').includes('vary'));
});

test('cache: hashed files need max-age one year plus immutable; pages must not be cached long; plain assets get a note', () => {
  const hashed = (cc) => analyze({ url: 'https://wallzz.ir/app.3f9a1c2b.js', status: 200, headers: { 'content-type': 'application/javascript', 'cache-control': cc, etag: 'x' }, alpn: 'h2' });
  assert.ok(rules(hashed('max-age=600'), 'warn').includes('asset-immutable'));
  assert.ok(!rules(hashed('public, max-age=31536000, immutable')).includes('asset-immutable'));
  const page = (cc) => analyze({ url: 'https://wallzz.ir/', status: 200, headers: { 'content-type': 'text/html', 'cache-control': cc, etag: 'x' }, alpn: 'h2' });
  assert.ok(rules(page('max-age=86400'), 'warn').includes('html-cache-long'));
  assert.ok(!rules(page('max-age=600')).includes('html-cache-long'));
  assert.ok(!rules(page('max-age=86400, must-revalidate')).includes('html-cache-long'));
  assert.ok(rules(A({ headers: { 'content-type': 'application/javascript', 'cache-control': 'max-age=600', etag: 'x' } }), 'info').includes('asset-short-cache'));
  assert.ok(rules(A({ headers: { 'content-type': 'application/javascript' } }), 'warn').includes('cache-missing'));
});

test('validators, status, redirect chains and CDN signals', () => {
  assert.ok(rules(A({ headers: { 'content-type': 'text/css', 'cache-control': 'max-age=600' } }), 'info').includes('no-validator'));
  assert.ok(rules(A({ status: 404 }), 'warn').includes('status'));
  assert.ok(rules(A({ hops: 2 }), 'warn').includes('redirect-chain'));
  assert.ok(!rules(A({ hops: 1 }), 'warn').includes('redirect-chain'));
  assert.ok(rules(A({ headers: { 'cf-cache-status': 'HIT', 'content-type': 'text/css', 'cache-control': 'max-age=600', etag: 'x' } })).includes('cdn'));
  assert.ok(rules(A()).includes('no-cdn-signal'));
});

test('check: refuses plain http and bad URLs; reports a refused connection as an error, not a pass', async () => {
  assert.match((await check('http://wallzz.ir/')).error, /only https/);
  assert.match((await check('not a url')).error, /not a URL/);
  const r = await check('https://127.0.0.1:1/', { timeout: 2000 });
  assert.ok(r.error);
});

// ---- real servers over TLS (self-signed), to prove the handshake and header reading work ----
let dir, key, cert, h2s, h1s, h2Port, h1Port;
const body = 'body{color:red}'.repeat(400);
const respond = (req, res) => {
  const wantsGzip = /gzip/.test(req.headers['accept-encoding'] || '');
  if (req.url === '/app.css') {
    const out = wantsGzip ? zlib.gzipSync(body) : body;
    res.writeHead(200, { 'content-type': 'text/css', 'cache-control': 'public, max-age=600', etag: '"1"', vary: 'Accept-Encoding', ...(wantsGzip ? { 'content-encoding': 'gzip' } : {}) });
    return res.end(out);
  }
  if (req.url === '/old') {
    res.writeHead(301, { location: '/mid' });
    return res.end();
  }
  if (req.url === '/mid') {
    res.writeHead(301, { location: '/app.css' });
    return res.end();
  }
  res.writeHead(404);
  res.end();
};
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'tls-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=localhost'], { stdio: 'ignore' });
  key = readFileSync(join(dir, 'k.pem'));
  cert = readFileSync(join(dir, 'c.pem'));
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  h2s = http2.createSecureServer({ key, cert, allowHTTP1: true }, respond);
  h1s = https.createServer({ key, cert }, respond);
  h2Port = await listen(h2s);
  h1Port = await listen(h1s);
});
after(() => {
  h2s.close();
  h1s.close();
  delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
});

test('real server: HTTP/2 is detected through ALPN and a healthy stylesheet has no warnings', async () => {
  const r = await check(`https://127.0.0.1:${h2Port}/app.css`, { insecure: true });
  assert.equal(r.protocol, 'h2');
  assert.equal(r.encoding, 'gzip');
  assert.equal(r.kind, 'asset');
  assert.deepEqual(rules(r, 'warn'), []);
  assert.ok(r.bytes > 5000); // decoded size
});

test('real server: an HTTP/1.1-only server is flagged', async () => {
  const r = await check(`https://127.0.0.1:${h1Port}/app.css`, { insecure: true });
  assert.equal(r.protocol, 'http/1.1');
  assert.ok(rules(r, 'warn').includes('http-version'));
});

test('real server: two redirects are followed and counted; a 404 is a warning', async () => {
  const r = await check(`https://127.0.0.1:${h2Port}/old`, { insecure: true });
  assert.equal(r.status, 200);
  assert.ok(r.final.endsWith('/app.css'));
  assert.ok(rules(r, 'warn').includes('redirect-chain'));
  assert.ok(rules(await check(`https://127.0.0.1:${h2Port}/missing`, { insecure: true }), 'warn').includes('status'));
});

test('CLI: exit 1 on warnings, 0 with --warn-only or when clean, 2 when unreachable or no URL', async () => {
  // async on purpose: a synchronous spawn would freeze the test servers that live in this process
  const run = (...a) =>
    new Promise((resolve) =>
      execFile(process.execPath, [join(here, '../tools/check-delivery.mjs'), ...a], { env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' } }, (err, stdout, stderr) => resolve({ status: err ? err.code : 0, stdout, stderr }))
    );
  assert.equal((await run(`https://127.0.0.1:${h2Port}/app.css`, '--insecure')).status, 0);
  const bad = await run(`https://127.0.0.1:${h1Port}/app.css`, '--insecure');
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /http-version/);
  assert.equal((await run(`https://127.0.0.1:${h1Port}/app.css`, '--insecure', '--warn-only')).status, 0);
  assert.equal((await run('https://127.0.0.1:1/', '--insecure')).status, 2);
  assert.equal((await run()).status, 2);
  assert.equal(JSON.parse((await run(`https://127.0.0.1:${h2Port}/app.css`, '--insecure', '--json')).stdout)[0].protocol, 'h2');
});
