/* share-ads.js - v1.9.234. Ads on the public link pages: /w/<id>/ (a shared wallpaper) and /collection/<slug>/ (a shared collection).
   Those pages are plain HTML made by tools/build-pages.py, so they cannot run the app's ad code. This small file does the same job:
   - the page has an empty <div id="wz-ad" data-p="sw|sc">; the builder wrote the banners for that place into share-ads.json
     (made in the admin: place "Shared wallpaper page" = sw, "Shared collection page" = sc);
   - a banner made for this device class (phone < 768, tablet < 1024, desktop) wins over an "any device" one; several matches rotate at random;
   - nothing is shown to a Wallzz+ subscriber or while a gift is active (same rule as the app: localStorage walls:v1);
   - same safety as the app (v1.9.97): the snippet's <script> tags are removed, and the network script is only ever a Yektanet address;
   - same speed rule as the app (v1.9.100): the network script waits for the first touch / scroll / key press, or 3.5 s after the page has loaded;
   - the slot takes no space until its creative has really loaded (no layout jump), then fades in. It is exactly the banner's size, scaled down
     as a whole only when the screen is narrower. */
(function () {
  'use strict';
  var box = document.getElementById('wz-ad');
  if (!box) return;
  try {
    var S = JSON.parse(localStorage.getItem('walls:v1') || '{}');
    if ((S.premium && (!S.sub || !S.sub.end || S.sub.end > Date.now())) || (S.gift && S.gift.until > Date.now())) { box.remove(); return; }
  } catch (e) {}
  var cs = document.currentScript;
  var root = cs && cs.src ? cs.src.replace(/share-ads\.js(?:\?.*)?$/, '') : '/';
  var SRC_OK = /^https:\/\/cdn\.yektanet\.(ir|com)\//;

  function dev() { var w = innerWidth; return w < 768 ? 'phone' : w < 1024 ? 'tablet' : 'desktop'; }
  function pick(L) {
    if (!L || !L.length) return null;
    var d = dev(), own = L.filter(function (i) { return i.dev === d; });
    var P = own.length ? own : L.filter(function (i) { return i.dev === 'all'; });
    return P.length ? P[Math.floor(Math.random() * P.length)] : null;
  }

  /* an entry of "scripts" is an address or a full script block; only the Yektanet address inside it is ever loaded */
  function ld(s) {
    return new Promise(function (res) {
      s = String(s || '').trim();
      if (!s) return res();
      var src = s;
      if (/^</.test(s)) {
        var m = /https:\/\/cdn\.yektanet\.(?:ir|com)\/[^"'\s,)\\]+/.exec(s);
        if (!m) return res();
        src = m[0].replace(/\?v=?$/, '');
        window.yektanetAnalyticsObject = 'yektanet';
        window.yektanet = window.yektanet || function () { window.yektanet.q.push(arguments); };
        window.yektanet.q = window.yektanet.q || [];
      }
      if (!SRC_OK.test(src)) return res();
      var e = document.createElement('script');
      e.dataset.ads = 1; e.async = true;
      e.src = src + '?v=' + new Date().toISOString().slice(0, 13).replace(/\D/g, '');
      e.onload = e.onerror = function () { res(); };
      document.head.appendChild(e);
    });
  }

  function gate() {
    return new Promise(function (res) {
      var EV = ['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel'], done = 0;
      function open() { if (done) return; done = 1; EV.forEach(function (n) { removeEventListener(n, tap, true); }); res(); }
      function idle() { 'requestIdleCallback' in window ? requestIdleCallback(open, { timeout: 1200 }) : setTimeout(open, 300); }
      function tap() { EV.forEach(function (n) { removeEventListener(n, tap, true); }); idle(); }
      EV.forEach(function (n) { addEventListener(n, tap, { capture: true, passive: true }); });
      function after() { setTimeout(idle, 3500); }
      document.readyState === 'complete' ? after() : addEventListener('load', after, { once: true });
    });
  }

  /* the creative counts as loaded when something inside it really has a size (an image decoded, a frame or widget laid out) */
  function ready(b) {
    var N = b.querySelectorAll('img,iframe,ins,canvas,video,embed,object,div:not(.abi),a,span,section,article'), i, n, r;
    for (i = 0; i < N.length; i++) {
      n = N[i];
      if (n.tagName === 'IMG') { if (n.complete && n.naturalWidth > 20 && n.naturalHeight > 20) return true; continue; }
      r = n.getBoundingClientRect();
      if (r.width > 20 && r.height > 20) return true;
    }
    return false;
  }

  function show(J) {
    var it = pick(J && J.p && J.p[box.getAttribute('data-p')]);
    if (!it) { box.remove(); return; }
    var w = it.w, h = it.h, id = 'wz-slot-' + it.id;
    var html = String(it.html || '').replace(/{{id}}/g, id).replace(/{{w}}/g, w).replace(/{{h}}/g, h).replace(/<script\b[\s\S]*?<\/script\s*>/gi, '');
    var el = document.createElement('div'), head = document.createElement('div'), lab = document.createElement('b'), b = document.createElement('div'), wr = document.createElement('div');
    el.className = 'ad'; el.id = id;
    head.className = 'ah'; lab.textContent = 'تبلیغ'; head.appendChild(lab);
    b.className = 'ab on';
    wr.className = 'abi'; wr.style.width = w + 'px'; wr.style.height = h + 'px';
    var t = document.createElement('template'); t.innerHTML = html; wr.appendChild(t.content);
    b.appendChild(wr); el.appendChild(head); el.appendChild(b);

    /* exactly the declared size; scaled down as a whole only when the screen is narrower than the banner */
    function fit() {
      var cw = box.clientWidth || innerWidth, k = w > cw ? cw / w : 1;
      el.style.setProperty('--w', Math.round(w * k) + 'px'); el.style.setProperty('--h', Math.round(h * k) + 'px');
      wr.style.transform = k < 1 ? 'scale(' + k + ')' : ''; wr.style.transformOrigin = 'center';
    }
    fit(); addEventListener('resize', fit);
    box.appendChild(el);

    /* the network script starts after the gate, so the network finds this div already on the page */
    if (J.scripts && J.scripts.length) {
      gate().then(function () {
        window.WZ_ADS_ON = 1;
        return Promise.race([Promise.all(J.scripts.map(ld)), new Promise(function (r) { setTimeout(r, 6000); })]);
      });
    }
    var tries = 0, tm = setInterval(function () {
      tries++;
      if (ready(b)) { el.setAttribute('data-ld', ''); clearInterval(tm); }
      else if (tries > 40) clearInterval(tm); /* 20 s: no creative came, the slot stays collapsed */
    }, 500);
  }

  fetch(root + 'share-ads.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(show)
    .catch(function () { box.remove(); });
})();
