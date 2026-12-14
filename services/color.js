/* services/color.js (Wallzz, v1.9.165 feature: dominant colour)
   One place for the colour rules, used by the admin (when a wallpaper is published, its dominant colour is measured
   from the image and stored as #rrggbb in wallpapers.dominant_color) and by the app (filter chips and colour collections
   use the same bucket names). No dependencies, no DOM access in the functions, so tests can run them in Node.

   dominant(rgba, w, h)  -> '#rrggbb' of the most frequent colour (pixels are binned to 4 bits per channel, the average
                            colour of the winning bin is returned), '' when the input is not a valid RGBA buffer or is fully transparent.
   bucket(hex)           -> one of BUCKETS' keys ('red', 'teal', 'gray', ...) or '' for an invalid colour.
   label(key)            -> {fa, en, hex} for a bucket key, or null. */
(function(root){
'use strict';

const BUCKETS=[
 {k:'black', fa:'مشکی',       en:'Black',  hex:'#111111'},
 {k:'white', fa:'سفید',       en:'White',  hex:'#f2f2f2'},
 {k:'gray',  fa:'خاکستری',    en:'Gray',   hex:'#8a8f98'},
 {k:'brown', fa:'قهوه‌ای',    en:'Brown',  hex:'#8b5e3c'},
 {k:'red',   fa:'قرمز',       en:'Red',    hex:'#e5484d'},
 {k:'orange',fa:'نارنجی',     en:'Orange', hex:'#f76b15'},
 {k:'yellow',fa:'زرد',        en:'Yellow', hex:'#ffc53d'},
 {k:'green', fa:'سبز',        en:'Green',  hex:'#30a46c'},
 {k:'teal',  fa:'فیروزه‌ای',  en:'Teal',   hex:'#12a594'},
 {k:'blue',  fa:'آبی',        en:'Blue',   hex:'#3e63dd'},
 {k:'purple',fa:'بنفش',       en:'Purple', hex:'#8e4ec6'},
 {k:'pink',  fa:'صورتی',      en:'Pink',   hex:'#d6409f'}
];
const BY={};BUCKETS.forEach(b=>BY[b.k]=b);

function parseHex(h){
  const m=/^#?([0-9a-f]{6})$/i.exec(String(h==null?'':h));
  if(!m)return null;
  const n=parseInt(m[1],16);
  return [(n>>16)&255,(n>>8)&255,n&255];
}

function hsl(r,g,b){
  r/=255;g/=255;b/=255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;
  if(!d)return {h:0,s:0,l:l};
  const s=d/(1-Math.abs(2*l-1));
  let h;
  if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;
  h*=60;if(h<0)h+=360;
  return {h:h,s:s,l:l};
}

function bucket(hex){
  const rgb=parseHex(hex);
  if(!rgb)return '';
  const c=hsl(rgb[0],rgb[1],rgb[2]),h=c.h,s=c.s,l=c.l;
  if(l<0.14)return 'black';
  if(l>0.9)return 'white';
  if(s<0.14)return 'gray';
  if(h<15||h>=345)return 'red';
  if(h<45)return l<0.4?'brown':'orange';
  if(h<70)return 'yellow';
  if(h<165)return 'green';
  if(h<200)return 'teal';
  if(h<255)return 'blue';
  if(h<300)return 'purple';
  return l>=0.45?'pink':'purple';
}

function dominant(data,w,h){
  if(!data||!w||!h||data.length!==w*h*4)return '';
  const bins=new Map();
  let total=0;
  const step=Math.max(1,Math.floor(Math.sqrt((w*h)/4096)));
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    const i=(y*w+x)*4;
    if(data[i+3]<128)continue;
    const r=data[i],g=data[i+1],b=data[i+2];
    const key=((r>>4)<<8)|((g>>4)<<4)|(b>>4);
    let e=bins.get(key);
    if(!e){e={n:0,r:0,g:0,b:0};bins.set(key,e)}
    e.n++;e.r+=r;e.g+=g;e.b+=b;total++;
  }
  if(!total)return '';
  let best=null;
  for(const e of bins.values())if(!best||e.n>best.n)best=e;
  return '#'+[best.r,best.g,best.b].map(v=>Math.round(v/best.n).toString(16).padStart(2,'0')).join('');
}

/* ---- v1.9.175: smart colour groups ----
   A colour family is a hue bucket plus a tone for the chromatic colours: 'blue-dark', 'red-vivid', 'teal-soft' ...
   Neutral colours (black, white, gray) have no tone and stay one bucket each.
   A colour collection is built only when there are enough wallpapers (SMART_MIN). A bucket with two or more big
   enough tones is split into those tones; otherwise the whole bucket is one group. Moods (warm, cool, neutral)
   are a second, overlapping dimension. */
const SMART_MIN=6;
const TONES={dark:{fa:'تیره',en:'Dark'},light:{fa:'روشن',en:'Light'},soft:{fa:'ملایم',en:'Soft'},vivid:{fa:'پررنگ',en:'Vivid'}};
const NEUTRAL={black:1,white:1,gray:1};
const MOODS={
  warm:{fa:'گرم',en:'Warm',hex:'#f76b15',b:['red','orange','yellow','brown','pink']},
  cool:{fa:'سرد',en:'Cool',hex:'#3e63dd',b:['green','teal','blue','purple']},
  neutral:{fa:'خنثی',en:'Neutral',hex:'#8a8f98',b:['black','white','gray']}
};
const FAMILY_RE=/^[a-z]+-(dark|light|soft|vivid)$/;

function tone(hex){
  const rgb=parseHex(hex);
  if(!rgb)return '';
  const b=bucket(hex);
  if(!b||NEUTRAL[b])return '';
  const c=hsl(rgb[0],rgb[1],rgb[2]);
  if(c.l<0.4)return 'dark';
  if(c.l>0.72)return 'light';
  if(c.s<0.35)return 'soft';
  return 'vivid';
}

function family(hex){
  const b=bucket(hex);
  if(!b)return '';
  if(NEUTRAL[b])return b;
  return b+'-'+tone(hex);
}

function isFamily(k){return FAMILY_RE.test(String(k||''))}

function mood(b){
  for(const m in MOODS)if(MOODS[m].b.indexOf(b)>=0)return m;
  return '';
}

/* does a wallpaper colour (hex) belong to a key: a bucket ('red'), a family ('red-dark') or a mood ('mood:warm') */
function matches(hex,key){
  if(!key||!bucket(hex))return false;
  if(key.indexOf('mood:')===0)return mood(bucket(hex))===key.slice(5);
  if(isFamily(key))return family(hex)===key;
  return bucket(hex)===key;
}

/* items: [{id, dom}] -> [{key, kind:'colour'|'mood', ids:[...]}] (only groups with at least `min` wallpapers) */
function smartGroups(items,min){
  min=min||SMART_MIN;
  const byB={},byF={},byM={};
  for(const it of items||[]){
    const b=bucket(it&&it.dom);
    if(!b)continue;
    const f=family(it.dom),m=mood(b);
    (byB[b]=byB[b]||[]).push(it.id);
    (byF[f]=byF[f]||[]).push(it.id);
    if(m)(byM[m]=byM[m]||[]).push(it.id);
  }
  const out=[];
  for(const b of Object.keys(byB)){
    if(byB[b].length<min)continue;
    const fams=Object.keys(byF).filter(f=>f.indexOf(b+'-')===0&&isFamily(f)&&byF[f].length>=min);
    if(NEUTRAL[b]||fams.length<2)out.push({key:b,kind:'colour',ids:byB[b]});
    else fams.forEach(f=>out.push({key:f,kind:'colour',ids:byF[f]}));
  }
  Object.keys(byM).forEach(m=>{if(byM[m].length>=min)out.push({key:'mood:'+m,kind:'mood',ids:byM[m]})});
  return out;
}

function label(k){
  if(!k)return null;
  if(k.indexOf('mood:')===0){const m=MOODS[k.slice(5)];return m?{fa:m.fa,en:m.en,hex:m.hex}:null}
  if(isFamily(k)){
    const i=k.indexOf('-'),b=BY[k.slice(0,i)],t=TONES[k.slice(i+1)];
    return b&&t?{fa:b.fa+' '+t.fa,en:b.en+' '+t.en,hex:b.hex}:null;
  }
  return BY[k]||null;
}

/* ---- v1.9.178: names + emoji of a group. The admin can change the Persian name, the English name and the emoji of each
   group; these are the defaults (what the app and the admin show until something is changed). */
const EMOJI={black:'⚫',white:'⚪',gray:'🩶',brown:'🤎',red:'🔴',orange:'🟠',yellow:'🟡',green:'🟢',teal:'🩵',blue:'🔵',purple:'🟣',pink:'🩷'};
const MOOD_EMOJI={warm:'🔥',cool:'❄️',neutral:'☁️'};
function emoji(k){
  if(!k)return '';
  if(k.indexOf('mood:')===0)return MOOD_EMOJI[k.slice(5)]||'';
  const b=isFamily(k)?k.slice(0,k.indexOf('-')):k;
  return EMOJI[b]||'';
}
/* defaults(k) -> {fa, en, emoji} or null for an unknown key */
function defaults(k){const l=label(k);return l?{fa:l.fa,en:l.en,emoji:emoji(k)}:null}
/* names(k, over) -> {fa, en, emoji}: the admin's override ({n, e, m}) on top of the defaults */
function names(k,over){
  const d=defaults(k);
  if(!d)return null;
  over=over&&typeof over==='object'?over:{};
  const t=v=>typeof v==='string'&&v.trim()?v.trim():'';
  return {fa:t(over.n)||d.fa,en:t(over.e)||d.en,emoji:t(over.m)||d.emoji};
}

const api={emoji:emoji,defaults:defaults,names:names,BUCKETS:BUCKETS,bucket:bucket,dominant:dominant,label:label,family:family,tone:tone,mood:mood,
  isFamily:isFamily,matches:matches,smartGroups:smartGroups,SMART_MIN:SMART_MIN,TONES:TONES,MOODS:MOODS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(root)root.WZColor=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
