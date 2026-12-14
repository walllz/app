#!/usr/bin/env python3
"""Wallzz share cards (link preview image, 1200x630 JPEG) for every wallpaper page.

Reads the job list written by build-pages.py (--share-manifest) and writes
<out>/share/<id>.jpg. A wallpaper whose image cannot be fetched or decoded gets
the default share card, so every /w/<id>/ page always has a valid og:image.

Why: link previews (WhatsApp, Telegram, Facebook, X, Slack...) fetch og:image
without running JavaScript. The full-size wallpaper is often several MB, in a
portrait shape, and sometimes AVIF, which these crawlers often skip. A small
landscape JPEG shows reliably everywhere.

Needs Pillow (pip install pillow). Run after build-pages.py:
  python3 tools/build-share-cards.py --manifest dist/../share-manifest.json --out dist
"""
import argparse, io, json, os, shutil, sys, urllib.request

from PIL import Image, ImageDraw, ImageFilter, ImageOps

W, H = 1200, 630
FG_H = 560            # height of the sharp wallpaper in the middle
TIMEOUT = 15
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'WallzzShareCards/1.0'})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        data = r.read(12 * 1024 * 1024 + 1)
    if len(data) > 12 * 1024 * 1024:
        raise ValueError('image too large')
    return data


def candidates(job):
    """Smallest good source first: the 720 px WebP variant, then the thumbnail, then the original."""
    out = []
    thumb = job.get('thumb') or ''
    if '-w360.webp' in thumb:
        out.append(thumb.replace('-w360.webp', '-w720.webp'))
    out += [u for u in (thumb, job.get('main') or '') if u]
    seen, res = set(), []
    for u in out:
        if u not in seen:
            seen.add(u)
            res.append(u)
    return res


def render(src_bytes):
    img = Image.open(io.BytesIO(src_bytes))
    img.load()
    img = img.convert('RGB')

    # background: the same picture, cropped to 1200x630, blurred and darkened
    bg = ImageOps.fit(img, (W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(36))
    bg = Image.blend(bg, Image.new('RGB', (W, H), (16, 16, 20)), 0.45)
    canvas = bg

    # foreground: the wallpaper itself, undistorted, with rounded corners and a soft shadow
    scale = FG_H / img.height
    fw, fh = max(1, round(img.width * scale)), FG_H
    fg = img.resize((fw, fh), Image.LANCZOS)
    mask = Image.new('L', (fw, fh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, fw - 1, fh - 1), radius=28, fill=255)
    x, y = (W - fw) // 2, (H - fh) // 2
    shadow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((x, y + 12, x + fw, y + fh + 12), radius=28, fill=120)
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    canvas.paste((0, 0, 0), (0, 0), shadow)
    canvas.paste(fg, (x, y), mask)

    buf = io.BytesIO()
    canvas.save(buf, 'JPEG', quality=86, optimize=True, progressive=True)
    return buf.getvalue()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--manifest', required=True, help='JSON list of {id, thumb, main} written by build-pages.py')
    ap.add_argument('--out', default='dist', help='site folder that build-pages.py wrote into')
    ap.add_argument('--default', default=os.path.join(ROOT, 'icons', 'og-card.png'), help='fallback card')
    a = ap.parse_args()

    with open(a.manifest, encoding='utf-8') as f:
        jobs = json.load(f)
    dest = os.path.join(os.path.abspath(a.out), 'share')
    os.makedirs(dest, exist_ok=True)
    fallback = os.path.join(dest, 'default.jpg')
    Image.open(a.default).convert('RGB').save(fallback, 'JPEG', quality=86, optimize=True, progressive=True)

    ok = failed = 0
    for job in jobs:
        target = os.path.join(dest, '%s.jpg' % job['id'])
        done = False
        for url in candidates(job):
            try:
                target_bytes = render(fetch(url))
                with open(target, 'wb') as f:
                    f.write(target_bytes)
                done = True
                break
            except Exception as e:  # network, decode or AVIF without plugin: try the next source
                print('skip %s from %s: %s' % (job['id'], url, e), file=sys.stderr)
        if done:
            ok += 1
        else:
            shutil.copyfile(fallback, target)
            failed += 1
    print('share cards: %d rendered, %d default (of %d)' % (ok, failed, len(jobs)))


if __name__ == '__main__':
    main()
