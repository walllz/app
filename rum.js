/* Wallzz rum.js - Real User Monitoring: Core Web Vitals from real visits (quality step 4, v1.9.90). ES5, no library.
   Measures LCP, INP, CLS, FCP and TTFB with PerformanceObserver. Only about 1 visit in 5 is measured (SAMPLE).
   Results go out once per visit, when the page is hidden or closed, through RPC rum_track (supabase/migrations/010_rum.sql).
   Stored per metric: value, rating, route NAME, device class, connection class, day. v1.9.100 adds: app version, ads on/off, and metric ADS (ms until the ad script finished). No ids, no IP, no URL.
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
                   popular: 'popular', me: 'me', favs: 'favs', notifs: 'notifs', n: 'notifs', today: 'today' };
  var val = {}, inter = {}, cls = 0, sent = false;

  function observe(type, opts, fn) {
    try {
      var o = new PO(function (list) { fn(list.getEntries()); });
      o.observe(Object.assign({ type: type, buffered: true }, opts || {}));
    } catch (e) {}
  }
  function rate(m, v) { var t = LIMIT[m]; return v <= t[0] ? 'good' : (v <= t[1] ? 'needs-improvement' : 'poor'); }
  function route() { var h = L.hash.replace(/^#/, ''); return h ? (ROUTE_OF[h.split('-')[0]] || 'home') : 'home'; }
  function device() { var w = W.innerWidth || 0; return w < 768 ? 'phone' : (w < 1024 ? 'tablet' : 'desktop'); }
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
    if (navigator.onLine === false) return;
    var rows = [], k, v;
    for (k in val) {
      if (!LIMIT[k] || typeof val[k] !== 'number' || !isFinite(val[k])) continue;
      v = k === 'CLS' ? Math.round(val[k] * 1000) / 1000 : Math.round(val[k]);
      var row = { metric: k, value: v, rating: rate(k, v), route: route(), device: device(), conn: conn(), ads: ads };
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
