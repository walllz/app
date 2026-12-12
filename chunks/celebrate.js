/* chunks/celebrate.js - v1.9.159 (step 2 of the split). Full-screen Wallzz+ celebration. Loaded by app.js (lzCel) when it is called.
   Shares CEL / celEnd with app.js (classic globals). */
function celebrate(p,ch){
 if(CEL)celEnd(1);
 const el=document.createElement('div');el.id='cel';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 const B=[['wpg','بدون تبلیغات'],['#ff4fa3','مجموعه‌های نامحدود'],['#2ecc71','دانلود با کیفیت اصلی'],['#8b7bff','علاقه‌مندی‌هایتان روی همه‌ی دستگاه‌ها'],['#fff','مرور سریع‌تر']];
 const mos=(()=>{try{const M=mosRows();return M.rows.map((l,r)=>{const im=l.map(w=>`<img alt="" src="${esc(art(w))}">`).join(''),sp=r===1?25:30,du=Math.round(M.cnt*M.stride/sp);return `<div class="mrow ${r===1?'':'r'}"><div class="trk" style="animation-duration:${du}s">${im+im}</div></div>`}).join('')}catch(e){return ''}})();
 const T=ch?'اشتراک شما بروز شد':'تبریک! والز+ فعال شد';
 el.setAttribute('aria-label',T);
 el.innerHTML=`<div class="mos">${mos}</div><div class="ce_ov"></div><canvas></canvas><button class="ce_cx" data-cel="x" aria-label="بستن">${ic('x')}</button><div class="ce_cm"><div class="ce_cc"><i></i><i></i><i></i><div class="ce_cb">${ic('crown')}</div></div><h2>${T}</h2><p class="ce_cs">${ch?'تغییرات تازه‌تان از همین حالا فعال است.':'از همین حالا بدون تبلیغ و با همه‌ی امکانات لذت ببرید.'}</p><span class="ce_cp">${ic('crown')}طرح ${PN[p]}</span><ul>${B.map((x,i)=>`<li style="--n:${i}"><i ${x[0]==='wpg'?'class="wg"':`style="color:${x[0]}"`}>+</i>${x[1]}</li>`).join('')}</ul></div><button class="ce_cn" data-cel="x">شروع لذت بردن</button>`;
 document.body.appendChild(el);
 const st={el,raf:0,rs:0};CEL=st;
 /* close: tap outside the content, buttons, swipe */
 let y0=null,dy=0;
 el.addEventListener('click',e=>{if(e.target.closest('[data-cel]')||!e.target.closest('.ce_cm'))celEnd()});
 el.addEventListener('pointerdown',e=>{y0=e.clientY;dy=0});
 el.addEventListener('pointermove',e=>{if(y0==null)return;dy=e.clientY-y0;if(Math.abs(dy)>8){el.style.animation='none';el.style.transform='translateY('+dy*.7+'px)';el.style.opacity=Math.max(.35,1-Math.abs(dy)/380)}});
 const up=()=>{if(y0==null)return;y0=null;if(Math.abs(dy)>90){el.style.transition='transform .25s,opacity .25s';el.style.transform='translateY('+(dy>0?'110%':'-110%')+')';el.style.opacity='0';const e2=CEL;CEL=null;if(e2){cancelAnimationFrame(e2.raf);removeEventListener('resize',e2.rs)}setTimeout(()=>el.remove(),260);return}el.style.transition='transform .25s,opacity .25s';el.style.transform='';el.style.opacity='';setTimeout(()=>{el.style.transition=''},260)};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 hap('ok');const f=el.querySelector('.ce_cn');if(f)try{f.focus({preventScroll:true})}catch(e){}
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 /* confetti: two bursts from the crown + a light rain */
 const cv=el.querySelector('canvas'),cx=cv.getContext('2d');let W=0,H=0,dp=Math.min(devicePixelRatio||1,2);
 const fit=()=>{W=innerWidth;H=innerHeight;cv.width=W*dp;cv.height=H*dp;cx.setTransform(dp,0,0,dp,0,0)};fit();st.rs=fit;addEventListener('resize',fit);
 const COL=['#ffd36b','#ffb02e','#2ecc71','#8b7bff','#ff4fa3','#5ad7ff','#ffffff'],P=[];
 const burst=(n,ox,oy)=>{for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*Math.PI*1.25,v=7+Math.random()*10;P.push({x:ox,y:oy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.2+Math.random()*.1,w:5+Math.random()*7,h:3+Math.random()*5,r:Math.random()*6.28,vr:(Math.random()-.5)*.35,c:COL[i%COL.length],k:Math.random()<.28?1:0,f:Math.random()*6.28,l:0})}};
 const rain=n=>{for(let i=0;i<n;i++)P.push({x:Math.random()*W,y:-20-Math.random()*H*.35,vx:(Math.random()-.5)*1.4,vy:1.6+Math.random()*2.4,g:.012,w:5+Math.random()*6,h:3+Math.random()*5,r:Math.random()*6.28,vr:(Math.random()-.5)*.2,c:COL[(Math.random()*COL.length)|0],k:Math.random()<.3?1:0,f:Math.random()*6.28,l:0})};
 const o=()=>({x:W/2,y:Math.min(H*.3,H/2-110)+0});
 setTimeout(()=>{if(CEL===st){const q=o();burst(70,q.x,q.y)}},260);
 setTimeout(()=>{if(CEL===st){const q=o();burst(45,q.x,q.y);rain(40)}},900);
 setTimeout(()=>{if(CEL===st)rain(34)},1900);
 let last=performance.now();
 const tick=t=>{if(CEL!==st)return;const k=Math.min((t-last)/16.67,2.5);last=t;cx.clearRect(0,0,W,H);
  for(let i=P.length-1;i>=0;i--){const q=P[i];q.vx*=Math.pow(.992,k);q.vy+=q.g*k;if(q.vy>5.5&&q.g>.1)q.vy*=Math.pow(.96,k);q.x+=q.vx*k+Math.sin(q.f+=.07*k)*.6;q.y+=q.vy*k;q.r+=q.vr*k;q.l+=k;
   if(q.y>H+30){P.splice(i,1);continue}
   cx.save();cx.translate(q.x,q.y);cx.rotate(q.r);cx.fillStyle=q.c;cx.globalAlpha=Math.min(1,q.l/6);
   if(q.k){cx.beginPath();cx.arc(0,0,q.w/2.2,0,6.283);cx.fill()}else{cx.scale(1,Math.cos(q.r*2.2)*.8+.2);cx.fillRect(-q.w/2,-q.h/2,q.w,q.h)}
   cx.restore()}
  st.raf=requestAnimationFrame(tick)};
 st.raf=requestAnimationFrame(tick)}

export {celebrate};
