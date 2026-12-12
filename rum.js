/* Wallzz rum.js - Real User Monitoring: Core Web Vitals from sampled real visits (extended route reporting, v1.9.142). ES5, no library.
   Measures LCP, INP, CLS, FCP and TTFB with PerformanceObserver. Only about 1 visit in 5 is measured (SAMPLE).
   Results go out once per visit, when the page is hidden or closed, through RPC rum_track (supabase/migrations/010_rum.sql).
   Stored per metric: value, rating, route NAME, device class, connection class, day. v1.9.100 adds: app version, ads on/off, and metric ADS (ms until the ad script finished). No ids, no IP, no URL.
   v1.9.129 adds: os (android / ios / other), tier (strong / medium / weak / unknown, from memory, cores and connection),
   and five image and page metrics for the performance dashboard: IMG_LOAD, IMG_DECODE, IMG_CACHE, IMG_PRESCROLL, DOM_CARDS.
   These five are trend metrics: they have no web.dev threshold, so their rating is null.
   Off on: localhost, ?preview=1, ?norum=1, Do Not Track / Global Privacy Control, or without PerformanceObserver.
   Thresholds: web.dev "Defining the Core Web Vitals thresholds". CLS is a simple running sum (the official
   session-window rule gives a slightly different number on long pages). INP is the web-vitals approximation
   (worst interaction, skipping one per 50 interactions). */
(function () {
  var W = window, L = W.location, cfg = W.WALLS_CLOUD || {}, PO = W.PerformanceObserver;
  var base = String(cfg.url || '').replace(/\/+$/, ''), key = cfg.anonKey;
  var SAMPLE = 0.2;
  if (!PO || !base || !key || !/^https:\/\//i.test(base)) return;
  if (/^(localhost|127(\.\d+){3}|\[::1\]|[^.]+\.local)$/.test(L.hostname)) return;
  if (/[?&](preview|norum)=1/.test(L.search)) return;
  try { if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return; } catch (e) {}
  if (Math.random() >= SAMPLE) return;

  var LIMIT = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25], FCP: [1800, 3000], TTFB: [800, 1800], ADS: [3000, 6000] };   // ADS: ms until the ad network script finished (v1.9.100), not a web.dev metric
  var ROUTE_OF = { w: 'w', next: 'w', dl: 'w', c: 'cat', categories: 'cat', a: 'author', col: 'col', cs: 'col',
                   popular: 'popular', me: 'me', favs: 'favs', notifs: 'notifs', n: 'notifs', today: 'today', 'for-you': 'for_you', search: 'search' };
  var TREND = { IMG_LOAD: 1, IMG_DECODE: 1, IMG_CACHE: 1, IMG_PRESCROLL: 1, DOM_CARDS: 1 };
  var val = {}, inter = {}, cls = 0, sent = false;
  var imgLoad = [], imgDecode = [], cacheHit = 0, cacheKnown = 0, preScroll = 0, scrolled = false;

  function observe(type, opts, fn) {
    try {
      var o = new PO(function (list) { fn(list.getEntries()); });
      o.observe(Object.assign({ type: type, buffered: true }, opts || {}));
    } catch (e) {}
  }
  function rate(m, v) { var t = LIMIT[m]; return v <= t[0] ? 'good' : (v <= t[1] ? 'needs-improvement' : 'poor'); }
  function route() { var known = { home: 1, w: 1, cat: 1, author: 1, col: 1, popular: 1, me: 1, favs: 1, notifs: 1, today: 1, plan: 1, other: 1, search: 1, settings: 1, for_you: 1 }; if (known[W.WZ_ROUTE]) return W.WZ_ROUTE; var h = L.hash.replace(/^#/, ''); return h ? (ROUTE_OF[h] || ROUTE_OF[h.split('-')[0]] || 'home') : 'home'; }
  function device() { var w = W.innerWidth || 0; return w < 768 ? 'phone' : (w < 1024 ? 'tablet' : 'desktop'); }
  function os() {
    var ua = String(navigator.userAgent || ''), tp = navigator.maxTouchPoints || 0;
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && tp > 1)) return 'ios';   // iPadOS can report itself as a Mac
    return 'other';
  }
  function tier() {
    var c = navigator.connection || {}, mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
    if (mem === undefined && cores === undefined) return 'unknown';   // no memory or core count: do not guess a tier
    if ((mem && mem <= 2) || (cores && cores <= 2) || ['slow-2g', '2g', '3g'].indexOf(c.effectiveType) >= 0) return 'weak';
    if ((mem === undefined || mem >= 6) && (cores === undefined || cores >= 6)) return 'strong';
    return 'medium';
  }
  function median(a) {
    if (!a.length) return null;
    var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function conn() {
    var c = navigator.connection && navigator.connection.effectiveType;
    return ['slow-2g', '2g', '3g', '4g'].indexOf(c) >= 0 ? c : 'unknown';
  }

  observe('largest-contentful-paint', {}, function (es) { var e = es[es.length - 1]; if (e) val.LCP = e.startTime; });
  observe('layout-shift', {}, function (es) {
    es.forEach(function (e) { if (!e.hadRecentInput) cls += e.value; });
    val.CLS = cls;
  });
  observe('event', { durationThreshold: 40 }, function (es) {
    es.forEach(function (e) {
      if (!e.interactionId) return;
      inter[e.interactionId] = Math.max(inter[e.interactionId] || 0, e.duration);
    });
  });
  observe('paint', {}, function (es) {
    es.forEach(function (e) { if (e.name === 'first-contentful-paint') val.FCP = e.startTime; });
  });
  observe('resource', {}, function (es) {
    es.forEach(function (e) {
      if (e.initiatorType !== 'img') return;
      if (imgLoad.length < 200) imgLoad.push(e.duration);
      // cache hit: nothing transferred but a body was there. A cross-origin image without Timing-Allow-Origin
      // shows zero sizes, so it is left out of the rate instead of counted as a miss.
      if (e.transferSize > 0 || e.decodedBodySize > 0) {
        cacheKnown++;
        if (e.transferSize === 0 && e.decodedBodySize > 0) cacheHit++;
      }
    });
  });
  // decode time (approximate): decode() started when the image's load event fires; also counts images before the first scroll
  document.addEventListener('load', function (ev) {
    var t = ev.target;
    if (!t || t.tagName !== 'IMG') return;
    if (!scrolled) preScroll++;
    if (t.decode && imgDecode.length < 200) {
      var t0 = W.performance.now();
      t.decode().then(function () { imgDecode.push(W.performance.now() - t0); }, function () {});
    }
  }, true);
  ['scroll', 'touchmove', 'wheel'].forEach(function (ev) {
    W.addEventListener(ev, function () { scrolled = true; }, { passive: true });
  });
  try {
    var nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.responseStart) val.TTFB = nav.responseStart;
  } catch (e) {}

  function send() {
    if (sent) return;
    sent = true;
    if (typeof W.WZ_ADS_T === 'number') val.ADS = W.WZ_ADS_T;
    var ver = /^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$/.test(String(W.APP_VER || '')) ? String(W.APP_VER) : null, ads = W.WZ_ADS_ON ? 'on' : 'off';
    var ids = Object.keys(inter).map(function (k) { return inter[k]; }).sort(function (a, b) { return b - a; });
    if (ids.length) val.INP = ids[Math.min(ids.length - 1, Math.floor(ids.length / 50))];
    var im = median(imgLoad), id = median(imgDecode);
    if (im !== null) val.IMG_LOAD = im;
    if (id !== null) val.IMG_DECODE = id;
    if (cacheKnown) val.IMG_CACHE = 100 * cacheHit / cacheKnown;
    if (preScroll) val.IMG_PRESCROLL = preScroll;
    try { if (document.querySelectorAll) val.DOM_CARDS = document.querySelectorAll('.card:not(.sk)').length; } catch (e) {}
    if (navigator.onLine === false) return;
    var rows = [], k, v, osName = os(), tierName = tier();
    for (k in val) {
      if ((!LIMIT[k] && !TREND[k]) || typeof val[k] !== 'number' || !isFinite(val[k])) continue;
      v = k === 'CLS' ? Math.round(val[k] * 1000) / 1000 : Math.round(val[k]);
      var row = { metric: k, value: v, rating: TREND[k] ? null : rate(k, v), route: route(), device: device(), conn: conn(), ads: ads, os: osName, tier: tierName };
      if (ver) row.ver = ver;
      rows.push(row);
    }
    if (!rows.length) return;
    try {
      fetch(base + '/rest/v1/rpc/rum_track', {
        method: 'POST',
        keepalive: true,
        headers: Object.assign({ 'Content-Type': 'application/json', apikey: key },
                               /^eyJ/.test(key) ? { Authorization: 'Bearer ' + key } : {}),
        body: JSON.stringify({ p_rows: rows })
      }).catch(function () {});
    } catch (e) {}
  }

  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); });
  W.addEventListener('pagehide', send);
})();
