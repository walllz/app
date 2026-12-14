/* services/dupes.js (Wallzz admin 2.44.0): duplicate-file rules, pure functions (no DOM), used by the admin and by tests.
   A record describes one stored file:  {sha, size, osize, name, w, h, ph}
     sha    SHA-256 of the stored copy          size   bytes of the stored copy
     osize  bytes of the file as it was added   name   original file name (with extension)
     w, h   pixel size of the original          ph     16-hex-digit difference hash of the picture ('' for video)
   signals(a, b) -> which things are the same; kind() turns that into one verdict:
     same     identical picture (hash), or the same original file (same size and same name)
     similar  look-alike picture (hash distance <= PH_MAX and about the same shape): the same photo resized / re-saved
     size     same file size and same pixel size
     name     same file name only
   rank: same 4, similar 3, size 2, name 1, nothing 0. */
(function(root){
'use strict';
const PH_MAX=6, MIN_SIZE=10240, RANK={same:4,similar:3,size:2,name:1};
const nm=s=>String(s==null?'':s).trim().toLowerCase();
const HEX16=/^[0-9a-f]{16}$/;

function hamming(a,b){
  if(!HEX16.test(a||'')||!HEX16.test(b||''))return null;
  let d=0;
  for(let i=0;i<16;i++){let x=parseInt(a[i],16)^parseInt(b[i],16);while(x){d+=x&1;x>>=1}}
  return d;
}

/* a flat or smooth-gradient picture has a hash of (almost) all 0 or all 1 bits and would "look like" every other such picture:
   a hash is only used when it has between 10 and 54 bits set */
function informative(h){
  if(!HEX16.test(h||''))return false;
  let n=0;
  for(let i=0;i<16;i++){let x=parseInt(h[i],16);while(x){n+=x&1;x>>=1}}
  return n>=10&&n<=54;
}

function signals(a,b){
  a=a||{};b=b||{};
  const sha=!!(a.sha&&b.sha&&a.sha===b.sha);
  const d=(informative(a.ph)&&informative(b.ph))?hamming(a.ph,b.ph):null;
  let shapeOk=true;
  if(a.w&&a.h&&b.w&&b.h){const ra=a.w/a.h,rb=b.w/b.h;shapeOk=Math.abs(ra-rb)/Math.max(ra,rb)<=0.04}
  const ph=(d!==null&&d<=PH_MAX&&shapeOk)?d:null;
  const name=!!(nm(a.name)&&nm(a.name)===nm(b.name));
  const big=Math.max(a.osize||0,a.size||0,b.osize||0,b.size||0)>=MIN_SIZE;
  const size=big&&(!!(a.osize&&b.osize&&a.osize===b.osize)||!!(a.size&&b.size&&a.size===b.size));
  const dim=!!(a.w&&a.h&&a.w===b.w&&a.h===b.h);
  return {sha,ph,name,size,dim};
}

function kind(s){
  if(!s)return '';
  if(s.sha||(s.size&&s.name))return 'same';
  if(s.ph!==null&&s.ph!==undefined)return 'similar';
  if(s.size&&s.dim)return 'size';
  if(s.name)return 'name';
  return '';
}

function compare(a,b){
  const sig=signals(a,b),k=kind(sig);
  return {kind:k,rank:RANK[k]||0,sig};
}

/* the reasons of a match, in Persian, for the dialog */
function reasons(s){
  const r=[];
  if(!s)return r;
  if(s.sha)r.push('تصویر کاملاً یکسان');
  else if(s.ph!==null&&s.ph!==undefined)r.push('شباهت تصویر '+Math.round((1-s.ph/64)*100)+'٪');
  if(s.name)r.push('نام فایل یکی است');
  if(s.size)r.push('حجم فایل یکی است');
  if(s.dim)r.push('ابعاد یکی است');
  return r;
}

/* items: [{id, recs:[record...]}] -> [{ids:[...], links:[{a, b, kind, sig}]}] : groups of two or more items that match
   each other (directly or through a third one). Only matches with rank >= opts.minRank (default 2: size or better) link items. */
function groups(items,opts){
  opts=opts||{};
  const min=opts.minRank||2,par=items.map((_,i)=>i),links=[];
  const f=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x};
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    let best=null;
    for(const a of items[i].recs||[])for(const b of items[j].recs||[]){
      const c=compare(a,b);
      if(c.rank>=min&&(!best||c.rank>best.rank))best=c;
    }
    if(best){links.push({a:i,b:j,kind:best.kind,sig:best.sig});par[f(j)]=f(i)}
  }
  const by=new Map();
  items.forEach((it,i)=>{const r=f(i);if(!by.has(r))by.set(r,[]);by.get(r).push(i)});
  const out=[];
  for(const m of by.values()){
    if(m.length<2)continue;
    out.push({ids:m.map(i=>items[i].id),links:links.filter(l=>m.includes(l.a)).map(l=>({a:items[l.a].id,b:items[l.b].id,kind:l.kind,sig:l.sig}))});
  }
  return out;
}

const api={PH_MAX,MIN_SIZE,hamming,informative,signals,kind,compare,reasons,groups};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(root)root.WZDupes=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
