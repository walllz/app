try{importScripts('cloud-config.js')}catch(e){}
try{const c=self.WALLS_CLOUD;if(c&&!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)([:\/]|$))/i.test(String(c.url||'')))self.WALLS_CLOUD=null}catch(e){} /* v1.9.84: never talk to a cloud url that is not https */
/* Wallzz service worker (v1.9.80, rewritten for speed and safety)
   Caches:  walls-<VER>   app shell (precache, replaced on every release)
            walls-pages   generated SEO pages opened by the user (max PAGES_MAX, oldest dropped)
            walls-data    data/*.json + content.js (kept across releases so the catalog is there offline right after an update)
            walls-img     wallpaper images (Supabase Storage + local images), max IMG_MAX, files over IMG_BYTES skipped
                          (v1.9.101: each wallpaper has three WebP sizes, so the limit went from 250 to 400 files)
            walls-known   notification bookkeeping (see below)
   Strategies: shell navigation = network first (2.5 s), then cached index.html, then offline.html
               SEO pages, terms, privacy = network first, own cached copy, then offline.html
               data / content.js / cloud-config.js = network first (3-3.5 s), then cached copy
               fonts, icons, app.js?v=, chunks/*.js?v= = cache first (their URL or the release changes when they do)
               everything else on this origin = stale-while-revalidate (the refresh is kept alive with waitUntil)
               Supabase images = cache first, fetched with CORS (opaque entries cost ~7 MB of quota each)
   Release: change VER here AND window.APP_VER + the app.js?v= tag in index.html (see README). */
const VER='1.9.118',V='walls-'+VER,PAGES='walls-pages',DATA='walls-data',IMG='walls-img',KEEP=[V,PAGES,DATA,IMG,'walls-known'];
const PAGES_MAX=60,IMG_MAX=400,IMG_BYTES=4e6,SHELL_MS=2500,DATA_MS=3500;
const SCOPE=self.registration.scope,U=p=>new URL(p,SCOPE).href;
/* CORE must all be there or the install fails (the old version keeps running); MORE is best effort */
const CORE=['index.html','app.js?v='+VER,'chunks/me.js?v='+VER,'errlog.js?v='+VER,'analytics.js?v='+VER,'rum.js?v='+VER,'offline.html','manifest.webmanifest','cloud-config.js','supabase-lite.js'];
const MORE=['icons/icon-192.png','icons/icon-512.png','icons/icon-144.png','icons/icon.svg','icons/maskable-512.png','icons/monochrome-512.png','icons/apple-touch-icon.png','fonts/vazirmatn-arabic-400.woff2','fonts/vazirmatn-latin-400.woff2','fonts/vazirmatn-arabic-600.woff2','fonts/vazirmatn-latin-600.woff2','fonts/vazirmatn-arabic-700.woff2','fonts/vazirmatn-latin-700.woff2','terms.html','privacy.html'];
const SBH=(()=>{try{return new URL(self.WALLS_CLOUD.url).hostname}catch(e){return''}})();

self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V),rq=p=>new Request(U(p),{cache:'reload'}); /* 'reload' = never fill the new cache from a stale HTTP cache */
  await c.addAll(CORE.map(rq));
  await Promise.allSettled(MORE.map(p=>c.add(rq(p))));
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  try{await self.registration.navigationPreload.enable()}catch(x){} /* the browser starts the page request while this worker boots */
  for(const k of await caches.keys())if(!KEEP.includes(k))await caches.delete(k);
  await self.clients.claim()})())});

/* ---- helpers ---- */
let puts=0;
async function trim(c,max){const k=await c.keys();for(let i=0;i<k.length-max;i++)await c.delete(k[i])}
async function put(name,key,res,max){try{const c=await caches.open(name);await c.put(key,res);if(max&&++puts%10===0)await trim(c,max)}catch(x){/* quota full or bad response: skip, never break the page */}}
const wait=ms=>new Promise(r=>setTimeout(()=>r(null),ms));
const offline=async()=>(await caches.match(U('offline.html')))||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
/* network first: answer with the network if it is fast and not a server error; otherwise the cached copy; a late network answer still refreshes the cache */
async function netFirst(e,req,o){
  const key=o.key||req,ms=o.ms||SHELL_MS;
  const net=(async()=>{const x=(o.pre&&await o.pre)||await fetch(req);if(x&&x.ok)e.waitUntil(put(o.name,key,x.clone(),o.max));return x})();
  const first=await Promise.race([net.catch(()=>null),wait(ms)]);
  if(first&&first.status<500)return first;
  const hit=await caches.match(key,{cacheName:o.name});
  if(hit)return hit;
  return first||await net.catch(()=>null)}
async function cacheFirst(e,req,name){
  const hit=await caches.match(req,{cacheName:name});if(hit)return hit;
  const x=await fetch(req);if(x&&x.ok)e.waitUntil(put(name,req,x.clone()));return x}
async function swr(e,req,name,max){
  const hit=await caches.match(req,{cacheName:name});
  const net=fetch(req).then(x=>{if(x&&x.ok)e.waitUntil(put(name,req,x.clone(),max));return x}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  return net}
async function imgRoute(e,r){
  const c=await caches.open(IMG),hit=await c.match(r.url);if(hit)return hit;
  try{const x=await fetch(new Request(r.url,{mode:'cors',credentials:'omit'}));
    if(x&&x.ok&&+(x.headers.get('content-length')||0)<IMG_BYTES)e.waitUntil(put(IMG,r.url,x.clone(),IMG_MAX));
    return x}catch(err){return fetch(r)}}
const DLK={w:'w-',c:'c-',a:'a-',collection:'cs-'};
function dlHash(p){const base=new URL(SCOPE).pathname;if(p.indexOf(base)===0)p=p.slice(base.length);const m=/^(w|c|a|collection)\/([^/]+)/.exec(p.replace(/^\/+/,''));return m?'#'+DLK[m[1]]+m[2]:''}
async function navRoute(e,r,u){
  const p=u.pathname,pre=e.preloadResponse;let x;
  if(/\/(terms|privacy)\.html$/.test(p))x=await netFirst(e,r,{name:V,key:U(p.split('/').pop()),pre});
  else if(/\/(c|w|a|collection)\/./.test(p)){x=await netFirst(e,r,{name:PAGES,key:r.url,pre,max:PAGES_MAX}); /* generated pages never replace the app shell */
    /* offline and never opened: the app (cached) can still open that wallpaper / category / author / collection, so send the visitor into it instead of an error page */
    if(!x){const h=dlHash(p);if(h&&await caches.match(U('index.html')))return Response.redirect(SCOPE+h,302)}}
  else x=await netFirst(e,r,{name:V,key:U('index.html'),pre,ms:SHELL_MS});
  return x||offline()}

self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;
  const u=new URL(r.url);if(u.protocol!=='http:'&&u.protocol!=='https:')return;
  if(SBH&&u.hostname===SBH){if(r.destination==='image'&&u.pathname.indexOf('/storage/v1/object/public/')===0)e.respondWith(imgRoute(e,r).catch(()=>Response.error()));return}
  if(u.origin!==location.origin)return;
  const p=u.pathname;
  if(/\/admin\.html$/.test(p))return; /* the admin panel is its own page: never cached, never the app shell */
  if(r.mode==='navigate'){e.respondWith(navRoute(e,r,u).catch(offline));return}
  let h;
  if(/\/(data\/[^/]+\.json|content\.js)$/.test(p))h=netFirst(e,r,{name:DATA,ms:DATA_MS});
  else if(/\/cloud-config\.js$/.test(p))h=netFirst(e,r,{name:V,ms:DATA_MS});
  else if(/\/(fonts|icons)\//.test(p)||(/\/(app|errlog)\.js$/.test(p)&&u.search)||(/\/chunks\/[^/]+\.js$/.test(p)&&u.search))h=cacheFirst(e,r,V);
  else if(r.destination==='image')h=swr(e,r,IMG,IMG_MAX);
  else h=swr(e,r,V);
  e.respondWith(h.then(x=>x||Response.error()).catch(()=>Response.error()))});
self.addEventListener('message',e=>{if(e.data&&e.data.t==='version'&&e.source)e.source.postMessage({t:'ver',v:VER})});

/* ---------- notifications ----------
   The page tells us which notification ids it already knows ({t:'known'}), so a background check never repeats them.
   Background checks need Periodic Background Sync (installed Chromium apps) or a real Web Push server ('push' below). */
const KNOWN='walls-known',KEY='/__known';
async function getKnown(){try{const c=await caches.open(KNOWN),r=await c.match(KEY);return r?await r.json():[]}catch(e){return[]}}
async function setKnown(ids){try{const c=await caches.open(KNOWN);await c.put(KEY,new Response(JSON.stringify([...new Set(ids)].slice(-300))))}catch(e){}}
self.addEventListener('message',e=>{const d=e.data||{};if(d.t==='known'&&Array.isArray(d.ids))e.waitUntil(getKnown().then(k=>setKnown([...k,...d.ids])));
  if(d.t==='auto')e.waitUntil(setAuto(d))});
/* automatic wallpaper change: the page tells us when the next change is due; a background check announces it */
const AKEY='/__auto';
async function getAuto(){try{const c=await caches.open(KNOWN),r=await c.match(AKEY);return r?await r.json():null}catch(e){return null}}
async function setAuto(a){try{const c=await caches.open(KNOWN);await c.put(AKEY,new Response(JSON.stringify(a)))}catch(e){}}
/* sent by a real push (force=true, right away) or, when no push came, by Periodic Background Sync once the due time has passed; both move the due time on, so the same wallpaper is never announced twice */
async function checkAuto(force){const a=await getAuto();if(!a||!a.on||a.sys===false||Notification.permission!=='granted'||(!force&&(!a.due||a.due>Date.now())))return;
  if(a.wifi){try{const c=self.navigator.connection;if(c&&c.type==='cellular')return}catch(e){}}
  a.due=Date.now()+(a.every||864e5);await setAuto(a);
  const o={body:a.body||'برای دیدن و تنظیم والپیپر بعدی لمس کنید',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'walls-auto',data:{go:'next',wid:a.wid||''},actions:[{action:'dl',title:a.dl||'دانلود'}]};if(a.img)o.image=a.img;
  await self.registration.showNotification(a.title||'والپیپر جدید آماده است',o)}
async function checkNew(){
  let c;const cl=self.WALLS_CLOUD;
  if(cl&&cl.url&&cl.anonKey){try{const r=await fetch(cl.url.replace(/\/$/,'')+'/rest/v1/rpc/notifications_json',{method:'POST',headers:Object.assign({apikey:cl.anonKey,'Content-Type':'application/json'},/^eyJ/.test(cl.anonKey)?{Authorization:'Bearer '+cl.anonKey}:{}),body:'{}'});if(!r.ok)return;c={notifications:await r.json()}}catch(e){return}}
  else{try{const r=await fetch('content.js',{cache:'no-cache'});if(!r.ok)return;const t=await r.text(),k='window.WALLS_CONTENT=',i=t.indexOf(k);if(i<0)throw 0;c=JSON.parse(t.slice(i+k.length).trim().replace(/;\s*$/,''))}catch(e){return}}
  if(!c||!Array.isArray(c.notifications)||Notification.permission!=='granted')return;
  const known=await getKnown(),now=Date.now(),fresh=c.notifications.filter(n=>n&&n.id&&!known.includes(String(n.id))&&n.sys!==false&&(!n.aud||n.aud==='all')&&(!n.date||Date.parse(n.date)<=now)&&(!n.exp||Date.parse(n.exp)>now));
  for(const n of fresh.slice(0,3))await self.registration.showNotification(n.title||'Wallzz',{body:n.body||'',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'walls-'+n.id,data:{id:String(n.id)}});
  await setKnown([...known,...c.notifications.map(n=>String(n.id))])}
self.addEventListener('periodicsync',e=>{if(e.tag==='walls-notifs')e.waitUntil(Promise.all([checkNew(),checkAuto()]))});
/* Web Push (v1.9.82). Payload from the send-push Edge Function: {id,title,body,type,link}. A tap opens the notification (#n-<id>) like the in-app list does.
   Chrome lets a push pass without a visible notification only while a window of the app is visible and focused - then the page just refreshes its list. */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  if(d&&(d.t==='auto'||d.auto)){e.waitUntil(checkAuto(true));return}
  e.waitUntil((async()=>{
    const l=await clients.matchAll({type:'window',includeUncontrolled:true});
    if(l.some(c=>c.visibilityState==='visible'&&c.focused)){l.forEach(c=>c.postMessage({t:'npull'}));return}
    const id=d.id?String(d.id):'';
    await self.registration.showNotification(d.title||'Wallzz',{body:d.body||'',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:id?'walls-'+id:'walls-push',dir:'auto',data:{id}});
    if(id)await setKnown([...(await getKnown()),id])})())});
/* the browser renewed or dropped our subscription: subscribe again and tell the server (no sign-in token here, the functions accept the public key) */
const b64u2u8=s=>{const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
const u8b64u=b=>{let s='';new Uint8Array(b).forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
async function rpcAnon(fn,args){const cl=self.WALLS_CLOUD;return fetch(cl.url.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers:Object.assign({apikey:cl.anonKey,'Content-Type':'application/json'},/^eyJ/.test(cl.anonKey)?{Authorization:'Bearer '+cl.anonKey}:{}),body:JSON.stringify(args)})}
self.addEventListener('pushsubscriptionchange',e=>e.waitUntil((async()=>{const cl=self.WALLS_CLOUD;if(!cl||!cl.url||!cl.anonKey||!cl.vapidKey||Notification.permission!=='granted')return;
  let s=e.newSubscription;
  if(!s){try{s=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u2u8(cl.vapidKey)})}catch(x){return}}
  await rpcAnon('save_push_subscription',{p_endpoint:s.endpoint,p_p256dh:u8b64u(s.getKey('p256dh')),p_auth:u8b64u(s.getKey('auth'))});
  if(e.oldSubscription&&e.oldSubscription.endpoint!==s.endpoint)await rpcAnon('delete_push_subscription',{p_endpoint:e.oldSubscription.endpoint}).catch(()=>{})})().catch(()=>{})));
self.addEventListener('notificationclick',e=>{e.notification.close();const dt=e.notification.data||{},id=dt.id||'',wid=dt.wid||'',go=(e.action==='dl'&&dt.go==='next')?'dl':(dt.go||'');
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));
    if(c){c.focus();if(go)c.postMessage({t:'nopen',go,wid});else if(id)c.postMessage({t:'nopen',id});return}
    return clients.openWindow('./index.html#'+((go==='next'||go==='dl')?go+(wid?'-'+wid:''):id?'n-'+id:'notifs'))}))});

/* ---------- background sync (outbox) ----------
   What is queued: user reports (table 'reports'). The page hands the row over ({t:'queue'}), it is kept in IndexedDB ('walls-outbox')
   and sent with the public (publishable) key as soon as the browser reports a connection - even when the app was closed in the meantime.
   Rows are sent with user_id=null because the service worker has no sign-in token (the 'reports' policy allows that).
   Browsers without Background Sync (Safari, Firefox) get the same flush when the page comes back online or opens ({t:'flush'}).
   'walls-user' only wakes an open page so it can push the user's favorites / collections / settings (SYNC in app.js); it needs the sign-in token, which lives in the page. */
const OB='walls-outbox',OB_TABLES=['reports'],OB_MAX_AGE=7*864e5;
function odb(){return new Promise((ok,no)=>{const q=indexedDB.open(OB,1);q.onupgradeneeded=()=>q.result.createObjectStore('q',{keyPath:'id',autoIncrement:true});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}
async function otx(mode,fn){const d=await odb();try{return await new Promise((ok,no)=>{const t=d.transaction('q',mode);let out;const r=fn(t.objectStore('q'));if(r)r.onsuccess=()=>{out=r.result};t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)})}finally{d.close()}}
const oAdd=it=>otx('readwrite',s=>s.add(it)),oAll=()=>otx('readonly',s=>s.getAll()),oDel=id=>otx('readwrite',s=>s.delete(id));
async function tellPages(m){try{(await clients.matchAll({type:'window',includeUncontrolled:true})).forEach(c=>c.postMessage(m))}catch(e){}}
async function flush(){const cl=self.WALLS_CLOUD;if(!cl||!cl.url||!cl.anonKey)return 0;
  const items=(await oAll())||[];let sent=0,again=false;
  for(const it of items){
    if(!OB_TABLES.includes(it.table)||Date.now()-(it.at||0)>OB_MAX_AGE){await oDel(it.id);continue}
    try{const r=await fetch(cl.url.replace(/\/$/,'')+'/rest/v1/'+it.table,{method:'POST',headers:Object.assign({apikey:cl.anonKey,'Content-Type':'application/json',Prefer:'return=minimal'},/^eyJ/.test(cl.anonKey)?{Authorization:'Bearer '+cl.anonKey}:{}),body:JSON.stringify([it.row])});
      if(r.ok){await oDel(it.id);sent++}
      else if(r.status>=400&&r.status<500&&r.status!==408&&r.status!==429)await oDel(it.id); /* the server refused it for good: do not retry forever */
      else again=true}
    catch(e){again=true}}
  if(sent)tellPages({t:'outbox',sent});
  if(again)throw new Error('outbox: retry later');
  return sent}
let FL=null;const flushOnce=()=>FL||(FL=flush().finally(()=>{FL=null}));
self.addEventListener('sync',e=>{if(e.tag==='walls-outbox')e.waitUntil(flushOnce());else if(e.tag==='walls-user')e.waitUntil(tellPages({t:'bgsync'}))});
self.addEventListener('message',e=>{const d=e.data||{};
  if(d.t==='queue'&&OB_TABLES.includes(d.table)&&d.row&&typeof d.row==='object'){
    e.waitUntil(oAdd({table:d.table,row:Object.assign({},d.row,{user_id:null}),at:Date.now()}).then(()=>{
      if(self.registration.sync)return self.registration.sync.register('walls-outbox').catch(()=>flushOnce().catch(()=>{}));
      return flushOnce().catch(()=>{})}).catch(()=>{}))}
  else if(d.t==='flush')e.waitUntil(flushOnce().catch(()=>{}))});
