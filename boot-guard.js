/* boot-guard.js (v1.9.169). Loaded before app.js and independent of it.
   Why: after an update the page could stay on the splash for ever (old and new files mixed: a stale shell cache, an old service worker still in charge,
   or an app.js that never reached the code that closes the splash). This file
   1. asks the service worker that controls the page which version it is; if that is not this page's version (window.APP_VER) the shell caches and
      workers are removed and the page reloads ONCE per browser session (online only; photos, catalog and notification data are kept);
   2. if the splash is still there after 7 s it does the same clean-up, and after 10 s it closes the splash by force, so the app is never hidden behind it. */
(function () {
  'use strict';
  var KEY = 'walls:heal', T0 = Date.now();
  /* v1.9.299: back from Bazaar with a one-time sign-in code. A reload now (new version found) would lose the code and the person had to sign in twice,
     so nothing may reload the page while BOOT.login is 1. BOOT.held() ends that: the update then waits until the app is in the background or opened again. */
  if (window.BOOT) {
    BOOT.login = /[?&](state=bz|bp=1)/.test(location.search) ? 1 : 0;
    BOOT.held = function () { if (BOOT.login) BOOT.login = 2; };
    if (BOOT.login) setTimeout(BOOT.held, 35000);
  }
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
        if (d && d.t === 'ver' && !(window.BOOT && BOOT.login) && window.APP_VER && d.v && d.v !== window.APP_VER) heal('worker ' + d.v + ' page ' + window.APP_VER);
      });
      var ask = function () { var c = navigator.serviceWorker.controller; if (c) c.postMessage({ t: 'version' }); };
      addEventListener('load', function () { setTimeout(ask, 1500); });
    }
  } catch (e) {}
  /* 2. splash: never hide the app behind it. v1.9.275: a slow start no longer deletes the cached app (that made a slow network much slower). */
  setTimeout(closeSplash, 7000);
  /* 3. v1.9.275: app.js sets window.APP_UP once the first screen is drawn. Until then only the grey placeholders show, so say what is
     happening and offer a retry; a file that failed to load says so at once; after 25 s try once more by itself. */
  var box = null, RK = 'walls:retry', broke = false;
  function en() { try { return window.LANG === 'en' || document.documentElement.lang === 'en'; } catch (e) { return false; } }
  /* the cached app is thrown away only when the network has just answered, so there is something to replace it with */
  function recover(why) {
    var done = false, go = function (ok) { if (done || window.APP_UP) return; done = true; if (!ok || !heal(why)) location.reload(); };
    try { fetch('index.html?probe=' + Date.now(), { cache: 'no-store' }).then(function (r) { go(r.ok); }, function () { go(false); }); } catch (e) { go(false); }
    setTimeout(function () { go(false); }, 4000);
  }
  function show(failed) {
    if (window.APP_UP || !document.body) return;
    failed = broke = broke || failed;
    closeSplash();
    if (!box) {
      box = document.createElement('div'); box.id = 'bootmsg'; box.setAttribute('role', 'alert');
      box.style.cssText = 'position:fixed;left:16px;right:16px;bottom:96px;z-index:2147483646;background:#26262e;color:#fff;border-radius:16px;padding:16px;text-align:center;font:600 15px/1.7 Vazirmatn,Tahoma,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)';
      var p = document.createElement('p'), b = document.createElement('button'); p.style.margin = '0 0 12px';
      b.style.cssText = 'border:0;border-radius:12px;background:#2ecc71;color:#06210f;font:inherit;padding:10px 28px';
      b.addEventListener('click', function () { b.disabled = true; recover('retry'); });
      box.appendChild(p); box.appendChild(b); document.body.appendChild(box);
    }
    box.firstChild.textContent = navigator.onLine === false ? (en() ? 'No internet connection' : 'اتصال اینترنت برقرار نیست')
      : failed ? (en() ? 'Part of the app did not load' : 'بخشی از برنامه بارگذاری نشد')
      : (en() ? 'The connection is slow. Still loading…' : 'اتصال کند است؛ هنوز در حال بارگذاری…');
    box.lastChild.textContent = en() ? 'Try again' : 'تلاش دوباره';
    if (window.APP_UP) hide();
  }
  function hide() { if (box && box.parentNode) box.parentNode.removeChild(box); box = null; }
  addEventListener('walls:up', hide);
  addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'SCRIPT' && /app\.js|supabase-lite|cloud-config|services\//.test(t.src || '')) setTimeout(function () { show(true); }, 0); }, true);
  addEventListener('online', function () { if (!window.APP_UP) recover('back online'); });
  setTimeout(function () { show(false); }, 8000);
  setTimeout(function () {
    if (window.APP_UP || navigator.onLine === false) return;
    var tried = '1'; try { tried = sessionStorage.getItem(RK); sessionStorage.setItem(RK, '1'); } catch (e) {}
    if (!tried) recover('not started after 25s');
  }, 25000);
})();
