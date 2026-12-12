/* Wallzz analytics.js - anonymous usage counts (quality step 3, v1.9.90). ES5, no dependencies.
   One counter per event and day, written by the RPC track_event (supabase/migrations/009_analytics.sql).
   Stored per event: event name, route NAME (never an id), device class and the day. Nothing else:
   no user id, no IP, no cookie, no storage id, no referrer.
   Off on: localhost, ?preview=1, ?noanalytics=1, Do Not Track / Global Privacy Control, offline.
   At most 30 events per page load, plus at most 10 exit events and 40 ad views. From app code:  window.WZAN && WZAN.track('download')
   The app also tells which screen it shows:  window.WZAN && WZAN.screen('favs')  (used for the 'exit' event, see migration 022).  */
(function () {
  var W = window, L = W.location, cfg = W.WALLS_CLOUD || {};
  var base = String(cfg.url || '').replace(/\/+$/, ''), key = cfg.anonKey;
  if (!base || !key || !/^https:\/\//i.test(base)) return;
  if (/^(localhost|127(\.\d+){3}|\[::1\]|[^.]+\.local)$/.test(L.hostname)) return;
  if (/[?&](preview|noanalytics)=1/.test(L.search)) return;
  try { if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return; } catch (e) {}

  var EVENTS = { open: 1, view: 1, download: 1, like: 1, share: 1, search: 1, set_wall: 1, install: 1, plan_view: 1, exit: 1, ad_view: 1, plan_tap: 1 };
  var SCREENS = { home: 1, w: 1, cat: 1, author: 1, col: 1, popular: 1, me: 1, favs: 1, notifs: 1, today: 1, plan: 1, search: 1, settings: 1, other: 1 };
  /* hash prefix -> route name. Ids after the dash are never sent. */
  var ROUTE_OF = { w: 'w', next: 'w', dl: 'w', c: 'cat', categories: 'cat', a: 'author', col: 'col', cs: 'col',
                   popular: 'popular', me: 'me', favs: 'favs', notifs: 'notifs', n: 'notifs', today: 'today' };
  var MAX = 30, sent = 0, EXIT_MAX = 10, exits = 0, AD_MAX = 40, ads = 0, exitSent = false, screen = null, adSeen = {};

  /* the screen the app says it shows (WZAN.screen); before the first report, the hash as before */
  function route() {
    if (screen) return SCREENS[screen] ? screen : 'other';
    var h = L.hash.replace(/^#/, '');
    if (!h) return 'home';
    return ROUTE_OF[h.split('-')[0]] || 'home';
  }
  function device() {
    var w = W.innerWidth || 0;
    return w < 768 ? 'phone' : (w < 1024 ? 'tablet' : 'desktop');
  }

  function send(ev, r) {
    fetch(base + '/rest/v1/rpc/track_event', {
      method: 'POST',
      keepalive: true,
      headers: Object.assign({ 'Content-Type': 'application/json', apikey: key },
                             /^eyJ/.test(key) ? { Authorization: 'Bearer ' + key } : {}),
      body: JSON.stringify({ p_ev: ev, p_route: r, p_device: device() })
    }).catch(function () {});
  }

  function track(ev) {
    try {
      if (!EVENTS[ev] || sent >= MAX || navigator.onLine === false) return;
      sent++;
      send(ev, route());
    } catch (e) {}
  }

  /* ad views have their own budget so they cannot use up the events of the rest of the visit */
  function adView(el) {
    try {
      var k = (screen || 'home') + '|' + (el.getAttribute('data-k') || '');
      if (adSeen[k] || ads >= AD_MAX || navigator.onLine === false) return;
      adSeen[k] = 1; ads++;
      send('ad_view', route());
    } catch (e) {}
  }
  function watchAds() {
    if (!W.IntersectionObserver || !W.MutationObserver || !W.document || !W.document.body) return;
    var io = new W.IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (en.isIntersecting && en.intersectionRatio >= 0.5) { io.unobserve(en.target); adView(en.target); }
      });
    }, { threshold: [0.5] });
    function look(n) {
      if (n.nodeType !== 1) return;
      if (n.classList && n.classList.contains('ad')) io.observe(n);
      else if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('.ad'), function (x) { io.observe(x); });
    }
    new W.MutationObserver(function (list) {
      list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, look); });
    }).observe(W.document.body, { childList: true, subtree: true });
    look(W.document.body);
  }

  /* the visit ends on this screen: sent once each time the page is hidden (tab switch, app switch, lock, close) */
  function exitNow() {
    try {
      if (exitSent || exits >= EXIT_MAX || navigator.onLine === false) return;
      exitSent = true; exits++;
      send('exit', SCREENS[screen] ? screen : 'other');
    } catch (e) {}
  }
  W.addEventListener('pagehide', exitNow);
  if (W.document && W.document.addEventListener) {
    W.document.addEventListener('visibilitychange', function () {
      if (W.document.visibilityState === 'hidden') exitNow(); else exitSent = false;
    });
  }

  W.WZAN = {
    track: track,
    screen: function (s) {
      var next = String(s || 'home'), prev = screen;
      screen = next;
      if (next === 'plan' && prev !== 'plan') track('plan_view');   // the plan page was opened (counted on the plan screen)
    }
  };
  if (W.document && W.document.readyState === 'loading') W.document.addEventListener('DOMContentLoaded', watchAds);
  else watchAds();
  setTimeout(function () { track('open'); }, 1500);   // after the first paint, never blocks it
})();
