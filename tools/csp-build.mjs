#!/usr/bin/env node
// Step 8/security-3 - full Content-Security-Policy for the built site (dist/).
//
// GitHub Pages cannot send headers, so the policy is a <meta http-equiv> tag. It is written
// into every HTML page of dist/ in place of the placeholder 'upgrade-insecure-requests' tag.
//
//   * script-src: 'self' + the sha256 hash of every inline executable <script> of that page
//     + the yektanet ad network. No 'unsafe-inline', no 'unsafe-eval'.
//   * inline on*="..." attributes are refused: the build fails, so they cannot slip back in.
//   * style-src keeps 'unsafe-inline' because the app writes style="" attributes (documented trade-off).
//   * frame-ancestors, report-uri and HSTS cannot be set in a meta tag; see security/README-fa.md.
//
// Usage:  node tools/csp-build.mjs dist
// Exit:   0 ok, 1 a page has no placeholder, an inline handler, or a bad script; 2 bad usage.

import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, resolve } from 'node:path';

export const PLACEHOLDER = '<meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests">';
const AD_HOSTS = ['https://cdn.yektanet.ir', 'https://cdn.yektanet.com'];

// the executable inline scripts of one page: [{ text }]; JSON-LD and other data blocks are not executed
export function inlineScripts(html) {
  const out = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const type = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs) || [])[1];
    if (type && !/^(text\/javascript|application\/javascript|module)$/i.test(type)) continue;
    out.push({ text: m[2] });
  }
  return out;
}

export const hashOf = (text) => "'sha256-" + createHash('sha256').update(text, 'utf8').digest('base64') + "'";

// on*="..." attributes in HTML (not in text): refused, because a hash cannot allow them
export function inlineHandlers(html) {
  const found = [];
  const tag = /<[a-z][^>]*>/gi;
  let t;
  while ((t = tag.exec(html))) {
    const h = /\s(on[a-z]+)\s*=\s*["']/i.exec(t[0]);
    if (h) found.push(h[1].toLowerCase());
  }
  return found;
}

// opts.wasm: the admin page compiles the AVIF encoder (vendor/avif/*.wasm), which needs 'wasm-unsafe-eval'. It allows WebAssembly only, not eval() or Function().
export function buildPolicy(scriptHashes, opts = {}) {
  const scripts = ["'self'", ...(opts.wasm ? ["'wasm-unsafe-eval'"] : []), ...scriptHashes, ...AD_HOSTS].join(' ');
  return [
    "default-src 'self'",
    `script-src ${scripts}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://cdn.yektanet.ir https://cdn.yektanet.com https://*.yektanet.ir https://*.yektanet.com" + (opts.wasm ? ' https://api.github.com' : ''),
    'frame-src https:',
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    'upgrade-insecure-requests',
  ].join('; ');
}

// returns { html, error } for one page
export function applyCsp(html, name = 'page') {
  const handlers = inlineHandlers(html);
  if (handlers.length) return { html, error: `${name}: inline handler attributes are not allowed (${[...new Set(handlers)].join(', ')})` };
  if (html.split(PLACEHOLDER).length !== 2) return { html, error: `${name}: placeholder CSP tag not found exactly once` };
  const hashes = [...new Set(inlineScripts(html).map((s) => hashOf(s.text)))];
  const wasm = /(^|[\\/])admin\.html$/.test(name);
  const meta = `<meta http-equiv="Content-Security-Policy" content="${buildPolicy(hashes, { wasm })}">`;
  return { html: html.replace(PLACEHOLDER, meta), error: null, hashes: hashes.length };
}

async function walk(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else if (e.isFile() && e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const dirArg = args.find((a) => !a.startsWith('--'));
  if (!dirArg) {
    console.error('usage: node tools/csp-build.mjs <dist-folder>');
    process.exit(2);
  }
  const root = resolve(dirArg);
  if (!(await stat(root).catch(() => null))?.isDirectory()) {
    console.error(`not a folder: ${dirArg}`);
    process.exit(2);
  }
  let failed = false;
  for (const file of await walk(root)) {
    const name = relative(root, file);
    const html = await readFile(file, 'utf8');
    const r = applyCsp(html, name);
    if (r.error) {
      failed = true;
      console.error('FAIL ' + r.error);
      continue;
    }
    await writeFile(file, r.html, 'utf8');
    console.log(`ok   ${name}  (${r.hashes} inline script hash${r.hashes === 1 ? '' : 'es'})`);
  }
  process.exit(failed ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('csp-build.mjs')) main();
