/* services/catalog-source.js (v1.9.158, step 1 of the split).
   Where the catalog comes from: cloud (Supabase), saved copy, content.js, data/catalog.json, and the admin's local data (preview).
   No app state here; app.js (loadAll, applyCatalog) decides what to do with the result. */
const DB={provider:'static',cloud:window.WALLS_CLOUD||{url:'',anonKey:''},cloudOn(){return !!(window.SB&&SB.on())},
async load(f){return this.provider==='supabase'&&this.cloud.url?this.fromSupabase():this.fromStatic(f)},
async fromStatic(f){const r=await fetch('data/catalog.json'+(f?'?r='+Date.now():''),{cache:'no-cache'});if(!r.ok)throw new Error('catalog '+r.status);return r.json()},
async rpc(fn,args){const c=this.cloud,r=await fetch(c.url.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers:Object.assign({apikey:c.anonKey,'Content-Type':'application/json'},/^eyJ/.test(c.anonKey)?{Authorization:'Bearer '+c.anonKey}:{}),body:JSON.stringify(args||{})});if(!r.ok)throw new Error('cloud '+r.status);return r.json()},
/* v1.9.156: startup = light catalog (no wallpapers) + the first 24 wallpapers. The rest arrives page by page (BOOT.more). */
async fromSupabase(){const light=await this.rpc('catalog_light');light._cloud=1;const total=+light.wallCount||0,first=total?await this.rpc('wallpaper_feed',{p_offset:0,p_limit:24}):[];light.wallpapers=first;light._total=total;light._next=first.length;light._partial=first.length<total;return light},
/* last good cloud catalog, used when the network is down */
cache(c){try{localStorage.setItem('walls:cat',JSON.stringify(c))}catch(e){}},
cached(){try{const c=JSON.parse(localStorage.getItem('walls:cat')||'null');if(c)c._cloud=1;return c}catch(e){return null}},
async notifSrc(){return this.cloudOn()?{notifications:await this.rpc('notifications_json')}:this.fromContent()},
/* Wallzz Admin export: content.js (window.WALLS_CONTENT = {...}) + media/ folder next to index.html */
async fromContent(f){const r=await fetch('content.js'+(f?'?r='+Date.now():''),{cache:'no-cache'});if(!r.ok)throw new Error('content '+r.status);const txt=await r.text(),k='window.WALLS_CONTENT=',i=txt.indexOf(k);if(i<0)throw new Error('content format');const data=JSON.parse(txt.slice(i+k.length).trim().replace(/;\s*$/,''));if(!data)throw new Error('content empty');return data},
/* Preview: when index.html?preview=1 is opened on the same site as admin.html, read the admin's local data directly (nothing is saved or published) */
async fromAdmin(){const db=await new Promise((res,rej)=>{const q=indexedDB.open('walls-admin',1);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);q.onupgradeneeded=()=>{q.transaction.abort();rej(new Error('no admin data'))}});
const get=(st,k)=>new Promise((res,rej)=>{const q=db.transaction(st).objectStore(st).get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
const C=await get('kv','content');if(!C)throw new Error('no admin data');const R={img:['cover'],video:['video','cover'],'24h':['day','night'],dual:['lock','home'],battery:['cover']},walls=[];
for(const w of C.walls||[]){const f={};let miss=0;for(const k of R[w.type]||['cover']){const b=await get('blobs',w.id+'/'+k);if(b)f[k]=URL.createObjectURL(b);else miss=1}if(!miss)walls.push({id:w.id,type:w.type,cat:w.cat,cats:w.cats,author:w.author,title:w.title,pop:w.pop,dom:w.dom||'',files:f})}
db.close();return Object.assign({},C,{walls,notifications:C.notifications||[]})}};
