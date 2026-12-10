/* Wallzz errlog.js - tiny error reporter (quality step 2, v1.9.89). No dependencies, ES5.
   Sends JavaScript errors, unhandled promise rejections, failed images/scripts of our own site and failed API calls (5xx)
   to the client_errors table (supabase/migrations/008_error_tracking.sql). Needs cloud-config.js.
   Privacy: no user id, no IP, no e-mail, no full user-agent string; addresses lose their query string and hash;
   tokens and e-mail addresses are removed from messages and stacks. Off when the browser sends Do Not Track / Global Privacy Control,
   on localhost, in the admin preview (?preview=1) and with ?noerrlog=1.
   Volume: same error at most once per device per day, at most 5 per page load, nothing while offline.
   App code can report by hand:  window.WZERR.report('api', 'what happened', {src:'/app.js', line:12}) */
(function () {
  var W = window, L = W.location, cfg = W.WALLS_CLOUD || {};
  var base = String(cfg.url || '').replace(/\/+$/, ''), key = cfg.anonKey;
  if (!base || !key || !/^https:\/\//i.test(base)) return;
  if (/^(localhost|127(\.\d+){3}|\[::1\]|[^.]+\.local)$/.test(L.hostname)) return;
  if (/[?&](preview|noerrlog)=1/.test(L.search)) return;
  try { if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return; } catch (e) {}

  var MAX_PAGE = 5, MAX_DAY = 15, seen = {}, sent = 0, SK = 'walls:eq';
  var NOISE = /ResizeObserver loop|^Script error\.?$|Failed to fetch|Load failed|NetworkError|network error|AbortError|aborted|cancell?ed|Non-Error promise rejection/i;
  var HOSTS = ['w', 'col', 'popular', 'me', 'search', 'admin'];
  var baseHost = ''; try { baseHost = new URL(base).host; } catch (e) {}

  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }

  /* remove anything that could identify a person or open an account */
  function scrub(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/(https?:\/\/[^\s?#)'"]+)[?#][^\s:)'"]*/g, '$1');               // query strings and hashes of addresses (keeps :line:col)
    s = s.split(L.origin).join('');
    s = s.replace(/eyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]*/g, '[token]');                   // JWT
    s = s.replace(/sb_(publishable|secret)_\w+/gi, '[key]');
    s = s.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]');
    s = s.replace(/(access_token|refresh_token|token|apikey|password)=[^&\s]+/gi, '$1=[x]');
    s = s.replace(/[A-Za-z0-9_-]{40,}/g, '[long]');                                  // other long opaque strings
    return s;
  }

  function hash(s) {                                                               // djb2 -> base36
    var h = 5381, i;
    for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function pathOf(u) {                                                             // own-origin path of a script address, '' for other origins
    try { var x = new URL(u, L.href); return x.origin === L.origin ? x.pathname : ''; } catch (e) { return ''; }
  }

  function page() {
    var m = /^#([a-z]+)/.exec(L.hash || ''), h = m && HOSTS.indexOf(m[1]) >= 0 ? '#' + m[1] : '';
    return clip(L.pathname + h, 200);
  }

  function ua() {
    var u = navigator.userAgent || '', b = '', o = '', m;
    if ((m = /Edg\/(\d+)/.exec(u))) b = 'Edge ' + m[1];
    else if ((m = /OPR\/(\d+)/.exec(u))) b = 'Opera ' + m[1];
    else if ((m = /SamsungBrowser\/(\d+)/.exec(u))) b = 'Samsung ' + m[1];
    else if ((m = /(Firefox|FxiOS)\/(\d+)/.exec(u))) b = 'Firefox ' + m[2];
    else if ((m = /(Chrome|CriOS)\/(\d+)/.exec(u))) b = 'Chrome ' + m[2];
    else if ((m = /Version\/(\d+).*Safari/.exec(u))) b = 'Safari ' + m[1];
    if ((m = /Android (\d+)/.exec(u))) o = 'Android ' + m[1];
    else if ((m = /OS (\d+)[_\d]* like Mac OS X/.exec(u))) o = 'iOS ' + m[1];
    else if (/Windows/.test(u)) o = 'Windows';
    else if (/Mac OS X/.test(u)) o = 'macOS';
    else if (/Linux/.test(u)) o = 'Linux';
    return clip(b + (b && o ? ' / ' : '') + o, 80) || null;
  }

  function pwa() {
    try { return !!((W.matchMedia && W.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true); } catch (e) { return null; }
  }

  function allow(fp) {                                                             // once per device per day, few per page load
    if (seen[fp] || sent >= MAX_PAGE) return false;
    try {
      var d = new Date().toISOString().slice(0, 10), s = JSON.parse(localStorage.getItem(SK) || '{}');
      if (s.d !== d || !s.f) s = { d: d, f: [] };
      if (s.f.indexOf(fp) >= 0 || s.f.length >= MAX_DAY) return false;
      s.f.push(fp); localStorage.setItem(SK, JSON.stringify(s));
    } catch (e) {}
    seen[fp] = 1; sent++;
    return true;
  }

  function post(o) {
    try {
      var h = { 'Content-Type': 'application/json', apikey: key, Prefer: 'return=minimal' };
      if (/^eyJ/.test(key)) h.Authorization = 'Bearer ' + key;
      fetch(base + '/rest/v1/client_errors', { method: 'POST', headers: h, body: JSON.stringify(o), keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  /* kind: error | rejection | resource | api | sw ;  x: {src, line, col, stack, fpExtra} */
  function report(kind, msg, x) {
    try {
      x = x || {};
      if (navigator.onLine === false) return;
      msg = clip(scrub(msg), 300).replace(/^\s+|\s+$/g, '');
      if (!msg || (kind !== 'resource' && NOISE.test(msg))) return;
      var src = clip(x.src ? (pathOf(x.src) || scrub(x.src)) : '', 200) || null;
      var fp = hash(kind + '|' + msg.toLowerCase().replace(/\d+/g, '0').slice(0, 120) + '|' + (src || '') + '|' + (x.line || 0) + '|' + (x.fpExtra || ''));
      if (!allow(fp)) return;
      var v = String(W.APP_VER || '');
      post({
        kind: kind, fp: fp, msg: msg, src: src,
        line: x.line > 0 ? Math.min(+x.line, 1e7) | 0 : null, col: x.col > 0 ? Math.min(+x.col, 1e7) | 0 : null,
        stack: x.stack ? clip(scrub(x.stack), 2000) : null,
        path: page(), app_ver: /^\d{1,3}(\.\d{1,3}){1,2}$/.test(v) ? v : null,
        ua: ua(), lang: clip(document.documentElement.lang || navigator.language || '', 10) || null, pwa: pwa()
      });
    } catch (e) {}
  }

  function frame(stack) {                                                          // first frame inside our own files -> src / line
    var m = /(\/[\w.\-\/]+\.js)[^\s:)]*:(\d+)(?::\d+)?/.exec(String(stack || ''));
    return m ? { src: m[1], line: +m[2] } : {};
  }

  W.addEventListener('error', function (e) {
    try {
      var t = e && e.target;
      if (t && t !== W && t.tagName) {                                             // a file failed to load
        var tag = String(t.tagName).toLowerCase(), u = t.src || t.href || '';
        if (!/^(img|script|link)$/.test(tag) || !u) return;
        var x = new URL(u, L.href);
        if (x.origin !== L.origin && x.host !== baseHost) return;                  // ad networks and the like are not ours
        report('resource', tag + ' failed to load: ' + x.host.replace(L.host, '') + x.pathname.replace(/[^/]*$/, ''), { fpExtra: tag + x.host });
        return;
      }
      var st = e.error && e.error.stack, fr = frame(st);
      if (e.filename && !pathOf(e.filename)) return;                               // a script of another site (ads, extensions)
      report('error', e.message || (e.error && e.error.message) || '', { src: e.filename || fr.src, line: e.lineno || fr.line, col: e.colno, stack: st });
    } catch (x) {}
  }, true);

  W.addEventListener('unhandledrejection', function (e) {
    try {
      var r = e && e.reason, st = r && r.stack, fr = frame(st);
      var msg = (r && r.message) || (typeof r === 'string' ? r : 'Unhandled promise rejection');
      report('rejection', msg, { src: fr.src, line: fr.line, stack: st });
    } catch (x) {}
  });

  W.WZERR = { report: report };
})();
