try{importScripts('cloud-config.js')}catch(e){}
try{const c=self.WALLS_CLOUD;if(c&&!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)([:\/]|$))/i.test(String(c.url||'')))self.WALLS_CLOUD=null}catch(e){} /* v1.9.84: never talk to a cloud url that is not https */
/* Wallzz service worker (v1.9.80, rewritten for speed and safety)
   Caches:  walls-<VER>   app shell (precache, replaced on every release)
            walls-pages   generated SEO pages opened by the user (max PAGES_MAX, oldest dropped)
            walls-data    data/*.json + content.js (kept across releases so the catalog is there offline right after an update)
            walls-img     wallpaper images, byte budget with LRU (see imgPut / imgEvict; index /__imgidx in walls-known)
                          (v1.9.101: each wallpaper has three WebP sizes, so the limit went from 250 to 400 files; v1.9.164: a browser stores either the AVIF or the WebP size of a picture, not both)
            walls-known   notification bookkeeping (see below)
   Strategies: shell navigation = network first (2.5 s), then cached index.html, then offline.html
               SEO pages, terms, privacy = network first, own cached copy, then offline.html
               data / content.js / cloud-config.js = network first (3-3.5 s), then cached copy
               fonts, icons, app.js?v=, chunks/*.js?v= = cache first (their URL or the release changes when they do)
               everything else on this origin = stale-while-revalidate (the refresh is kept alive with waitUntil)
               Supabase images = cache first, fetched with CORS (opaque entries cost ~7 MB of quota each)
   Release: change VER here AND window.APP_VER + the app.js?v= tag in index.html (see README). */
const VER='1.9.292',V='walls-'+VER,PAGES='walls-pages',DATA='walls-data',IMG='walls-img',KEEP=[V,PAGES,DATA,IMG,'walls-known'];
const PAGES_MAX=60,IMG_MAX=400,IMG_BYTES=4e6,SHELL_MS=2500,DATA_MS=3500;
const SCOPE=self.registration.scope,U=p=>new URL(p,SCOPE).href;
/* CORE must all be there or the install fails (the old version keeps running); MORE is best effort */
const CORE=['index.html','app.js?v='+VER,'chunks/me.js?v='+VER,'errlog.js?v='+VER,'analytics.js?v='+VER,'rum.js?v='+VER,'styles.css?v='+VER,'i18n-en.js?v=1.9.292','boot-guard.js?v='+VER,'services/catalog-source.js?v='+VER,'services/image-loader.js?v='+VER,'services/color.js?v='+VER,'chunks/share.js?v='+VER,'chunks/celebrate.js?v='+VER,'bazaar-pay.js?v='+VER,'offline.html','manifest.webmanifest','cloud-config.js','supabase-lite.js','data/catalog.json'];
const MORE=['icons/icon-192.png','icons/badge-96.png','icons/icon-512.png','icons/icon-144.png','icons/icon.svg','icons/maskable-512.png','icons/monochrome-512.png','icons/apple-touch-icon.png','fonts/vazirmatn-arabic-400.woff2','fonts/vazirmatn-latin-400.woff2','fonts/vazirmatn-arabic-600.woff2','fonts/vazirmatn-latin-600.woff2','fonts/vazirmatn-arabic-700.woff2','fonts/vazirmatn-latin-700.woff2','terms.html','privacy.html','manifest-en.webmanifest'];
const SBH=(()=>{try{return new URL(self.WALLS_CLOUD.url).hostname}catch(e){return''}})();

self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V),rq=p=>new Request(U(p),{cache:'reload'}); /* 'reload' = never fill the new cache from a stale HTTP cache */
  /* v1.9.188: only the app shell must be there. data/catalog.json, cloud-config.js and supabase-lite.js are best effort: a missing one (for example a deployment without data/catalog.json) used to make addAll reject, so the new worker never installed and the update check said "new version found but not installed". A failed shell download is retried once before the install gives up. */
  const SOFT=['data/catalog.json','cloud-config.js','supabase-lite.js'],MUST=CORE.filter(p=>!SOFT.includes(p.split('?')[0])).map(rq);
  try{await c.addAll(MUST)}catch(err){await wait(1500);await c.addAll(CORE.filter(p=>!SOFT.includes(p.split('?')[0])).map(rq))}
  await Promise.allSettled(SOFT.map(p=>c.add(rq(p))));
  await Promise.allSettled(MORE.map(p=>c.add(rq(p))));
  // data/catalog.json is also stored in the dedicated data cache because data requests use net-first there.
  const seed=await c.match(U('data/catalog.json'));
  if(seed){await put(DATA,U('data/catalog.json'),seed.clone());await warmOfflineImages(seed.clone())}
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  try{await self.registration.navigationPreload.enable()}catch(x){} /* the browser starts the page request while this worker boots */
  for(const k of await caches.keys())if(!KEEP.includes(k))await caches.delete(k);
  try{await imgPrune()}catch(x){}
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
/* ---- v1.9.127: byte-based image cache ----
   Every stored image has a row in an index ({b: bytes, c: class, t: last use}), kept in walls-known as /__imgidx.
   Classes: 2 = thumbnail (-w360), 1 = preview (-w720, or an older single file under IMG_BYTES), 0 = large preview (-w1080).
   Full-size files (large single images, the download/wallpaper source) are not stored; they come from the network.
   The budget is in bytes: 20% of the origin quota, between 40 and 300 MB, halved when free space is short.
   Over budget, the cache drops class 0 first, then 1, and thumbnails last; inside a class, least recently used first. */
const IMG_IDX='/__imgidx',IMGB={idx:null,bud:0,bt:0},IDXQ={on:0};
function imgClass(u){if(/-w360\.(webp|avif)(\?|$)/.test(u))return 2;if(/-w720\.(webp|avif)(\?|$)/.test(u))return 1;if(/-w1080\.(webp|avif)(\?|$)/.test(u))return 0;return -1} /* v1.9.164: AVIF siblings share the size classes of the WebP ones */
async function imgIdx(){if(IMGB.idx)return IMGB.idx;try{const c=await caches.open(KNOWN),r=await c.match(IMG_IDX);IMGB.idx=r?await r.json():{}}catch(e){IMGB.idx={}}return IMGB.idx}
async function imgIdxSave(){try{const c=await caches.open(KNOWN);await c.put(IMG_IDX,new Response(JSON.stringify(IMGB.idx||{})))}catch(e){}}
async function imgBudget(){if(IMGB.bud&&Date.now()-IMGB.bt<6e5)return IMGB.bud;let q=0,u=0;try{const e=await navigator.storage.estimate();q=e.quota||0;u=e.usage||0}catch(x){}
  let b=q?Math.min(300e6,Math.max(40e6,q*0.2)):100e6;const free=q-u;if(q&&free<300e6)b=Math.min(b,Math.max(20e6,free*0.3));IMGB.bud=b;IMGB.bt=Date.now();return b}
async function imgEvict(c){const I=await imgIdx(),bud=await imgBudget();let tot=0;for(const k in I)tot+=I[k].b;if(tot<=bud)return;
  const order=Object.keys(I).sort((a,b)=>I[a].c-I[b].c||I[a].t-I[b].t);
  for(const u of order){if(tot<=bud)break;try{await c.delete(u)}catch(e){}tot-=I[u].b;delete I[u]}}
async function imgPut(c,url,res){const k=imgClass(url);let b=+(res.headers.get('content-length')||0);if(!b)b=(await res.clone().blob()).size;
  if(k<0&&b>=IMG_BYTES)return;const cls=k<0?1:k;await c.put(url,res);const I=await imgIdx();I[url]={b:b,c:cls,t:Date.now()};await imgEvict(c);await imgIdxSave()}
function imgTouch(e,url){const I=IMGB.idx;if(!I||!I[url])return;I[url].t=Date.now();if(!IDXQ.on){IDXQ.on=1;e.waitUntil(new Promise(r=>setTimeout(r,2000)).then(()=>{IDXQ.on=0;return imgIdxSave()}))}}
/* v1.9.279: a picture can be replaced under the same address. Once per worker run a cached one is checked again. */
const IMGSEEN=new Set();
function imgFresh(e,c,url,old){if(IMGSEEN.has(url))return;IMGSEEN.add(url);const h=(x,k)=>x.headers.get(k);
  e.waitUntil(fetch(new Request(url,{mode:'cors',credentials:'omit',cache:'no-cache'})).then(x=>{if(x&&x.ok&&(h(x,'last-modified')!==h(old,'last-modified')||h(x,'content-length')!==h(old,'content-length')))return imgPut(c,url,x)}).catch(()=>{}))}
async function imgRoute(e,r){
  const c=await caches.open(IMG),hit=await c.match(r.url);if(hit){await imgIdx();imgTouch(e,r.url);imgFresh(e,c,r.url,hit.clone());return hit}
  try{const x=await fetch(new Request(r.url,{mode:'cors',credentials:'omit'}));
    if(x&&x.ok)e.waitUntil(imgPut(c,r.url,x.clone()).catch(()=>{}));
    return x}catch(err){return fetch(r)}}
async function swrImg(e,r){const c=await caches.open(IMG),hit=await c.match(r.url);
  const net=fetch(r).then(x=>{if(x&&x.ok)e.waitUntil(imgPut(c,r.url,x.clone()).catch(()=>{}));return x}).catch(()=>null);
  if(hit){await imgIdx();imgTouch(e,r.url);e.waitUntil(net);return hit}return net}
async function imgPrune(){const c=await caches.open(IMG);let has=false;try{const k=await caches.open(KNOWN);has=!!(await k.match(IMG_IDX))}catch(e){}
  if(!has){for(const u of await c.keys())await c.delete(u);IMGB.idx={};await imgIdxSave();return} /* first run with the byte index: images cached by older versions have no row, so they are dropped once */
  const I=await imgIdx(),old=Date.now()-45*864e5;for(const u in I)if(I[u].t<old){try{await c.delete(u)}catch(e){}delete I[u]}await imgIdxSave()}
/* Best-effort first-run offline seed: four small, non-video thumbnails from the public catalog.
   The metadata is required for install; image failures never block the service-worker install. */
const OFFLINE_IMAGE_SEED=4,OFFLINE_IMAGE_MAX_BYTES=450000;
async function warmOfflineImages(response){
  try{
    const catalog=await response.json(),walls=Array.isArray(catalog.wallpapers)?catalog.wallpapers:[],urls=[];
    for(const w of walls){
      if(!w||/video|movie/i.test(String(w.type||'')))continue;
      const m=w.media||{},raw=m.thumb||m.poster||m.main||m.day||m.lock||m.home;
      if(!raw)continue;
      try{const u=new URL(raw,SCOPE);if(u.protocol!=='https:'||(u.origin!==location.origin&&(!SBH||u.hostname!==SBH))||urls.includes(u.href))continue;urls.push(u.href)}catch(e){}
      if(urls.length>=OFFLINE_IMAGE_SEED)break;
    }
    const c=await caches.open(IMG);
    const fetched=await Promise.all(urls.map(async url=>{
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),3000);
      try{
        const r=await fetch(new Request(url,{mode:'cors',credentials:'omit',signal:ctl.signal}));
        if(!r.ok||r.type==='opaque'||!String(r.headers.get('content-type')||'').toLowerCase().startsWith('image/'))return null;
        const blob=await r.clone().blob();
        if(!blob.size||blob.size>OFFLINE_IMAGE_MAX_BYTES)return null;
        return {url,response:r.clone()};
      }catch(e){return null}finally{clearTimeout(timer)}
    }));
    // Cache writes are serial so the byte/LRU index remains consistent.
    for(const item of fetched)if(item)await imgPut(c,item.url,item.response).catch(()=>{});
  }catch(e){/* Offline metadata is still cached; thumbnails are an optional enhancement. */}
}
const DLK={w:'w-',c:'c-',a:'a-',collection:'cs-',color:'cc-'};
function dlHash(p){const base=new URL(SCOPE).pathname;if(p.indexOf(base)===0)p=p.slice(base.length);const m=/^(w|c|a|collection|color)\/([^/]+)/.exec(p.replace(/^\/+/,''));return m?'#'+DLK[m[1]]+m[2]:''}
async function navRoute(e,r,u){
  const p=u.pathname,pre=e.preloadResponse;let x;
  if(/\/(terms|privacy|unsubscribe)\.html$/.test(p))x=await netFirst(e,r,{name:V,key:U(p.split('/').pop()),pre});
  else if(/\/(c|w|a|collection|color)\/.|\/(static|24h|live|duo|categories|blog)\//.test(p)){x=await netFirst(e,r,{name:PAGES,key:r.url,pre,max:PAGES_MAX}); /* generated pages never replace the app shell */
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
  if(/\/(data\/[^/]+\.json|content\.js|share-ads\.json)$/.test(p)){const fr=u.searchParams.has('r'); /* v1.9.137: ?r= = an explicit refresh (pull down): wait longer for the network and keep one cache entry per file */
    h=netFirst(e,r,{name:DATA,ms:fr?12000:DATA_MS,key:u.origin+u.pathname})}
  else if(/\/cloud-config\.js$/.test(p))h=netFirst(e,r,{name:V,ms:DATA_MS});
  else if(/\/(fonts|icons)\//.test(p)||(/\/(app|errlog)\.js$/.test(p)&&u.search)||(/\/styles\.css$/.test(p)&&u.search)||(/\/chunks\/[^/]+\.js$/.test(p)&&u.search))h=cacheFirst(e,r,V);
  else if(r.destination==='image')h=swrImg(e,r);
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
  if(a.wifi){try{const c=self.navigator.connection;if(c&&['cellular','bluetooth','wimax','none'].includes(c.type))return}catch(e){}}
  a.due=Date.now()+(a.every||864e5);await setAuto(a);
  const o={body:a.body||'برای دیدن و تنظیم والپیپر بعدی لمس کنید',icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'walls-auto',data:{go:'next',wid:a.wid||''},actions:[{action:'dl',title:a.dl||'دانلود'}]};if(a.img)o.image=a.img;
  await self.registration.showNotification(a.title||'والپیپر جدید آماده است',o)}
async function checkNew(){
  let c;const cl=self.WALLS_CLOUD;
  if(cl&&cl.url&&cl.anonKey){try{const r=await fetch(cl.url.replace(/\/$/,'')+'/rest/v1/rpc/notifications_json',{method:'POST',headers:Object.assign({apikey:cl.anonKey,'Content-Type':'application/json'},/^eyJ/.test(cl.anonKey)?{Authorization:'Bearer '+cl.anonKey}:{}),body:'{}'});if(!r.ok)return;c={notifications:await r.json()}}catch(e){return}}
  else{try{const r=await fetch('content.js',{cache:'no-cache'});if(!r.ok)return;const t=await r.text(),k='window.WALLS_CONTENT=',i=t.indexOf(k);if(i<0)throw 0;c=JSON.parse(t.slice(i+k.length).trim().replace(/;\s*$/,''))}catch(e){return}}
  if(!c||!Array.isArray(c.notifications)||Notification.permission!=='granted')return;
  const known=await getKnown(),now=Date.now(),fresh=c.notifications.filter(n=>n&&n.id&&!known.includes(String(n.id))&&n.sys!==false&&(!n.aud||n.aud==='all')&&(!n.date||Date.parse(n.date)<=now)&&(!n.exp||Date.parse(n.exp)>now));
  for(const n of fresh.slice(0,3))await self.registration.showNotification(n.title||'Wallzz',{body:n.body||'',icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'walls-'+n.id,data:{id:String(n.id)}});
  await setKnown([...known,...c.notifications.map(n=>String(n.id))])}
/* v1.9.183: smart local notifications that need no server (the page half is NW in app.js).
   The page keeps two small records in the 'walls-known' cache: '/__life' (when the app was last used, the on/off switches, the texts) and '/__wids' (ids of the wallpapers this device already knows).
   Periodic Background Sync (installed Chromium apps) runs checkWalls() and checkLife(). Nothing is shown while a window of the app is visible, at night (22:00-09:00), or twice within 12 h. */
const LIFE='/__life',WIDS='/__wids',AWAY=[3,7,14,30];
async function getJ(k){try{const c=await caches.open(KNOWN),r=await c.match(k);return r?await r.json():null}catch(e){return null}}
async function putJ(k,v){try{const c=await caches.open(KNOWN);await c.put(k,new Response(JSON.stringify(v)))}catch(e){}}
self.addEventListener('message',e=>{const d=e.data||{};
  if(d.t==='life')e.waitUntil((async()=>{const o=(await getJ(LIFE))||{},n=Object.assign({},o,{last:d.last,nw:d.nw,lo:d.lo,sys:d.sys,lang:d.lang,tx:d.tx,nx:d.nx});if(!o.last||d.last>o.last+1000)n.sent=[];await putJ(LIFE,n)})());
  if(d.t==='wids'&&Array.isArray(d.ids))e.waitUntil(putJ(WIDS,{ids:d.ids.slice(-6000),tot:+d.tot||0,cloud:!!d.cloud,at:Date.now()}))});
const quietNow=()=>{const h=new Date().getHours();return h<9||h>=22};
async function appVisible(){try{return(await clients.matchAll({type:'window',includeUncontrolled:true})).some(c=>c.visibilityState==='visible')}catch(e){return false}}
const fmtN=(n,l)=>{try{return n.toLocaleString(l==='en'?'en':'fa')}catch(e){return String(n)}};
/* ids of the local catalog, read the way the page reads it: content.js (admin export) first, data/catalog.json when that has no wallpapers */
async function localIds(){
  try{const r=await fetch('content.js',{cache:'no-cache'});if(r.ok){const x=await r.text(),k='window.WALLS_CONTENT=',i=x.indexOf(k);if(i>=0){const c=JSON.parse(x.slice(i+k.length).trim().replace(/;\s*$/,''));if(c&&Array.isArray(c.walls)&&c.walls.length)return c.walls.map(w=>String(w.id))}}}catch(e){}
  try{const r=await fetch('data/catalog.json',{cache:'no-cache'});if(r.ok){const c=await r.json();if(c&&Array.isArray(c.wallpapers)&&c.wallpapers.length)return c.wallpapers.map((w,i)=>String(w.id||w.slug||'w'+(i+1)))}}catch(e){}
  return null}
async function checkWalls(){
  const L=await getJ(LIFE),W=await getJ(WIDS);
  if(!L||!W||L.nw===false||L.sys===false||Notification.permission!=='granted'||!Array.isArray(W.ids)||!W.ids.length)return;
  let n=0;
  if(W.cloud){const cl=self.WALLS_CLOUD;if(!cl||!cl.url||!cl.anonKey||!W.tot)return;try{const r=await rpcAnon('catalog_light',{});if(!r.ok)return;const j=await r.json();n=Math.max(0,(+j.wallCount||0)-W.tot)}catch(e){return}}
  else{const ids=await localIds();if(!ids)return;const k=new Set(W.ids);n=ids.filter(i=>!k.has(i)).length}
  W.nu=n;await putJ(WIDS,W);
  if(!n||n<=(W.told||0)||quietNow()||Date.now()-(L.shown||0)<432e5||await appVisible())return;
  const en=L.lang==='en',N=fmtN(n,L.lang),X=L.nx||{};
  await self.registration.showNotification(n===1?(X.one||(en?'1 new wallpaper':'یک والپیپر جدید')):(X.many||(en?'{n} new wallpapers':'{n} والپیپر جدید')).replace('{n}',N),{body:X.body||(en?'Fresh wallpapers just landed. Tap to see them':'والپیپرهای تازه اضافه شد؛ برای دیدن لمس کنید'),icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'walls-new',dir:'auto',data:{go:'new'}});
  W.told=n;await putJ(WIDS,W);L.shown=Date.now();await putJ(LIFE,L)}
async function checkLife(){
  const L=await getJ(LIFE);if(!L||L.lo===false||L.sys===false||Notification.permission!=='granted'||!L.last||!Array.isArray(L.tx))return;
  const d=(Date.now()-L.last)/864e5;let k=-1;AWAY.forEach((x,i)=>{if(d>=x)k=i});
  if(k<0||(L.sent||[]).includes(k)||quietNow()||Date.now()-(L.shown||0)<432e5||await appVisible())return;
  const t=L.tx[k];if(!t)return;const W=await getJ(WIDS),nu=W&&W.nu>0?W.nu:0;
  await self.registration.showNotification(t.t,{body:nu&&t.bn?t.bn.replace('{n}',fmtN(nu,L.lang)):t.b,icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'walls-back',dir:'auto',data:{go:'back'}});
  L.sent=AWAY.map((x,i)=>i).filter(i=>i<=k);L.shown=Date.now();await putJ(LIFE,L)}
self.addEventListener('periodicsync',e=>{if(e.tag==='walls-notifs')e.waitUntil(Promise.all([checkNew(),checkAuto(),(async()=>{await checkWalls();await checkLife()})()]))});
/* Web Push (v1.9.82). Payload from the send-push Edge Function: {id,title,body,type,link}. A tap opens the notification (#n-<id>) like the in-app list does.
   Chrome lets a push pass without a visible notification only while a window of the app is visible and focused - then the page just refreshes its list. */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  if(d&&(d.t==='auto'||d.auto)){e.waitUntil(checkAuto(true));return}
  e.waitUntil((async()=>{
    const l=await clients.matchAll({type:'window',includeUncontrolled:true});
    if(l.some(c=>c.visibilityState==='visible'&&c.focused)){l.forEach(c=>c.postMessage({t:'npull'}));return}
    const id=d.id?String(d.id):'';
    await self.registration.showNotification(d.title||'Wallzz',{body:d.body||'',icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:id?'walls-'+id:'walls-push',dir:'auto',data:{id}});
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
    return clients.openWindow('./index.html#'+((go==='next'||go==='dl')?go+(wid?'-'+wid:''):(go==='new'||go==='back')?go:id?'n-'+id:'notifs'))}))});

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

/* v1.9.262: a *.github.io copy is a mirror, not the real app (wallzz.ir). Browsers treat it as a separate site with its own notifications, so the person got every suggestion twice. The mirror never notifies. */
if(/\.github\.io$/i.test(self.location.hostname)){
 self.registration.showNotification=()=>Promise.resolve();
 self.addEventListener('activate',e=>e.waitUntil((async()=>{const r=self.registration;
  try{(await r.getNotifications()).forEach(n=>n.close())}catch(x){}
  try{await r.periodicSync.unregister('walls-notifs')}catch(x){}
  try{const s=await r.pushManager.getSubscription();s&&await s.unsubscribe()}catch(x){}})()));
}
