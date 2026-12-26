#!/usr/bin/env python3
"""Wallzz static pages builder (Python 3, standard library only).

Writes plain HTML (no JavaScript except one line that sends an installed app straight into the matching screen)
for every category, author, collection and
wallpaper, plus sitemap.xml and search/index.json. The SPA (index.html) remains
the app; every static page links into it with /#w-<id>.

Input:
  default          data/catalog.json (static mode)
  --from-supabase  public catalog_json() RPC; URL and publishable key come from WALLZZ_SUPABASE_URL / WALLZZ_SUPABASE_PUBLISHABLE_KEY (cloud-config.js is a local fallback)
  --from-content   content.js exported by the admin (window.WALLS_CONTENT); the app's own mapping is ported in admin_to_catalog()

Usage:
  python3 tools/build-pages.py                        # writes into the project root
  python3 tools/build-pages.py --out dist             # writes into dist/ (CI deploy)
  python3 tools/build-pages.py --from-supabase --out dist
  python3 tools/build-pages.py --from-content --out dist --patch-index

Safety: a build with zero wallpapers stops with exit code 1 before anything is deleted (use --allow-empty to override).
Over --sitemap-max URLs the sitemap is split: sitemap.xml becomes a sitemap index that points to sitemap-1.xml, sitemap-2.xml, ...
"""

import argparse
import hashlib
import html
import json
import os
import re
import shutil
import unicodedata
import urllib.request
from datetime import datetime, timezone
from urllib.parse import urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE_SIZE = 48            # cards per listing page: keeps HTML small on weak devices
COLLECTION_MAX = 96       # a collection page lists at most this many wallpapers
OFFLINE_MAX_WALLPAPERS = 60  # cap the first-install offline catalog for small devices
OFFLINE_MAX_BYTES = 512 * 1024  # do not let the Service Worker precache a large metadata payload
SITEMAP_MAX_URLS = 50000  # protocol limit per sitemap file
SITEMAP_CHUNK = 45000     # where a sitemap is split: leaves room under the protocol limit (50,000 URLs, 50 MB)
GENERATED_DIRS = ('blog', 'c', 'w', 'a', 'collection', 'color', 'search', 'static', '24h', 'live', 'duo', 'categories')  # only these are wiped and regenerated
SITE_NAME = 'Wallzz'
# v1.9.84: a page opened over plain http goes to https (never on localhost / .local), same line as in index.html
HTTPS_JS = ("(function(l){if(l.protocol==='http:'&&!/^(localhost|127(\\.\\d+){3}|\\[::1\\]|[^.]+\\.local)$/.test(l.hostname))"
            "l.replace('https://'+l.hostname+l.pathname+l.search+l.hash)})(location)")
PREFIX = ''  # path part of --base, e.g. '/app' for https://walllz.github.io/app; '' for a root domain

# One source for the look of every static page: design-system/
CSS = ''.join(open(os.path.join(ROOT, 'design-system', f), encoding='utf-8').read() for f in ('tokens.css', 'pages.css'))
TYPE_PAGES = (  # wallpaper type, folder, Persian name
    ('img', 'static', 'ثابت'), ('24h', '24h', '۲۴ ساعته'), ('video', 'live', 'ویدیویی'), ('dual', 'duo', 'دوتایی'))
TYPE_NAV = []  # (name, path) of the type pages that exist in this build

# ---------- input ----------

def admin_to_catalog(c):
    """Port of adminToCatalog() in app.js: the admin's content.js shape -> the catalog shape used here."""
    def hue(s):
        h = 0
        for ch in str(s):
            h = (h * 31 + ord(ch)) & 0xFFFFFFFF
        return h % 360
    cats = [{'slug': x.get('slug'), 'name': x.get('name'), 'cover': x.get('cover') or ''} for x in c.get('categories') or []]
    authors = [{'slug': a.get('id'), 'name': a.get('name'), 'verified': bool(a.get('verified'))} for a in c.get('authors') or []]
    walls = []
    for w in c.get('walls') or []:
        f = w.get('files') or {}
        pop = max(0, int(w.get('pop') or 0))
        m = {}
        t = w.get('type')
        if t == 'video':
            m['video'], m['poster'] = f.get('video'), f.get('cover')
        elif t == '24h':
            m['day'], m['night'] = f.get('day'), f.get('night')
        elif t == 'dual':
            m['lock'], m['home'] = f.get('lock'), f.get('home')
        else:
            m['main'] = f.get('cover')
        if w.get('thumb'):
            m['thumb'] = w['thumb']
        added = None
        try:  # the admin puts the creation time (base 36, milliseconds) in the id
            ms = int(str(w.get('id', ''))[1:9], 36)
            if 1.6e12 < ms < 4.1e12:
                added = datetime.fromtimestamp(ms / 1000, timezone.utc).isoformat()
        except ValueError:
            pass
        walls.append({'id': w.get('id'), 'title': w.get('title') or '', 'type': t, 'tags': w.get('tags') or [], 'page': w.get('page') or {}, 'category': w.get('cat'),
                      'categories': w.get('cats'), 'author': w.get('author'), 'added': added,
                      'likes': {'week': pop, 'month': pop, 'all': pop}, 'media': {k: v for k, v in m.items() if v}})
    ids = {w['id'] for w in walls}
    collections = [{'slug': x.get('id'), 'title': x.get('name'), 'emoji': x.get('emoji') or '', 'author': x.get('author'),
                    'wallIds': [i for i in (x.get('walls') or []) if i in ids]} for x in c.get('collections') or []]
    return {'categories': cats, 'authors': authors, 'collections': collections, 'wallpapers': walls, 'ads': c.get('ads') or {}}


def load_content(path):
    with open(path, encoding='utf-8') as f:
        text = f.read()
    start = text.index('{')
    end = text.rindex('}') + 1
    return admin_to_catalog(json.loads(text[start:end]))


def load_catalog(from_supabase, from_content=None):
    if from_content:
        return load_content(from_content)
    if from_supabase:
        # CI passes the same values used to generate dist/cloud-config.js. This avoids
        # accidentally querying the placeholder/stale credentials committed in the source tree.
        url = (os.environ.get('WALLZZ_SUPABASE_URL') or '').strip()
        key = (os.environ.get('WALLZZ_SUPABASE_PUBLISHABLE_KEY') or '').strip()
        if not url or not key:
            # Local backwards-compatible fallback only; production CI must use environment values.
            config_path = os.path.join(ROOT, 'cloud-config.js')
            if os.path.exists(config_path):
                src = open(config_path, encoding='utf-8').read()
                um = re.search(r"url:\s*['\"]([^'\"]+)['\"]", src)
                km = re.search(r"anonKey:\s*['\"]([^'\"]+)['\"]", src)
                url = url or (um.group(1).strip() if um else '')
                key = key or (km.group(1).strip() if km else '')
        parsed = urlsplit(url)
        if parsed.scheme != 'https' or not parsed.netloc:
            raise SystemExit('ERROR: set WALLZZ_SUPABASE_URL to the production HTTPS Supabase project URL')
        if not key:
            raise SystemExit('ERROR: set WALLZZ_SUPABASE_PUBLISHABLE_KEY for the catalog export')
        headers = {'apikey': key, 'Content-Type': 'application/json'}
        if key.startswith('eyJ'):  # legacy JWT keys also go in Authorization; sb_publishable_ keys do not
            headers['Authorization'] = 'Bearer ' + key
        req = urllib.request.Request(url.rstrip('/') + '/rest/v1/rpc/catalog_json', data=b'{}', method='POST', headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                cat = json.load(r)
        except Exception as exc:
            raise SystemExit('ERROR: could not read public Supabase catalog_json(): %s' % exc)
        add_page_settings(cat, url, headers)
        cat['_blog'] = load_blog(url, headers)
        return cat
    with open(os.path.join(ROOT, 'data', 'catalog.json'), encoding='utf-8') as f:
        return json.load(f)


def load_blog(url, headers):
    """Fetch only published articles, in stable pages. Fail before removing generated output."""
    posts = []
    offset = 0
    while True:
        path = '/rest/v1/blog_posts?select=slug,title,body,seo_title,seo_description,status,published_at,updated_at,related_wall_ids&status=eq.published&order=slug.asc&limit=500&offset=%d' % offset
        req = urllib.request.Request(url.rstrip('/') + path, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                rows = json.load(r)
        except Exception as exc:
            raise SystemExit('ERROR: could not read published blog posts (apply migrations 036 and 037): %s' % exc)
        if not isinstance(rows, list):
            raise SystemExit('ERROR: unexpected blog response')
        if not rows:
            return posts
        posts.extend(rows)
        offset += len(rows)


def blog_url(u):
    u = str(u or '').strip()
    return u if re.fullmatch(r'(https?://|/(?!/))[^\s<>"]+', u) else ''


def blog_inline(text):
    keep = []

    def hold(h):
        keep.append(h)
        return '\x01%d\x01' % (len(keep) - 1)

    def link(m):
        url = blog_url(m[2].replace('&amp;', '&'))
        if not url:
            return m[0]
        ext = '' if url[0] == '/' else ' target="_blank" rel="%s"' % ('sponsored nofollow noopener' if m[3] else 'noopener')
        return hold('<a href="%s"%s>' % (esc(url), ext)) + m[1] + hold('</a>')

    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)(\{ad\})?', link, esc(str(text).replace('\x01', '')))
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\*(.+?)\*', r'<em>\1</em>', t)
    return re.sub('\x01(\\d+)\x01', lambda m: keep[int(m[1])], t)


def blog_video(u):
    u = blog_url(u)
    if not u:
        return ''
    y = re.search(r'(?:youtube\.com/(?:watch\?v=|shorts/|embed/)|youtu\.be/)([\w-]{11})', u)
    a = re.search(r'aparat\.com/v/([\w-]+)', u)
    if not (y or a):
        return '<video class="bm" controls preload="metadata" playsinline src="%s"></video>' % esc(u)
    src = 'https://www.youtube-nocookie.com/embed/' + y[1] if y else 'https://www.aparat.com/video/video/embed/videohash/%s/vt/frame' % a[1]
    return '<iframe class="bm bframe" loading="lazy" allowfullscreen src="%s"></iframe>' % esc(src)


def blog_img(u, alt='', size=''):
    if not blog_url(u):
        return ''
    cap = '<figcaption>%s</figcaption>' % esc(alt) if alt else ''
    return '<figure class="bfig %s"><img loading="lazy" src="%s" alt="%s">%s</figure>' % (size, esc(u), esc(alt), cap)


def blog_directive(name, arg, wall):
    a = [x.strip() for x in arg.split('|')]
    if name == 'video':
        return blog_video(arg)
    if name == 'button':
        url = a[1] if len(a) > 1 else ''
        return '<p class="bc"><a class="bbtn" href="%s">%s</a></p>' % (esc(url), esc(a[0])) if blog_url(url) else ''
    if name == 'box':
        return '<div class="bbox %s">%s</div>' % (a[0] if a[0] in ('tip', 'warn') else 'info', blog_inline('|'.join(a[1:])))
    if name == 'gallery':
        return '<div class="bgal">%s</div>' % ''.join(blog_img(u.strip()) for u in arg.split(','))
    if name == 'wall':
        w = wall(a[0]) if wall and re.fullmatch(r'[\w-]+', a[0]) else None
        if not w:
            return ''
        pic = '<img loading="lazy" src="%s" alt="">' % esc(w['thumb']) if w.get('thumb') else ''
        return '<a class="bwall" href="/w/%s/">%s<b>%s</b><span>دیدن و دانلود</span></a>' % (a[0], pic, esc(w.get('title') or a[0]))
    t, d, b, url, pic = (a + [''] * 5)[:5]
    if not blog_url(url):
        return ''
    pic = '<img loading="lazy" src="%s" alt="">' % esc(pic) if blog_url(pic) else ''
    return ('<a class="bpromo" rel="sponsored nofollow noopener" target="_blank" href="%s"><small>تبلیغ</small>%s<b>%s</b><span>%s</span><i>%s</i></a>'
            % (esc(url), pic, esc(t), esc(d), esc(b or 'مشاهده')))


def blog_body(text, wall=None, ad=''):
    """Render the editor's plain-text markup safely (same rules as editorial-editor.js)."""
    out, rows, tag, ads = [], [], [''], 0

    def close():
        if tag[0]:
            out.append('</%s>' % tag[0])
            tag[0] = ''
        if rows:
            out.append('<div class="btw"><table>%s</table></div>' % ''.join(
                '<tr>%s</tr>' % ''.join('<%s>%s</%s>' % ('td' if i else 'th', blog_inline(c), 'td' if i else 'th') for c in r)
                for i, r in enumerate(rows)))
            del rows[:]

    for line in str(text or '').split('\n'):
        line = line.strip()
        table = re.fullmatch(r'\|(.+)\|', line)
        item = re.match(r'(- |\d+\. )(.+)', line)
        if table:
            if tag[0]:
                close()
            if not re.fullmatch(r'[\s|:-]+', table[1]):
                rows.append([c.strip() for c in table[1].split('|')])
            continue
        if item:
            want = 'ul' if item[1] == '- ' else 'ol'
            if tag[0] != want:
                close()
                out.append('<%s>' % want)
                tag[0] = want
            out.append('<li>%s</li>' % blog_inline(item[2]))
            continue
        if not line:
            if rows:
                close()
            continue
        close()
        head = re.match(r'(#{2,3}) (.+)', line)
        pic = re.fullmatch(r'!\[([^\]|]*)(?:\|(small|wide))?\]\(([^)\s]+)\)', line)
        cmd = re.fullmatch(r'@(video|button|box|wall|gallery|promo)\((.*)\)', line)
        if head:
            out.append('<h%d>%s</h%d>' % (len(head[1]), blog_inline(head[2]), len(head[1])))
        elif line == '---':
            out.append('<hr>')
        elif line.startswith('> '):
            out.append('<blockquote>%s</blockquote>' % blog_inline(line[2:]))
        elif line.startswith('^^ '):
            out.append('<p class="bc">%s</p>' % blog_inline(line[3:]))
        elif pic:
            out.append(blog_img(pic[3], pic[1], pic[2] or ''))
        elif line == '@ad':
            if not ads:
                out.append(ad)
            ads += 1
        elif cmd:
            out.append(blog_directive(cmd[1], cmd[2], wall))
        else:
            out.append('<p>%s</p>' % blog_inline(line))
    close()
    return ''.join(out)


def blog_plain(text):
    lines = [x.strip() for x in str(text or '').split('\n')]
    t = ' '.join(x for x in lines if x and not re.match(r'@|!\[|\||---|#', x))
    t = re.sub(r'\[([^\]]*)\]\([^)]*\)(\{ad\})?', r'\1', t)
    return ' '.join(re.sub(r'\*|(^| )(> |\^\^ )', r'\1', t).split())


BLOG_STOP = set('برای روی در از به با و یا یک این آن که را تا است والپیپر والپیپرهای موبایل گوشی راهنمای انتخاب نکات معرفی پیشنهادها متن دسته wallzz the and for with'.split())


def editorial_tokens(text):
    text = unicodedata.normalize('NFKC', str(text or '')).lower().translate(str.maketrans({'ي':'ی','ى':'ی','ك':'ک','\u200c':' ','\u200d':' '}))
    text = re.sub(r'[\u064b-\u065f\u0670]', '', text)
    return {t for t in re.findall(r'[^\W_]+', text, re.UNICODE) if len(t) >= 3 and t not in BLOG_STOP}


def build_blog(posts, base, emit, home, walls, cats):
    # Only published posts and real catalog IDs may become public links.
    valid = [p for p in posts if isinstance(p, dict) and p.get('status') == 'published'
             and re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', str(p.get('slug') or ''))
             and len(p['slug']) <= 100 and str(p.get('title') or '').strip()]
    valid.sort(key=lambda p: str(p.get('published_at') or ''), reverse=True)
    by_id, word_index = {}, {}
    for w in walls:
        if not re.fullmatch(r'[A-Za-z0-9_-]+', str(w['id'])):
            continue
        by_id[w['id']] = w
        words = editorial_tokens(' '.join([w['title']] + list(w['tags']) +
                                [cats[c]['name'] for c in w['cats'] if c in cats]))
        for word in words:
            word_index.setdefault(word, set()).add(w['id'])
    reciprocal = {}
    post_words = {p['slug']: editorial_tokens(p['title']) for p in valid}
    post_index, post_by_slug = {}, {p['slug']:p for p in valid}
    for slug, words in post_words.items():
        for word in words:
            post_index.setdefault(word, set()).add(slug)
    links = []
    topics, topic_of = {}, {}
    for p in valid:  # same rule as topic() in editorial-seo.js
        t = post_words[p['slug']]
        b = editorial_tokens(str(p.get('body') or '')[:600])
        best, top = None, 2
        for key, c in cats.items():
            score = sum(5 if w in t else 1 if w in b else 0 for w in editorial_tokens(c['name']))
            score += 2 * sum(1 for i in (p.get('related_wall_ids') or []) if i in by_id and key in by_id[i]['cats'])
            if score > top and re.fullmatch(r'[a-z0-9-]+', str(key)):
                best, top = key, score
        if best:
            topic_of[p['slug']] = best
            topics.setdefault(best, []).append(p)
    for p in valid:
        path = '/blog/%s/' % p['slug']
        title = p['title']
        desc = p.get('seo_description') or blog_plain(p.get('body'))[:155]
        head = p.get('seo_title') or title
        ld = {'@context':'https://schema.org', '@type':'BlogPosting', 'headline':title,
              'description':desc, 'mainEntityOfPage':base + path, 'inLanguage':'fa',
              'datePublished':p.get('published_at'), 'dateModified':p.get('updated_at'),
              'author':{'@type':'Organization','name':SITE_NAME,'url':base + '/'},
              'publisher':{'@type':'Organization','name':SITE_NAME,'url':base + '/'},
              'image':base + '/icons/og-card.png'}
        chosen = list(dict.fromkeys(i for i in (p.get('related_wall_ids') or []) if i in by_id))[:12]
        if not p.get('related_wall_ids'):
            title_words = post_words[p['slug']]
            body_words = editorial_tokens(str(p.get('body') or '')[:600]) - title_words
            scores = {}
            for word in title_words | body_words:
                for wid in word_index.get(word, ()):
                    scores[wid] = scores.get(wid, 0) + (3 if word in title_words else 1)
            chosen = [wid for wid, score in sorted(scores.items(), key=lambda x: (-x[1], x[0])) if score >= 3][:6]
        related = ''
        if chosen:
            related = '<h2>والپیپرهای مرتبط</h2><ul>' + ''.join(
                '<li><a href="/w/%s/">%s</a></li>' % (esc(i), esc(by_id[i]['title'] or i)) for i in chosen) + '</ul>'
            for i in chosen:
                reciprocal.setdefault(i, []).append((title, path))
        similarities = {}
        for word in post_words[p['slug']]:
            for slug in post_index.get(word, ()):
                if slug != p['slug']:
                    similarities[slug] = similarities.get(slug, 0) + 1
        topic = topic_of.get(p['slug'])
        for q in topics.get(topic, []):
            if q['slug'] != p['slug']:
                similarities[q['slug']] = similarities.get(q['slug'], 0) + 2
        articles = [post_by_slug[slug] for slug in sorted(similarities, key=lambda x: (-similarities[x], x))[:3]]
        if articles:
            related += '<h2>نوشته‌های مرتبط</h2><ul>' + ''.join(
                '<li><a href="/blog/%s/">%s</a></li>' % (esc(q['slug']), esc(q['title'])) for q in articles) + '</ul>'
        if topic_of.get(p['slug']):
            related += '<p>موضوع: <a href="/blog/topic/%s/">%s</a></p>' % (esc(topic_of[p['slug']]), esc(cats[topic_of[p['slug']]]['name']))
        body = '<article><h1>%s</h1>%s</article>%s<p><a href="/blog/">همه نوشته‌ها</a></p>' % (esc(title), blog_body(p.get('body'), by_id.get, ad_host('blog')), related)
        emit(path, head, desc, body, [home, ('وبلاگ','/blog/'), (title,path)],
             day(p.get('updated_at') or p.get('published_at')), ld=ld, opt={'article':True})
        links.append('<li><a href="%s">%s</a></li>' % (esc(path),esc(title)))
    hubs = ''
    for key, items in sorted(topics.items()):
        path, name = '/blog/topic/%s/' % key, cats[key]['name']
        hubs += '<li><a href="%s">%s</a></li>' % (path, esc(name))
        body = '<h1>نوشته‌های %s</h1><ul>%s</ul><p><a href="/c/%s/">والپیپرهای %s</a></p>' % (esc(name), ''.join(
            '<li><a href="/blog/%s/">%s</a></li>' % (esc(q['slug']), esc(q['title'])) for q in items), esc(key), esc(name))
        emit(path, 'نوشته‌های %s' % name, 'راهنماها و مقاله‌های Wallzz درباره والپیپر %s.' % name, body,
             [home, ('وبلاگ', '/blog/'), (name, path)], day(max(str(q.get('updated_at') or '') for q in items)),
             opt={'noindex': len(items) < 2})  # a hub with one article is thin
    total = max(1, (len(links) + PAGE_SIZE - 1) // PAGE_SIZE)
    for n in range(1, total + 1):
        path = '/blog/' if n == 1 else '/blog/page/%d/' % n
        chunk = links[(n-1)*PAGE_SIZE:n*PAGE_SIZE]
        body = '<h1>وبلاگ Wallzz</h1>%s<ul>%s</ul>%s' % ('<nav aria-label="موضوع‌ها"><ul>%s</ul></nav>' % hubs if hubs else '', ''.join(chunk), pager('/blog/', n, total))
        emit(path, 'وبلاگ Wallzz' + (' - صفحه %d' % n if n > 1 else ''),
             'راهنماها و نوشته‌های Wallzz درباره والپیپر و شخصی‌سازی موبایل.',
             body, [home, ('وبلاگ',path)], day(max((str(p.get('updated_at') or '') for p in valid), default='')),
             opt={'noindex':not bool(valid)})
    return reciprocal


def add_page_settings(cat, url, headers):
    """Per-wallpaper page settings (migration 035). Without them the pages are built with the automatic values."""
    req = urllib.request.Request(url.rstrip('/') + '/rest/v1/rpc/wallpaper_page_settings', data=b'{}', method='POST', headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            settings = json.load(r)
        for w in cat.get('wallpapers') or []:
            p = settings.get(str(w.get('slug') or w.get('id')))
            if p:
                w['page'] = p
    except Exception as exc:
        print('WARNING: page settings not loaded (run migration 035): %s' % exc)


def export_offline_catalog(out, catalog):
    """Write the public catalogue fetched for this deploy into the offline-first PWA payload."""
    if not isinstance(catalog, dict) or not isinstance(catalog.get('wallpapers'), list):
        raise SystemExit('ERROR: catalog_json() returned an unexpected catalog shape')
    target = os.path.join(out, 'data', 'catalog.json')
    os.makedirs(os.path.dirname(target), exist_ok=True)
    # Keep this a bounded starter pack, not a second copy of the complete catalogue:
    # build_pages() below still receives the full catalog for SEO pages and sitemap.
    # catalog_json() is already ordered newest-first; retain that order for the offline starter.
    walls = list(catalog.get('wallpapers') or [])[:OFFLINE_MAX_WALLPAPERS]
    ids = {str(w.get('id')) for w in walls if isinstance(w, dict) and w.get('id') is not None}
    used_authors = {str(w.get('author')) for w in walls if isinstance(w, dict) and w.get('author')}
    public_catalog = {k: v for k, v in catalog.items() if not str(k).startswith('_')}
    public_catalog['wallpapers'] = walls
    public_catalog['authors'] = [a for a in (catalog.get('authors') or []) if str(a.get('slug') or a.get('id') or '') in used_authors]
    public_catalog['collections'] = []
    for collection in catalog.get('collections') or []:
        item = dict(collection)
        refs = item.get('wallIds') or item.get('walls') or []
        refs = [str(x) for x in refs if str(x) in ids]
        if refs:
            if 'wallIds' in item: item['wallIds'] = refs
            else: item['walls'] = refs
            public_catalog['collections'].append(item)
    # Notifications are fetched from notifications_json() separately, so do not bake stale notices into the starter pack.
    public_catalog['notifications'] = []
    payload = json.dumps(public_catalog, ensure_ascii=False, separators=(',', ':')) + '\n'
    encoded = payload.encode('utf-8')
    if len(encoded) > OFFLINE_MAX_BYTES:
        raise SystemExit('ERROR: offline catalog seed exceeds %d bytes (%d); reduce metadata or the offline wallpaper cap' % (OFFLINE_MAX_BYTES, len(encoded)))
    with open(target, 'wb') as f:
        f.write(encoded)
    print('offline catalog written: %s (%d wallpapers, %d bytes)' % (target, len(walls), len(encoded)))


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
            'page': w.get('page') if isinstance(w.get('page'), dict) else {},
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


def newest(ws):
    """lastmod of a listing = the newest wallpaper it shows (the list order is not a date order)."""
    vals = [str(w.get('added') or '') for w in ws]
    return max(vals) if vals and max(vals) else None


def jsonld(obj):
    # SEO step 5: JSON inside <script> must not contain <, > or & in raw form, otherwise a title such as
    # '</script>' or '<!--' can end or confuse the script element. \u003c etc. parse back to the same text.
    return json.dumps(obj, ensure_ascii=False).replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')


def write(out, rel, text):
    p = os.path.join(out, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(text)


def page(base, path, title, desc, body, crumbs, image=None, ld=None, opt=None):
    opt = opt or {}   # per-wallpaper settings from the admin
    url = base + path  # base already includes the prefix, so absolute URLs are always correct
    # v1.9.83: inside the installed app (standalone window) a link to a static page goes straight to the same screen of the app
    mh = re.match(r'^/(w|c|a|collection|color)/([^/]+)/', path)
    hop = ''
    if mh:
        target = PREFIX + '/#' + {'w': 'w-', 'c': 'c-', 'a': 'a-', 'collection': 'cs-', 'color': 'cc-'}[mh.group(1)] + re.sub(r'^mood-', 'mood:', mh.group(2))
        hop = ('<script>(function(){try{if(matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: minimal-ui)").matches'
               '||navigator.standalone)location.replace(%s)}catch(e){}})()</script>\n') % json.dumps(target).replace('<', '\\u003c')
    # v1.9.228: a shared link always previews the site card (introduces Wallzz), never the wallpaper itself; `image` is kept for callers but not used
    img = base + '/icons/og-card.png'   # SEO step 3: 1200x630 share card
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
        '<meta property="og:type" content="%(ogtype)s">\n'
        '<meta property="og:site_name" content="%(site)s">\n'
        '<meta property="og:locale" content="fa_IR">\n'
        '<meta property="og:title" content="%(title)s">\n'
        '<meta property="og:description" content="%(desc)s">\n'
        '<meta property="og:url" content="%(url)s">\n'
        '<meta property="og:image" content="%(img)s">\n'
        '<meta property="og:image:width" content="1200">\n'
        '<meta property="og:image:height" content="630">\n'
        '<meta property="og:image:alt" content="%(title)s">\n'
        '<meta name="twitter:card" content="summary_large_image">\n'
        '<meta name="twitter:title" content="%(title)s">\n'
        '<meta name="twitter:description" content="%(desc)s">\n'
        '<meta name="twitter:image" content="%(img)s">\n'
        '<meta name="twitter:image:alt" content="%(title)s">\n'
        '<meta name="robots" content="%(robots)s">\n'
        '%(extra)s'
        '<style>%(css)s</style>\n'
        '<script type="application/ld+json">%(ld)s</script>\n'
        '%(hop)s'
        '</head>\n<body>\n'
        '<header><a class="brand" href="/">%(site)s</a><a class="cta alt" href="/">برنامه</a>%(types)s</header>\n'
        '<main>\n<nav aria-label="مسیر"><ol>%(trail)s</ol></nav>\n%(body)s\n</main>\n'
        '<footer><a href="/blog/">وبلاگ</a> · <a href="/terms.html">قوانین</a> · <a href="/privacy.html">حریم خصوصی</a> · <a href="/">%(site)s</a></footer>\n'
        '%(adjs)s</body>\n</html>\n'
    ) % {'adjs': '' if opt.get('ad') in ('off', 'custom') else ad_script(path),
         'ogtype': 'article' if opt.get('article') else 'website',
         'robots': 'noindex,follow' if opt.get('noindex') else 'index,follow,max-image-preview:large', 'extra': meta_tags(opt), 'title': esc(title), 'desc': esc(desc), 'url': esc(url), 'img': esc(img), 'site': SITE_NAME,
         'css': CSS.replace('url(/', 'url(%s/' % PREFIX),
         'types': '<nav class="chips" aria-label="انواع والپیپر">%s</nav>' % ''.join(
             '<a href="%s"%s>%s</a>' % (p, ' aria-current="page"' if path.startswith(p) else '', esc(n))
             for n, p in TYPE_NAV + [('دسته‌ها', '/categories/')]), 'ld': jsonld(graph), 'hop': hop, 'https': HTTPS_JS, 'trail': trail, 'body': body}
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


# ---------- ads on the link pages (v1.9.234) ----------
# /w/<id>/ and /collection/<slug>/ are the pages a shared link opens. They get the banners the admin made for the places
# "Shared wallpaper page" (sw) and "Shared collection page" (sc). The banners go to share-ads.json; share-ads.js (one small
# script, no dependencies) picks one for the visitor's device and shows it.
AD_PLACE = {'w': 'sw', 'collection': 'sc', 'blog': 'blog'}      # page folder -> place id in the admin
AD_FALLBACK = {'sw': 'viewer', 'sc': 'col', 'blog': 'col'}     # no banner for the new place: the banners of the matching app screen are used
AD_ON = {}                                      # place id -> True when this build has a banner for it (set by build())
SHARE_ADS_JS = os.path.join(ROOT, 'share-ads.js')


def meta_tags(opt):
    out = []
    if opt.get('keywords'):
        out.append('<meta name="keywords" content="%s">\n' % esc(', '.join(opt['keywords'])))
    for m in (opt.get('meta') or [])[:10]:
        if not (isinstance(m, list) and len(m) == 2):
            continue
        name, value = str(m[0]), str(m[1])
        if not re.match(r'^[\w:.-]{1,60}$', name) or name.lower() in ('robots', 'viewport', 'description', 'keywords', 'charset'):
            continue
        out.append('<meta %s="%s" content="%s">\n' % ('property' if name.startswith('og:') else 'name', esc(name), esc(value)))
    return ''.join(out)


def banner(p):
    """The wallpaper's own image banner; only https addresses are accepted."""
    if p.get('ad') != 'custom' or not all(re.match(r'^https://\S+$', str(p.get(k) or '')) for k in ('img', 'url')):
        return ''
    return ('<p style="text-align:center"><a href="%s" target="_blank" rel="sponsored noopener">'
            '<img src="%s" alt="%s" loading="lazy" style="max-width:100%%;height:auto"></a></p>'
            % (esc(p['url']), esc(p['img']), esc(p.get('alt') or '')))


def share_ads(cat):
    """The banners for the link pages, or None. Same rules as adminToCatalog() in app.js: on, 20..2000 px, snippet not empty, known device."""
    ads = cat.get('ads') or {}
    if not isinstance(ads, dict):
        return None
    items = []
    for it in ads.get('items') or []:
        if not isinstance(it, dict) or it.get('on') is False or not re.match(r'^[\w-]+$', str(it.get('id') or '')):
            continue
        try:
            w, h = int(round(float(it.get('w')))), int(round(float(it.get('h'))))
        except (TypeError, ValueError):
            continue
        html_ = str(it.get('html') or '').strip()
        place = [x for x in (it.get('place') if isinstance(it.get('place'), list) else []) if isinstance(x, str)]
        if not (20 <= w <= 2000 and 20 <= h <= 2000) or not html_ or not place:
            continue
        dev = it.get('dev') if it.get('dev') in ('phone', 'tablet', 'desktop') else 'all'
        items.append({'id': str(it['id']), 'w': w, 'h': h, 'dev': dev, 'place': place, 'html': html_})
    vw = str(ads.get('vw') or ads.get('b') or '').strip()   # the default banner under the enlarged wallpaper (320x100)
    out = {}
    for pl, fb in AD_FALLBACK.items():
        L = [i for i in items if pl in i['place']] or [i for i in items if fb in i['place']]
        if not L and pl == 'sw' and vw:
            L = [{'id': 'vw', 'w': 320, 'h': 100, 'dev': 'all', 'place': [fb], 'html': vw}]
        if L:
            out[pl] = [{k: i[k] for k in ('id', 'w', 'h', 'dev', 'html')} for i in L]
    if not out:
        return None
    scripts = [str(s) for s in (ads.get('scripts') or []) if isinstance(s, str) and s.strip()]
    return {'v': 1, 'scripts': scripts, 'p': out}


def ad_host(place):
    """The empty box share-ads.js fills. It takes no space until a banner has really loaded."""
    return '<div id="wz-ad" data-p="%s"></div>' % place if AD_ON.get(place) else ''


def ad_script(path):
    mh = re.match(r'^/(w|collection|blog)/[^/]+/', path)
    if not (mh and AD_ON.get(AD_PLACE[mh.group(1)])):
        return ''
    try:
        v = hashlib.md5(open(SHARE_ADS_JS, 'rb').read()).hexdigest()[:8]
    except OSError:
        v = '1'
    return '<script defer src="/share-ads.js?v=%s"></script>\n' % v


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


SHARE_JOBS = []  # one entry per wallpaper page: input for tools/build-share-cards.py


def build(cat, out, base, sitemap_max=SITEMAP_CHUNK):
    global PREFIX
    PREFIX = urlsplit(base).path.rstrip('/')
    cats, authors, walls = norm(cat, base)
    byid = {w['id']: w for w in walls}
    SA = share_ads(cat)
    AD_ON.clear()
    AD_ON.update({k: True for k in (SA or {}).get('p', {})})
    if SA:
        write(out, 'share-ads.json', json.dumps(SA, ensure_ascii=False, separators=(',', ':')))
        print('share ads: %s' % ', '.join('%s=%d' % (k, len(v)) for k, v in SA['p'].items()))
    else:
        try:
            os.remove(os.path.join(out, 'share-ads.json'))   # no banners any more: do not leave an old file behind
        except OSError:
            pass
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
    nav_links = []          # (name, path) of the listing pages that exist: used by the <noscript> fallback of index.html

    def emit(path, title, desc, body, crumbs, lastmod, image=None, ld=None, images=None, opt=None):
        # SEO step 2: search engines cut titles near 60 characters and descriptions near 155
        title, desc = seo_clip(title, 60) or 'Wallzz', seo_clip(desc, 155) or 'Wallzz: والپیپر موبایل رایگان'
        write(out, path.lstrip('/') + 'index.html', page(base, path, title, desc, body, crumbs, image, ld, opt))
        if (opt or {}).get('noindex'):
            return
        entries.append({'loc': path, 'lastmod': lastmod, 'images': images or []})

    blog_links = build_blog(cat.get('_blog') or [], base, emit, home, walls, cats)

    TYPE_NAV[:] = [(n, '/%s/' % d) for t, d, n in TYPE_PAGES if any(w['type'] == t for w in walls)]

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
            '<a class="cta alt" href="%(main)s" download>دانلود تصویر</a></p>%(tags)s</div></section>%(ad)s%(related)s'
        ) % {'main': esc(w['main']), 'alt': esc(title + ((' - والپیپر ' + cat_name) if cat_name else '')),
             'title': esc(title), 'meta': meta_line, 'id': esc(w['id']), 'tags': tags_html, 'related': related_html, 'ad': banner(w['page']) if w['page'].get('ad') in ('off', 'custom') else ad_host('sw')}
        if w['id'] in blog_links:
            blog_html = '<h2>نوشته‌های مرتبط</h2><ul>' + ''.join(
                '<li><a href="%s">%s</a></li>' % (esc(path), esc(name)) for name, path in blog_links[w['id']][:6]) + '</ul>'
            body += blog_html
        desc = '%s؛ دانلود رایگان والپیپر موبایل با کیفیت بالا%s در Wallzz.' % (
            seo_title, (' در دسته ' + cat_name) if cat_name else '')
        ld = {'@context': 'https://schema.org', '@type': 'ImageObject', 'name': title, 'contentUrl': w['main'],
              'thumbnailUrl': w['thumb'], 'url': base + '/w/%s/' % w['id'], 'inLanguage': 'fa',
              'keywords': w['tags'] + cat_names}
        if author:
            ld['author'] = {'@type': 'Organization', 'name': author['name']}
        ld['publisher'] = {'@type': 'Organization', 'name': SITE_NAME, 'url': base + '/'}   # SEO step 5
        # link preview: a small landscape JPEG made by build-share-cards.py (the full image is often MBs, portrait, or AVIF)
        # v1.9.241: every shared link previews icons/og-card.png (see page()); no per-wallpaper card is made
        share = None
        desc = w['page'].get('desc') or desc
        head = w['page'].get('title')
        if head and SITE_NAME not in head and len(head) + len(SITE_NAME) + 3 <= 60:
            head = '%s | %s' % (head, SITE_NAME)
        head = head or '%s | والپیپر %s | %s' % (seo_title, cat_name or 'موبایل', SITE_NAME)
        emit('/w/%s/' % w['id'], head, desc, body,
             crumbs, day(w['added']), image=share, ld=ld,
             images=[{'loc': w['main'], 'title': title}], opt=dict(w['page'], keywords=w['tags']))

    # 2) category listings, paginated
    for slug, c in cats.items():
        members = by_cat.get(slug, [])
        if not members:
            continue  # thin pages are not published
        nav_links.append((c['name'], '/c/%s/' % slug))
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
                 day(newest(chunk)), image=chunk[0]['main'],
                 ld=item_list_ld(base + path, h1, chunk, base), images=[{'loc': w['main'], 'title': w['title']} for w in chunk])

    # 2b) one landing page per wallpaper type, paginated, plus the category hub
    for t, folder, name in TYPE_PAGES:
        members = [w for w in walls if w['type'] == t]
        if not members:
            continue
        root, h1 = '/%s/' % folder, 'والپیپر %s' % name
        nav_links.append((h1, root))
        total = (len(members) + PAGE_SIZE - 1) // PAGE_SIZE
        for n in range(1, total + 1):
            chunk = members[(n - 1) * PAGE_SIZE:n * PAGE_SIZE]
            path = root if n == 1 else '%spage/%d/' % (root, n)
            head = h1 if n == 1 else '%s - صفحه %d' % (h1, n)
            body = '<h1>%s</h1><p class="lead">%d والپیپر %s برای موبایل، رایگان.</p>%s%s' % (
                esc(head), len(members), esc(name), grid([card(w, cats) for w in chunk]), pager(root, n, total))
            emit(path, '%s | Wallzz' % head, '%s: %d والپیپر موبایل در Wallzz.' % (head, len(members)), body,
                 [home, (h1, root)] + ([] if n == 1 else [('صفحه %d' % n, path)]), day(newest(chunk)),
                 image=chunk[0]['main'], ld=item_list_ld(base + path, head, chunk, base),
                 images=[{'loc': w['main'], 'title': w['title']} for w in chunk])
    used = [(k, c['name']) for k, c in cats.items() if by_cat.get(k)]
    if used:
        links = ''.join('<a href="/c/%s/">%s</a>' % (esc(k), esc(n)) for k, n in used)
        emit('/categories/', 'دسته‌بندی والپیپرها | Wallzz', 'همه دسته‌های والپیپر موبایل در Wallzz.',
             '<h1>دسته‌بندی والپیپرها</h1><div class="chips">%s</div>' % links,
             [home, ('دسته‌ها', '/categories/')], day(None))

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
                 day(newest(chunk)), image=chunk[0]['main'],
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
        # a colour collection is published as 'colour-<key>'; the app shares it as /color/<key>/
        path = '/color/%s/' % slug[7:] if slug.startswith('colour-') else '/collection/%s/' % slug
        nav_links.append((title, path))
        body = '<h1>%s</h1><p class="lead">%d والپیپر در این مجموعه</p>%s%s' % (
            esc(title), len(members), grid([card(w, cats) for w in members]), ad_host('sc'))
        emit(path, '%s | مجموعه والپیپر | %s' % (title, SITE_NAME),
             'مجموعه %s: %d والپیپر موبایل در Wallzz.' % (title, len(members)), body,
             [home, (title, path)], day(newest(members)), image=members[0]['main'],
             ld=item_list_ld(base + path, title, members, base),
             images=[{'loc': w['main'], 'title': w['title']} for w in members])

    # 5) search index: small, loaded only when the user opens search (see architecture notes)
    idx = [[w['id'], w['title'], cats[w['cats'][0]]['name'] if w['cats'] else '',
            authors[w['author']]['name'] if w['author'] in authors else ''] for w in walls]
    write(out, 'search/index.json', json.dumps(idx, ensure_ascii=False, separators=(',', ':')))

    # 6) sitemap (with image entries). Over the cap it is split: sitemap.xml becomes an index of sitemap-N.xml files.
    def url_row(e):
        imgs = ''.join('<image:image><image:loc>%s</image:loc><image:title>%s</image:title></image:image>'
                       % (esc(i['loc']), esc(i['title'])) for i in e['images'][:1000])   # protocol: at most 1000 images per URL
        return '<url><loc>%s</loc><lastmod>%s</lastmod>%s</url>' % (esc(base + e['loc']), e['lastmod'], imgs)
    head = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
            'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n')
    for old in os.listdir(out):   # stale parts from an earlier, larger build
        if re.match(r'^sitemap-\d+\.xml$', old):
            os.remove(os.path.join(out, old))
    cap = max(1, int(sitemap_max))   # the default (45,000) keeps every file under the protocol limit
    if len(entries) <= cap:
        write(out, 'sitemap.xml', head + '\n'.join(url_row(e) for e in entries) + '\n</urlset>\n')
    else:
        parts = []
        for i in range(0, len(entries), cap):
            part = entries[i:i + cap]
            fn = 'sitemap-%d.xml' % (i // cap + 1)
            write(out, fn, head + '\n'.join(url_row(e) for e in part) + '\n</urlset>\n')
            parts.append((fn, max(e['lastmod'] for e in part)))
        index = ''.join('<sitemap><loc>%s</loc><lastmod>%s</lastmod></sitemap>\n' % (esc(base + '/' + fn), lm)
                        for fn, lm in parts)
        write(out, 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n'
              '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + index + '</sitemapindex>\n')
        print('sitemap split: %d URLs in %d files, index sitemap.xml' % (len(entries), len(parts)))
    return len(entries), len(walls), nav_links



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


NOSCRIPT_RE = re.compile(r'<noscript>.*?</noscript>', re.S)


def patch_index(out, base, nav_links):
    """Replace the <noscript> fallback of index.html with links to the category and collection pages that were really built.
    Without JavaScript a crawler (or a reader) can then reach every listing page from the home page."""
    path = os.path.join(out, 'index.html')
    if not os.path.exists(path):
        print('patch-index: no index.html in %s, skipped' % out)
        return
    seen, items = set(), []
    for name, p in nav_links:
        if p in seen:
            continue
        seen.add(p)
        items.append('<li><a href="%s">%s</a></li>' % (esc(p), esc(name)))
    cats = [i for i in items if '/c/' in i]
    cols = [i for i in items if '/collection/' in i]
    block = ('<noscript><div style="padding:24px;font:16px/1.9 Vazirmatn,Tahoma,sans-serif;max-width:720px;margin:0 auto">'
             '<h1>Wallzz — والپیپر موبایل</h1>'
             '<p>دانلود رایگان والپیپر موبایل HD: ثابت، ۲۴ ساعته، ویدیویی و دوتایی در دسته‌های طبیعت، ماشین، فوتبال، بازی و انتزاعی. نصب به‌صورت اپ.</p>'
             + ('<h2>دسته‌بندی‌ها</h2><ul>' + ''.join(cats) + '</ul>' if cats else '')
             + ('<h2>مجموعه‌ها</h2><ul>' + ''.join(cols) + '</ul>' if cols else '')
             + '<p>برای دیدن و دانلود والپیپرها، جاوااسکریپت مرورگر را فعال کنید. <a href="/terms.html">شرایط استفاده</a> · <a href="/privacy.html">حریم خصوصی</a></p>'
             '</div></noscript>')
    text = open(path, encoding='utf-8').read()
    new, n = NOSCRIPT_RE.subn(lambda _m: block, text, count=1)
    if n != 1:
        print('patch-index: no <noscript> block found, skipped')
        return
    write(out, 'index.html', new)
    print('patch-index: %d category and %d collection links in the noscript fallback' % (len(cats), len(cols)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--out', default=ROOT, help='output folder (default: project root)')
    ap.add_argument('--base', default='https://wallzz.ir', help='public address, e.g. https://wallzz.ir or https://walllz.github.io/app')
    ap.add_argument('--cname', default='', help='write a CNAME file for a GitHub Pages custom domain, e.g. wallzz.ir')
    ap.add_argument('--from-supabase', action='store_true', help='read the public catalog_json() RPC')
    ap.add_argument('--from-content', nargs='?', const=os.path.join(ROOT, 'content.js'), default=None, metavar='PATH', help='read the admin export (default path: content.js)')
    ap.add_argument('--patch-index', action='store_true', help='write category and collection links into the noscript fallback of out/index.html')
    ap.add_argument('--allow-empty', action='store_true', help='build even when the catalog has no wallpapers')
    ap.add_argument('--share-manifest', default='', metavar='PATH', help='write the share-card job list (JSON) for build-share-cards.py')
    ap.add_argument('--sitemap-max', type=int, default=SITEMAP_CHUNK, help='URLs per sitemap file before splitting (default %d)' % SITEMAP_CHUNK)
    a = ap.parse_args()

    out = os.path.abspath(a.out)
    os.makedirs(out, exist_ok=True)
    cat = load_catalog(a.from_supabase, a.from_content)
    base = a.base.rstrip('/')
    if not norm(cat, base)[2] and not a.allow_empty:
        # checked before anything is removed: an empty catalog must not replace the live pages with nothing
        raise SystemExit('ERROR: the catalog has no wallpapers with files; nothing was changed (use --allow-empty to build anyway)')
    if a.from_supabase or a.from_content:
        export_offline_catalog(out, cat)
    for d in GENERATED_DIRS:  # remove stale generated pages, never anything else
        shutil.rmtree(os.path.join(out, d), ignore_errors=True)
    urls, walls, nav_links = build(cat, out, base, a.sitemap_max)
    if a.share_manifest:
        with open(a.share_manifest, 'w', encoding='utf-8') as f:
            json.dump(SHARE_JOBS, f, ensure_ascii=False)
    if a.patch_index:
        patch_index(out, base, nav_links)
    pairs = load_redirects(out)
    write_redirects(out, pairs, a.base.rstrip('/'))
    report_duplicates(out)
    if a.cname:
        write(out, 'CNAME', a.cname.strip() + '\n')
    print('built %d URLs for %d wallpapers into %s' % (urls, walls, out))


if __name__ == '__main__':
    main()
