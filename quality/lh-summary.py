#!/usr/bin/env python3
"""Wallzz quality step 1 - turns the Lighthouse CI output into a readable table.
Reads .lighthouseci/manifest.json (written by `lhci autorun`), prints Markdown and, in GitHub Actions,
appends it to the job summary. It never fails the build: assertions are decided by lhci itself.
Usage:  python3 quality/lh-summary.py [folder=.lighthouseci] [title]"""
import json, os, sys

folder = sys.argv[1] if len(sys.argv) > 1 else '.lighthouseci'
title = sys.argv[2] if len(sys.argv) > 2 else 'Lighthouse'
mf = os.path.join(folder, 'manifest.json')
if not os.path.exists(mf):
    out = '### %s\n\nNo Lighthouse report was produced (see the log above).\n' % title
else:
    rows = [r for r in json.load(open(mf, encoding='utf8')) if r.get('isRepresentativeRun')]

    def sc(v):
        return '-' if v is None else str(round(v * 100))

    def ms(lhr, k):
        a = lhr.get('audits', {}).get(k, {})
        return a.get('numericValue')

    lines = ['### %s' % title, '',
             '| Page | Perf | A11y | BP | SEO | LCP | CLS | TBT | JS (KB) |',
             '|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    for r in rows:
        s = r.get('summary', {})
        lhr = {}
        try:
            lhr = json.load(open(r['jsonPath'] if os.path.isabs(r['jsonPath']) else os.path.join(folder, os.path.basename(r['jsonPath'])), encoding='utf8'))
        except Exception:
            pass
        lcp, cls, tbt = ms(lhr, 'largest-contentful-paint'), ms(lhr, 'cumulative-layout-shift'), ms(lhr, 'total-blocking-time')
        js = None
        for it in (lhr.get('audits', {}).get('resource-summary', {}).get('details', {}) or {}).get('items', []):
            if it.get('resourceType') == 'script':
                js = it.get('transferSize') or it.get('size')
        path = r['url'].split('://', 1)[-1].split('/', 1)[-1]
        lines.append('| /%s | %s | %s | %s | %s | %s | %s | %s | %s |' % (
            path, sc(s.get('performance')), sc(s.get('accessibility')), sc(s.get('best-practices')), sc(s.get('seo')),
            '-' if lcp is None else '%.1f s' % (lcp / 1000), '-' if cls is None else '%.3f' % cls,
            '-' if tbt is None else '%d ms' % tbt, '-' if js is None else str(round(js / 1024))))
    lines += ['', 'Median of 3 runs per page. Full HTML reports are in the job artifact.']
    out = '\n'.join(lines) + '\n'

print(out)
p = os.environ.get('GITHUB_STEP_SUMMARY')
if p:
    with open(p, 'a', encoding='utf8') as f:
        f.write(out + '\n')
