#!/usr/bin/env python3
"""Wallzz security check 1 - HTTPS only.

Fails (exit 1) when the project or the built site contains something that would be fetched or linked over plain http:
  * an http:// address (XML / SVG / schema namespaces and localhost are allowed),
  * a cloud-config.js url that is not https://,
  * an HTML page that lacks the 'upgrade-insecure-requests' policy or the http -> https redirect line.
Usage:  python3 tools/check-https.py [folder]      (default: the project root; CI also runs it on dist/)
"""
import os, re, sys

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..'))
SKIP_DIRS = {'.git', 'node_modules', 'supabase', 'tools', 'security', 'splash', 'screenshots', 'icons', 'fonts', 'dist', 'search'}
TEXT = ('.html', '.js', '.json', '.webmanifest', '.xml', '.txt', '.css', '.svg', '.md', '.yml')
# addresses that only name an XML / schema vocabulary, or a licence, and are never fetched
ALLOWED = re.compile(r'^http://(www\.w3\.org/|schema\.org|www\.sitemaps\.org/|www\.google\.com/schemas/|scripts\.sil\.org/|localhost|127\.0\.0\.1|\[::1\])', re.I)
URL = re.compile(r'http://[^\s"\'<>)\\]+', re.I)
bad = []

for d, dirs, files in os.walk(ROOT):
    dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not (d == ROOT and x == '.well-known')]
    for f in files:
        p = os.path.join(d, f)
        rel = os.path.relpath(p, ROOT)
        if not f.endswith(TEXT) or f == 'admin-backup.json' or rel.startswith('README') or f.upper().startswith('README'):
            continue
        try:
            t = open(p, encoding='utf8').read()
        except Exception:
            continue
        for m in URL.finditer(t):
            u = m.group(0)
            # admin.html / app.js mention "http://" only in help text and in the checks that refuse it
            if ALLOWED.match(u) or u in ('http://', 'http://localhost') or u.rstrip('.,;') == 'http://':
                continue
            ctx = t[max(0, m.start() - 40):m.end() + 20].replace('\n', ' ')
            if re.search(r"must start with|test\(|protocol|replace\(/\^http|\^http", ctx):
                continue
            bad.append('%s: plain http address  %s' % (rel, u))
        if f.endswith('.html') and not rel.startswith(('offline', 'search')):
            if 'upgrade-insecure-requests' not in t:
                bad.append('%s: missing the upgrade-insecure-requests policy' % rel)
            if "l.protocol==='http:'" not in t:
                bad.append('%s: missing the http -> https redirect line' % rel)

cc = os.path.join(ROOT, 'cloud-config.js')
if os.path.exists(cc):
    m = re.search(r"url\s*:\s*['\"]([^'\"]*)['\"]", open(cc, encoding='utf8').read())
    if m and m.group(1) and not m.group(1).startswith('https://'):
        bad.append('cloud-config.js: url must start with https:// (found %s)' % m.group(1))

if bad:
    print('HTTPS check FAILED:')
    for b in bad:
        print('  -', b)
    sys.exit(1)
print('HTTPS check passed (%s)' % ROOT)
