#!/usr/bin/env python3
"""Wallzz static pages builder (Python 3, standard library only).

Writes plain HTML (no JavaScript except one line that sends an installed app straight into the matching screen)
for every category, author, collection and
wallpaper, plus sitemap.xml and search/index.json. The SPA (index.html) remains
the app; every static page links into it with /#w-<id>.

Input:
  default          data/catalog.json (static mode)
  --from-supabase  public catalog_json() RPC; URL and publishable key come from cloud-config.js

Usage:
  python3 tools/build-pages.py                        # writes into the project root
  python3 tools/build-pages.py --out dist             # writes into dist/ (CI deploy)
  python3 tools/build-pages.py --from-supabase --out dist
"""

import argparse
import html
import json
import os
import re
import shutil
import urllib.request
from datetime import datetime, timezone
from urllib.parse import urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE_SIZE = 48            # cards per listing page: keeps HTML small on weak devices
COLLECTION_MAX = 96       # a collection page lists at most this many wallpapers
SITEMAP_MAX_URLS = 50000  # protocol limit per sitemap file
GENERATED_DIRS = ('c', 'w', 'a', 'collection', 'search')  # only these are wiped and regenerated
SITE_NAME = 'Wallzz'
# v1.9.84: a page opened over plain http goes to https (never on localhost / .local), same line as in index.html
HTTPS_JS = ("(function(l){if(l.protocol==='http:'&&!/^(localhost|127(\\.\\d+){3}|\\[::1\\]|[^.]+\\.local)$/.test(l.hostname))"
            "l.replace('https://'+l.hostname+l.pathname+l.search+l.hash)})(location)")
PREFIX = ''  # path part of --base, e.g. '/app' for https://walllz.github.io/app; '' for a root domain

CSS = (
    "*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}"
    "body{margin:0;font:16px/1.7 system-ui,Tahoma,sans-serif;background:#101014;color:#ececf1}"
    "a{color:inherit}"
    "header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid #26262e}"
    ".brand{font-weight:700;text-decoration:none}"
    "main{max-width:1100px;margin:0 auto;padding:16px}"
    "h1{font-size:1.5rem;margin:8px 0}"
    "h2{font-size:1.1rem;margin:28px 0 10px}"
    "p.lead{color:#a9a9b5;margin:0 0 16px}"
    "nav[aria-label=\"مسیر\"] ol{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:0 0 8px;font-size:.85rem;color:#8d8d99}"
    "nav[aria-label=\"مسیر\"] li{min-width:0}"
    "nav[aria-label=\"مسیر\"] li:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}"
    "nav[aria-label=\"مسیر\"] li+li::before{content:'‹';margin-inline-end:6px}"   # RTL pages: the separator points back
    "ul.grid{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}"
    "ul.grid img,.hero img{display:block;width:100%;height:auto;aspect-ratio:9/19.5;object-fit:cover;border-radius:14px;background:#1b1b22}"
    ".hero{display:grid;gap:16px;grid-template-columns:minmax(0,360px) 1fr;align-items:start}"
    "@media(max-width:640px){.hero{grid-template-columns:1fr}.hero img{max-width:320px;margin:0 auto}}"
    ".cta{display:inline-block;margin:6px 8px 6px 0;padding:10px 16px;border-radius:12px;background:#fff;color:#000;text-decoration:none;font-weight:600}"
    ".cta.alt{background:#2a2a33;color:#fff}"
    ".pager{margin:20px 0;display:flex;flex-wrap:wrap;gap:8px}"
    "footer{padding:24px 16px;color:#8d8d99;font-size:.85rem;border-top:1px solid #26262e;text-align:center}"
)


# ---------- input ----------

def load_catalog(from_supabase):
    if from_supabase:
        src = open(os.path.join(ROOT, 'cloud-config.js'), encoding='utf-8').read()
        url = re.search(r"url:\s*'([^']+)'", src).group(1).rstrip('/')
        key = re.search(r"anonKey:\s*'([^']+)'", src).group(1)
        headers = {'apikey': key, 'Content-Type': 'application/json'}
        if key.startswith('eyJ'):  # legacy JWT keys also go in Authorization; sb_publishable_ keys do not
            headers['Authorization'] = 'Bearer ' + key
        req = urllib.request.Request(url + '/rest/v1/rpc/catalog_json', data=b'{}', method='POST', headers=headers)
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    with open(os.path.join(ROOT, 'data', 'catalog.json'), encoding='utf-8') as f:
        return json.load(f)


def norm(cat, base):
    """Turn the catalog (static or cloud shape) into plain records with absolute image URLs."""
    cats = {c['slug']: c for c in cat.get('categories', []) if c.get('slug')}
    authors = {a['slug']: a for a in cat.get('authors', []) if a.get('slug')}
    walls = []
    for w in cat.get('wallpapers', []):
        m = w.get('media') or {}
        main = m.get('main') or m.get('poster') or m.get('day') or m.get('lock') or m.get('thumb')
        if not main:
            continue  # nothing to show: no page and no sitemap entry
        walls.append({
            'id': str(w['id']),
            'title': (w.get('title') or '').strip(),
            'type': w.get('type') or 'img',
            'cats': [c for c in (w.get('categories') or [w.get('category')]) if c in cats],
            'author': w.get('author') or '',
            'added': str(w.get('added') or ''),
            'likes': int((w.get('likes') or {}).get('all') or 0),
            'tags': [t for t in (w.get('tags') or []) if t],
            'main': absu(base, main),
            'thumb': absu(base, m.get('thumb') or main),
        })
    walls.sort(key=lambda x: x['added'], reverse=True)
    walls.sort(key=lambda x: -x['likes'])  # stable sort: most liked first, newest first among ties
    return cats, authors, walls


# ---------- helpers ----------

def esc(v):
    return html.escape(str(v or ''), quote=True)


def absu(base, u):
    u = str(u or '')
    if not u or re.match(r'^(https?:|data:|blob:)', u):
        return u
    return base + '/' + u.lstrip('/')


def day(s):
    m = re.match(r'(\d{4}-\d{2}-\d{2})', str(s or ''))
    return m.group(1) if m else datetime.now(timezone.utc).strftime('%Y-%m-%d')


def jsonld(obj):
    # SEO step 5: JSON inside <script> must not contain <, > or & in raw form, otherwise a title such as
    # '</script>' or '<!--' can end or confuse the script element. \u003c etc. parse back to the same text.
    return json.dumps(obj, ensure_ascii=False).replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')


def write(out, rel, text):
    p = os.path.join(out, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(text)


def page(base, path, title, desc, body, crumbs, image=None, ld=None):
    url = base + path  # base already includes the prefix, so absolute URLs are always correct
    # v1.9.83: inside the installed app (standalone window) a link to a static page goes straight to the same screen of the app
    mh = re.match(r'^/(w|c|a|collection)/([^/]+)/', path)
    hop = ''
    if mh:
        target = PREFIX + '/#' + {'w': 'w-', 'c': 'c-', 'a': 'a-', 'collection': 'cs-'}[mh.group(1)] + mh.group(2)
        hop = ('<script>(function(){try{if(matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: minimal-ui)").matches'
               '||navigator.standalone)location.replace(%s)}catch(e){}})()</script>\n') % json.dumps(target).replace('<', '\\u003c')
    img = image or base + '/icons/og-card.png'   # SEO step 3: 1200x630 share card
    graph = [{'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': base + p} for i, (n, p) in enumerate(crumbs)]}]
    if ld:
        graph.append(ld)
    trail = ''.join(
        ('<li><a href="%s">%s</a></li>' % (esc(p), esc(n))) if i < len(crumbs) - 1
        else ('<li aria-current="page">%s</li>' % esc(n))
        for i, (n, p) in enumerate(crumbs))
    out = (
        '<!doctype html>\n<html lang="fa" dir="rtl">\n<head>\n'
        '<meta charset="utf-8">\n'
        '<meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests">\n'
        '<script>%(https)s</script>\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
        '<title>%(title)s</title>\n'
        '<meta name="description" content="%(desc)s">\n'
        '<link rel="canonical" href="%(url)s">\n'
        '<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">\n'
        '<meta name="theme-color" content="#101014">\n'
        '<meta property="og:type" content="website">\n'
        '<meta property="og:site_name" content="%(site)s">\n'
        '<meta property="og:locale" content="fa_IR">\n'
        '<meta property="og:title" content="%(title)s">\n'
        '<meta property="og:description" content="%(desc)s">\n'
        '<meta property="og:url" content="%(url)s">\n'
        '<meta property="og:image" content="%(img)s">\n'
        '<meta property="og:image:alt" content="%(title)s">\n'
        '<meta name="twitter:card" content="summary_large_image">\n'
        '<meta name="twitter:title" content="%(title)s">\n'
        '<meta name="twitter:description" content="%(desc)s">\n'
        '<meta name="twitter:image" content="%(img)s">\n'
        '<meta name="twitter:image:alt" content="%(title)s">\n'
        '<meta name="robots" content="index,follow,max-image-preview:large">\n'
        '<style>%(css)s</style>\n'
        '<script type="application/ld+json">%(ld)s</script>\n'
        '%(hop)s'
        '</head>\n<body>\n'
        '<header><a class="brand" href="/">%(site)s</a><a class="cta alt" href="/">برنامه</a></header>\n'
        '<main>\n<nav aria-label="مسیر"><ol>%(trail)s</ol></nav>\n%(body)s\n</main>\n'
        '<footer><a href="/terms.html">قوانین</a> · <a href="/privacy.html">حریم خصوصی</a> · <a href="/">%(site)s</a></footer>\n'
        '</body>\n</html>\n'
    ) % {'title': esc(title), 'desc': esc(desc), 'url': esc(url), 'img': esc(img), 'site': SITE_NAME,
         'css': CSS, 'ld': jsonld(graph), 'hop': hop, 'https': HTTPS_JS, 'trail': trail, 'body': body}
    return out_html(out)


def out_html(text):
    # every root-relative href/src gets the prefix (no-op for a root domain)
    return re.sub(r'(href|src)="/(?!/)', lambda m: '%s="%s/' % (m.group(1), PREFIX), text)


def card(w, cats):
    cat_name = cats[w['cats'][0]]['name'] if w['cats'] else ''
    alt = (w['title'] or 'والپیپر') + ((' - والپیپر ' + cat_name) if cat_name else '')
    return ('<li><a href="/w/%s/"><img src="%s" alt="%s" width="180" height="390" '
            'loading="lazy" decoding="async"></a></li>') % (esc(w['id']), esc(w['thumb']), esc(alt))


def grid(items):
    return '<ul class="grid">' + ''.join(items) + '</ul>' if items else ''


def pager(base_path, n, total):
    if total <= 1:
        return ''
    links = []
    for i in range(1, total + 1):
        p = base_path if i == 1 else '%spage/%d/' % (base_path, i)
        links.append(('<a href="%s">%d</a>' % (esc(p), i)) if i != n else ('<span aria-current="page">%d</span>' % i))
    return '<nav class="pager" aria-label="صفحه‌بندی">' + ' '.join(links) + '</nav>'


def item_list_ld(url, name, walls, base):
    return {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': name, 'url': url,
            'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(walls), 'itemListElement': [
                {'@type': 'ListItem', 'position': i + 1, 'url': base + '/w/%s/' % w['id'], 'name': w['title']}
                for i, w in enumerate(walls[:PAGE_SIZE])]}}


# ---------- build ----------

def seo_clip(text, limit):
    """Shorten text to at most `limit` characters, cutting at a word boundary when possible."""
    text = ' '.join(str(text or '').split())
    if len(text) <= limit:
        return text
    cut = text[:limit - 1]
    if ' ' in cut and cut.rfind(' ') > limit * 0.6:
        cut = cut[:cut.rfind(' ')]
    return cut.rstrip(' ،,؛;:-—|') + '…'


def build(cat, out, base):
    global PREFIX
    PREFIX = urlsplit(base).path.rstrip('/')
    cats, authors, walls = norm(cat, base)
    byid = {w['id']: w for w in walls}
    by_cat, by_author = {}, {}
    for w in walls:
        for c in w['cats']:
            by_cat.setdefault(c, []).append(w)
        if w['author'] in authors:
            by_author.setdefault(w['author'], []).append(w)

    entries = [{'loc': '/', 'lastmod': day(None), 'images': []},
               {'loc': '/terms.html', 'lastmod': day(None), 'images': []},
               {'loc': '/privacy.html', 'lastmod': day(None), 'images': []}]
    home = ('Wallzz', '/')   # (name, path), same order as every other crumb

    def emit(path, title, desc, body, crumbs, lastmod, image=None, ld=None, images=None):
        # SEO step 2: search engines cut titles near 60 characters and descriptions near 155
        title, desc = seo_clip(title, 60) or 'Wallzz', seo_clip(desc, 155) or 'Wallzz: والپیپر موبایل رایگان'
        write(out, path.lstrip('/') + 'index.html', page(base, path, title, desc, body, crumbs, image, ld))
        entries.append({'loc': path, 'lastmod': lastmod, 'images': images or []})

    # 1) one page per wallpaper (detail, internal links, JSON-LD ImageObject)
    title_count = {}
    for w in walls:
        title_count[w['title']] = title_count.get(w['title'], 0) + 1
    for w in walls:
        title = w['title'] or 'والپیپر موبایل'
        # SEO step 8: two wallpapers with the same name would share one <title>; the id tells them apart
        seo_title = ('%s (%s)' % (title, w['id'])) if (w['title'] and title_count[w['title']] > 1) else title
        cat_names = [cats[c]['name'] for c in w['cats']]
        cat_name = cat_names[0] if cat_names else ''
        author = authors.get(w['author'])
        crumbs = [home] + ([(cat_name, '/c/%s/' % w['cats'][0])] if cat_name else []) + [(title, '/w/%s/' % w['id'])]
        cat_html = ' · '.join('<a href="/c/%s/">%s</a>' % (esc(c), esc(cats[c]['name'])) for c in w['cats'])
        author_html = ('<a href="/a/%s/">%s</a>' % (esc(w['author']), esc(author['name']))) if author else ''
        meta_line = ' · '.join(x for x in (cat_html, author_html) if x)
        tags_html = ('<p class="lead">برچسب‌ها: %s</p>' % esc('، '.join(w['tags']))) if w['tags'] else ''
        primary = w['cats'][0] if w['cats'] else None
        related = [x for x in by_cat.get(primary, []) if x['id'] != w['id']][:12] if primary else []
        related_html = ('<h2>والپیپرهای مشابه</h2>' + grid([card(x, cats) for x in related])) if related else ''
        body = (
            '<section class="hero"><figure><img src="%(main)s" alt="%(alt)s" width="360" height="780" '
            'fetchpriority="high" decoding="async"></figure>'
            '<div><h1>%(title)s</h1><p class="lead">%(meta)s</p>'
            '<p><a class="cta" href="/#w-%(id)s">تنظیم در اپلیکیشن</a>'
            '<a class="cta alt" href="%(main)s" download>دانلود تصویر</a></p>%(tags)s</div></section>%(related)s'
        ) % {'main': esc(w['main']), 'alt': esc(title + ((' - والپیپر ' + cat_name) if cat_name else '')),
             'title': esc(title), 'meta': meta_line, 'id': esc(w['id']), 'tags': tags_html, 'related': related_html}
        desc = '%s؛ دانلود رایگان والپیپر موبایل با کیفیت بالا%s در Wallzz.' % (
            seo_title, (' در دسته ' + cat_name) if cat_name else '')
        ld = {'@context': 'https://schema.org', '@type': 'ImageObject', 'name': title, 'contentUrl': w['main'],
              'thumbnailUrl': w['thumb'], 'url': base + '/w/%s/' % w['id'], 'inLanguage': 'fa',
              'keywords': w['tags'] + cat_names}
        if author:
            ld['author'] = {'@type': 'Organization', 'name': author['name']}
        ld['publisher'] = {'@type': 'Organization', 'name': SITE_NAME, 'url': base + '/'}   # SEO step 5
        emit('/w/%s/' % w['id'], '%s | والپیپر %s | %s' % (seo_title, cat_name or 'موبایل', SITE_NAME), desc, body,
             crumbs, day(w['added']), image=w['main'], ld=ld,
             images=[{'loc': w['main'], 'title': title}])

    # 2) category listings, paginated
    for slug, c in cats.items():
        members = by_cat.get(slug, [])
        if not members:
            continue  # thin pages are not published
        total = (len(members) + PAGE_SIZE - 1) // PAGE_SIZE
        for n in range(1, total + 1):
            chunk = members[(n - 1) * PAGE_SIZE:n * PAGE_SIZE]
            path = '/c/%s/' % slug if n == 1 else '/c/%s/page/%d/' % (slug, n)
            h1 = 'والپیپر %s' % c['name']
            body = ('<h1>%s</h1><p class="lead">%d والپیپر %s برای موبایل؛ دانلود رایگان با کیفیت بالا.</p>%s%s'
                    % (esc(h1), len(members), esc(c['name']), grid([card(w, cats) for w in chunk]),
                       pager('/c/%s/' % slug, n, total)))
            emit(path, '%s | Wallzz' % (h1 if n == 1 else '%s - صفحه %d' % (h1, n)),
                 ('%d والپیپر %s برای موبایل در Wallzz.' % (len(members), c['name'])) + ('' if n == 1 else ' - صفحه %d' % n),
                 body, [home, (c['name'], '/c/%s/' % slug)] if n == 1 else [home, (c['name'], '/c/%s/' % slug), ('صفحه %d' % n, path)],
                 day(chunk[0]['added']), image=chunk[0]['main'],
                 ld=item_list_ld(base + path, h1, chunk, base), images=[{'loc': w['main'], 'title': w['title']} for w in chunk])

    # 3) author pages
    for slug, members in by_author.items():
        a = authors[slug]
        total = (len(members) + PAGE_SIZE - 1) // PAGE_SIZE
        for n in range(1, total + 1):
            chunk = members[(n - 1) * PAGE_SIZE:n * PAGE_SIZE]
            path = '/a/%s/' % slug if n == 1 else '/a/%s/page/%d/' % (slug, n)
            body = ('<h1>%s</h1><p class="lead">%d والپیپر از %s</p>%s%s'
                    % (esc(a['name']), len(members), esc(a['name']), grid([card(w, cats) for w in chunk]),
                       pager('/a/%s/' % slug, n, total)))
            emit(path, '%s | والپیپرهای Wallzz' % (a['name'] if n == 1 else '%s - صفحه %d' % (a['name'], n)),
                 ('%d والپیپر از %s در Wallzz.' % (len(members), a['name'])) + ('' if n == 1 else ' - صفحه %d' % n), body,
                 [home, (a['name'], '/a/%s/' % slug)] if n == 1 else [home, (a['name'], '/a/%s/' % slug), ('صفحه %d' % n, path)],
                 day(chunk[0]['added']), image=chunk[0]['main'],
                 ld=item_list_ld(base + path, a['name'], chunk, base),
                 images=[{'loc': w['main'], 'title': w['title']} for w in chunk])

    # 4) collection pages
    for i, col in enumerate(cat.get('collections', [])):
        slug = col.get('slug') or 'col-%d' % (i + 1)
        if col.get('wallIds'):
            members = [byid[x] for x in col['wallIds'] if x in byid]
        else:
            want = set(col.get('categories') or [])
            members = [w for w in walls if want & set(w['cats'])]
        members = members[:COLLECTION_MAX]
        if not members:
            continue
        title = '%s %s' % (col.get('emoji') or '', col.get('title') or '')
        title = title.strip()
        path = '/collection/%s/' % slug
        body = '<h1>%s</h1><p class="lead">%d والپیپر در این مجموعه</p>%s' % (
            esc(title), len(members), grid([card(w, cats) for w in members]))
        emit(path, '%s | مجموعه والپیپر | %s' % (title, SITE_NAME),
             'مجموعه %s: %d والپیپر موبایل در Wallzz.' % (title, len(members)), body,
             [home, (title, path)], day(members[0]['added']), image=members[0]['main'],
             ld=item_list_ld(base + path, title, members, base),
             images=[{'loc': w['main'], 'title': w['title']} for w in members])

    # 5) search index: small, loaded only when the user opens search (see architecture notes)
    idx = [[w['id'], w['title'], cats[w['cats'][0]]['name'] if w['cats'] else '',
            authors[w['author']]['name'] if w['author'] in authors else ''] for w in walls]
    write(out, 'search/index.json', json.dumps(idx, ensure_ascii=False, separators=(',', ':')))

    # 6) sitemap (with image entries). Over the protocol limit it must be split: warn loudly.
    if len(entries) > SITEMAP_MAX_URLS:
        print('WARNING: %d URLs exceed the %d-URL sitemap limit; split into a sitemap index.'
              % (len(entries), SITEMAP_MAX_URLS))
    rows = []
    for e in entries:
        imgs = ''.join('<image:image><image:loc>%s</image:loc><image:title>%s</image:title></image:image>'
                       % (esc(i['loc']), esc(i['title'])) for i in e['images'][:1000])
        rows.append('<url><loc>%s</loc><lastmod>%s</lastmod>%s</url>' % (esc(base + e['loc']), e['lastmod'], imgs))
    write(out, 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n'
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + '\n'.join(rows) + '\n</urlset>\n')
    return len(entries), len(walls)



# ---------- redirects (SEO step 7) ----------
# tools/redirects.json: [{"from": "/w/old-id/", "to": "/w/new-id/"}, ...]
# GitHub Pages cannot send real 301 responses, so each old address gets a small page with a canonical link
# and a meta refresh to the new address (search engines follow it and move the ranking). Deleted content
# has no target: it keeps answering 404 (404.html, noindex).
REDIRECTS_FILE = os.path.join(ROOT, 'tools', 'redirects.json')


def load_redirects(out):
    """Read and check the redirect list. Any problem stops the build: a broken redirect is worse than none."""
    if not os.path.exists(REDIRECTS_FILE):
        return []
    with open(REDIRECTS_FILE, encoding='utf-8') as f:
        items = json.load(f)
    if not isinstance(items, list):
        raise SystemExit('redirects.json must be a list')
    seen, pairs = set(), []
    for it in items:
        src, dst = str(it.get('from', '')), str(it.get('to', ''))
        for name, p in (('from', src), ('to', dst)):
            if not p.startswith('/') or '?' in p or '#' in p or '..' in p or ' ' in p:
                raise SystemExit('redirects.json: %s must be a root path without query or hash: %r' % (name, p))
        if src == dst:
            raise SystemExit('redirects.json: %r redirects to itself' % src)
        if not src.endswith('/') or not dst.endswith('/'):
            raise SystemExit('redirects.json: use the trailing slash form, e.g. /w/id/ (got %r -> %r)' % (src, dst))
        if src in seen:
            raise SystemExit('redirects.json: %r is listed twice' % src)
        seen.add(src); pairs.append((src, dst))
    targets = {d for _, d in pairs}
    for src, dst in pairs:
        if dst in seen:
            raise SystemExit('redirects.json: chain %r -> %r -> ... (point straight to the final address)' % (src, dst))
        if not os.path.exists(os.path.join(out, dst.lstrip('/'), 'index.html')) and \
           not os.path.exists(os.path.join(out, dst.lstrip('/'))):
            raise SystemExit('redirects.json: target %r does not exist in the built site' % dst)
        if os.path.exists(os.path.join(out, src.lstrip('/'), 'index.html')):
            raise SystemExit('redirects.json: %r is already a real page; remove the redirect' % src)
    return pairs


def write_redirects(out, pairs, base):
    for src, dst in pairs:
        to_rel = PREFIX + dst
        page_html = (
            '<!DOCTYPE html>\n<html lang="fa" dir="rtl">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="robots" content="noindex">\n'
            '<meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests">\n'
            '<title>Wallzz</title>\n'
            '<link rel="canonical" href="%(canon)s">\n'
            '<meta http-equiv="refresh" content="0; url=%(to)s">\n'
            '</head>\n<body><p><a href="%(to)s">ادامه به صفحه‌ی جدید</a></p></body>\n</html>\n'
        ) % {'canon': esc(base + dst), 'to': esc(to_rel)}
        write(out, src.lstrip('/') + 'index.html', page_html)
    if pairs:
        print('redirects written: %d' % len(pairs))


def report_duplicates(out):
    """SEO step 8: list pages that share a <title> or a canonical URL. Printed as warnings after every build."""
    titles, canon = {}, {}
    for dp, _, files in os.walk(out):
        for f in files:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            text = open(p, encoding='utf-8', errors='replace').read()
            rel = os.path.relpath(p, out)
            t = re.search(r'<title>([^<]*)</title>', text)
            c = re.search(r'<link rel="canonical" href="([^"]+)"', text)
            if t:
                titles.setdefault(t.group(1), []).append(rel)
            if c:
                canon.setdefault(c.group(1), []).append(rel)
    for kind, group in (('title', titles), ('canonical', canon)):
        for key, files in sorted(group.items()):
            if len(files) > 1:
                print('WARNING duplicate %s %r on %d pages: %s' % (kind, key[:70], len(files), ', '.join(sorted(files)[:4])))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--out', default=ROOT, help='output folder (default: project root)')
    ap.add_argument('--base', default='https://wallzz.ir', help='public address, e.g. https://wallzz.ir or https://walllz.github.io/app')
    ap.add_argument('--cname', default='', help='write a CNAME file for a GitHub Pages custom domain, e.g. wallzz.ir')
    ap.add_argument('--from-supabase', action='store_true', help='read the public catalog_json() RPC')
    a = ap.parse_args()

    out = os.path.abspath(a.out)
    os.makedirs(out, exist_ok=True)
    cat = load_catalog(a.from_supabase)
    for d in GENERATED_DIRS:  # remove stale generated pages, never anything else
        shutil.rmtree(os.path.join(out, d), ignore_errors=True)
    urls, walls = build(cat, out, a.base.rstrip('/'))
    pairs = load_redirects(out)
    write_redirects(out, pairs, a.base.rstrip('/'))
    report_duplicates(out)
    if a.cname:
        write(out, 'CNAME', a.cname.strip() + '\n')
    print('built %d URLs for %d wallpapers into %s' % (urls, walls, out))


if __name__ == '__main__':
    main()
