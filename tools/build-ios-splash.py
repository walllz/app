#!/usr/bin/env python3
"""Wallzz - iOS launch (splash) images.

iOS ignores the manifest background and shows only an image whose size matches the device exactly
(<link rel="apple-touch-startup-image" media="...">). This script draws the same splash the app shows
(black, the animated logo at its final frame, "Wallzz" near the bottom), renders it with Chromium at every
iPhone / iPad size, writes splash/*.png and puts the <link> tags into index.html between the markers
    <!-- ios-splash:start -->  ...  <!-- ios-splash:end -->

Usage (from the project root):   pip install playwright pillow && playwright install chromium
                                 python3 tools/build-ios-splash.py
Add a new device = one line in DEVICES (CSS width, CSS height, pixel ratio, landscape too?).
iOS reads these tags when the app is added to the Home Screen: an existing install must be removed and added again.
"""
import io, os, re, sys, base64
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# (css width, css height, dpr, also landscape)
DEVICES = [
    (440, 956, 3, False),  # iPhone 16 Pro Max
    (402, 874, 3, False),  # iPhone 16 Pro
    (430, 932, 3, False),  # iPhone 14/15 Plus, 14 Pro Max, 15 Pro Max, 16 Plus
    (393, 852, 3, False),  # iPhone 14 Pro, 15, 15 Pro, 16
    (428, 926, 3, False),  # iPhone 12/13 Pro Max, 14 Plus
    (390, 844, 3, False),  # iPhone 12/13/14, 12/13 Pro
    (375, 812, 3, False),  # iPhone X, XS, 11 Pro, 12/13 mini
    (414, 896, 3, False),  # iPhone XS Max, 11 Pro Max
    (414, 896, 2, False),  # iPhone XR, 11
    (414, 736, 3, False),  # iPhone 6/7/8 Plus
    (375, 667, 2, False),  # iPhone 6/7/8, SE 2/3
    (320, 568, 2, False),  # iPhone SE 1, 5s
    (1032, 1376, 2, True), # iPad Pro 13" (M4)
    (1024, 1366, 2, True), # iPad Pro 12.9"
    (834, 1210, 2, True),  # iPad Pro 11" (M4)
    (834, 1194, 2, True),  # iPad Pro 11", Air 11"
    (820, 1180, 2, True),  # iPad Air 10.9", iPad 10th gen
    (834, 1112, 2, True),  # iPad Pro 10.5", Air 3
    (810, 1080, 2, True),  # iPad 10.2"
    (768, 1024, 2, True),  # iPad 9.7", mini 4/5, Air 2
    (744, 1133, 2, True),  # iPad mini 6/7
]

def font(name):
    p = os.path.join(ROOT, 'fonts', name)
    return base64.b64encode(open(p, 'rb').read()).decode()

PAGE = '''<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:V;font-weight:600;src:url(data:font/woff2;base64,%(f)s) format("woff2")}
html,body{margin:0;height:100%%;background:#000;overflow:hidden}
svg{position:absolute;left:50%%;top:50%%;width:min(147px,40.6vw);height:auto;transform:translate(-50%%,-50%%);overflow:visible}
b{position:absolute;left:0;right:0;text-align:center;bottom:%(bt)spx;font:600 20px/1.4 V,system-ui,sans-serif;letter-spacing:.5px;color:#fff}
</style><svg viewBox="100 132 312 250"><g transform="translate(256 256) scale(2.5) translate(-256 -327)" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="13" d="M208 334A48 48 0 0 1 304 334"/><path stroke-width="13" d="M202 334H310"/><path stroke-width="10" d="M228 368H284"/></g></svg><b>Wallzz</b>'''

def media(w, h, r, orient):
    return ('(device-width: %dpx) and (device-height: %dpx) and (-webkit-device-pixel-ratio: %d) and (orientation: %s)'
            % (w, h, r, orient))

def main():
    os.makedirs(os.path.join(ROOT, 'splash'), exist_ok=True)
    f = font('vazirmatn-latin-600.woff2')
    links = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for (w, h, r, land) in DEVICES:
            for orient in (['portrait', 'landscape'] if land else ['portrait']):
                vw, vh = (w, h) if orient == 'portrait' else (h, w)
                # devices with a home indicator have 34px of safe area under the word mark (the app adds the same)
                bt = 68 + (34 if (max(w, h) / min(w, h) > 2 and w < 600) else (20 if w >= 600 else 0))
                ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=r)
                pg = ctx.new_page()
                pg.set_content(PAGE % {'f': f, 'bt': bt})
                pg.evaluate('document.fonts.ready')
                png = pg.screenshot(type='png')
                ctx.close()
                im = Image.open(io.BytesIO(png)).convert('RGB')
                assert im.size == (vw * r, vh * r), im.size
                im = im.convert('P', palette=Image.ADAPTIVE, colors=16)  # black + white + grey edges: tiny file
                name = 'ios-%dx%d@%d-%s.png' % (vw, vh, r, 'p' if orient == 'portrait' else 'l')
                im.save(os.path.join(ROOT, 'splash', name), optimize=True)
                dw, dh = (w, h)  # device-width/height are always the portrait values
                links.append('<link rel="apple-touch-startup-image" href="splash/%s" media="%s">' % (name, media(dw, dh, r, orient)))
        b.close()
    block = '<!-- ios-splash:start -->' + ''.join(links) + '<!-- ios-splash:end -->'
    ip = os.path.join(ROOT, 'index.html')
    h = open(ip, encoding='utf8').read()
    if '<!-- ios-splash:start -->' in h:
        h = re.sub(r'<!-- ios-splash:start -->.*?<!-- ios-splash:end -->', lambda m: block, h, flags=re.S)
    else:
        a = '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'
        assert a in h, 'apple-touch-icon link not found'
        h = h.replace(a, a + block, 1)
    open(ip, 'w', encoding='utf8').write(h)
    print('%d images, tags written to index.html' % len(links))

if __name__ == '__main__':
    sys.exit(main())
