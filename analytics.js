/* Wallzz analytics.js - anonymous aggregate usage counts (v1.9.142). ES5, no dependencies.
   One counter per event and day, written by RPC track_event (base schema: 009_analytics.sql; extended allow-list: 017_product_analytics.sql).
   Stored per event: event name, route NAME (never an id), device class and the day. Nothing else:
   no user id, no IP, no cookie, no storage id, no referrer.
   Off on: localhost, ?preview=1, ?noanalytics=1, Do Not Track / Global Privacy Control, offline.
   At most 30 events per page load. From app code:  window.WZAN && WZAN.track('download')  */
(function () {
  var W = window, L = W.location, cfg = W.WALLS_CLOUD || {};
  var base = String(cfg.url || '').replace(/\/+$/, ''), key = cfg.anonKey;
  if (!base || !key || !/^https:\/\//i.test(base)) return;
  if (/^(localhost|127(\.\d+){3}|\[::1\]|[^.]+\.local)$/.test(L.hostname)) return;
  if (/[?&](preview|noanalytics)=1/.test(L.search)) return;
  try { if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return; } catch (e) {}

  var EVENTS = { open: 1, view: 1, download: 1, like: 1, share: 1, search: 1, set_wall: 1, install: 1, plan_view: 1, recommend_view: 1, recommend_open: 1 };
  /* hash prefix -> route name. Ids after the dash are never sent. */
  var ROUTE_OF = { w: 'w', next: 'w', dl: 'w', c: 'cat', categories: 'cat', a: 'author', col: 'col', cs: 'col',
                   popular: 'popular', me: 'me', favs: 'favs', notifs: 'notifs', n: 'notifs', today: 'today', 'for-you': 'for_you', search: 'search' };
  var MAX = 30, sent = 0;

  function route() {
    var known = { home: 1, w: 1, cat: 1, author: 1, col: 1, popular: 1, me: 1, favs: 1, notifs: 1, today: 1, plan: 1, search: 1, settings: 1, other: 1, for_you: 1 };
    if (known[W.WZ_ROUTE]) return W.WZ_ROUTE;
    var h = L.hash.replace(/^#/, '');
    if (!h) return 'home';
    return ROUTE_OF[h] || ROUTE_OF[h.split('-')[0]] || 'home';
  }
  function device() {
    var w = W.innerWidth || 0;
    return w < 768 ? 'phone' : (w < 1024 ? 'tablet' : 'desktop');
  }

  function track(ev) {
    try {
      if (!EVENTS[ev] || sent >= MAX || navigator.onLine === false) return;
      sent++;
      fetch(base + '/rest/v1/rpc/track_event', {
        method: 'POST',
        keepalive: true,
        headers: Object.assign({ 'Content-Type': 'application/json', apikey: key },
                               /^eyJ/.test(key) ? { Authorization: 'Bearer ' + key } : {}),
        body: JSON.stringify({ p_ev: ev, p_route: (ev === 'recommend_view' || ev === 'recommend_open') ? 'for_you' : (ev === 'view' ? 'w' : route()), p_device: device() })
      }).catch(function () {});
    } catch (e) {}
  }

  W.WZAN = { track: track };
  setTimeout(function () { track('open'); }, 1500);   // after the first paint, never blocks it
})();
