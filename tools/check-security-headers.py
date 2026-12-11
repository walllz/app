#!/usr/bin/env python3
"""Wallzz periodic security check - live response headers (quality step 9). Standard library only.

Checks what the live site sends, over HTTPS, and that plain-HTTP requests are redirected to HTTPS.
GitHub Pages cannot set custom response headers, so a missing header is a WARNING (shown in the job summary),
and only --strict makes it fail the job. Content-Security-Policy counts as present when it is a <meta> tag
in the page (index.html has one for the parts it can express).

Usage:  python3 tools/check-security-headers.py https://wallzz.ir/ [--strict]
"""
import http.client
import os
import re
import sys
import urllib.parse

args = [a for a in sys.argv[1:] if not a.startswith('--')]
URL = args[0] if args else 'https://wallzz.ir/'
STRICT = '--strict' in sys.argv
u = urllib.parse.urlsplit(URL)
HOST, PATH = u.netloc, (u.path or '/')


def fetch(scheme, path):
    conn_cls = http.client.HTTPSConnection if scheme == 'https' else http.client.HTTPConnection
    conn = conn_cls(HOST, timeout=20)
    conn.request('GET', path, headers={'User-Agent': 'wallzz-security-check/1.0'})
    r = conn.getresponse()
    body = r.read(400_000) if r.status == 200 else b''
    headers = {k.lower(): v for k, v in r.getheaders()}
    conn.close()
    return r.status, headers, body


status, h, body = fetch('https', PATH)
html = body.decode('utf8', 'replace')
results = []   # (check, ok, level, note)  level: fail | warn | info


def add(name, ok, note, level='warn'):
    results.append((name, ok, level, note))


hsts = h.get('strict-transport-security', '')
m = re.search(r'max-age=(\d+)', hsts)
add('Strict-Transport-Security (HSTS)', bool(m and int(m.group(1)) >= 15552000),
    hsts or 'missing; use Cloudflare with HSTS, or GitHub Pages Enforce HTTPS (see security/README-fa.md step 1)', 'warn')

csp_header = h.get('content-security-policy', '')
csp_meta = bool(re.search(r'<meta[^>]+http-equiv=["\']Content-Security-Policy["\']', html, re.I))
add('Content-Security-Policy', bool(csp_header or csp_meta),
    'header' if csp_header else ('meta tag only (cannot set frame-ancestors / report-uri)' if csp_meta else 'missing'), 'warn')

if csp_header:   # v1.9.102: the header must carry what a meta tag cannot
    add('CSP header: frame-ancestors', 'frame-ancestors' in csp_header, 'present' if 'frame-ancestors' in csp_header else 'missing', 'warn')
    add('CSP header: report endpoint', 'report-uri' in csp_header or 'report-to' in csp_header, 'present' if ('report-uri' in csp_header or 'report-to' in csp_header) else 'missing', 'info')

add('X-Content-Type-Options: nosniff', h.get('x-content-type-options', '').lower() == 'nosniff',
    h.get('x-content-type-options', 'missing'), 'warn')
add('Referrer-Policy', bool(h.get('referrer-policy')), h.get('referrer-policy', 'missing'), 'warn')
add('Permissions-Policy', bool(h.get('permissions-policy')), h.get('permissions-policy', 'missing'), 'info')
frame_ok = bool(h.get('x-frame-options')) or 'frame-ancestors' in csp_header
add('Clickjacking protection (X-Frame-Options or frame-ancestors)', frame_ok,
    'present' if frame_ok else 'missing; can only be set as a header, not in a meta tag', 'info')

# plain HTTP must go to HTTPS with a permanent redirect
try:
    s2, h2, _ = fetch('http', PATH)
    loc = h2.get('location', '')
    ok = s2 in (301, 308) and loc.startswith('https://')
    add('Plain HTTP redirects to HTTPS (301/308)', ok, f'{s2} -> {loc or "no location"}', 'fail')
except OSError as e:
    add('Plain HTTP redirects to HTTPS (301/308)', False, f'could not connect: {e}', 'warn')

add('Page answers 200', status == 200, f'status {status}', 'fail')

lines = [f'## Security headers: {URL}', '', '| Check | Result | Detail |', '|---|---|---|']
for name, ok, level, note in results:
    mark = 'ok' if ok else ('FAIL' if level == 'fail' else ('warn' if level == 'warn' else 'info'))
    lines.append(f'| {name} | {mark} | {note} |')
md = '\n'.join(lines) + '\n'
print(md)
if os.environ.get('GITHUB_STEP_SUMMARY'):
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as f:
        f.write(md)

failed = [r for r in results if not r[1] and r[2] == 'fail']
if failed or (STRICT and any(not r[1] and r[2] == 'warn' for r in results)):
    sys.exit(1)
