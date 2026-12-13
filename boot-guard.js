/* boot-guard.js (v1.9.169). Loaded before app.js and independent of it.
   Why: after an update the page could stay on the splash for ever (old and new files mixed: a stale shell cache, an old service worker still in charge,
   or an app.js that never reached the code that closes the splash). This file
   1. asks the service worker that controls the page which version it is; if that is not this page's version (window.APP_VER) the shell caches and
      workers are removed and the page reloads ONCE per browser session (online only; photos, catalog and notification data are kept);
   2. if the splash is still there after 7 s it does the same clean-up, and after 10 s it closes the splash by force, so the app is never hidden behind it. */
(function () {
  'use strict';
  var KEY = 'walls:heal', T0 = Date.now();
  function ss(v) { try { if (v === undefined) return sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, v); } catch (e) { return '1'; } }
  function closeSplash() {
    var s = document.getElementById('splash');
    if (!s) return;
    try { if (window.BOOT) window.BOOT.done = 1; } catch (e) {}
    s.classList.add('out');
    s.style.opacity = '0'; s.style.visibility = 'hidden'; s.style.pointerEvents = 'none';
    try { dispatchEvent(new Event('walls:splashgone')); } catch (e) {}
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 1000);
  }
  function heal(why) {
    if (ss() || navigator.onLine === false) return false;   /* once per session, never offline */
    ss('1');
    try { window.WZERR && window.WZERR.report && window.WZERR.report('boot', 'heal: ' + why); } catch (e) {}
    var jobs = [];
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations)
        jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
      if (window.caches && caches.keys)   /* only the versioned shell caches (walls-1.9.x); images, data, pages and notification state stay */
        jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^walls-\d/.test(k); }).map(function (k) { return caches.delete(k); })); }));
    } catch (e) {}
    var done = false, go = function () { if (done) return; done = true; location.reload(); };
    Promise.all(jobs).then(go, go);
    setTimeout(go, 2500);
    return true;
  }
  /* 1. version of the worker in charge */
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function (e) {
        var d = e.data;
        if (d && d.t === 'ver' && window.APP_VER && d.v && d.v !== window.APP_VER) heal('worker ' + d.v + ' page ' + window.APP_VER);
      });
      var ask = function () { var c = navigator.serviceWorker.controller; if (c) c.postMessage({ t: 'version' }); };
      addEventListener('load', function () { setTimeout(ask, 1500); });
    }
  } catch (e) {}
  /* 2. splash watchdog */
  setTimeout(function () { if (document.getElementById('splash') && !heal('splash 7s')) closeSplash(); }, 7000);
  setTimeout(closeSplash, 10000);
})();
