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
 {k:'mono',  fa:'سیاه و سفید', en:'Black & white', hex:'#9a9a9a'},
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

/* v1.9.189: a black-and-white picture. dominant() returns an exact grey (r=g=b) for a picture with no colour in it, so a mid-tone
   colour whose channels differ by at most 3 is one. Near black and near white stay black / white (a plain dark wallpaper is not a photo). */
/* v1.9.191: black & white means a REAL grayscale picture. dominant() marks one with an exact grey (r=g=b) and never returns an exact grey
   for anything else (see the nudge in its last step), so the test here is strict equality. It runs before the black / white checks, so a
   dark or bright grayscale photo is still black & white; only the flat extremes (near black, near white) are not. */
function isMono(rgb){return rgb[0]===rgb[1]&&rgb[1]===rgb[2]}

function bucket(hex){
  const rgb=parseHex(hex);
  if(!rgb)return '';
  const c=hsl(rgb[0],rgb[1],rgb[2]),h=c.h,s=c.s,l=c.l;
  if(isMono(rgb)&&l>0.08&&l<0.94)return 'mono';
  if(l<0.14)return 'black';
  if(l>0.9)return 'white';
  if(s<0.14)return 'gray';
  if((h<8||h>=335)&&l>=0.7)return 'pink';/* v1.9.257: a light rose / baby pink (hue near red, bright) is pink, not red */
  if(h<15||h>=345)return 'red';
  if(h<45)return (l<0.4||(s<0.45&&l<0.55))?'brown':'orange';/* v1.9.189: a muted dark orange is brown */
  if(h<70)return 'yellow';
  if(h<165)return 'green';
  if(h<200)return 'teal';
  if(h<255)return 'blue';
  if(h<300)return 'purple';
  return l>=0.45||(h>=315&&l>=0.38&&s>=0.5)?'pink':'purple';/* v1.9.257: a deep magenta-pink is pink too */
}

/* v1.9.189: dominant colour that also finds a colour which is present but not the most frequent one.
   1. Pixels with a real colour (chroma >= 36, brightness >= 60, saturation >= .28, not washed out) vote for a HUE (24 bins of 15 degrees, weighted by chroma).
      When at least 25 % of the picture has a real colour (v1.9.192, was 10 %) and the strongest hue holds 18 % of it, the strongest hue (the bin and its two neighbours, so red does not split at 0 degrees)
      wins and its weighted average colour is returned, even if black / grey / white pixels are more frequent (a dark picture with an orange glow is orange).
   2. A picture with no colour at all (96 % of the pixels within 12 levels of grey) returns its MEAN grey with r=g=b: bucket() reads that as black & white.
   3. Anything else keeps the old rule: the average colour of the most frequent 4-bit bin. */
/* v1.9.191: grayscale = at least 98.5 % of the pixels within 8 levels of grey AND a real tonal range (standard deviation of brightness >= 18),
   so a flat black / white / grey wallpaper is not a "black & white picture" and a picture with a visible coloured part is not either. */
/* v1.9.192: a colour must now cover a real part of the picture: 25 % of the pixels have a real colour (was 10 %) AND the winning hue alone
   holds at least 18 % of them, otherwise the picture falls back to its most frequent colour (a dark picture with a small coloured spot is black again). */
const HUE_BINS=24,CHROMA_MIN_SHARE=0.25,HUE_MIN_SHARE=0.18,MONO_SHARE=0.985,MONO_C=8,MONO_SD=18;
function dominant(data,w,h){
  if(!data||!w||!h||data.length!==w*h*4)return '';
  const bins=new Map();
  let total=0,sr=0,sg=0,sb=0,chroma=0,grey=0,sl=0,sl2=0;
  const hn=new Array(HUE_BINS).fill(0),hw=new Array(HUE_BINS).fill(0),hr=new Array(HUE_BINS).fill(0),hg=new Array(HUE_BINS).fill(0),hb=new Array(HUE_BINS).fill(0);
  const step=Math.max(1,Math.floor(Math.sqrt((w*h)/6400)));
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    const i=(y*w+x)*4;
    if(data[i+3]<128)continue;
    const r=data[i],g=data[i+1],b=data[i+2];
    const key=((r>>4)<<8)|((g>>4)<<4)|(b>>4);
    let e=bins.get(key);
    if(!e){e={n:0,r:0,g:0,b:0};bins.set(key,e)}
    e.n++;e.r+=r;e.g+=g;e.b+=b;total++;
    sr+=r;sg+=g;sb+=b;
    const mx=Math.max(r,g,b),mn=Math.min(r,g,b),c=mx-mn;
    if(c<=MONO_C)grey++;
    {const lu=(r+g+b)/3;sl+=lu;sl2+=lu*lu}
    if(mx>=60&&c>=36&&c/mx>=0.28&&mn<=215){
      const hh=hsl(r,g,b).h,k=Math.min(HUE_BINS-1,Math.floor(hh/360*HUE_BINS));
      hn[k]++;hw[k]+=c;hr[k]+=r*c;hg[k]+=g*c;hb[k]+=b*c;chroma++;
    }
  }
  if(!total)return '';
  const hex=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  if(chroma/total>=CHROMA_MIN_SHARE){
    let bk=0,bs=-1;
    for(let k=0;k<HUE_BINS;k++){const sc=hw[k]+hw[(k+1)%HUE_BINS]+hw[(k+HUE_BINS-1)%HUE_BINS];if(sc>bs){bs=sc;bk=k}}
    let W=0,R=0,G=0,B=0,N=0;
    for(const k of [(bk+HUE_BINS-1)%HUE_BINS,bk,(bk+1)%HUE_BINS]){W+=hw[k];R+=hr[k];G+=hg[k];B+=hb[k];N+=hn[k]}
    if(W>0&&N/total>=HUE_MIN_SHARE)return hex(R/W,G/W,B/W);
  }
  if(grey/total>=MONO_SHARE){const mu=sl/total,sd=Math.sqrt(Math.max(0,sl2/total-mu*mu));if(sd>=MONO_SD){const m=(sr+sg+sb)/(3*total);return hex(m,m,m)}}
  let best=null;
  for(const e of bins.values())if(!best||e.n>best.n)best=e;
  let fr=Math.round(best.r/best.n),fg=Math.round(best.g/best.n),fb=Math.round(best.b/best.n);
  if(fr===fg&&fg===fb)fb+=fb>=1?-1:1;/* never an exact grey: that is the mark of a grayscale picture */
  return hex(fr,fg,fb);
}

/* ---- v1.9.175: smart colour groups ----
   A colour family is a hue bucket plus a tone for the chromatic colours: 'blue-dark', 'red-vivid', 'teal-soft' ...
   Neutral colours (black, white, gray) have no tone and stay one bucket each.
   A colour collection is built only when there are enough wallpapers (SMART_MIN). A bucket with two or more big
   enough tones is split into those tones; otherwise the whole bucket is one group. Moods (neutral)
   are a second, overlapping dimension (v1.9.257: the warm and cool moods are gone; only neutral is left). */
const SMART_MIN=6;
const TONES={dark:{fa:'تیره',en:'Dark'},light:{fa:'روشن',en:'Light'},soft:{fa:'ملایم',en:'Soft'},vivid:{fa:'پررنگ',en:'Vivid'}};
const NEUTRAL={black:1,white:1,gray:1,mono:1};
const MOODS={
  neutral:{fa:'خنثی',en:'Neutral',hex:'#8a8f98',b:['black','white','gray','mono']}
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
  const byB={},byM={};
  for(const it of items||[]){
    const b=bucket(it&&it.dom);
    if(!b)continue;
    const m=mood(b);
    (byB[b]=byB[b]||[]).push(it.id);
    if(m)(byM[m]=byM[m]||[]).push(it.id);
  }
  const out=[];
  for(const b of Object.keys(byB)){
    if(byB[b].length<min)continue;
    out.push({key:b,kind:'colour',ids:byB[b]});/* v1.9.189: one group per colour, never split by tone (no 'light orange' / 'dark orange'); teal, blue ... stay separate colours */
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
const EMOJI={black:'⚫',white:'⚪',gray:'🩶',mono:'🎞️',brown:'🤎',red:'🔴',orange:'🟠',yellow:'🟡',green:'🟢',teal:'🩵',blue:'🔵',purple:'🟣',pink:'🩷'};
const MOOD_EMOJI={neutral:'☁️'};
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

/* ---- v1.9.193: manual order (admin: drag & drop) ----
   arrange(items, saved, keyOf) -> the items whose key is in `saved` come first, in the saved order; the others follow in their own order.
   (A key that was never placed keeps its default place at the end, so a new collection / wallpaper needs no action.)
   moveTo(list, key, toKey)     -> a copy of `list` where `key` takes the place of `toKey` (the drop rule of the category list); unknown keys change nothing. */
function arrange(items,saved,keyOf){
  keyOf=keyOf||function(x){return x};
  const pos=new Map();
  (Array.isArray(saved)?saved:[]).forEach(function(k,i){if(!pos.has(k))pos.set(k,i)});
  const a=[],b=[];
  (items||[]).forEach(function(it){(pos.has(keyOf(it))?a:b).push(it)});
  a.sort(function(x,y){return pos.get(keyOf(x))-pos.get(keyOf(y))});
  return a.concat(b);
}
function moveTo(list,key,toKey){
  const a=(list||[]).slice(),i=a.indexOf(key),j=a.indexOf(toKey);
  if(i<0||j<0||i===j)return a;
  a.splice(i,1);a.splice(j,0,key);
  return a;
}

const api={arrange:arrange,moveTo:moveTo,emoji:emoji,defaults:defaults,names:names,BUCKETS:BUCKETS,bucket:bucket,dominant:dominant,label:label,family:family,tone:tone,mood:mood,
  isFamily:isFamily,matches:matches,smartGroups:smartGroups,SMART_MIN:SMART_MIN,TONES:TONES,MOODS:MOODS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(root)root.WZColor=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
