#!/usr/bin/env node
// Reads what a server really answers and checks delivery: HTTP version, compression, Cache-Control, CDN signals.
//   node tools/check-delivery.mjs https://wallzz.ir/ https://wallzz.ir/app.js [--json] [--warn-only] [--file urls.txt]
//
// HTTP version comes from the TLS handshake (ALPN: h2 or http/1.1). HTTP/3 cannot be probed from Node;
// it is only reported when the server advertises it in the Alt-Svc header.
// Give it a page, one script, one stylesheet, one image and one API URL: each kind has its own cache rule.
// Exit code: 1 when a warning is found (0 with --warn-only), 2 when a URL cannot be read or the usage is wrong.
import tls from 'node:tls';
import { readFileSync } from 'node:fs';

const TEXT_TYPE = /^(text\/|application\/(javascript|json|xml|manifest\+json|ld\+json|problem\+json)|image\/svg\+xml)/i;
const ASSET_EXT = /\.(js|mjs|css|woff2?|ttf|otf|png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|json)$/i;
const HASHED = /[.\-_][0-9a-f]{8,}\.[a-z0-9]+$/i;
const YEAR = 31536000;

export function parseCacheControl(v) {
  const out = { maxAge: null, sMaxAge: null, flags: new Set() };
  for (const part of String(v || '').toLowerCase().split(',')) {
    const [k, val] = part.trim().split('=');
    if (!k) continue;
    if (k === 'max-age') out.maxAge = Number(val);
    else if (k === 's-maxage') out.sMaxAge = Number(val);
    else out.flags.add(k);
  }
  return out;
}

/** html | api | asset | asset-hashed | other */
export function classify(url, contentType = '') {
  const u = new URL(url);
  const path = u.pathname;
  if (/\/(functions|rest|auth)\/v\d+\//.test(path) || /json/i.test(contentType) && !/manifest/i.test(path)) return 'api';
  if (/text\/html/i.test(contentType) || path.endsWith('/') || path.endsWith('.html')) return 'html';
  if (ASSET_EXT.test(path)) return HASHED.test(path) ? 'asset-hashed' : 'asset';
  return 'other';
}

/** pure: one response in, findings out. headers must be lower-case keys. */
export function analyze({ url, status, headers, alpn = null, bodyBytes = 0, hops = 0 }) {
  const f = [];
  const add = (rule, severity, message) => f.push({ rule, severity, message });
  const h = (n) => headers[n] || '';
  const type = h('content-type');
  const kind = classify(url, type);

  if (status >= 400) add('status', 'warn', `answered ${status}`);
  if (hops > 1) add('redirect-chain', 'warn', `${hops} redirects before the final answer`);

  if (alpn === 'http/1.1') add('http-version', 'warn', 'HTTP/1.1 only: no HTTP/2 negotiated');
  if (alpn === 'h2' && /\bh3\b/.test(h('alt-svc'))) add('http3', 'info', 'HTTP/3 advertised in Alt-Svc');

  const enc = h('content-encoding').toLowerCase();
  const compressed = /\b(br|gzip|zstd|deflate)\b/.test(enc);
  if (TEXT_TYPE.test(type) && bodyBytes > 1024 && !compressed) add('compression', 'warn', `${(bodyBytes / 1024).toFixed(1)} KB of ${type.split(';')[0]} sent without compression`);
  if (compressed && !/accept-encoding|\*/i.test(h('vary'))) add('vary', 'warn', 'compressed answer without Vary: Accept-Encoding (a shared cache can serve it to a client that cannot read it)');

  const cc = parseCacheControl(h('cache-control'));
  if (!h('cache-control') && kind !== 'api') add('cache-missing', 'warn', 'no Cache-Control header');
  else if (kind === 'html' && cc.maxAge > 600 && !cc.flags.has('must-revalidate') && !cc.flags.has('no-cache')) add('html-cache-long', 'warn', `page cached for ${cc.maxAge} s: visitors keep the old version after a deploy`);
  else if (kind === 'asset-hashed' && !(cc.maxAge >= YEAR && cc.flags.has('immutable'))) add('asset-immutable', 'warn', 'file name has a hash, but the answer is not "max-age=31536000, immutable"');
  else if (kind === 'asset' && !(cc.maxAge >= 86400)) add('asset-short-cache', 'info', `cached for ${cc.maxAge ?? 0} s. A long cache is only safe when the file name changes with its content (hashed names)`);

  if ((kind === 'html' || kind === 'asset' || kind === 'asset-hashed') && !h('etag') && !h('last-modified')) add('no-validator', 'info', 'no ETag or Last-Modified: a stale copy cannot be revalidated cheaply');

  const cdn = ['cf-cache-status', 'x-cache', 'x-served-by', 'x-vercel-cache', 'x-amz-cf-id', 'x-fastly-request-id', 'age', 'via'].filter((n) => h(n));
  add(cdn.length ? 'cdn' : 'no-cdn-signal', 'info', cdn.length ? `CDN signals: ${cdn.join(', ')}` : 'no CDN header seen (cannot tell from headers alone)');
  return { kind, findings: f };
}

export function probeAlpn(host, port = 443, { insecure = false, timeout = 5000 } = {}) {
  return new Promise((resolve) => {
    const s = tls.connect({ host, port, servername: host, ALPNProtocols: ['h2', 'http/1.1'], rejectUnauthorized: !insecure }, () => {
      const p = s.alpnProtocol || null;
      s.end();
      resolve(p);
    });
    s.setTimeout(timeout, () => {
      s.destroy();
      resolve(null);
    });
    s.on('error', () => resolve(null));
  });
}

export async function check(url, { allowHttp = false, insecure = false, timeout = 10000, fetchImpl = fetch, probe = probeAlpn } = {}) {
  let u;
  try {
    u = new URL(url);
  } catch (e) {
    return { url, error: 'not a URL' };
  }
  if (u.protocol !== 'https:' && !(allowHttp && u.protocol === 'http:')) return { url, error: 'only https:// URLs are checked (use --allow-http for a local test)' };
  let cur = u.href;
  let hops = 0;
  try {
    for (;;) {
      const res = await fetchImpl(cur, { redirect: 'manual', headers: { 'accept-encoding': 'br, gzip' }, signal: AbortSignal.timeout(timeout) });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location') && hops < 5) {
        cur = new URL(res.headers.get('location'), cur).href;
        hops++;
        continue;
      }
      const buf = await res.arrayBuffer();
      const headers = {};
      res.headers.forEach((v, k) => (headers[k.toLowerCase()] = v));
      const fin = new URL(cur);
      const alpn = fin.protocol === 'https:' ? await probe(fin.hostname, Number(fin.port) || 443, { insecure, timeout }) : null;
      const { kind, findings } = analyze({ url: cur, status: res.status, headers, alpn, bodyBytes: buf.byteLength, hops });
      if (fin.protocol === 'https:' && alpn === null) findings.push({ rule: 'http-version', severity: 'info', message: 'HTTP version could not be read (handshake failed or timed out)' });
      return { url, final: cur, status: res.status, kind, protocol: alpn, encoding: headers['content-encoding'] || 'none', cacheControl: headers['cache-control'] || '', bytes: buf.byteLength, findings };
    }
  } catch (e) {
    return { url, error: (e.cause && e.cause.code) || e.name + ': ' + String(e.message).split('\n')[0] };
  }
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(n);
  const fileIdx = args.indexOf('--file');
  const urls = args.filter((a, i) => !a.startsWith('--') && !(fileIdx >= 0 && i === fileIdx + 1));
  if (fileIdx >= 0) urls.push(...readFileSync(args[fileIdx + 1], 'utf8').split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#')));
  if (!urls.length) {
    console.error('usage: check-delivery.mjs <https-url>... [--file urls.txt] [--json] [--warn-only]');
    process.exit(2);
  }
  const results = [];
  for (const u of urls) results.push(await check(u, { allowHttp: flag('--allow-http'), insecure: flag('--insecure') }));
  if (flag('--json')) console.log(JSON.stringify(results, null, 2));
  else {
    for (const r of results) {
      if (r.error) {
        console.log(`${r.url}\n  cannot check: ${r.error}\n`);
        continue;
      }
      console.log(`${r.url}${r.final !== new URL(r.url).href ? ' -> ' + r.final : ''}\n  ${r.status}  ${r.kind}  protocol ${r.protocol || '?'}  encoding ${r.encoding}  cache "${r.cacheControl}"`);
      for (const x of r.findings) console.log(`  ${x.severity.padEnd(4)} ${x.rule}: ${x.message}`);
      console.log('');
    }
  }
  if (results.some((r) => r.error)) process.exit(2);
  if (results.some((r) => r.findings.some((x) => x.severity === 'warn')) && !flag('--warn-only')) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
