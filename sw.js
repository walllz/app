const VER='1.4.0',V='walls-'+VER,SHELL=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=='walls-known').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;const u=new URL(r.url);
/* the admin panel is its own page: never cache it and never let it replace the app shell */
if(u.origin===location.origin&&/\/admin\.html$/.test(u.pathname))return;
/* content written by the admin (content.js) and the data folder: network first, cached copy when offline */
if(u.origin===location.origin&&/\/(data\/[^/]+\.json|content\.js)$/.test(u.pathname)){e.respondWith(fetch(r).then(x=>{if(x&&x.ok){const c=x.clone();caches.open(V).then(k=>k.put(r,c))}return x}).catch(()=>caches.match(r)));return}
if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(V).then(h=>h.put('index.html',c));return x}).catch(()=>caches.match('index.html')));return}
if(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.match(r).then(h=>{const n=fetch(r).then(x=>{if(x&&(x.ok||x.type==='opaque')){const c=x.clone();caches.open(V).then(k=>k.put(r,c))}return x}).catch(()=>h);return h||n}))}});

/* ---------- notifications ----------
   The page tells us which notification ids it already knows ({t:'known'}), so a background check never repeats them.
   Background checks need Periodic Background Sync (installed Chromium apps) or a real Web Push server ('push' below). */
const KNOWN='walls-known',KEY='/__known';
async function getKnown(){try{const c=await caches.open(KNOWN),r=await c.match(KEY);return r?await r.json():[]}catch(e){return[]}}
async function setKnown(ids){try{const c=await caches.open(KNOWN);await c.put(KEY,new Response(JSON.stringify([...new Set(ids)].slice(-300))))}catch(e){}}
self.addEventListener('message',e=>{const d=e.data||{};if(d.t==='known'&&Array.isArray(d.ids))e.waitUntil(getKnown().then(k=>setKnown([...k,...d.ids])))});
async function checkNew(){
  let c;try{const r=await fetch('content.js',{cache:'no-cache'});if(!r.ok)return;const w={};new Function('window',await r.text())(w);c=w.WALLS_CONTENT}catch(e){return}
  if(!c||!Array.isArray(c.notifications)||Notification.permission!=='granted')return;
  const known=await getKnown(),now=Date.now(),fresh=c.notifications.filter(n=>n&&n.id&&!known.includes(String(n.id))&&n.sys!==false&&(!n.aud||n.aud==='all')&&(!n.date||Date.parse(n.date)<=now)&&(!n.exp||Date.parse(n.exp)>now));
  for(const n of fresh.slice(0,3))await self.registration.showNotification(n.title||'والز',{body:n.body||'',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'walls-'+n.id,data:{id:String(n.id)}});
  await setKnown([...known,...c.notifications.map(n=>String(n.id))])}
self.addEventListener('periodicsync',e=>{if(e.tag==='walls-notifs')e.waitUntil(checkNew())});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'والز',{body:d.body||'',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:d.id?'walls-'+d.id:undefined,data:{id:d.id||''}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const id=(e.notification.data||{}).id||'';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));
    if(c){c.focus();if(id)c.postMessage({t:'nopen',id});return}
    return clients.openWindow('./index.html#'+(id?'n-'+id:'notifs'))}))});
