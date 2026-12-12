/* services/image-loader.js (v1.9.158, step 1 of the split).
   Image sizes, the lazy-loading policy (IMGP), deferred image filling and the placeholder logic.
   A classic script loaded before app.js: its top-level names are shared through the global scope. */
const VAR_RE=/-w360\.webp(\?.*)?$/,hasVar=u=>typeof u==='string'&&VAR_RE.test(u),vUrl=(u,n)=>u.replace(/-w360\.webp/,'-w'+n+'.webp');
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
function imgDone(im,nt){if(nt)im.classList.add('nti');im.classList.add('ld')}
function imgMark(im){if(!im||im.tagName!=='IMG'||im.classList.contains('ld')||im.hasAttribute('data-src'))return;const u=im.currentSrc||im.src;if(im.complete){IMG_OK.add(u);SEEN.add(u);return imgDone(im,1)}if(IMG_OK.has(u))return imgDone(im,1);im._t0=performance.now();if(SEEN.has(u))im._nt=1}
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
document.addEventListener('load',e=>{const im=e.target;if(im&&im.tagName==='IMG'){const u=im.currentSrc||im.src;if(im._nt||IMG_OK.has(u)||SEEN.has(u)||(im._t0!=null&&performance.now()-im._t0<90))im.classList.add('nti');if(IMG_OK.size>800)IMG_OK.clear();IMG_OK.add(u);SEEN.add(u);imgShow(im)}},true);
document.addEventListener('error',e=>{const im=e.target;if(im&&im.tagName==='IMG')imgDone(im,1)},true);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;IMGP.watch(n);if(n.tagName==='IMG')imgMark(n);else if(n.querySelectorAll)n.querySelectorAll('img').forEach(imgMark)}}).observe(document.documentElement,{childList:true,subtree:true});
document.querySelectorAll('img').forEach(imgMark);
