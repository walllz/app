/* services/image-loader.js (v1.9.158, step 1 of the split).
   Image sizes, the lazy-loading policy (IMGP), deferred image filling and the placeholder logic.
   A classic script loaded before app.js: its top-level names are shared through the global scope. */
const VAR_RE=/-w360\.webp(\?.*)?$/,AV_RE=/-av-w360\.webp(\?.*)?$/,hasVar=u=>typeof u==='string'&&VAR_RE.test(u),hasAv=u=>typeof u==='string'&&AV_RE.test(u);
/* v1.9.164: AVIF first, WebP as the fallback. A wallpaper whose thumbnail is named ...-av-w360.webp also has ...-w360/-w720/-w1080.avif next to its WebP files
   (written by the admin, v2.24.0). The browser is asked once whether it can decode AVIF (a 16 px test image; the answer is remembered in wz-avif so the first
   render of the next launch already knows). AVIF.ok false (unknown, no support) = WebP URLs exactly as before; wallpapers without the -av- marker never get an AVIF URL. */
const AVIF={ok:(()=>{try{return localStorage.getItem('wz-avif')==='1'}catch(e){return false}})(),fails:0,
 set(v){this.ok=!!v;try{localStorage.setItem('wz-avif',v?'1':'0')}catch(e){}}};
(function(){try{const i=new Image();i.onload=()=>AVIF.set(i.naturalWidth>0);i.onerror=()=>AVIF.set(false);i.src='data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABgAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAABAAAAAQAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACBtZGF0EgAKCRgM/9ggQEDQgDIJGwAaaaaEAAbM'}catch(e){}})();
const vUrl=(u,n)=>u.replace(/-w360\.webp/,'-w'+n+(AVIF.ok&&AV_RE.test(u)?'.avif':'.webp')),u360=u=>hasVar(u)?vUrl(u,360):u;
/* an AVIF file that does not load (missing sibling, broken file, a browser that lied) is swapped for its WebP twin once, before any retry button is shown;
   three such failures switch AVIF off for the rest of the session */
function avFallback(im){if(!im||im._av)return false;const s=im.getAttribute('src')||'',ss=im.getAttribute('srcset')||'';if(!/\.avif(\?|\s|,|$)/.test(s+' '+ss))return false;
 im._av=1;if(++AVIF.fails>=3)AVIF.ok=false;const f=x=>x.replace(/(-w\d+)\.avif/g,'$1.webp');
 if(ss)im.setAttribute('srcset',f(ss));if(s)im.setAttribute('src',f(s));return true}
const IMGP={n:0,hero:0,K:8,MAX:6,Q:[],busy:0,
 reset(){this.n=0;this.hero=0;const w=window.innerWidth||360;this.K=(w>=1100?5:w>=720?4:2)*4},
 main(){if(this.hero)return'';this.hero=1;return' loading="eager" fetchpriority="high" decoding="async"'},
 flat(){return this.main()||' loading="lazy" decoding="async"'},
 take(big){if(big)return{d:0,a:' loading="lazy"'};const m=this.main(),i=this.n++;if(m)return{d:0,a:m};return{d:i>=this.K,a:' loading="lazy" decoding="async"'}}};
/* ===== v1.9.99: image placeholders =====
   The shimmer comes from CSS (.fc/.wide/.rc without .imok). This marks a box .imok as soon as one of its images/videos has loaded (or failed),
   which stops the animation. A MutationObserver covers boxes added later (render, loadMore, viewer); boxes with no media are marked at once,
   so nothing shimmers forever. No timers, no polling. */
(function(){const Q='.fc:not(.imok),.wide:not(.imok),.rc:not(.imok)';let raf=0;
const box=t=>t&&t.closest&&(t.tagName==='IMG'||t.tagName==='VIDEO')?t.closest('.fc,.wide,.rc'):null;
['load','loadeddata','error'].forEach(n=>document.addEventListener(n,e=>{const c=box(e.target);if(c)c.classList.add('imok')},true));
const sweep=()=>{raf=0;document.querySelectorAll(Q).forEach(c=>{const m=c.querySelectorAll('img,video');
 if(!m.length||[...m].some(x=>x.tagName==='VIDEO'?x.readyState>=2:(x.complete&&!x.hasAttribute('data-src'))))c.classList.add('imok')})};
const ask=()=>{if(!raf)raf=requestAnimationFrame(sweep)};
new MutationObserver(ask).observe(document.body,{childList:true,subtree:true});ask()})();

/* v1.9.110: images appear at once when they are already here (memory, browser or service-worker cache); newly arriving images fade in when they load. A broken image is shown too, so nothing stays hidden. */
/* v1.9.120: the blur-up is only for an image that really has to be downloaded. Every address that has loaded once is remembered (also across launches, SEEN);
   such an image, and any image that arrives within ~90 ms (cache), is shown at once and sharp (class nt = no transition) - never blurred again. */
const SEEN=(()=>{const K='wz-seen-img';let s=new Set(),t=0;try{const a=JSON.parse(localStorage.getItem(K)||'[]');if(Array.isArray(a))s=new Set(a)}catch(e){}
 const h=u=>{let x=5381;for(let i=0;i<u.length;i++)x=(x*33^u.charCodeAt(i))>>>0;return x.toString(36)+u.length.toString(36)};
 const save=()=>{t=0;try{localStorage.setItem(K,JSON.stringify([...s].slice(-2000)))}catch(e){}};
 return{has:u=>!!u&&s.has(h(u)),add:u=>{if(!u||/^data:/.test(u))return;const k=h(u);if(s.has(k))return;s.add(k);if(s.size>2200)s=new Set([...s].slice(-2000));if(!t)t=setTimeout(save,1500)}}})();
const IMG_OK=new Set();
function imgDone(im,nt){if(nt)im.classList.add('nti');im.classList.add('ld');const pn=im.parentNode,lq=pn&&pn.querySelector&&pn.querySelector(':scope>img.lq');if(lq&&lq!==im)setTimeout(()=>{try{lq.remove()}catch(e){}},nt?0:1000)}
function imgMark(im){if(!im||im.tagName!=='IMG'||im.classList.contains('ld')||im.hasAttribute('data-src'))return;const u=im.currentSrc||im.src;if(im.complete){if(!im.naturalWidth&&u&&!/^data:/.test(u)&&(avFallback(im)||imgFail(im)))return;IMG_OK.add(u);SEEN.add(u);return imgDone(im,1)}if(IMG_OK.has(u))return imgDone(im,1);im._t0=performance.now();if(SEEN.has(u))im._nt=1}
/* v1.9.118: deferred images (data-src / data-poster). Inside the first screen +- one screen they are filled in: those on screen at once, the next-scroll ones
   at most IMGP.MAX at a time, nearest first. Further away nothing is requested. */
(function(){const sel='[data-src],[data-poster]';let io=null;
 const up=el=>{if(io)io.unobserve(el);const k=IMGP.Q.indexOf(el);if(k>=0)IMGP.Q.splice(k,1);
  if(el.tagName==='VIDEO'){const p=el.getAttribute('data-poster');el.removeAttribute('data-poster');if(p)el.poster=p;return}
  const ss=el.getAttribute('data-srcset'),sr=el.getAttribute('data-src');if(!sr)return;
  el._t0=performance.now();if(ss){el.setAttribute('srcset',ss);el.removeAttribute('data-srcset')}el.setAttribute('src',sr);el.removeAttribute('data-src')};
 const pump=()=>{while(IMGP.busy<IMGP.MAX&&IMGP.Q.length){const el=IMGP.Q.shift();if(!el.isConnected||!el.hasAttribute('data-src')&&!el.hasAttribute('data-poster'))continue;
  if(el.tagName==='IMG'){if(!el.getAttribute('data-src'))continue;IMGP.busy++;let f=0,t=0;const done=()=>{if(f)return;f=1;clearTimeout(t);IMGP.busy=Math.max(0,IMGP.busy-1);pump()};el.addEventListener('load',done,{once:true});el.addEventListener('error',done,{once:true});t=setTimeout(done,15000)}up(el)}};
 if('IntersectionObserver'in window)io=new IntersectionObserver(es=>{es.forEach(e=>{const el=e.target;if(e.isIntersecting){const r=e.boundingClientRect;if(r.top<innerHeight&&r.bottom>0&&r.right>0&&r.left<innerWidth)up(el);else{el._t=r.top;if(IMGP.Q.indexOf(el)<0)IMGP.Q.push(el)}}else{const k=IMGP.Q.indexOf(el);if(k>=0)IMGP.Q.splice(k,1)}});IMGP.Q.sort((a,b)=>(a._t||0)-(b._t||0));pump()},{rootMargin:'100% 0px'});
 IMGP.watch=n=>{if(!n||n.nodeType!==1)return;if(!io){if(n.matches&&n.matches(sel))up(n);n.querySelectorAll&&n.querySelectorAll(sel).forEach(up);return}
  if(n.matches&&n.matches(sel))io.observe(n);n.querySelectorAll&&n.querySelectorAll(sel).forEach(e=>io.observe(e))};
 IMGP.watch(document.body)})();
/* v1.9.134: the class that means "show without a transition" is now nti (it was nt, which is also the night-layer class of the day/night cards: its star background, absolute position and 11 s pulse hit every already-seen image). The nav pill uses npt for the same reason. */
/* v1.9.115: a loaded image is decoded off the main thread before it is shown, so it sharpens in as a whole picture instead of painting in strips */
const imgShow=im=>{const nt=im.classList.contains('nti'),p=im.decode?im.decode():null;p?p.then(()=>imgDone(im,nt),()=>imgDone(im,nt)):imgDone(im,nt)};
document.addEventListener('load',e=>{const im=e.target;if(im&&im.tagName==='IMG'){const u=im.currentSrc||im.src;if(im.classList.contains('imerr')){im.classList.remove('imerr');const fb=im.closest&&im.closest('.imfail');if(fb){fb.classList.remove('imfail');const rr=fb.querySelector(':scope>.imretry');if(rr)rr.remove()}}if(im._nt||IMG_OK.has(u)||SEEN.has(u)||(im._t0!=null&&performance.now()-im._t0<90))im.classList.add('nti');if(IMG_OK.size>800)IMG_OK.clear();IMG_OK.add(u);SEEN.add(u);imgShow(im)}},true);
/* v1.9.161: a picture that fails to load is no longer shown broken. The box keeps its soft placeholder (in the viewer: the blurred thumbnail) and shows a retry button;
   a tap anywhere on the box loads the picture again (the first retry asks for the same address, later ones add ?rt= so a cached failure is skipped). */
const IMG_BOX='.fc,.wide,.tall,.rc,.ct,.cov',RT_SVG='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>';
function imgFail(im){if(!im||im.tagName!=='IMG')return false;if(im.classList.contains('lq')){try{im.remove()}catch(e){}return true}
 const b=im.closest&&im.closest(IMG_BOX);if(!b)return false;
 im.classList.add('imerr');im.classList.remove('ld');b.classList.add('imfail','imok');
 if(!b.querySelector(':scope>.imretry')){const r=document.createElement('span'),en=document.documentElement.lang==='en',t=en?'Tap to retry':'برای تلاش مجدد ضربه بزنید';r.className='imretry';r.setAttribute('role','button');r.setAttribute('aria-label',t);r.innerHTML=RT_SVG+'<b>'+t+'</b>';b.appendChild(r)}
 return true}
function imgRetry(b){const L=[...b.querySelectorAll('img.imerr')];if(!L.length){b.classList.remove('imfail');return}
 const r=b.querySelector(':scope>.imretry');if(r)r.remove();b.classList.remove('imfail','imok');
 L.forEach(im=>{im.classList.remove('imerr','ld','nti');im._rt=(im._rt||0)+1;im._t0=performance.now();im._nt=0;
  const cl=u=>u.replace(/([?&])rt=\d+&?/,'$1').replace(/[?&]$/,''),bust=u=>u+(u.indexOf('?')<0?'?':'&')+'rt='+Date.now();
  let sr=im.getAttribute('src')||'',ss=im.getAttribute('srcset')||'';sr=cl(sr);ss=ss.split(',').map(x=>{x=x.trim();const k=x.search(/\s/);return k<0?cl(x):cl(x.slice(0,k))+x.slice(k)}).join(', ');
  if(im._rt>1){if(sr)sr=bust(sr);if(ss)ss=ss.split(',').map(x=>{x=x.trim();const k=x.search(/\s/);return k<0?bust(x):bust(x.slice(0,k))+x.slice(k)}).join(', ')}
  if(ss)im.setAttribute('srcset',ss);if(sr)im.setAttribute('src',sr)})}
document.addEventListener('click',e=>{const t=e.target,b=t&&t.closest&&t.closest('.imfail');if(!b)return;e.preventDefault();e.stopImmediatePropagation();imgRetry(b)},true);
document.addEventListener('error',e=>{const im=e.target;if(!im||im.tagName!=='IMG')return;if(avFallback(im))return;if(imgFail(im))return;imgDone(im,1)},true);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;IMGP.watch(n);if(n.tagName==='IMG')imgMark(n);else if(n.querySelectorAll)n.querySelectorAll('img').forEach(imgMark)}}).observe(document.documentElement,{childList:true,subtree:true});
document.querySelectorAll('img').forEach(imgMark);
