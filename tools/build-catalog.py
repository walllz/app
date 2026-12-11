#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Wallzz - catalog builder.

Drop images/videos into  wallpapers/<category>/<type>/  and run:

    python3 tools/build-catalog.py

It scans the folder and writes data/catalog.json (what the app reads).
Optional:  --base URL   prefix for every media URL (use this when files live on cloud storage)
           --no-thumbs  skip thumbnail generation (three WebP sizes per image: 360, 720 and 1080 wide, in thumbs/)
           --likes      keep existing like counters from the old catalog (default: yes)

Folder rules (see wallpapers/README-fa.txt):
  wallpapers/<category-slug>/<type>/<file>
  type folder: img | video | 24h | dual | battery   (files directly in the category folder = img)
  24h   : name_day.jpg  + name_night.jpg
  dual  : name_lock.jpg + name_home.jpg
  video : name.mp4 (or .webm) + optional name.jpg as poster
  img / battery : name.jpg / .png / .webp
Categories, authors and collections live in data/meta.json.
Per-file overrides (title/author/tags) live in data/titles.json: {"file-stem": {"title": "...", "author": "author-1", "tags": ["..."]}}
"""
import argparse, json, os, re, sys, datetime, hashlib
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = {'.jpg', '.jpeg', '.png', '.webp', '.avif'}
VID = {'.mp4', '.webm'}
TYPES = ['img', 'video', '24h', 'dual', 'battery']


def load(path, default):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def url(base, rel):
    rel = '/'.join(quote(p) for p in rel.replace(os.sep, '/').split('/'))
    return (base.rstrip('/') + '/' if base else '') + rel


def human(stem):
    return re.sub(r'[-_]+', ' ', stem).strip()


WIDTHS = (360, 720, 1080)   # v1.9.101: the app (imgAttrs in app.js) derives -w720 and -w1080 from the -w360 address


def make_variants(src_abs, stem_abs):
    """Writes <stem>-w360.webp, <stem>-w720.webp and <stem>-w1080.webp (never enlarged). True when all three exist.
    The -w360 address is stored as media.thumb: that name is what tells the app the two bigger files are there."""
    try:
        from PIL import Image
    except ImportError:
        return False
    try:
        os.makedirs(os.path.dirname(stem_abs), exist_ok=True)
        im = None
        for n in WIDTHS:
            dst = '%s-w%d.webp' % (stem_abs, n)
            if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src_abs):
                continue
            if im is None:
                im = Image.open(src_abs).convert('RGB')
            v = im.resize((n, round(im.height * n / im.width)), Image.LANCZOS) if im.width > n else im
            v.save(dst, 'WEBP', quality=78 if n == 360 else 82, method=6)
        return True
    except Exception as e:  # corrupt image etc.
        print('  ! thumb failed:', src_abs, e)
        return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='')
    ap.add_argument('--no-thumbs', action='store_true')
    a = ap.parse_args()

    meta = load(os.path.join(ROOT, 'data', 'meta.json'), {})
    titles = load(os.path.join(ROOT, 'data', 'titles.json'), {})
    old = load(os.path.join(ROOT, 'data', 'catalog.json'), {})
    old_likes = {w.get('slug'): w.get('likes') for w in old.get('wallpapers', []) if w.get('slug')}
    cats = {c['slug'] for c in meta.get('categories', [])}
    authors = {x['slug'] for x in meta.get('authors', [])}
    default_author = meta.get('default_author') or (meta['authors'][0]['slug'] if meta.get('authors') else '')

    wdir = os.path.join(ROOT, 'wallpapers')
    out, warn = [], []
    for cat in sorted(os.listdir(wdir)) if os.path.isdir(wdir) else []:
        cdir = os.path.join(wdir, cat)
        if not os.path.isdir(cdir) or cat.startswith(('_', '.')):
            continue
        if cat not in cats:
            warn.append(f'folder "{cat}" is not in data/meta.json categories - skipped')
            continue
        groups = []  # (type, dir)
        groups.append(('img', cdir))
        for t in TYPES:
            d = os.path.join(cdir, t)
            if os.path.isdir(d):
                groups.append((t, d))
        for typ, d in groups:
            files = sorted(f for f in os.listdir(d) if os.path.isfile(os.path.join(d, f)) and not f.startswith('.'))
            by = {}
            for f in files:
                stem, ext = os.path.splitext(f)
                by.setdefault(stem, {})[ext.lower()] = f
            items = {}  # key -> dict(role->relpath)
            for f in files:
                stem, ext = os.path.splitext(f)
                ext = ext.lower()
                rel = os.path.relpath(os.path.join(d, f), wdir)
                if typ == '24h' and ext in IMG:
                    m = re.match(r'(.+)_(day|night)$', stem, re.I)
                    if not m:
                        warn.append(f'{rel}: 24h files must end with _day or _night - skipped'); continue
                    items.setdefault(m.group(1), {})[m.group(2).lower()] = rel
                elif typ == 'dual' and ext in IMG:
                    m = re.match(r'(.+)_(lock|home)$', stem, re.I)
                    if not m:
                        warn.append(f'{rel}: dual files must end with _lock or _home - skipped'); continue
                    items.setdefault(m.group(1), {})[m.group(2).lower()] = rel
                elif typ in ('video', 'img') and ext in VID:
                    items.setdefault(stem, {})['video'] = rel
                    for pe in ('.jpg', '.jpeg', '.png', '.webp'):
                        if pe in by.get(stem, {}):
                            items[stem]['poster'] = os.path.relpath(os.path.join(d, by[stem][pe]), wdir)
                            break
                elif ext in IMG:
                    if typ == 'video' and ext in IMG and ('.mp4' in by.get(stem, {}) or '.webm' in by.get(stem, {})):
                        continue  # poster of a video, handled above
                    if typ == 'img' and d == cdir and stem in by and any(v in by[stem] for v in VID):
                        continue
                    items.setdefault(stem, {})['main'] = rel
                else:
                    warn.append(f'{rel}: unsupported file - skipped')
            for stem, r in sorted(items.items()):
                wtype = 'video' if 'video' in r else typ
                media = {}
                primary = r.get('main') or r.get('day') or r.get('lock') or r.get('poster')
                for k, rel in r.items():
                    media[k] = url(a.base, 'wallpapers/' + rel) if a.base else url('', 'wallpapers/' + rel)
                if 'main' not in media:
                    if 'day' in media: media['main'] = media['day']
                    elif 'lock' in media: media['main'] = media['lock']
                if primary and not a.no_thumbs:
                    th = os.path.splitext(primary)[0]
                    if make_variants(os.path.join(wdir, primary), os.path.join(ROOT, 'thumbs', th)):
                        media['thumb'] = url(a.base, 'thumbs/' + th + '-w360.webp') if a.base else url('', 'thumbs/' + th + '-w360.webp')
                slug = f'{cat}-{wtype}-{stem}'.lower()
                slug = re.sub(r'[^a-z0-9\u0600-\u06ff]+', '-', slug).strip('-') or hashlib.md5(slug.encode()).hexdigest()[:8]
                ov = titles.get(stem, {})
                au = ov.get('author', default_author)
                if au not in authors:
                    warn.append(f'{stem}: unknown author "{au}" - using default'); au = default_author
                first = next(iter(r.values()))
                try:
                    added = datetime.datetime.fromtimestamp(os.path.getmtime(os.path.join(wdir, first)), datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
                except OSError:
                    added = None
                out.append({
                    'id': slug, 'slug': slug, 'title': ov.get('title') or human(stem),
                    'type': wtype, 'category': cat, 'author': au, 'tags': ov.get('tags', []),
                    'added': added, 'likes': old_likes.get(slug) or {'week': 0, 'month': 0, 'all': 0},
                    'media': media})
    cat_json = {
        'version': 1,
        'updated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'categories': meta.get('categories', []),
        'authors': meta.get('authors', []),
        'collections': meta.get('collections', []),
        'wallpapers': out,
    }
    with open(os.path.join(ROOT, 'data', 'catalog.json'), 'w', encoding='utf-8') as f:
        json.dump(cat_json, f, ensure_ascii=False, indent=1)
    print(f'{len(out)} wallpapers written to data/catalog.json')
    for w in warn:
        print('  !', w)
    if not out:
        print('  (no images found - the app keeps showing the demo content)')


if __name__ == '__main__':
    main()
