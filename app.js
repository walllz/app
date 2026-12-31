/* v1.9.262: no notifications from a *.github.io mirror (see sw.js) */
if(/\.github\.io$/i.test(location.hostname)){try{ServiceWorkerRegistration.prototype.showNotification=()=>Promise.resolve();PushManager.prototype.subscribe=()=>Promise.reject(new Error('mirror'))}catch(e){}}
const LAUNCH0=location.href; /* v1.9.83: the address the app was opened with (see DL / launchQueue) */
const $=s=>document.querySelector(s);
const fa=n=>Number(n).toLocaleString(LANG==='en'?'en-US':'fa-IR');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P={
bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
home:'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
popular:'<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
categories:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
favorites:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
settings:'<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
filter:'<path d="M3 6h18M7 12h10M10 18h4"/>',
back:'<path d="M5 12h14M12 5l7 7-7 7"/>',arl:'<path d="M19 12H5M12 19l-7-7 7-7"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',
download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M9.9 5.2A9.9 9.9 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.9 3.9"/><path d="M6.6 6.6A18.4 18.4 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/>',gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',morev:'<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',flag:'<path d="M4 22V4"/><path d="M4 4h13l-2.5 4L17 12H4"/>',
more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
phone:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
crown:'<path d="m2 8 5 4 5-7 5 7 5-4-2 11H4z"/>',
bazaar:'<path d="M2.6 9.2C5 8 8.3 7.5 12 7.5s7 .5 9.4 1.7c-.5 4-1 6.6-2.1 8.7-1.4 2.7-4.1 4.300-7.300 4.300s-5.900-1.600-7.300-4.300C3.600 15.800 3.100 13.200 2.600 9.200Z"/><path d="M7.600 7.700C8.600 5.300 9.300 2 12 2s3.400 3.300 4.400 5.700"/>',
play:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
dual:'<rect x="3" y="3" width="11" height="16" rx="2"/><rect x="10" y="7" width="11" height="14" rx="2"/>',
battery:'<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2M6 11v2"/>',
layers:'<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
plus:'<path d="M5 12h14M12 5v14"/>',check:'<path d="M20 6 9 17l-5-5"/>', checks:'<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
trash:'<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-2.93 1.41-1.41m11.32-11.32 1.41-1.41M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41"/>',
moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',wifi:'<path d="M2 8.8a15 15 0 0 1 20 0M5 12.9a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0M12 20h.01"/><path d="m3 3 18 18"/>',refresh:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',video:'<path d="m22 8-6 4 6 4z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',compass:'<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>',storage:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>'};
P.timer='<path d="M10 2h4"/><path d="m12 14 3-3"/><circle cx="12" cy="14" r="8"/>';P.copy='<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>';P.wifion='<path d="M2 8.8a15 15 0 0 1 20 0M5 12.9a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0M12 20h.01"/>';P.info='<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>';
P.fillq='<path d="M7 17 17 7M8 7h9v9"/>';
P.globe='<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>';
const ic=n=>`<svg class="i i-${n}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const G=(id,a,b,v)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${v?0:1}" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const SH='<ellipse cx="32" cy="59" rx="18" ry="2.6" fill="#000" opacity=".18"/>';
const ILL={
all:`<svg class="il" viewBox="0 0 64 64" aria-hidden="true"><defs>${G('a1','#a78bfa','#4338ca')}${G('a2','#7dd3fc','#3b82f6',1)}${G('a3','#34d399','#047857',1)}${G('a4','#2dd4bf','#0e7490',1)}${G('a5','#fff','#fff0',1)}<radialGradient id="a6" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbc4"/><stop offset="1" stop-color="#f59e0b"/></radialGradient><clipPath id="a7"><rect x="20" y="15" width="32" height="37" rx="4.5"/></clipPath></defs>${SH}
<g class="m-bk"><g transform="rotate(-11 30 32)"><rect x="8" y="9" width="36" height="44" rx="7" fill="url(#a1)"/><rect x="8" y="9" width="36" height="18" rx="7" fill="#fff" opacity=".18"/></g></g>
<g class="m-fr"><rect x="17" y="12" width="38" height="43" rx="7" fill="#fff"/><rect x="20" y="15" width="32" height="37" rx="4.5" fill="url(#a2)"/>
<g clip-path="url(#a7)"><circle class="m-sn" cx="43" cy="25" r="5.2" fill="url(#a6)"/><path d="M18 47 30 30l8 11 5-6 12 14v6H18z" fill="url(#a4)"/><path d="M18 54v-6l9-8 9 9 8-7 11 9v3z" fill="url(#a3)"/><rect x="20" y="15" width="32" height="14" fill="url(#a5)" opacity=".5"/></g></g></svg>`,
'24h':`<svg class="il" viewBox="0 0 64 64" aria-hidden="true"><defs>${G('n1','#38bdf8','#e0f2fe',1)}${G('n2','#1e1b4b','#4f46e5',1)}${G('n3','#fef9c3','#16a34a',1)}${G('n4','#64748b','#0f172a',1)}${G('n5','#22c55e','#14532d',1)}${G('n6','#334155','#020617',1)}${G('n7','#fff','#fff0',1)}<radialGradient id="n8" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbc4"/><stop offset="1" stop-color="#f59e0b"/></radialGradient><clipPath id="n9"><rect x="6" y="6" width="52" height="52" rx="13"/></clipPath><mask id="nm"><rect x="36" y="8" width="24" height="24" fill="#fff"/><circle cx="51.5" cy="15" r="6.2" fill="#000"/></mask></defs>${SH}
<g clip-path="url(#n9)"><rect x="6" y="6" width="26" height="52" fill="url(#n1)"/><rect x="32" y="6" width="26" height="52" fill="url(#n2)"/>
<g class="m-st"><circle cx="39" cy="11" r="1.3" fill="#fff"/><circle cx="54" cy="25" r="1.1" fill="#fff"/><circle cx="42" cy="27" r="1" fill="#c7d2fe"/><circle cx="55" cy="10" r=".9" fill="#c7d2fe"/></g>
<g class="m-sun"><g class="m-rays" stroke="#fde047" stroke-width="2" stroke-linecap="round"><path d="M17 5.5v3M17 27.5v3M5.5 18h3M25.5 18h3M9 10l2 2M23 24l2 2M25 10l-2 2M9 26l2-2"/></g><circle cx="17" cy="18" r="6.6" fill="url(#n8)"/></g>
<g class="m-moon"><circle cx="47" cy="18" r="10" fill="#a5b4fc" opacity=".22"/><circle cx="47" cy="18" r="7" fill="#e0e7ff" mask="url(#nm)"/></g>
<path d="M2 58 32 19v39z" fill="url(#n3)"/><path d="M32 19 62 58H32z" fill="url(#n4)"/><path d="M32 19l-7.5 9.6 4-1.6 3.5 3.6z" fill="#fff"/><path d="M32 19l7.5 9.6-4-1.6-3.5 3.6z" fill="#cbd5e1"/>
<path d="M6 53c9-7 17-5 26-1v8H6z" fill="url(#n5)"/><path d="M32 52c9-5 18-6 26 1v7H32z" fill="url(#n6)"/><rect x="6" y="6" width="52" height="20" fill="url(#n7)" opacity=".35"/></g>
<rect x="6" y="6" width="52" height="52" rx="13" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.4"/></svg>`,
video:`<svg class="il" viewBox="0 0 64 64" aria-hidden="true"><defs>${G('v1','#475569','#0f172a',1)}${G('v2','#fcd34d','#f97316')}${G('v3','#f472b6','#be185d')}${G('v4','#fff','#fff0',1)}${G('v5','#fde047','#ea580c')}</defs>${SH}
<rect x="7" y="25" width="50" height="31" rx="6" fill="url(#v1)"/><rect x="7" y="25" width="50" height="8" rx="4" fill="#fff" opacity=".08"/>
<g class="m-clap"><g transform="rotate(-13 8 25)"><rect x="7" y="12" width="50" height="12" rx="3.5" fill="#1e293b"/><path d="M12 12h6l-4 12H8zM24 12h6l-4 12h-6zM36 12h6l-4 12h-6zM48 12h6l-4 12h-6z" fill="url(#v2)"/><path d="M18 12h6l-4 12h-6zM30 12h6l-4 12h-6zM42 12h6l-4 12h-6z" fill="url(#v3)"/></g></g>
<circle cx="9.5" cy="25.5" r="2.6" fill="#94a3b8"/><g class="m-pl"><path d="M27 33.5v16l15-8z" fill="url(#v5)"/><path d="M27 33.5l15 8-15 3z" fill="#fff" opacity=".28"/></g><rect x="7" y="25" width="50" height="31" rx="6" fill="url(#v4)" opacity=".1"/></svg>`,
dual:`<svg class="il" viewBox="0 0 64 64" aria-hidden="true"><defs>${G('u1','#a78bfa','#2563eb',1)}${G('u2','#fb7185','#f59e0b')}${G('u3','#fff','#fff0',1)}</defs>${SH}
<g class="m-p1"><g transform="rotate(-9 24 32)"><rect x="6" y="9" width="31" height="46" rx="7" fill="#312e81"/><rect x="8.5" y="11.5" width="26" height="41" rx="5" fill="url(#u1)"/><rect x="16" y="13.5" width="11" height="3" rx="1.5" fill="#312e81"/><circle cx="21" cy="34" r="6" fill="#fff" opacity=".25"/></g></g>
<g class="m-p2"><g transform="rotate(8 42 32)"><rect x="27" y="7" width="31" height="47" rx="7" fill="#0f172a"/><rect x="29.5" y="9.5" width="26" height="42" rx="5" fill="url(#u2)"/><rect x="37" y="11.5" width="11" height="3" rx="1.5" fill="#0f172a"/><circle cx="42.5" cy="32" r="7" fill="#fff" opacity=".28"/><path d="M29.5 14a5 5 0 0 1 5-4.5h8L33 51.5h-3.5z" fill="url(#u3)" opacity=".35"/></g></g></svg>`,
battery:`<svg class="il" viewBox="0 0 64 64" aria-hidden="true"><defs>${G('b1','#f8fafc','#94a3b8',1)}${G('b2','#86efac','#15803d',1)}${G('b3','#fef08a','#f97316',1)}</defs>${SH}
<rect x="5" y="19" width="48" height="28" rx="7" fill="url(#b1)"/><rect x="53" y="28" width="6" height="10" rx="3" fill="#94a3b8"/><rect x="9" y="23" width="40" height="20" rx="4" fill="#0f172a"/>
<g class="m-fill"><rect x="10.5" y="24.5" width="37" height="17" rx="3" fill="url(#b2)"/><rect x="10.5" y="24.5" width="37" height="7" rx="3" fill="#fff" opacity=".3"/></g>
<path class="m-bolt" d="M35 11 23 33h8l-3 20 14-25h-8.5z" fill="url(#b3)" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`
};


const CATS=[['nature','طبیعت',130,170],['girls','دخترانه',320,350],['boys','پسرانه',200,230],['3d','سه‌بعدی',260,190],['live','زنده',150,60],['couple','دوتایی',340,10],['car','ماشین',0,220],['football','فوتبال',130,100],['messi','مسی',195,215],['ronaldo','رونالدو',0,350],['game','بازی',270,300],['gta','جی‌تی‌ای',30,150],['abstract','انتزاعی',280,320],['space','فضا',230,270],['minimal','مینیمال',200,30],['neon','نئون',300,180],['sunset','غروب',20,340]];
const COL=[['پاییز طلایی',['nature','sunset'],'#e8893a'],['ترکیب آبی‌ها',['space','3d'],'#4f7cff'],['مشکی و نئون',['neon','minimal'],'#b44cff'],['ماشین‌های اسپرت',['car','gta'],'#ff4c5c'],['ستاره‌های فوتبال',['messi','ronaldo','football'],'#2ecc71'],['مینیمال آرام',['minimal','abstract'],'#8aa0b8'],['شب‌های عاشقانه',['couple','girls'],'#ff6fa5'],['دنیای بازی',['game','gta'],'#f5b800']];
const COLX=[['🍁🐿️','آتلیه نیلوفر'],['💙🌊','هنرکده مهر'],['🖤⚡','استودیو آرتا'],['🏎️🔥','ماهان‌طرح'],['⚽🏆','کیمیا آرت'],['🤍☁️','سیاوش'],['💕🌙','آتلیه نیلوفر'],['🎮👾','استودیو آرتا']];
const HT=[['all','والپیپرها','image','#7c5cff'],['video','ویدیویی','video','#ff6a3d'],['battery','باتری','battery','#7ddc4a'],['dual',LANG==='en'?'Dual':'دوتایی','dual','#ff4d8d'],['24h','۲۴ ساعته','clock','#4f8cff']];
const TL={img:'تصویر',video:'ویدیویی','24h':'۲۴ ساعته',dual:LANG==='en'?'Dual':'دوتایی',battery:'باتری'},BD={video:'video','24h':'clock',dual:'dual',battery:'battery'};
const BP={video:['image','video'],'24h':['clock'],dual:['image','dual'],battery:['battery']};const bps=a=>`<span class="bd">${a.map(ic).join('')}</span>`;
const RPT={wall:['کیفیت پایین','تصویر ناقص یا بریده','حجم خیلی زیاد تصویر','هرزنامه یا گمراه‌کننده'],col:['عنوان یا توضیح نامناسب','هرزنامه یا گمراه‌کننده']};
const AU=['آتلیه نیلوفر','هنرکده مهر','استودیو آرتا','ماهان‌طرح','کیمیا آرت','سیاوش'],AUS=[],TY=['img','img','video','24h','img','dual','img','battery','img'];
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const walls=[];let n=0;
CATS.forEach(([slug,name,h1,h2],ci)=>{for(let i=0;i<9;i++){const sd=ci*100+i+7,r=rng(sd);
const l7=Math.floor(r()*r()*700),l30=l7+Math.floor(r()*1800);
walls.push({id:'w'+(++n),cat:slug,type:TY[i],author:AU[sd%6],ver:sd%2===0,title:name+' '+fa(i+1),tags:[name],seed:sd,h:[h1+r()*30,h2+r()*30],likes:{week:l7,month:l30,all:l30+Math.floor(r()*6000)}})}});
const TY2=['video','24h','dual','battery','video','dual','24h','battery'];
CATS.forEach(([slug,name,h1,h2],ci)=>{for(let i=9;i<9+TY2.length;i++){const sd=ci*100+i+7,r=rng(sd),l7=Math.floor(r()*r()*700),l30=l7+Math.floor(r()*1800);walls.push({id:'w'+(++n),cat:slug,type:TY2[i-9],author:AU[sd%6],ver:sd%2===0,title:name+' '+fa(i+1),tags:[name],seed:sd,h:[h1+r()*30,h2+r()*30],likes:{week:l7,month:l30,all:l30+Math.floor(r()*6000)}})}});
const byId=id=>walls.find(w=>w.id===id),cname=s=>{const c=CATS.find(c=>c[0]===s);return c?c[1]:''},colWalls=i=>(COL[i][3]?COL[i][3].map(byId).filter(Boolean):walls.filter(w=>COL[i][1].some(s=>inCat(w,s)))).filter(w=>(w.type||'img')==='img'),wcats=w=>w.cats&&w.cats.length?w.cats:[w.cat],inCat=(w,s)=>wcats(w).includes(s),CCOV={},catCover=s=>(CCOV[s]&&walls.find(w=>w.id===CCOV[s]&&inCat(w,s)))||walls.find(w=>inCat(w,s));
const AUV=[],verK=k=>AUV[k]!=null?AUV[k]:k%2===0;
const U=u=>u.replace(/\(/g,'%28').replace(/\)/g,'%29').replace(/'/g,'%27');
const cache={};
function art(w){if(w.src)return w.src;if(cache[w.id])return cache[w.id];const r=rng(w.seed*3+1),[a,b]=w.h;
let s=`<svg xmlns='http://www.w3.org/2000/svg' width='360' height='640' viewBox='0 0 360 640'><defs><linearGradient id='g' x1='0' y1='0' x2='.6' y2='1'><stop offset='0' stop-color='hsl(${a},70%,${18+r()*14}%)'/><stop offset='1' stop-color='hsl(${b},75%,${30+r()*20}%)'/></linearGradient><filter id='f'><feGaussianBlur stdDeviation='${14+r()*20}'/></filter></defs><rect width='360' height='640' fill='url(#g)'/>`;
for(let i=0;i<4;i++)s+=`<circle cx='${r()*360}' cy='${r()*640}' r='${40+r()*110}' fill='hsl(${a+r()*(b-a)},85%,${50+r()*20}%)' opacity='${.25+r()*.4}' filter='url(#f)'/>`;
s+=`<path d='M0 ${420+r()*100} Q 90 ${360+r()*120} 180 ${440+r()*80} T 360 ${400+r()*100} V640 H0Z' fill='rgba(0,0,0,.28)'/></svg>`;
return cache[w.id]='data:image/svg+xml,'+encodeURIComponent(s)}
/* v1.9.101: image sizes. The admin stores a wallpaper's thumbnail as <name>-w360.webp and two bigger siblings, -w720.webp and -w1080.webp, in the same folder (same stamp). The thumbnail address is the marker: only an address that ends in -w360.webp has siblings. Older thumbnails (.jpg), the full image used as a thumbnail and the built-in art are used exactly as before. */
/* VAR_RE/hasVar/vUrl moved to services/image-loader.js */
/* big=0: grid card (360 / 720 wide, about half the screen). big=1: viewer card (720 / 1080 wide, about 92% of the screen) */
/* v1.9.118: IMAGE LOADING POLICY
   1 main image (the first image drawn on a page)   -> loading=eager + fetchpriority=high
   2 other images of the first screen                -> loading=lazy + decoding=async
   3 images below the first screen (card grids)      -> lazy; no request yet (data-src), the observer below fills them in
   4 images of the next scroll (about one screen)    -> limited preload: at most IMGP.MAX at a time, nearest first
   5 everything further away                         -> no request at all
   Horizontal strips and small thumbnails (flat) are lazy + async and keep their src; the browser's own lazy loading handles them.
   The viewer (big) keeps its own preloading (warm()). */
/* IMGP moved to services/image-loader.js */
function imgAttrs(w,big,def){const u=art(w),S=def?' data-src="':' src="',SS=def?' data-srcset="':' srcset="';if(!hasVar(u))return S+esc(u)+'"';const a=big?[720,1080]:[360,720];return S+esc(vUrl(u,a[0]))+'"'+SS+a.map(n=>esc(vUrl(u,n))+' '+n+'w').join(', ')+'" sizes="'+(big?'92vw':'(min-width:720px) 25vw, 46vw')+'"'}
/* v1.9.155: strips and category tiles (.wide / .tall) are drawn 150-240 CSS px wide, so the 360 thumbnail alone is too small on 2x/3x screens: give them the 720 sibling too */
function ftAttrs(u){return hasVar(u)?' srcset="'+esc(vUrl(u,360))+' 360w, '+esc(vUrl(u,720))+' 720w" sizes="(min-width:720px) 240px, 46vw"':''}
/* the size the viewer will ask for on this screen, so warm() preloads the same file the browser picks */
function bigUrl(w){const u=art(w);if(!hasVar(u))return u;const px=Math.min(1080,(window.innerWidth||360)*.92*(window.devicePixelRatio||1));return vUrl(u,px>720?1080:720)}
/* the full image (for sharing, saving and the wallpaper itself): never the thumbnail */
const fullUrl=w=>w.full||art(w);
/* v1.9.164: downloading and "set wallpaper" use the ORIGINAL file the admin uploaded: full resolution, original format, byte for byte.
   It is never the AVIF/WebP thumbnail and is no longer re-drawn onto a 1080x1920 canvas (that cropped nothing but resampled everything and re-encoded to PNG). */
const IMG_EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
const VID_EXT={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
const vidExt=(b,u)=>VID_EXT[String(b.type||'').toLowerCase()]||(((String(u).split('?')[0].match(/\.(mp4|webm|mov)$/i)||[])[1]||'').toLowerCase())||(/^data:video\/webm/.test(u)?'webm':'mp4');
const origExt=(b,u)=>IMG_EXT[String(b.type||'').toLowerCase()]||(((String(u).split('?')[0].match(/\.(jpe?g|png|webp|avif)$/i)||[])[1]||'').toLowerCase().replace('jpeg','jpg'));
async function origFile(w){const vid=w.type==='video'&&(MEDIA[w.id]||{}).video,u=vid||fullUrl(w),r=await fetch(u,{mode:'cors',credentials:'omit'});if(!r.ok)throw new Error('http '+r.status);const b=await r.blob(),x=vid?vidExt(b,u):origExt(b,u);if(!x)throw new Error('type');return{blob:b,ext:x,url:u}}
/* iOS Photos is only sure to take JPEG and PNG from the share sheet: a WebP/AVIF original is converted to PNG at its own size (scaled down only above 16 MP, the iOS canvas limit) */
async function pngOf(b){const im=new Image(),u=URL.createObjectURL(b);try{im.src=u;await im.decode();let k=Math.min(1,Math.sqrt(16e6/((im.naturalWidth||1)*(im.naturalHeight||1))));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/png'))}finally{URL.revokeObjectURL(u)}}

const PREVIEW=/[?&]preview=1(&|$)/.test(location.search);
let S={favs:[],cols:[],dl:[],recent:[],prefs:[],user:null,premium:false,theme:'system',seen:{},dlz:{},live:true};
try{S=Object.assign(S,JSON.parse(localStorage.getItem('walls:v1')||'{}'))}catch(e){}
S.nr=Object.assign({init:false,known:[],read:[],del:[],sys:true},S.nr);S.adm=!!S.adm;S.auto=Object.assign({on:false,every:'h6',src:'favs',col:'',wifi:false,lock:false},S.auto);/* v1.9.270: "one collection" is now a filter inside favourites */if(!Array.isArray(S.auto.cols))S.auto.cols=S.auto.src==='col'&&S.auto.col?[S.auto.col]:[];if(S.auto.src==='col')S.auto.src='favs';S.auto.col='';/* v1.9.294: the default is every 6 hours; whoever has the feature on keeps their own choice */if(!S.auto.ev){if(!S.auto.on&&S.auto.every==='day')S.auto.every='h6';S.auto.ev=1}if(!S.auto.wv){S.auto.wifi=false;S.auto.wv=1}if(!S.auto.lv){S.auto.lock=false;S.auto.lv=1}S.seen=S.seen||{};S.dlz=S.dlz||{};S.cfav=S.cfav||[];S.cfavc=S.cfavc||[];S.inst=Object.assign({n:0,snooze:0,never:false},S.inst);S.visits=(S.visits||0)+1;
const save=()=>{if(PREVIEW)return;try{localStorage.setItem('walls:v1',JSON.stringify(S))}catch(e){}window.__sync&&window.__sync()};
/* v1.7.0: back from Google sign-in -> Supabase puts the tokens in the URL hash; take them out before the router runs */
try{if(window.SB&&SB.on())SB.json('/auth/v1/settings').then(s=>{window.__gok=!(s&&s.external&&s.external.google===false)}).catch(()=>{})}catch(e){}
let AUTHR=null;try{AUTHR=window.SB&&SB.on()&&!PREVIEW?SB.consume():null}catch(e){}
function applyTheme(){const r=document.documentElement;if(S.theme==='dark'||S.theme==='light')r.dataset.theme=S.theme;else r.removeAttribute('data-theme')}applyTheme();
const ui={cs:{},sh:null,fcol:null,ntab:'all',tab:'home',sub:null,hist:[],htab:'all',cat:null,q:'',range:'month',pcat:null,d:null,pv:'',plan:2};
let cur=[];
const isFav=w=>S.favs.includes(w.id),likes=(w,r)=>w.likes[r]+(isFav(w)?1:0)-(w.own||0);
/* v1.9.260: popularity is real and fixed. The score (w.pop, from the database) = favourites x5 + downloads x3 + views of the enlarged wallpaper x1,
   per range. Nothing is shuffled: equal scores are ordered by the all-time score, then the admin's number, then newest, then id. */
/* v1.9.271: the order uses only the server's numbers, so every device shows the same list. This device's own favourites no longer add to the score. */
const score=(w,r)=>w.pop?w.pop[r]:w.likes[r];
const byPop=(list,range,key,fn)=>{const f=fn||(w=>score(w,range));return list.slice().sort((a,b)=>f(b)-f(a)||score(b,'all')-score(a,'all')||b.likes.all-a.likes.all||String(b.date||'').localeCompare(String(a.date||''))||String(a.id).localeCompare(String(b.id)))};
/* one view / download per wallpaper per day from this page; the database applies the same limit per address */
const tracked={};
function trackW(w,kind){const sb=window.SB;if(!w||!w.uid||!sb||!sb.on()||!navigator.onLine)return;const k=kind+new Date().toISOString().slice(0,10)+w.id;if(tracked[k])return;tracked[k]=1;try{Promise.resolve(sb.rest.rpc('track_wallpaper',{p_slug:w.id,p_kind:kind})).catch(()=>{})}catch(e){}}
const setRange=r=>{if(ui.range!==r){ui.range=r;ui.rrev=(ui.rrev||0)+1}};
const dls=w=>(w.pop&&w.pop.dl)||0;
const wdate=w=>Date.now()-(w.seed%120+1)*864e5;
const wuid=w=>{const r=rng(w.seed*7+3),h=n=>Math.floor(r()*16**n).toString(16).padStart(n,'0');return h(8)+'-'+h(4)+'-'+h(4)+'-'+h(4)};
const wdesc=w=>(w.type==='img'?'والپیپر':'والپیپر '+TL[w.type])+(cname(w.cat)?' با حال‌وهوای «'+cname(w.cat)+'»؛':'؛')+' ساخته‌ی '+w.author+'، مناسب صفحه‌ی اصلی و صفحه‌ی قفل.';
const wtags=w=>[cname(w.cat),TL[w.type],'والپیپر'].filter(Boolean);
/* v1.9.165: colour filter and colour collections. colourOf(w) is the bucket name from services/color.js ('red', 'teal', ...), '' when the wallpaper has no colour yet. */
const CLR=()=>window.WZColor||null;
/* the admin switch (catalog_light 'colour', applySettings) turns the whole feature off for everyone */
let COLOUR_ON=true;
/* v1.9.177: what the admin changed in the automatic colour collections: groups switched off, wallpapers added / removed by hand */
let COLOV={off:[],add:{},rm:{},names:{},order:[],covers:{},sort:{},hex:{}};
const colov=o=>{const ar=x=>Array.isArray(x)?x.filter(y=>typeof y==='string'):[],mp=x=>{const r={};if(x&&typeof x==='object')Object.keys(x).forEach(k=>{r[k]=ar(x[k])});return r};const nm={};if(o&&o.names&&typeof o.names==='object')Object.keys(o.names).forEach(k=>{const v=o.names[k]||{},x={};['n','e','m'].forEach(f=>{if(typeof v[f]==='string'&&v[f].trim())x[f]=v[f].trim()});if(Object.keys(x).length)nm[k]=x});
  /* v1.9.193: order = keys of the collections in display order ('c:<id>' curated, 'red' / 'mood:warm' automatic); covers = {key: wallpaper id}; sort = {automatic key: wallpaper ids in order} */
  const cv={};if(o&&o.covers&&typeof o.covers==='object')Object.keys(o.covers).forEach(k=>{if(typeof o.covers[k]==='string'&&o.covers[k])cv[k]=o.covers[k]});
  /* v1.9.211: hex = {key: '#rrggbb'}, the outline colour set by hand in the admin (any collection, curated 'c:<id>' or automatic) */
  const hx={};if(o&&o.hex&&typeof o.hex==='object')Object.keys(o.hex).forEach(k=>{if(/^#[0-9a-f]{6}$/i.test(String(o.hex[k])))hx[k]=o.hex[k]});
  return {off:ar(o&&o.off),add:mp(o&&o.add),rm:mp(o&&o.rm),names:nm,order:ar(o&&o.order),covers:cv,sort:mp(o&&o.sort),hex:hx}};
const colHex=(k,d)=>(COLOV.hex||{})[k]||d;
const colourOn=()=>!!CLR()&&COLOUR_ON;
const colourOf=w=>{const c=CLR();return c&&COLOUR_ON&&w.dom?c.bucket(w.dom):''};
/* v1.9.175: a key is a bucket ('red'), a family ('red-dark') or a mood ('mood:warm'); see services/color.js */
const inKey=(w,k)=>{const c=CLR();if(!(c&&COLOUR_ON))return false;if((COLOV.rm[k]||[]).indexOf(w.id)>=0)return false;if((COLOV.add[k]||[]).indexOf(w.id)>=0)return true;return !!(w.dom&&c.matches(w.dom,k))};
/* a colour collection has no stored list: its wallpapers are the ones of its colour right now; a normal one keeps its ids */
const colIds=c=>c.colour?(colourOn()?walls.filter(w=>inKey(w,c.colour)).map(w=>w.id):[]):(c.ids||[]);
const colourCounts=list=>{const cnt={};list.forEach(w=>{const k=colourOf(w);if(k)cnt[k]=(cnt[k]||0)+1});return cnt};
/* v1.9.175: smart colour groups, built from each wallpaper's dominant colour (services/color.js smartGroups).
   Biggest group first; groups with the most of the user's favourites come before the others. */
/* v1.9.276: on a type tab of Home (video, 24h, dual, battery) collections and what they hold are limited to that type */
function tabType(){try{return ui.tab==='home'&&ui.htab&&ui.htab!=='all'?ui.htab:''}catch(e){return ''}}
function typeIn(w){const t=tabType();return !t||w.type===t}
function smartGroupsNow(){const c=CLR();if(!c||!colourOn())return [];const fav=new Set(S.favs);
 const L=c.smartGroups(walls.map(w=>({id:w.id,dom:w.dom})),c.SMART_MIN).filter(g=>COLOV.off.indexOf(g.key)<0).map(g=>{const ids=new Set(g.ids.filter(id=>(COLOV.rm[g.key]||[]).indexOf(id)<0));(COLOV.add[g.key]||[]).forEach(id=>ids.add(id));walls.forEach(w=>{if((w.type||'img')!=='img')ids.delete(w.id)});g=Object.assign({},g,{ids:[...ids].filter(id=>walls.some(w=>w.id===id&&(w.type||'img')==='img'))});let cov=null,fv=0;
  walls.forEach(w=>{if(!ids.has(w.id))return;if(fav.has(w.id))fv++;if(!cov||((w.likes&&w.likes.all)||0)>((cov.likes&&cov.likes.all)||0))cov=w});
  const cvId=(COLOV.covers||{})[g.key],cvW=cvId&&ids.has(cvId)?walls.find(w=>w.id===cvId):null;/* v1.9.193: the cover chosen in the admin */
  return {key:g.key,kind:g.kind,n:g.ids.length,fav:fv,cover:cvW||cov}
 }).filter(g=>g.n>0).sort((a,b)=>(b.fav-a.fav)||(a.kind===b.kind?0:(a.kind==='colour'?-1:1))||(b.n-a.n));
 return c.arrange?c.arrange(L,COLOV.order,x=>x.key):L}
/* v1.9.193: the admin can set the display order of the collections (curated and automatic together), a cover for each, and the order of the
   wallpapers inside. Nothing set = the old behaviour (curated by the reader's interests, then automatic ones; first / most liked wallpaper as cover). */
const colKeyOf=sl=>{sl=String(sl||'');if(sl.indexOf('colour-')!==0)return '';const k=sl.slice(7);return k.indexOf('mood-')===0?'mood:'+k.slice(5):k};
const colKey=i=>{const x=COLX[i]||[],ck=colKeyOf(x[3]);if(ck)return ck;const id=x[3]||x[4];return id?'c:'+id:'c:#'+i};/* v1.9.237: an online colour row keeps the colour key, so the cover / outline colour / order set in the admin for that colour apply to it */
const colCoverBy=(key,l)=>{const id=(COLOV.covers||{})[key];return (id&&l.find(w=>w.id===id))||l[0]};
const colCover=(i,l)=>colCoverBy(colKey(i),l);
function colItems(){const c=CLR(),it=colOrder().map(i=>({k:'c',i:i,key:colKey(i)})).concat(smartGroupsNow().map(g=>({k:'s',g:g,key:g.key})));const a=c&&c.arrange?c.arrange(it,COLOV.order,x=>x.key):it,p=x=>x.k==='c'&&colScore(x.i)>0;/* v1.9.268: collections holding a chosen category stay ahead of the admin order */return[...a.filter(p),...a.filter(x=>!p(x))].filter(x=>x.k!=='c'||colWalls(x.i).length)}
function colSorted(key,l){const so=(COLOV.sort||{})[key];if(!so||!so.length)return l;const p=new Map(so.map((id,n)=>[id,n]));return l.filter(w=>p.has(w.id)).sort((x,y)=>p.get(x.id)-p.get(y.id)).concat(l.filter(w=>!p.has(w.id)))}
function colourSection(bare){const c=CLR();if(!c||!colourOn())return '';const gs=smartGroupsNow();if(!gs.length)return '';
 return (bare?`<div class="cats" style="margin-top:14px">`:`<div class="sh"><h3>${tl('مجموعه‌های هوشمند رنگ')}</h3></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 16px 8px">`)+gs.map(g=>{const l=c.names(g.key,(COLOV.names||{})[g.key])||{fa:g.key,en:g.key,emoji:''},nm=(l.emoji?l.emoji+' ':'')+(window.LANG==='en'?l.en:l.fa),cv=g.cover?art(g.cover):'';
  return `<button class="wide" data-ccol="${esc(g.key)}" style="width:auto;height:120px">${cv?`<img alt="" loading="lazy" src="${esc(cv)}">`:''}<div style="flex-direction:column;justify-content:flex-end;align-items:flex-start"><b>${esc(nm)}</b><small class="cnt" aria-label="${fa(g.n)} ${tl('والپیپر')}${g.fav?`، ${fa(g.fav)} ${tl('علاقه‌مندی')}`:''}"><span>${ic('image')}${fa(g.n)}</span>${g.fav?`<span>${ic('favorites')}${fa(g.fav)}</span>`:''}</small></div></button>`}).join('')+`</div>`}
const fmt=x=>x>=1000?fa(+(x/1000).toFixed(1))+' هزار':fa(x);
const RANGES=[['week','هفتگی'],['month','ماهانه'],['all','همیشه']];
const SUB={week:'محبوب‌ترین‌های ۷ روز گذشته',month:'محبوب‌ترین‌های ۳۰ روز گذشته',all:'محبوب‌ترین‌های تمام دوران'};
const PLANS=[['ماهانه','','۲۹٬۰۰۰ تومان / ماه'],['سالانه','','۱۴۹٬۰۰۰ تومان / سال'],['همیشگی','🔥 یک‌بار پرداخت، برای همیشه','۲۴۹٬۰۰۰ تومان']];
/* v1.9.224: the order the plans are listed in on the Wallzz+ page (indexes into PLANS, top to bottom). Default: lifetime, yearly, monthly. The admin sets it with a `pos` number on each plan (see applySettings). */
let PLORD=[2,1,0];
const NAV=[['home','خانه','home'],['popular','محبوب‌ها','popular'],['categories','دسته‌ها','categories'],['favs','علاقه‌ها','favorites'],['me','من','user']];
const catsOrdered=()=>[...CATS].sort((a,b)=>S.prefs.includes(b[0])-S.prefs.includes(a[0]));
const emp=(i,t,d,b,er)=>`<div class="emp ${er?'er':''}"><div class="ei">${ic(i)}</div><b>${t}</b><p>${d}</p>${b?`<button class="btn ${er?'':'o'}" data-act="${b[1]}">${b[0]}</button>`:''}</div>`;
const SK=()=>`<div class="sk" style="height:48px;border-radius:10px;margin:10px 0"></div><div class="sk" style="height:22px;width:40%;margin:18px 0 10px"></div><div class="grid">${'<div class="card sk"></div>'.repeat(9)}</div>`;
const DAY=864e5,PN=['ماهانه','سالانه','همیشگی'];
/* v1.9.286: Wallzz+ exists only after a purchase confirmed by the server (src 'bz', bazaar-pay.js). Anything else on the device (left over from the old demo switch) is dropped. */
if(S.sub?S.sub.src!=='bz':S.premium){S.premium=false;S.sub=null}
/* v1.9.288: "continue without an account" is the signed-out state; the local guest profile of older versions is dropped */
if(S.user&&S.user.method==='guest')S.user=null;
/* the status card: this account's own confirmed purchase, running or ended. Everybody else sees the offer. */
const subOk=()=>{const u=S.sub;return !!(u&&u.src==='bz'&&S.user&&S.user.sbid&&(!u.uid||u.uid===S.user.sbid)&&(prem()||(u.end&&u.end<=Date.now())))};
const prem=()=>{const u=S.sub;return !!S.premium&&(!u||!u.end||u.end>Date.now())};
/* v1.9.229: "restore purchase" is shown only to someone who has a purchase on record (an active or an expired subscription). */
const hasPurchase=()=>!!(S.sub||S.premium);

/* ===== notifications: messages written in the admin panel (content.js -> notifications[]) =====
   Item: {id,title,body,type:'info|update|promo|wallpaper|premium',link:{k:'none|wall|cat|premium|url',v},aud:'all|free|premium',date,exp,sys}
   Read/dismissed state lives in S.nr (this device only). New items raise an in-app toast and, when allowed, a system notification. */
/* v1.9.204: the admin's master switch for notifications (app_settings 'notif' / content.js notif). It is read first (from the saved copy at start, then from the catalog); a user's own switches only count while it is on. */
const NCFG={on:true,tx:{}};
/* v1.9.266: texts of the automatic notifications can be replaced in the admin (notif.texts.<key>.fa|en); an empty one keeps the built-in text */
function ntx(k,d){const o=NCFG.tx[k],v=o&&o[LANG==='en'?'en':'fa'];return typeof v==='string'&&v.trim()?v.trim():d}

function sysOn(){return NCFG.on!==false&&S.nr.sys!==false}
const NT={raw:[],ring:0,sig:'',pend:null,
NTY:[['info','اطلاعیه'],['update','بروزرسانی'],['promo','پیشنهاد'],['wallpaper','والپیپر جدید'],['premium','والز+']],
tyOf(n){return this.NTY.some(t=>t[0]===n.type)?n.type:'info'},
set(a){this.raw=Array.isArray(a)?a.filter(n=>n&&n.id&&(n.title||n.body)).map(n=>Object.assign({},n,{id:String(n.id)})):[];this.raw.forEach(n=>{if(!window.catNameEn)return;if(n.titleEn&&n.title)window.catNameEn(n.title,n.titleEn);if(n.bodyEn&&n.body)window.catNameEn(n.body,n.bodyEn)});const c=this.sync();if(this.pend&&this.raw.some(n=>n.id===this.pend)){const p=this.pend;this.pend=null;this.open(p)}return c},
vis(){if(!NCFG.on)return[];const now=Date.now(),R=S.nr;return this.raw.concat(typeof NW!=='undefined'?NW.items():[]).filter(n=>{const d=n.date?Date.parse(n.date):0;if(d&&d>now)return false;if(n.exp&&Date.parse(n.exp)<now)return false;if(n.aud==='premium'&&!prem())return false;if(n.aud==='free'&&prem())return false;return !R.del.includes(n.id)}).sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0))},
unread(){return this.vis().filter(n=>!S.nr.read.includes(n.id)).length},
show(){return NCFG.on&&(this.raw.length>0||S.nr.known.length>0||(typeof NW!=='undefined'&&NW.items().length>0))},
sync(){const R=S.nr,v=this.vis(),fresh=v.filter(n=>!n.loc&&!R.known.includes(n.id));
if(this.raw.length){const all=new Set(this.raw.map(n=>n.id));R.read=R.read.filter(i=>all.has(i));R.del=R.del.filter(i=>all.has(i))}
if(!R.init){R.init=true;const lim=Date.now()-14*864e5;fresh.forEach(n=>{if((Date.parse(n.date)||0)<lim&&!R.read.includes(n.id))R.read.push(n.id)});R.known=[...new Set([...R.known,...fresh.map(n=>n.id)])];save();this.toSW()}
else if(fresh.length){R.known=[...new Set([...R.known,...fresh.map(n=>n.id)])];save();this.ring=1;{const m=fresh.length>1?fa(fresh.length)+' اعلان جدید':(fresh[0].title||fresh[0].body),sp=()=>toast(m,'مشاهده','notifs');BOOT.done?sp():addEventListener('walls:splashgone',()=>setTimeout(sp,500),{once:true})}fresh.filter(n=>n.sys!==false).slice(0,3).forEach(n=>this.sys(n));this.toSW()}
const sig=v.map(n=>n.id).join()+'|'+this.unread()+'|'+this.show();const ch=sig!==this.sig;this.sig=sig;return ch},
sys(n){if(!document.hidden||!sysOn()||!('Notification'in window)||Notification.permission!=='granted'||!navigator.serviceWorker)return;navigator.serviceWorker.ready.then(r=>r.showNotification(n.title||'Wallzz',{body:n.body||'',icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'walls-'+n.id,data:{id:n.id}})).catch(()=>{})},
toSW(){try{const c=navigator.serviceWorker&&navigator.serviceWorker.controller;c&&c.postMessage({t:'known',ids:S.nr.known})}catch(e){}},
periodic(){try{navigator.serviceWorker.ready.then(r=>r.periodicSync&&r.periodicSync.register('walls-notifs',{minInterval:36e5})).catch(()=>{})}catch(e){}if(typeof NW!=='undefined')NW.toSW()},
read(id){if(!S.nr.read.includes(id)){S.nr.read.push(id);save()}},
readAll(){this.vis().forEach(n=>{if(!S.nr.read.includes(n.id))S.nr.read.push(n.id)});save();render()},
del(id){if(!S.nr.del.includes(id))S.nr.del.push(id);save();toast('اعلان حذف شد');render()},
open(id){const n=this.raw.concat(NW.items()).find(x=>x.id===id);if(!n){this.pend=id;return}if(!n.loc)this.read(id);const l=n.link||{},w=l.k==='wall'?byId(l.v):null;if(l.k==='new'){NW.open();return}
if(w){openWall([w],0,'اعلان‌ها');return}
if(l.k==='cat'&&CATS.some(c=>c[0]===l.v)){ui.d=null;ui.sh=null;ui.pv='';detail();push();ui.sub='cat:'+l.v;render(1);scrollTo(0,0);return}
if(l.k==='premium'){ui.d=null;ui.sh=null;detail();go('premium');render(1);return}
if(l.k==='url'&&/^https:\/\//i.test(l.v||'')){window.open(l.v,'_blank','noopener,noreferrer')}
render()},
meBell(){if(!NCFG.on)return'';const u=this.unread();return `<button class="bell ${u?'un':''}" data-go="notifs" aria-label="اعلان‌ها">${ic('bell')}${u?`<span class="bd dot"></span>`:''}</button>`},
bell(){if(!this.show())return'';const u=this.unread(),r=this.ring;this.ring=0;return `<button class="bell ${r?'rg':''} ${u?'un':''}" data-go="notifs" aria-label="اعلان‌ها">${ic('bell')}${u?`<span class="bd dot"></span>`:''}</button>`},
ago(d){const t=Date.parse(d);if(!t)return'';const m=Math.floor((Date.now()-t)/6e4),en=LANG==='en';if(m<1)return en?'Just now':'همین الان';if(m<60)return en?m+'m ago':fa(m)+' دقیقه پیش';const h=Math.floor(m/60);if(h<24)return en?h+'h ago':fa(h)+' ساعت پیش';const dd=Math.floor(h/24);if(dd<7)return en?dd+'d ago':fa(dd)+' روز پیش';try{return new Date(t).toLocaleDateString(en?'en-US':'fa-IR',{year:'numeric',month:'long',day:'numeric'})}catch(e){return''}},
card(n){const un=!S.nr.read.includes(n.id),i0={update:'refresh',promo:'gift',wallpaper:'image',premium:'crown'}[n.type]||'bell';return `<div class="nc ${un?'un':''}" data-nopen="${esc(n.id)}" role="button" tabindex="0"><span class="ni">${ic(i0)}</span><div class="nb2"><b>${esc(n.title||'')}</b>${n.body?`<p>${esc(n.body)}</p>`:''}<time>${this.ago(n.date)}</time></div>${un?'<i class="nu"></i>':`<button class="nx" data-ndel="${esc(n.id)}" aria-label="حذف">${ic('x')}</button>`}</div>`},
canSys(){return 'Notification'in window&&'serviceWorker'in navigator},
sysRow(){if(!this.canSys())return'';const on=Notification.permission==='granted'&&sysOn();return `<button class="li lm" data-act="nsys">${ic('bell')}<b>اعلان‌های سیستم</b><span class="sw ${on?'on':''}" style="margin-inline-start:auto"><i></i></span></button>`},
async toggleSys(){if(!this.canSys()||!NCFG.on)return;const on=Notification.permission==='granted'&&sysOn();if(on){S.nr.sys=false;save();PUSH.disable();toast('اعلان‌های سیستم خاموش شد');this.again();return}let p=Notification.permission;if(p==='default'){try{p=await Notification.requestPermission()}catch(e){}}if(p==='granted'){S.nr.sys=true;save();this.periodic();PUSH.enable();toast('اعلان‌های سیستم روشن شد')}else toast('مرورگر اعلان‌ها را مسدود کرده؛ در تنظیمات سایت اجازه بدهید.',null,null,true);this.again()},
again(){render();if(ui.sh&&ui.sh.type==='nset')sheet()},
page(){const A=this.vis(),U=A.filter(n=>!S.nr.read.includes(n.id)),cur=ui.ntab==='unread'?'unread':'all';ui.ntab=cur;const L=cur==='unread'?U:A;
const bar=`<div class="fbar"><div class="chips" style="padding-top:0"><button class="chip ${cur==='all'?'on':''}" data-ntab="all">همه <span class="nb">${fa(A.length)}</span></button><button class="chip ${cur==='unread'?'on':''}" data-ntab="unread">خوانده نشده <span class="nb">${fa(U.length)}</span></button></div></div>`;
const mark=U.length?`<button class="ib2" data-act="nreadall" aria-label="علامت‌زدن همه به‌عنوان خوانده‌شده" title="علامت‌زدن همه به‌عنوان خوانده‌شده">${ic('checks')}</button>`:'';
if(!NCFG.on)return hdr('اعلان‌ها','')+emp('bell','اعلان‌ها غیرفعال است','مدیر برنامه فعلاً اعلان‌ها را خاموش کرده است.');
return hdr('اعلان‌ها',mark)+(A.length?bar+(L.length?`<div class="nl">${L.map(n=>this.card(n)).join('')}</div>`:emp('checks','خوانده‌نشده‌ای ندارید','همه‌ی اعلان‌ها را دیده‌اید.'))+ADP('notifs'):emp('bell','اعلانی ندارید','وقتی خبر یا پیام تازه‌ای باشد اینجا نمایش داده می‌شود.'))},
async poll(){if(PREVIEW)return;try{const c=await DB.notifSrc();if(this.set(c.notifications)&&ui.d==null&&(ui.sub==='notifs'||(!ui.sub&&ui.tab==='home')))render()}catch(e){}}};
const left=u=>Math.max(0,Math.ceil((u.end-Date.now())/DAY));
const active=()=>prem()&&!(S.sub&&S.sub.end&&!S.sub.auto&&left(S.sub)<=7);
const dstr=t=>new Date(t).toLocaleDateString(LANG==='en'?'en-US':'fa-IR',{year:'numeric',month:'long',day:'numeric'});
function subCard(){const u=S.sub;if(!u)return '';
if(u.end&&u.end<=Date.now())return `<div class="subc ex"><div class="sh1">${ic('crown')}<b>اشتراک والز+ منقضی شد</b></div><p>اشتراک ${PN[u.plan]}‌تان در ${dstr(u.end)} تمام شد. تمدید کنید تا دوباره بدون تبلیغ باشید و با کیفیت اصلی دانلود کنید.</p><button class="btn big" data-go="premium">تمدید اشتراک</button></div>`;
const L=u.end?left(u):0,soon=u.end&&L<=7&&!u.auto,tot=u.plan===0?30:365,p=u.end?Math.min(100,Math.max(4,L/tot*100)):100;
return `<div class="subc ${soon?'soon':''}"><div class="sh1">${ic('crown')}<b>والز+</b><span class="stt"><i></i>${soon?'رو به پایان':'فعال'}</span><span class="sc2"><button class="ib2 sub-plan-btn" data-act="subm" aria-label="مدیریت اشتراک؛ طرح ${PN[u.plan]}">${ic('settings')}</button></span></div>${u.end?`<div class="pbar"><i style="--p:${p}%"></i></div><small>${soon?'فقط '+fa(L)+' روز تا پایان اشتراک مانده است':fa(L)+' روز از اشتراکتان مانده است'}</small>${soon?'<button class="btn big" data-go="premium">تمدید اشتراک</button>':''}`:'<small>بدون محدودیت زمانی؛ نیازی به تمدید نیست</small>'}</div>`}
/* v1.9.24: haptics - one short pulse (same as liking) at the important moments; Me > App > Vibration switches it off. Browsers without the Vibration API (iOS Safari) stay silent. */
var HAP={t:0};function hap(k){try{if(!navigator.vibrate)return;const n=Date.now();if(n-HAP.t<40)return;HAP.t=n;navigator.vibrate(k==='err'?[14,50,14]:k==='soft'?8:12)}catch(e){}}
function hapToast(tn,m){if(tn==='info')return;if(/اینترنت وصل شد|والپیپر جدید|والز نصب شد|به\u200cروز/.test(m))return;hap(tn==='er'?'err':tn==='mu'?'soft':'tap')}
function wzEv(e){try{window.WZAN&&WZAN.track(e)}catch(x){}}
function likeFx(){wzEv('like');hap('tap');const b=$('#dt [data-act=like]');if(!b||matchMedia('(prefers-reduced-motion:reduce)').matches)return;b.classList.remove('lkb');void b.offsetWidth;b.classList.add('lkb');const n=7;for(let i=0;i<n;i++){const d=document.createElement('i');d.className='lkd';const a=i/n*Math.PI*2+.4;d.style.setProperty('--dx',Math.round(Math.cos(a)*22)+'px');d.style.setProperty('--dy',Math.round(Math.sin(a)*22)+'px');d.style.setProperty('--dl',(i%3)*30+'ms');b.appendChild(d)}setTimeout(()=>{b.classList.remove('lkb');b.querySelectorAll('.lkd').forEach(x=>x.remove())},750);}
function heart(){const c=$('#dt .car');if(!c)return;const h=document.createElement('div');h.className='bh';h.innerHTML=ic('favorites');c.appendChild(h);setTimeout(()=>h.remove(),800)}
/* v1.9.133: the red offline banner stays only a normal time (OFFMS) after the connection is lost, then slides away by itself; it comes back the next time the connection drops. Swiping it away still works. */ const OFFMS=4000; function net(){const o=$('#off'),x=!navigator.onLine;if(!x){o.classList.remove('dis');clearTimeout(net.t)}else if(!net.s){clearTimeout(net.t);net.t=setTimeout(()=>o.classList.add('dis'),OFFMS)}net.s=x;o.innerHTML=x?ic('wifi')+'اینترنت وصل نیست؛ بعضی بخش‌ها کار نمی‌کنند':'';o.classList.toggle('on',x)}
function bad(m){const i=$('#cn');i.classList.remove('shk');void i.offsetWidth;i.classList.add('shk','bad');let e=$('#ce');if(!e){e=document.createElement('small');e.id='ce';e.className='fe';i.parentNode.appendChild(e)}e.textContent=m;i.focus()}

/* v1.9.30: full-screen celebration when a Wallzz+ plan becomes active (replaces the old toast). Closes with: X, "start" button, tap outside, swipe down/up, Esc, system Back. */
var CEL=null;
function celEnd(q){const e=CEL;if(!e)return;CEL=null;cancelAnimationFrame(e.raf);removeEventListener('resize',e.rs);e.el.classList.add('out');const gone=()=>{e.el.remove()};q?gone():setTimeout(gone,260);hap('soft')}
function celebrate(p,ch){return lzCel().then(m=>m.celebrate(p,ch),()=>{})} /* body moved to chunks/celebrate.js */
function buy(b){/* never unlock premium from a client-side tap: see bazaar-pay.js */
wzEv('plan_tap'); if(window.WZBazaar)return WZBazaar.buy(b);if(b){b.classList.remove('ld');b.disabled=false}toast('خرید آنلاین والز+ هنوز فعال نشده است')
}



/* Real content hook: MEDIA[wallpaperId] = {video:'x.mp4', day:'d.jpg', night:'n.jpg', lock:'l.jpg', home:'h.jpg'}
   video -> looping muted preview (plays only while visible) | day+night -> slow cross-fade | lock+home -> slow cross-fade.
   Without media, calm simulated previews are drawn from the wallpaper art. */
const MEDIA={};
const LKUI='<span class="lk1"><b>۹:۴۱</b><small>شنبه ۷ آذر</small></span>',HMUI='<span class="hm1">'+'<i></i>'.repeat(8)+'</span><span class="dk1"></span>';
const bcs=w=>w&&typeof w.dom==='string'&&/^#[0-9a-f]{6}$/i.test(w.dom)?` style="--bc:${w.dom}"`:'';
function face(w,live,big){const M=MEDIA[w.id]||{},A=esc(art(w)),d='--d:'+(-(w.seed%(w.type==='dual'?8:11)))+'s',Q=IMGP.take(big),S=u=>(Q.d?' data-src="':' src="')+u+'"';
if(w.type==='dual')return `<div class="dx" style="${d}"><div><img alt="${esc(tl(w.title)||'Wallzz')}"${Q.a}${S(M.lock||A)}>${LKUI}</div><div class="ly2"><img alt=""${Q.a}${S(M.home||A)}${M.home?'':' style="filter:hue-rotate(70deg)"'}>${HMUI}</div></div>`;
if(w.type==='24h')return `<img alt="${esc(tl(w.title)||'Wallzz')}"${Q.a}${S(M.day||A)}>`+(M.night?`<img class="nx" alt=""${Q.a}${S(M.night)} style="${d}">`:`<span class="nt" style="${d}"></span>`);
if(w.type==='video'&&M.video)return `<video data-lv muted loop playsinline preload="none" ${Q.d?'data-poster':'poster'}="${A}" src="${!big&&M.preview||M.video}"></video>`;
return (big&&hasVar(art(w))?`<img class="lq" alt="" aria-hidden="true" decoding="async" src="${esc(u360(art(w)))}">`:'')+`<img alt="${esc(tl(w.title)||'Wallzz')}"${Q.a}${imgAttrs(w,big,Q.d)}>`+(w.type==='battery'?'<span class="bt">٪۸۰</span>':'')}

const pfa=t=>LANG==='en'?t:t.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const gift=()=>!!(S.gift&&S.gift.until>Date.now()),adfree=()=>prem()||gift();
const bdNext=b=>{const [y,m,d]=b.split('-').map(Number),n=new Date(),t0=new Date(n.getFullYear(),n.getMonth(),n.getDate());let x=new Date(n.getFullYear(),m-1,d);if(x<t0)x=new Date(n.getFullYear()+1,m-1,d);return Math.round((x-t0)/864e5)};
const giftCard=b=>{if(!b)return `<div class="gc off">${ic('gift')}<div><b>هدیه‌ی روز تولد</b><p>تاریخ تولدتان را وارد کنید تا در آن روز یک هدیه‌ی ویژه از والز منتظرتان باشد.</p></div></div>`;const n=bdNext(b);return `<div class="gc">${ic('gift')}<div><b>${n===0?'امروز تولد شماست! 🎂':'هدیه‌ی روز تولد شما 🎁'}</b><p>${n===0?'هدیه‌تان را از صفحه‌ی اصلی بردارید.':'یک روز والز+ هدیه بگیرید: ۲۴ ساعت بدون تبلیغ.'}</p>${n?`<small>${fa(n)} روز دیگر تا تولد شما</small>`:''}</div></div>`};
const bdBan=()=>{const u=S.user;if(!u||!u.birth||bdNext(u.birth)!==0)return '';const y=new Date().getFullYear();if(gift())return `<div class="gc bn">${ic('gift')}<div><b>هدیه‌ی تولد شما فعال است 🎂</b><p>تا ${fa(Math.ceil((S.gift.until-Date.now())/36e5))} ساعت دیگر بدون تبلیغ هستید.</p></div></div>`;if(S.gift&&S.gift.y===y)return '';return `<div class="gc bn">${ic('gift')}<div><b>تولدتان مبارک ${esc(u.name)}! 🎂</b><p>هدیه‌ی والز برای امروز: ۲۴ ساعت بدون تبلیغ.</p><button class="btn" data-act="giftclaim">دریافت هدیه</button></div></div>`};
/* declared here because the first render (during script start) already reads it */
const ADS={scripts:[],items:[],feed:{},keep:{},slots:{vw:{html:''},md:{html:''}}};
let adn=0,adRot={};const adKept=k=>{try{const b=ADS.keep[k];return !!(b&&b.dataset.ld)}catch(e){return false}};
/* v1.9.51: dynamic banners from the admin. Device class by screen width; a banner made for this device wins over an "any device" one; several matches rotate. No match = the default banner (b / md) exactly as before. */
const adDev=()=>{const w=innerWidth;return w<768?'phone':w<1024?'tablet':'desktop'};
const adPick=pl=>{try{const d=adDev(),L=(ADS.items||[]).filter(i=>i.place.includes(pl)&&(i.dev===d||i.dev==='all'));if(!L.length)return null;const S=L.filter(i=>i.dev===d),P=S.length?S:L,n=adRot[pl]=(adRot[pl]||0)+1;return P[(n-1)%P.length]}catch(e){return null}};
/* Default banners: see DAD_SZ below. Every other place shows a banner only when the admin made one for it (each custom banner has its own id bn_<id>). */
const AD=(md,pl)=>{if(adfree())return '';const p=pl||(md?'home':'list'),it=adPick(p);if(!it)return p==='home'&&((ADS.slots.md||{}).html||'').trim()?dslot('md'):'';const k='bn_'+it.id,dw=it.w,dh=it.h;return `<div class="ad fx" data-k="${k}" data-fw="${dw}" data-fh="${dh}" style="--w:${dw}px;--h:${dh}px"${adKept(k)?' data-ld':''} id="adslot${++adn}"><div class="ah"><b>تبلیغ</b><span class="sp"></span><button class="ax" data-act="adx" aria-label="حذف تبلیغ">${ic('x')}</button></div><div class="ab"><span class="adph"></span></div></div>`};
/* v1.9.200: default banners. vw (banner 320x100) shows ONLY under the enlarged wallpaper (viewer). md (medium rectangle 300x250) shows ONLY in the home page wallpapers feed (AD(1)). Any other place shows a banner only when the admin made one for it. A default is skipped while its snippet is empty. */
const DAD_SZ={vw:['b',320,100],md:['md',300,250]};
const dslot=k=>{const[c,dw,dh]=DAD_SZ[k];return `<div class="ad ${c}" data-k="${k}" data-fw="${dw}" data-fh="${dh}" style="--w:${dw}px;--h:${dh}px"${adKept(k)?' data-ld':''} id="adslot${++adn}"><div class="ah"><b>تبلیغ</b><span class="sp"></span><button class="ax" data-act="adx" aria-label="حذف تبلیغ">${ic('x')}</button></div><div class="ab"><span class="adph"></span></div></div>`};
const DAD=()=>{if(adfree())return '';return dslot('vw')};
/* v1.9.57: extra banner places (cats / favs / search / me) show only when the admin made a banner for that place on this device */
const ADP=pl=>{try{const d=adDev();if(adfree()||!(ADS.items||[]).some(i=>i.place.includes(pl)&&(i.dev===d||i.dev==='all')))return '';return AD(0,pl)}catch(e){return ''}};
/* v1.9.69: feed ads - the first one after `first` cards, then every `every` cards (defaults 9 / 15, set in the admin); a grid can name its own place (dl / author) so that place's banners are used there */
const adCfg=()=>{let f={};try{f=ADS.feed||{}}catch(e){}return{a:Math.min(60,Math.max(4,+f.first||9)),e:Math.min(60,Math.max(6,+f.every||15))}};
const adAt=i=>{const{a,e}=adCfg(),n=i+1;return n===a||(n>a&&(n-a)%e===0)};
function cardH(w,i,rank,pl){return `<button class="card t-${w.type} ${rank?'rkd':''}" style="--i:${i%12}" data-open="${i}" aria-label="${esc(w.title)}"><div class="fc"${bcs(w)}>${face(w,1)}</div>${w.type==='dual'&&BP[w.type]?bps(BP[w.type]):''}${w.type!=='img'?`<span class="vb">${ic('play')}</span>`:''}${w.type==='dual'&&!rank?`<span class="ls" style="--d:${-(w.seed%8)}s"><i>صفحه‌ی قفل</i><i>صفحه‌ی اصلی</i></span>`:''}${rank&&i<3?`<span class="rk r${i+1}">${RTL?fa(i+1)+'#':'#'+(i+1)}</span>`:''}</button>`+(adAt(i)?AD(0,pl):'')}
function grid(list,rank,noEnd,pl){return '<div class="grid">'+list.map((w,i)=>cardH(w,i,rank,pl)).join('')+(!noEnd&&list.length>=6&&list.length<adCfg().a?AD(0,pl):'')+'</div>'}
const sh=(t,g)=>`<button class="sh" data-go="${g}"><h3>${t}</h3>${ic('arl')}</button>`;
const wide=c=>`<button class="wide" data-pick="${c[0]}"><img alt=""${IMGP.flat()} src="${esc(art(catCover(c[0])))}"${ftAttrs(art(catCover(c[0])))}><div><b>${c[1]}</b></div>${c[0]==='live'?bps(['image','video']):''}</button>`;
/* v1.9.44: one collection row (thumbnail, name, counts, creator) shared by every collections list */
const cgCards=l=>l.map((w,j)=>`<button class="card t-${w.type}" data-open="${j}" aria-label="${esc(w.title)}"><div class="fc"${bcs(w)}>${face(w)}</div>${w.type!=='img'?`<span class="vb">${ic(w.type==='video'?'play':BD[w.type])}</span>`:''}</button>`).join('');
/* v1.9.190: saved collections = curated ones plus saved automatic colour ones */
const savedCols=()=>S.cfav.filter(i=>COL[i]).map(i=>tall(i)).concat(S.cfavc.length?smartGroupsNow().filter(g=>S.cfavc.includes(g.key)).map(g=>ctall(g)):[]);
const cli=i=>{const l=colWalls(i),nv=l.filter(w=>w.type==='video').length;return `<button class="cli" style="${cc(i)}" data-col="${i}"><span class="ct"><img alt=""${IMGP.flat()} src="${esc(art(colCover(i,l)))}"></span><span class="cm"><b>${COL[i][0]} ${COLX[i][0]}</b><span class="cn"><span>${ic('image')}${fa(l.length-nv)}</span>${nv?`<span>${ic('video')}${fa(nv)}</span>`:''}</span><small>توسط ${COLX[i][1]}</small></span>${ic('arl')}</button>`};
/* v1.9.190: image icon + number and heart icon + number on a collection card (same badge the smart colour cards already had) */
const cstat=(n,f)=>`<small class="cnt" aria-label="${fa(n)} ${tl('والپیپر')}${f?`، ${fa(f)} ${tl('علاقه‌مندی')}`:''}"><span>${ic('image')}${fa(n)}</span>${f?`<span>${ic('favorites')}${fa(f)}</span>`:''}</small>`;
/* liked wallpapers inside a collection, shown under its title */
const likeStat=l=>{const n=l.filter(w=>S.favs.includes(w.id)).length;return n?`<span>${ic('favorites')}${fa(n)} پسند</span>`:''};
const tall=(i,st)=>{const l=colWalls(i);return `<button class="tall" style="${cc(i)}" data-col="${i}"><img alt=""${IMGP.flat()} src="${esc(art(colCover(i,l)))}"${ftAttrs(art(colCover(i,l)))}><div><b>${COL[i][0]}</b><em>${COLX[i][0]}</em>${st?cstat(l.length,l.filter(w=>S.favs.includes(w.id)).length):''}</div>${l.some(w=>w.type==='video')?bps(['image','video']):''}</button>`};
/* v1.9.187: the "popular collections" row on the home tab also carries the automatic colour collections. Before, only the curated ones (COL) were shown, so a catalog whose collections are all colour ones (or whose curated list is empty) showed no collections at all. */
const ctall=(g,st)=>{const c=CLR(),l=(c&&c.names(g.key,(COLOV.names||{})[g.key]))||{fa:g.key,en:g.key,emoji:''},nm=window.LANG==='en'?l.en:l.fa,cv=g.cover?art(g.cover):'',lb=c&&c.label&&(c.label(g.key)||c.label(String(g.key).split(/[-:]/)[0])),hx=colHex(g.key,lb&&lb.hex||'#888');return `<button class="tall" style="--c:${hx}" data-ccol="${esc(g.key)}">${cv?`<img alt=""${IMGP.flat()} src="${esc(cv)}"${ftAttrs(cv)}>`:''}<div><b>${esc(nm)}</b><em>${esc(l.emoji||'')}</em>${st?cstat(g.n,g.fav):''}</div></button>`};
const homeColRow=()=>{const it=colItems();if(!it.length)return '';return sh('مجموعه‌های محبوب','cpop')+`<div class="hrow">${it.map(x=>x.k==='c'?tall(x.i):ctall(x.g)).join('')}</div>`};
const chips=(a,k)=>`<div class="chips"><button class="chip ${a?'':'on'}" data-${k}="">همه</button>`+CATS.map(c=>`<button class="chip ${a===c[0]?'on':''}" data-${k}="${c[0]}">${c[1]}</button>`).join('')+'</div>';
const hdrC=(t,x='')=>hdr(t,x).replace('class="ph"','class="ph phc"');
const hdr=(t,x='')=>`<div class="ph"><button class="ib2" data-act="back" aria-label="بازگشت">${ic('back')}</button><h1>${t}</h1>${x}</div>`;
const nb=n=>`<span class="nb">${fa(n)}</span>`;
const lm=(i,l,g,s,x)=>`<button class="li lm ${x||''}" data-go="${g}">${ic(i)}<b>${l}</b>${s?`<small>${s}</small>`:''}</button>`,lmA=(i,l,a,s,x)=>`<button class="li lm ${x||''}" data-act="${a}">${ic(i)}<b>${l}</b>${s?`<small>${s}</small>`:''}</button>`;
const li=(i,l,g,s)=>`<button class="li" data-go="${g}">${ic(i)}<span><b>${l}</b>${s?`<small>${s}</small>`:''}</span></button>`;

const EMT={video:'هنوز والپیپر ویدیویی اضافه نشده','24h':'هنوز والپیپر ۲۴ ساعته اضافه نشده',dual:'هنوز والپیپر دوتایی اضافه نشده',battery:'هنوز والپیپر باتری اضافه نشده'};
function homeBody(){const q=ui.q.trim(),ty=ui.htab,T=w=>(ty==='all'||w.type===ty)&&(!ui.color||!colourOn()||colourOf(w)===ui.color);let h='';
if(q){ui.pl=null;cur=walls.filter(w=>T(w)&&(w.title.includes(q)||w.tags[0].includes(q)||w.author.includes(q)||tl(w.title).toLowerCase().includes(q.toLowerCase())||tl(w.tags[0]).toLowerCase().includes(q.toLowerCase())||tl(w.author).toLowerCase().includes(q.toLowerCase())));cur=byPref(cur);return cur.length?grid(cur):emp('search','نتیجه‌ای برای «'+esc(q)+'» پیدا نشد','چیز دیگری جستجو کنید یا نوع والپیپر را عوض کنید.',['پاک کردن جستجو','clearq'])}
if(ty==='all')h+=bdBan()+`<div class="hrow zr">${catsOrdered().map(wide).join('')}</div>`+homeColRow()+AD(1)+`<div class="sh"><h3>برای شما</h3></div>`;
else h+=typeHead(ty);
const fl=walls.filter(w=>T(w)&&(ty==='all'||!ui.cat||inCat(w,ui.cat)));cur=byPref(ty==='all'?byRandom(fl):byPop(fl,'week','feed|'+ty+'|'+(ui.cat||'')+'|'+(ui.color||'')));const k=ty+'|'+(ui.cat||'')+'|'+(ui.color||'');if(ui.pk!==k){ui.pk=k;ui.n=18}ui.pl=cur;cur=cur.slice(0,ui.n);
return h+(cur.length?grid(cur)+(ui.pl.length>cur.length?'<div id="more" class="mr"></div>':''):ty!=='all'&&!walls.some(w=>w.type===ty)?emp(TIC[ty]||'image',EMT[ty],'وقتی والپیپر تازه‌ای اضافه شود، اینجا نمایش داده می‌شود.'):emp('image','هنوز والپیپری در این دسته نیست','همه‌ی والپیپرها را ببینید یا بعداً دوباره سر بزنید.',['نمایش همه','clearcat']))}
function themeBlock(){const dk=matchMedia('(prefers-color-scheme: dark)').matches,on=S.theme==='system'?(dk?'dark':'light'):S.theme;const O=[['light','روشن','sun'],['dark','تیره','moon']];
return `<b>پوسته‌ی برنامه</b><div class="seg" style="display:flex;margin:8px 0">${O.map(o=>`<button style="flex:1;display:flex;align-items:center;justify-content:center;gap:6px" class="${on===o[0]?'on':''}" data-theme-set="${o[0]}">${ic(o[2])}${o[1]}</button>`).join('')}</div>${S.theme==='system'?'<p class="sub" style="margin-bottom:18px">تا وقتی انتخاب نکنید، پوسته مطابق تنظیمات دستگاه شماست.</p>':''}`}


const fsz=b=>b<1024?fa(b)+' بایت':b<1048576?fa(+(b/1024).toFixed(1))+' کیلوبایت':fa(+(b/1048576).toFixed(2))+' مگابایت';
const sumv=o=>Object.values(o).reduce((a,b)=>a+b,0);
const seenMap=()=>{const m=Object.assign({},S.seen);Object.keys(cache).forEach(k=>m[k]=cache[k].length);return m};
const cacheTotal=()=>sumv(seenMap())+sumv(S.dlz);
async function est(){if(!$('#sest')||!navigator.storage||!navigator.storage.estimate)return;try{const r=await navigator.storage.estimate();if(r.usage&&$('#sest'))$('#sest').textContent='کل فضای این برنامه در مرورگر: '+fsz(r.usage)}catch(x){}}
function clr(w){if(w==='seen'||w==='all'){Object.keys(cache).forEach(k=>delete cache[k]);S.seen={};S.recent=[]}if(w==='dl'||w==='all'){S.dl=[];S.dlz={}}save()}

/* 3D glossy "+" (Wallzz+ brand: violet to blue) */
let p3n=0;
function plus3d(){const k='p3'+(++p3n),pl='M33 10H67V33H90V67H67V90H33V67H10V33H33Z';
let ex='';for(let i=9;i>=1;i--)ex+=`<use href="#${k}p" x="${i*.95}" y="${i*1.15}" fill="url(#${k}s)" stroke="url(#${k}s)"/>`;
return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><path id="${k}p" d="${pl}" stroke-width="9" stroke-linejoin="round"/>
<linearGradient id="${k}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a2fd0"/><stop offset="1" stop-color="#1f2a9a"/></linearGradient>
<linearGradient id="${k}f" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#d7c9ff"/><stop offset=".35" stop-color="#9a7bff"/><stop offset=".7" stop-color="#5b6cff"/><stop offset="1" stop-color="#3fa0ff"/></linearGradient>
<linearGradient id="${k}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
${ex}<use href="#${k}p" fill="url(#${k}f)" stroke="url(#${k}f)"/>
<path d="M37 16H63" stroke="url(#${k}h)" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9"/>
<path d="M16 38V45M74 38H84" stroke="#fff" stroke-opacity=".45" stroke-width="3.5" stroke-linecap="round" fill="none"/>
<path d="M12 36 33 14" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`}
const p3=c=>`<span class="p3 ${c}" aria-hidden="true">${plus3d()}</span>`;
const WLOGO='<svg class="wlg" viewBox="188 276 136 104" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="13" d="M208 334A48 48 0 0 1 304 334"/><path stroke-width="13" d="M202 334H310"/><path stroke-width="10" d="M228 368H284"/></g></svg>';
const AVLOGO='<svg class="avl" viewBox="188 276 136 104" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="13" d="M208 334A48 48 0 0 1 304 334"/><path stroke-width="13" d="M202 334H310"/><path stroke-width="10" d="M228 368H284"/></g></svg>';
const promoBan=()=>`<div class="wp" data-go="premium">${p3('a1')}${p3('a2')}${p3('a3')}${p3('a4')}${p3('a5')}<div class="wc"><div class="wm">${WLOGO}<b>والز<i>+</i></b></div><p>بدون تبلیغ، مجموعه‌ی نامحدود و دانلود با کیفیت اصلی</p><button class="wb" data-go="premium">دیدن پیشنهاد</button></div></div>`;

/* search: history, suggestions, results */
const SQ=()=>(S.sh=S.sh||[]);
function addSq(q){q=q.trim();if(!q)return;S.sh=[q,...SQ().filter(x=>x!==q)].slice(0,12);save()}
const norm=t=>String(t).replace(/[ي]/g,'ی').replace(/[ك]/g,'ک').toLowerCase();
/* v1.5.4: Content preferences really shape what is shown.
   score 2 = wallpaper is in a chosen category; 1 = matches one of the user's own typed categories (title / tag / author / category name). */
const hasPrefs=()=>!!((S.prefs&&S.prefs.length)||(S.pcustom&&S.pcustom.length));
const prefScore=w=>{if(!w)return 0;if(S.prefs&&wcats(w).some(s=>S.prefs.includes(s)))return 2;const k=S.pcustom||[];if(k.length&&k.some(x=>wMatch(w,x)))return 1;return 0};
/* stable: preferred first (keeps the incoming order inside each group) */
/* v1.9.278: the "for you" feed is shuffled, not ranked by popularity; the order stays the same until the app is opened again */
const FSEED=String(Math.random()),fHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return(h^h>>>13)>>>0},byRandom=l=>l.map(w=>[w,fHash(FSEED+w.id)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
const byPref=l=>hasPrefs()?l.map((w,i)=>[w,i,prefScore(w)]).sort((a,b)=>b[2]-a[2]||a[1]-b[1]).map(x=>x[0]):l;
const colScore=i=>{const c=COL[i];return c[1].reduce((t,x)=>t+((S.prefs||[]).includes(x)?1:0),0)};
/* v1.9.272: a collection published without an English name is named after its (or its wallpapers') main categories, so English never shows Persian */
function colFallbackEn(x,c){const fa=/[\u0600-\u06FF]/;if(!fa.test(window.trTxt(x.title)))return '';let sl=x.categories||[];if(!sl.length){const ids=new Set(x.wallIds||[]),n={};(c.wallpapers||[]).forEach(w=>{if(ids.has(String(w.id||w.slug))&&w.category)n[w.category]=(n[w.category]||0)+1});sl=Object.keys(n).sort((p,q)=>n[q]-n[p])}
return sl.map(s=>{const k=(c.categories||[]).find(y=>y.slug===s),t=k?(k.nameEn||window.trTxt(k.name)):'';return t&&!fa.test(t)?t:''}).filter(Boolean).slice(0,2).join(' & ')||'Collection'}
/* v1.9.272: a saved colour collection stores the name it was created with; show its English name in English */
function regColourCols(){if(window.LANG!=='en'||!window.catNameEn)return;const C=CLR();if(!C)return;S.cols.forEach(x=>{if(!x.colour)return;const o=(COLOV.names||{})[x.colour],l=C.label(x.colour);if(!l)return;const base=(o&&o.n)||l.fa,en=C.names(x.colour,o).en;if(en&&x.name.indexOf(base)===0){const rest=x.name.slice(base.length);if(/^( [0-9۰-۹]+)?$/.test(rest))window.catNameEn(x.name,en+rest.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))}})}
const colOrder=()=>COL.map((c,i)=>i).sort((a,b)=>colScore(b)-colScore(a)||a-b);
const wMatch=(w,q)=>{const n=norm(q);return norm(w.title).includes(n)||norm(w.tags[0]).includes(n)||norm(w.author).includes(n)||wcats(w).some(s=>norm(cname(s)).includes(n))||norm(tl(w.title)).includes(n)||norm(tl(w.author)).includes(n)||wcats(w).some(s=>norm(tl(cname(s))).includes(n))};
const TIC={img:'image',video:'video','24h':'clock',dual:'dual',battery:'battery'};
const srchBar=(v,res)=>`<div class="srb ${v?'has':''}"><button class="ib2" data-act="sback" aria-label="بازگشت">${ic('back')}</button><div class="sf"><input id="sq" type="search" enterkeyhint="search" autocomplete="off" placeholder="جستجو در والز" value="${esc(v)}"><button class="ib2 sx" data-act="sclr" aria-label="پاک کردن">${ic('x')}</button></div><button class="ib2 go" data-act="sgo" aria-label="جستجو">${ic('search')}</button></div>`;
function histList(f){const h=SQ().filter(x=>!f||norm(x).includes(norm(f)));
const sug=f?CATS.filter(c=>norm(c[1]).includes(norm(f))&&!h.includes(c[1])).slice(0,5).map(c=>c[1]):[];
if(!h.length&&!sug.length)return `<div class="emp">${ic('search')}<b>${f?'پیشنهادی پیدا نشد':'سابقه‌ای وجود ندارد'}</b><p>${f?'برای دیدن نتیجه، دکمه‌ی جستجو را بزنید.':'چیزی را که دنبالش هستید جستجو کنید؛ جستجوهای اخیرتان اینجا می‌مانند.'}</p></div>`;
return (h.length&&!f?`<div class="hh"><span>جستجوهای اخیر</span><button data-act="shclr">پاک کردن همه</button></div>`:'')+h.map(x=>`<div class="hi"><button class="rw" data-sq="${esc(x)}">${ic('clock')}<span>${esc(x)}</span></button><button class="ib2 hfl" data-sfill="${esc(x)}" aria-label="افزودن به کادر جستجو">${ic('fillq')}</button></div>`).join('')+sug.map(x=>`<div class="hi"><button class="rw" data-sq="${esc(x)}">${ic('search')}<span>${esc(x)}</span></button><button class="ib2 hfl" data-sfill="${esc(x)}" aria-label="افزودن به کادر جستجو">${ic('fillq')}</button></div>`).join('')}
const CNT=(n)=>n>=1000?fa(+(n/1000).toFixed(1))+' هزار':fa(n);

const goBack=()=>{ui.sub=ui.hist.pop()||null;render(1);scrollTo(0,0)};
/* v1.9.9: after login -> first time only (and only if no preferences are saved yet) open Content preferences before Home; otherwise land on Me as before */
function signOutNow(){if(S.user&&S.user.sbid)SYNC.logout();S.user=null;S.premium=false;S.sub=null;save();ui.sh=null;sheet();render();toast('از حساب خارج شدید')}
function afterLogin(msg){let bp=false;try{const t=+sessionStorage.getItem('walls:buy')||0;sessionStorage.removeItem('walls:buy');bp=!!t&&Date.now()-t<6e5}catch(e){}ui.sub=null;ui.hist=[];ui.tab='me';if(bp){ui.mos=null;ui.plan=2;ui.sub='premium'}else if(!S.pAsked&&!hasPrefs()){S.pAsked=true;save();ui.tab='home';ui.pd=[...S.prefs];ui.pc=[...(S.pcustom||[])];ui.sub='prefs'}render(1);scrollTo(0,0);toast(msg)}
/* TODO(backend): add/remove the account email in the newsletter list, e.g. POST /api/newsletter {email, subscribed} */
function newsSync(email,on){if(S.user){S.user.newsAt=Date.now();save()}}
const row=(act,at,t,sub,on)=>`<button class="li" data-act="${act}" ${at}><span style="flex:1"><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span><span class="sw ${on?'on':''}"><i></i></span></button>`;
/* edit profile: how the person is signed in and the state of Wallzz+ (read-only) */
const acctRow=u=>{const e=S.sub&&S.sub.end,p=!subOk()?'رایگان':!prem()?'والز+ تمام شده':e?'والز+ تا '+dstr(e):'والز+ همیشگی',w={bazaar:'حساب بازار',google:'حساب گوگل',phone:'شماره‌ی همراه'}[u.method]||'',
r=(t,i,v)=>`<div class="li lm"><b>${t}</b><span class="acv">${ic(i)}<span>${v}</span></span></div>`;
return r('روش ورود',u.method==='bazaar'?'bazaar':'user',w)+r('نوع حساب','crown',p)};
/* birth date in Persian: day, month and year of the Solar Hijri calendar; the saved value stays YYYY-MM-DD. The calendar is the browser's own, so it always agrees with the written date */
const JF=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'}),JMN=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const g2j=t=>{const o={};JF.formatToParts(t).forEach(p=>o[p.type]=parseInt(p.value,10));return {y:o.year,m:o.month,d:o.day}};
const jNew=y=>{for(let d=19;d<23;d++){const t=Date.UTC(y+621,2,d),j=g2j(t);if(j.m===1&&j.d===1)return t}return Date.UTC(y+621,2,21)}; /* 1 Farvardin */
const jDays=(y,m)=>m<7?31:m<12?30:y&&jNew(y+1)-jNew(y)>365*864e5?30:29;
const j2g=(y,m,d)=>new Date(jNew(y)+((m<8?(m-1)*31:186+(m-7)*30)+d-1)*864e5).toISOString().slice(0,10);
const bdSel=f=>{if(!ui.bd||ui.bd.f!==f)ui.bd=Object.assign({f},f.birth?g2j(Date.parse(f.birth)):{y:0,m:0,d:0});return ui.bd};
const bdOpt=(n,v,h,t)=>`<option value="">${h}</option>`+n.map(x=>`<option value="${x}"${x===v?' selected':''}>${t(x)}</option>`).join(''),seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i),pd=n=>pfa(String(n));
const bdHtml=f=>{if(LANG==='en')return `<input id="pb" class="inp" type="date" aria-label="تاریخ تولد" min="1900-01-01" max="${new Date().toISOString().slice(0,10)}" value="${esc(f.birth)}">`;
const b=bdSel(f);return `<div class="jd"><select id="jd" class="inp" aria-label="روز تولد">${bdOpt(seq(1,jDays(b.y,b.m||1)),b.d,'روز',pd)}</select><select id="jm" class="inp" aria-label="ماه تولد">${bdOpt(seq(1,12),b.m,'ماه',m=>JMN[m-1])}</select><select id="jy" class="inp" aria-label="سال تولد">${bdOpt(seq(1279,g2j(Date.now()).y).reverse(),b.y,'سال',pd)}</select></div>`};
/* one of the three lists changed */
function bdPick(){const f=ui.pf,b=bdSel(f),v=i=>+$('#'+i).value||0;b.y=v('jy');b.m=v('jm');b.d=v('jd');
const n=jDays(b.y,b.m||1),D=$('#jd');if(b.d>n)b.d=n;if(D.options.length!==n+1)D.innerHTML=bdOpt(seq(1,n),b.d,'روز',pd);
f.birth=b.y&&b.m&&b.d?j2g(b.y,b.m,b.d):''}
const bdPart=()=>{const b=ui.bd;return !!b&&b.f===ui.pf&&!!(b.y||b.m||b.d)&&!(b.y&&b.m&&b.d)};
/* «ذخیره» is active only when something differs from the saved profile */
/* Bazaar gives no name, only an id, so a new account starts with a default name. It is stored in Persian and shown in the app's language */
const NM0='کاربر والز',NM1='Wallzz user',nmShow=n=>n===NM0||n===NM1?(LANG==='en'?NM1:NM0):n||'',nmSave=n=>n===NM1?NM0:n;
const pfOf=u=>({name:nmShow(u.name),birth:u.birth||'',news:u.news!==false,email:u.email||'',phone:u.phone||'',av:u.avatar||'',o:{name:nmShow(u.name),birth:u.birth||'',email:u.email||'',av:u.avatar||''}});
const pfDirty=()=>!!(ui.pf&&S.user)&&JSON.stringify(ui.pf)!==JSON.stringify(pfOf(S.user));
const pfLive=()=>{if(!ui.pf)return;const b=$('[data-act="pfok"]');if(b)b.disabled=!pfDirty()};
const avInner=s=>s?`<img class="avi" alt="" src="${esc(s)}">`:AVLOGO;
let AVN='';const navMe=()=>{const b=document.querySelector('#nav [data-tab="me"]');if(!b)return;b.classList.toggle('vip',!!prem());const u=S.user,k=u?(u.avatar?'c'+u.avatar.length+u.avatar.slice(-20):'d'):'o';if(b.dataset.av===k)return;b.dataset.av=k;const f=b.firstElementChild;if(!f)return;if(!AVN)AVN=AVLOGO.split('avg').join('avn');f.outerHTML=u?`<span class="nav-av">${u.avatar?`<img alt="" src="${esc(u.avatar)}">`:AVN}</span>`:ic('user')};
const avProc=file=>new Promise((res,rej)=>{if(!file||(!/^image\//.test(file.type)&&!/\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name||'')))return rej('type');if(file.size>25*1048576)return rej('big');
const done=(src,w,h,fin)=>{try{const s=320,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d'),m=Math.min(w,h);x.fillStyle='#fff';x.fillRect(0,0,s,s);x.imageSmoothingQuality='high';x.drawImage(src,(w-m)/2,(h-m)/2,m,m,0,0,s,s);fin&&fin();res(c.toDataURL('image/jpeg',.86))}catch(e){fin&&fin();rej('fail')}};
const viaImg=()=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>done(i,i.naturalWidth,i.naturalHeight,()=>URL.revokeObjectURL(u));i.onerror=()=>{URL.revokeObjectURL(u);rej('fail')};i.src=u};
if(window.createImageBitmap)createImageBitmap(file,{imageOrientation:'from-image'}).then(b=>done(b,b.width,b.height,()=>b.close&&b.close())).catch(viaImg);else viaImg()});
/* v1.9.103 - code splitting (step 8.10). The Me pages, the FAQ and the auto-change sheet are in chunks/me.js and load on first use.
   The URL carries the release number, so the browser cache and the service worker always get the chunk that matches this app.
   Nothing else in the app reads those functions directly: callers go through WZME (the module namespace). */
let WZME=null,WZMEP=null;
function lzMe(){if(WZME)return Promise.resolve(WZME);return WZMEP||(WZMEP=import('./chunks/me.js?v='+APP_VER).then(m=>(WZME=m,m)).catch(e=>{WZMEP=null;throw e}))}
/* render() asks this first: while the Me chunk is loading it shows the skeleton, then renders again. Returns true when it deferred the page. */
function meGate(){const pg=((ui.sub||'').split(':')[0])||ui.tab;if(WZME||!/^(me|faq|auto)$/.test(pg))return false;const V=$('#view');if(V&&!V.querySelector('.sk'))V.innerHTML=SK();lzMe().then(()=>render(1),()=>{const W=$('#view');if(W)W.innerHTML=emp('wifi','این بخش بارگذاری نشد','اینترنت را بررسی کنید و دوباره تلاش کنید.',['تلاش دوباره','retry'],1)});return true}
let DEVX='',OSV='';
try{const ud=navigator.userAgentData;if(ud&&ud.getHighEntropyValues)ud.getHighEntropyValues(['model','platformVersion']).then(v=>{if(v.model)DEVX=v.model;if(v.platformVersion&&/android/i.test(navigator.userAgent)){const mj=String(v.platformVersion).split('.')[0];if(+mj)OSV=mj}if(WZME)document.querySelectorAll('.dv').forEach(e=>e.textContent=WZME.devName())}).catch(()=>{})}catch(e){}
const PG={
home:()=>`<div class="bar-top"><button class="sr sfld" data-act="opensearch" aria-label="جستجو در والز">${ic('search')}<span>جستجو در والز</span></button>${NT.bell()}${prem()?'':`<button class="pill" data-go="premium">${ic('crown')}والز+</button>`}</div><div class="tabs">${HT.map(t=>`<button class="tab ${ui.htab===t[0]?'on':''}" data-htab="${t[0]}" style="--gl:${t[3]}"><span class="ti">${ILL[t[0]]}</span>${t[1]}</button>`).join('')}<i class="tind"></i></div><div id="hb" class="zg">${homeBody()}</div>`,
popular:()=>{cur=byPop(walls,ui.range,'pop|'+ui.range).slice(0,30);
return `<div class="ph pr"><h1>محبوب‌ترین‌ها</h1><div class="seg">${RANGES.map(r=>`<button class="${ui.range===r[0]?'on':''}" data-range="${r[0]}">${r[1]}</button>`).join('')}</div></div><p class="sub">${SUB[ui.range]}</p>${cur.length?grid(cur,1):emp('popular','هنوز والپیپر محبوبی نیست','وقتی کاربران والپیپرها را بپسندند، اینجا نمایش داده می‌شوند.')}`},
categories:()=>`<div class="ph"><h1>دسته‌بندی‌ها</h1></div><div class="cats">${catsOrdered().map(wide).join('')}</div>${ADP('cats')}`,
me:()=>{const u=S.user;cur=S.recent.map(byId).filter(Boolean);
/* signed out looks the same as signed in: Wallzz logo, «مهمان» and the sign-in button */
return `<div class="prof"><div class="av ${u&&prem()?'vip':''}">${avInner(u&&u.avatar)}</div><div class="pi"><h1>${u?esc(nmShow(u.name)):'مهمان'}</h1>${u?'<button class="btn o sm" data-go="profile">ویرایش مشخصات</button>':'<button class="btn o sm" data-go="login">ورود به حساب</button>'}</div><span class="mebell">${NT.meBell()}</span></div>`
+(S.user?(subOk()?subCard():promoBan()):'')
+(cur.length?`<div class="sh"><h3>فعالیت اخیر</h3></div><div class="hrow">${cur.map((w,i)=>`<button class="rc${w.type==='video'?' imok':''}" data-open="${i}" aria-label="${esc(w.title)}">${w.type==='video'?`<div class="fc t-video" data-wid="${w.id}">${face(w)}</div>`:`<img alt=""${IMGP.flat()} src="${esc(art(w))}">`}${w.type!=='img'?`<span class="vb">${ic('play')}</span>`:''}</button>`).join('')}</div>`:`<div class="sh"><h3>فعالیت اخیر</h3></div><div class="mini">${ic('image')}<span>هنوز والپیپری ندیده‌اید</span></div>`)
+ADP('me')+WZME.settingsBody()},
notifs:()=>NT.page(),
cat:a=>{cur=walls.filter(w=>inCat(w,a));return hdr(cname(a))+grid(cur)},
/* v1.9.190: the colour collection page has the same layout as a normal collection page (header with save heart and menu, cover, title, counts, card grid); the "make a collection from this colour" button is gone */
color:a=>{const c=CLR(),l=c&&c.names(a,(COLOV.names||{})[a]),nm=l?(window.LANG==='en'?l.en:tl(l.fa)):a,em=(l&&l.emoji)||'',lb=c&&c.label&&(c.label(a)||c.label(String(a).split(/[-:]/)[0])),hx=colHex(a,(lb&&lb.hex)||'#888');cur=colSorted(a,byPop(walls.filter(w=>inKey(w,a)),'week','color|'+a));const nv=cur.filter(w=>w.type==='video').length,sv=S.cfavc.includes(a);
return `<div class="cph"><button class="ib2" data-act="back" aria-label="بازگشت">${ic('back')}</button><span class="cb cmt" aria-hidden="true" style="--c:${hx}"><span class="cmc">${colCoverBy(a,cur)?`<img alt=""${IMGP.flat()} src="${esc(art(colCoverBy(a,cur)))}">`:''}</span><b>${esc(nm)}</b></span><button class="ib2 ${sv?'on':''}" data-act="cfav" data-ck="${esc(a)}" aria-label="ذخیره‌ی مجموعه">${ic('favorites')}</button><button class="ib2" data-act="cmenu" data-ck="${esc(a)}" aria-label="بیشتر">${ic('morev')}</button></div>
<div class="chd tint" style="--c:${hx}"><span class="cov">${colCoverBy(a,cur)?`<img alt=""${IMGP.flat()} src="${esc(art(colCoverBy(a,cur)))}">`:''}</span><h1>${em?`<span class="em">${esc(em)}</span> `:''}${esc(nm)}</h1><div class="cst"><span>${ic('image')}${fa(cur.length-nv)} تصویر</span>${nv?`<span>${ic('video')}${fa(nv)} ویدیو</span>`:''}${likeStat(cur)}</div></div>`+(cur.length?`<div class="cg">${cgCards(cur)}</div>${ADP('col')}`:emp('image',tl('هنوز والپیپری با این رنگ نیست'),tl('با افزوده شدن والپیپرهای تازه، این فهرست پر می‌شود.')))},
col:a=>{const i=+a,c=COL[i],X=COLX[i],k=AU.indexOf(X[1]);cur=colWalls(i);const nv=cur.filter(w=>w.type==='video').length,sv=S.cfav.includes(i);
return `<div class="cph"><button class="ib2" data-act="back" aria-label="بازگشت">${ic('back')}</button><span class="cb cmt" aria-hidden="true" style="${cc(i)}"><span class="cmc"><img alt=""${IMGP.flat()} src="${esc(art(colCover(i,cur)))}"></span><b>${c[0]}</b></span><button class="ib2 ${sv?'on':''}" data-act="cfav" data-c="${i}" aria-label="ذخیره‌ی مجموعه">${ic('favorites')}</button><button class="ib2" data-act="cmenu" data-c="${i}" aria-label="بیشتر">${ic('morev')}</button></div>
<div class="chd tint" style="${cc(i)}"><span class="cov"><img alt=""${IMGP.flat()} src="${esc(art(colCover(i,cur)))}"></span><h1>${X[0]?`<span class="em">${X[0]}</span> `:''}${c[0]}</h1><div class="cst"><span>${ic('image')}${fa(cur.length-nv)} تصویر</span>${nv?`<span>${ic('video')}${fa(nv)} ویدیو</span>`:''}${likeStat(cur)}</div></div>
<div class="cg">${cgCards(cur)}</div>${ADP('col')}`},
author:a=>{const k=+a||0,nm=AU[k]||AU[0],l=walls.filter(w=>w.author===nm),cs=COL.map((c,i)=>i).filter(i=>COLX[i][1]===nm&&colWalls(i).length),td=l.reduce((t,w)=>t+dls(w),0);cur=l;
return `<div class="cph"><button class="ib2" data-act="back" aria-label="بازگشت">${ic('back')}</button><span class="sp"></span></div><div class="chd"><span class="av3 pav">${AVLOGO}</span><h1>${nm}${verK(k)?` <span class="vf">${ic('check')}</span>`:''}</h1><div class="cst"><span>${ic('image')}${fa(l.length)} والپیپر</span><span>${ic('download')}${fmt(td)} دانلود</span></div></div>`+(cs.length?`<div class="sh"><h3>مجموعه‌ها</h3></div><div class="cl">${cs.map(cli).join('')}</div>`:'')+`<div class="sh"><h3>والپیپرها</h3></div>`+(l.length?grid(l,0,0,'author'):emp('image','هنوز والپیپری نیست','وقتی والپیپر تازه‌ای اضافه شود، اینجا نمایش داده می‌شود.'))},
/* v1.9.190: the cards are the home-page ones (same size and shape, now with image + heart counts) in a 3-column grid; curated and automatic colour collections together, an ad after every 6 cards */
cpop:()=>{const it=colItems().map(x=>x.k==='c'?tall(x.i):ctall(x.g));let h='';for(let a=0;a<it.length;a+=6){h+=`<div class="tg3">${it.slice(a,a+6).join('')}</div>`;if(a+6<it.length||it.length>=3)h+=AD()}return hdr('مجموعه‌های محبوب')+h},
favs:()=>{const col=S.cols.find(c=>c.id===ui.fcol);if(!col)ui.fcol=null;cur=(col?colIds(col):S.favs).slice().reverse().map(byId).filter(Boolean);
/* v1.9.124: the pencil only exists for a collection; on the "All" tab there is none */const EB=col?`<button class="ib2 eb" data-act="editcol" aria-label="ویرایش مجموعه">${ic('edit')}</button>`:'';
return (ui.sub==='favs'?hdr('علاقه‌مندی‌ها',EB):`<div class="ph"><h1>علاقه‌مندی‌ها</h1>${EB}</div>`)+`<div class="fbar"><div class="chips" style="padding-top:0"><button class="chip ${col?'':'on'}" data-fcol="">همه <span class="nb">${fa(S.favs.length)}</span></button>${S.cols.map(c=>`<button class="chip ${col&&col.id===c.id?'on':''}" data-fcol="${c.id}">${esc(c.name)} <span class="nb">${fa(colIds(c).length)}</span></button>`).join('')}<button class="chip ncb nci" data-act="newcol" aria-label="مجموعه‌ی جدید">${ic('plus')}</button></div></div>`
+(!col&&savedCols().length?`<div class="sh"><h3>مجموعه‌های ذخیره‌شده</h3></div><div class="hrow">${savedCols().join('')}</div>`:'')+(cur.length?AD(0,'favs'):'')+(!col&&savedCols().length&&cur.length?'<div class="sh"><h3>والپیپرها</h3></div>':'')+(col?`<p class="sub">مجموعه‌ی «${esc(col.name)}»</p>`:'')
+(cur.length?grid(cur,0,1):col?emp('folder','این مجموعه هنوز خالی است','از منوی «بیشتر» در صفحه‌ی هر والپیپر، آن را به این مجموعه اضافه کنید.',['مرور والپیپرها','gohome']):(savedCols().length?'':emp('favorites','هنوز چیزی نپسندیده‌اید','روی قلبِ هر والپیپر بزنید تا اینجا ذخیره شود.',['مرور والپیپرها','gohome'])))},
cols:()=>hdrC('مجموعه‌ها',`<button class="ib2" data-act="newcol" aria-label="مجموعه‌ی جدید">${ic('plus')}</button>`)+`<div class="cats"><button class="wide" data-fc=""><div style="background:var(--ph);color:var(--tx);justify-content:center;align-items:center;flex-direction:column;gap:6px">${ic('favorites')}<b>همه‌ی علاقه‌مندی‌ها</b><small>${fa(S.favs.length)} مورد</small></div></button>${S.cols.map(c=>{const f=byId(colIds(c)[0]);return `<button class="wide" data-fc="${c.id}">${f?`<img alt=""${IMGP.flat()} src="${esc(art(f))}">`:''}<div style="${f?'':'background:var(--ph);color:var(--tx)'};flex-direction:column;justify-content:flex-end;align-items:flex-start"><b>${esc(c.name)}</b><small>${fa(colIds(c).length)} مورد</small></div></button>`}).join('')}</div>${colourSection()}${S.cols.length?'':emp('layers','هنوز مجموعه‌ای نساخته‌اید','والپیپرهای موردعلاقه‌تان را در مجموعه‌های دلخواه دسته‌بندی کنید.',['ساخت مجموعه','newcol'])}`,
dl:()=>{cur=S.dl.map(byId).filter(Boolean);return hdr('دانلودها',cur.length?`<button class="ib2" style="margin-inline-start:auto" data-act="clrask" data-w="dl" aria-label="پاک‌کردن دانلودها">${ic('trash')}</button>`:'')+(cur.length?grid(cur,0,0,'dl'):emp('download','هنوز چیزی دانلود نکرده‌اید','والپیپرهایی که دانلود کنید اینجا می‌مانند.',['مرور والپیپرها','gohome']))},
prefs:()=>{const d=ui.pd||(ui.pd=[...S.prefs]),pc=ui.pc||(ui.pc=[...(S.pcustom||[])]),n=d.length+pc.length;
return hdr('دسته‌های انتخابی')+`<div class="cp cpf"><div class="ct"><p class="cpn">به شما بیشتر نشان داده می‌شوند.</p><div class="pw">${CATS.map(c=>{const w=catCover(c[0]),on=d.includes(c[0]);return `<button class="pp ${w?'pi ':''}${on?'on':''}" aria-pressed="${on}" data-pref="${c[0]}">${w?`<img alt=""${IMGP.flat()} src="${esc(art(w))}">`:''}<span>${c[1]}</span>${w?`<i class="ck">${ic('check')}</i>`:''}</button>`}).join('')+pc.map((t,i)=>`<button class="pp on cu" aria-label="${esc(t)}" data-act="pcdel" data-k="${i}"><span>${esc(t)}</span><i>${ic('x')}</i></button>`).join('')}</div><div class="pa2"><input id="pcin" class="inp" maxlength="24" autocomplete="off" placeholder="دسته‌ی دلخواه را بنویسید"><button class="btn" data-act="pcadd">افزودن</button></div></div></div><div class="acts"><button class="btn o" data-act="prefno">انصراف</button><button class="btn" data-act="prefok">ذخیره</button></div>`},

search:()=>`<div class="pgw" style="padding-top:0">${srchBar(ui.sv||'')}<div id="sl">${histList(ui.sv||'')}</div></div>`,
sres:()=>{const q=ui.rq||'',m=walls.filter(w=>wMatch(w,q)),ty=ui.rt||'all',L=byPop(m.filter(w=>ty==='all'||w.type===ty),'week','search|'+q+'|'+ty);cur=L;
const cnt=t=>t==='all'?m.length:m.filter(w=>w.type===t).length,CAP=HT.map(h=>[h[0],h[1],h[2]]);
return `<div class="pgw" style="padding-top:0"><div class="srb has"><button class="ib2" data-act="sback" aria-label="بازگشت">${ic('back')}</button><button class="sf" data-act="sedit" style="text-align:start;height:44px;font-size:17px"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(q)}</span></button><button class="ib2 go" data-act="sedit" aria-label="جستجوی تازه">${ic('search')}</button></div>
<div class="rt">${m.length?'نتایج جستجو':'نتیجه‌ای پیدا نشد'}</div>
<div class="rtabs">${CAP.map(c=>`<button class="rtab ${ty===c[0]?'on':''} ${cnt(c[0])?'':'z'}" data-rt="${c[0]}">${ic(c[2])}<b>${CNT(cnt(c[0]))}</b>${c[1]}</button>`).join('')}</div>
${m.length&&L.length?ADP('search'):''}${m.length?`${L.length?`<div class="zg">${grid(L)}</div>`:emp('image','موردی در این نوع نیست','نوع دیگری را انتخاب کنید.')}`:emp('search','نتیجه‌ای برای «'+esc(q)+'» پیدا نشد','عبارت دیگری را امتحان کنید یا دسته‌ها را مرور کنید.',['مرور دسته‌ها','scats'])}</div>`},
cache:()=>{const sm=seenMap(),sv=sumv(sm),sn=Object.keys(sm).length,dz=sumv(S.dlz),dn=S.dl.length,t=sv+dz,pv=t?sv/t*100:0;setTimeout(est,30);
return hdr('فضای ذخیره‌شده')+`<p class="sub">حجم تصاویری که دیده یا دانلود کرده‌اید را ببینید و هرکدام را جدا پاک کنید. علاقه‌مندی‌ها و مجموعه‌هایتان پاک نمی‌شوند.</p><div class="stc"><b class="big">${fsz(t)}</b><small>مجموع فضای اشغال‌شده</small><div class="sbar"><i style="width:${pv}%;background:var(--ac)"></i><i style="width:${t?100-pv:0}%;background:#8b7bff"></i></div></div>
<div class="srow"><span class="dotc" style="background:var(--ac)"></span><span style="flex:1"><b>تصاویر دیده‌شده</b><small>${fa(sn)} تصویر · ${fsz(sv)}</small></span><button class="chip" data-act="clrask" data-w="seen" ${sn?'':'disabled'}>${ic('trash')}پاک‌کردن</button></div>
<div class="srow"><span class="dotc" style="background:#8b7bff"></span><span style="flex:1"><b>تصاویر دانلودشده</b><small>${fa(dn)} تصویر · ${fsz(dz)}</small></span><button class="chip" data-act="clrask" data-w="dl" ${dn?'':'disabled'}>${ic('trash')}پاک‌کردن</button></div>
<button class="btn" data-act="clrask" data-w="all" style="width:100%;margin-top:18px" ${sn||dn?'':'disabled'}>${ic('trash')}پاک‌کردن همه</button><button class="btn o dg" data-act="rstask" style="width:100%;margin-top:10px">${ic('refresh')}ریست کلی کش برنامه</button><p class="sub" style="margin-top:8px">اگر بروزرسانی نصب نمی‌شود یا برنامه تصاویر و محتوای قدیمی نشان می‌دهد، کش را کامل پاک کنید.</p><p id="sest" class="sub" style="margin-top:14px"></p>`},
auto:()=>hdr('پیشنهاد تغییر پس‌زمینه',WZME.autoTog())+WZME.autoForm(),
faq:()=>hdr('سوالات متداول')+WZME.FQ.map(([h,it])=>`<div class="sh" style="margin-top:18px"><h3>${h}</h3></div>`+it.map(q=>`<details class="acc"><summary>${q[0]}</summary><div>${q[1]}</div></details>`).join('')).join(''),
profile:()=>{const u=S.user;if(!u)return hdr('ویرایش مشخصات')+emp('user','وارد نشده‌اید','برای ویرایش مشخصات ابتدا وارد شوید.',['ورود','golog']);
const f=ui.pf||(ui.pf=pfOf(u));
return hdr('ویرایش مشخصات')+`<div class="prof avp"><div class="avw"><div class="av ${prem()?'vip':''}">${avInner(f.av)}</div><input id="pav" class="vh" type="file" accept="image/*"></div><div class="avb"><label class="btn o sm" for="pav">${ic('image')}${f.av?'تغییر عکس':'انتخاب عکس از گالری'}</label>${f.av?`<button class="btn o sm dg" data-act="avrm">${ic('trash')}حذف عکس</button>`:''}</div></div>
${acctRow(u)}
<label class="fl"><span>نام</span><input id="pn" class="inp" maxlength="24" value="${esc(f.name)}" placeholder="نام شما"></label>
${u.method==='phone'?`<label class="fl"><span>شماره‌ی همراه</span><input id="pt" class="inp" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="done" dir="ltr" value="${esc(f.phone)}" placeholder="09123456789" style="text-align:start" ${u.sbid?'readonly':''}><small>${u.sbid?'با این شماره وارد شده‌اید':'شماره‌ی تازه را با ۰۹ شروع کنید'}</small></label>`:(u.method==='google'?`<label class="fl"><span>ایمیل</span><input id="pe" class="inp" type="email" dir="ltr" value="${esc(u.email||'')}" readonly aria-readonly="true" tabindex="-1" style="text-align:start"><small>ایمیل از حساب گوگل شما گرفته شده و قابل ویرایش نیست</small></label>`:`<label class="fl"><span class="flh">ایمیل<i id="peo"${f.email?' hidden':''}>اختیاری</i></span><input id="pe" class="inp" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" dir="ltr" maxlength="254" value="${esc(f.email)}" placeholder="you@example.com" style="text-align:start"></label>`)}
<div class="fl"><span>تاریخ تولد</span>${bdHtml(f)}</div><div id="gc">${giftCard(f.birth)}</div>
<div class="acts"><button class="btn o" data-act="pfno">انصراف</button><button class="btn" data-act="pfok"${pfDirty()?'':' disabled'}>ذخیره</button></div>`},
premium:()=>{const F=[['wpg','بدون تبلیغات'],['#ff4fa3','مجموعه‌های نامحدود'],['#2ecc71','دانلود با کیفیت اصلی'],['#8b7bff','علاقه‌مندی‌هایتان روی همه‌ی دستگاه‌ها'],['#fff','مرور سریع‌تر']];
return `<div class="pm"><div class="mos">${(()=>{const M=mosRows();return M.rows.map((l,r)=>{const im=l.map(w=>`<img alt="" loading="eager" decoding="async" src="${esc(art(w))}">`).join(''),sp=r===1?27.5:33,du=Math.round(M.cnt*M.stride/sp);return `<div class="mrow ${r===1?'':'r'}"><div class="trk" style="animation-duration:${du}s">${im+im}</div></div>`}).join('')})()}</div><button class="ib2 x" data-act="back" aria-label="بستن">${ic('x')}</button><div class="pb"><div class="pa"><div class="logo">والز<span>+</span></div><h2>والز پلاس؛ حتی بهتر!</h2><ul>${F.map(f=>`<li><i ${f[0]==='wpg'?'class="wg"':`style="color:${f[0]}"`}>+</i>${f[1]}</li>`).join('')}</ul></div><div class="pc"><p class="sub c">یک طرح انتخاب کنید</p>${PLORD.map(i=>{const p=PLANS[i];return `<button class="pl ${ui.plan===i?'on':''}" data-plansel="${i}"><span class="rd"></span><span style="flex:1"><b>${p[0]}</b><small>${p[2]}</small></span>${prem()&&S.sub&&S.sub.plan===i?'<em style="background:var(--ac);color:var(--on)">طرح فعلی</em>':p[1]?`<em>${p[1]}</em>`:''}</button>`}).join('')}<button class="btn big" data-plan="1">${planCta()}</button><div class="ft"><a href="terms.html" data-act="legal" data-d="terms" data-terms="1">شرایط استفاده</a>|<a href="privacy.html" data-act="legal" data-d="privacy" data-privacy="1">حریم خصوصی</a>${hasPurchase()?'|<button data-act="restore">بازیابی خرید</button>':''}</div></div></div></div>`},
login:()=>`<div class="pm lg">${lgBg()}<button class="ib2 x" data-act="back" aria-label="بازگشت">${ic('back')}</button><div class="pb"><div class="lgl">${LGLOGO}<b class="lgw">Wallzz</b></div><div class="lgc"><h2>وارد شوید تا از همه‌ی امکانات استفاده کنید</h2>${window.WZBazaar?WZBazaar.loginHtml():''}<button class="tbtn lgskip" data-act="demologin">ادامه بدون حساب</button><p class="sub c" style="font-size:11px;margin:12px 0 0">${LANG==='en'?`By logging in, you accept the <a href="terms.html" data-act="legal" data-d="terms" data-terms="1" style="color:inherit;text-decoration:underline;text-underline-offset:3px">Terms of Use</a>.`:`با ورود، <a href="terms.html" data-act="legal" data-d="terms" data-terms="1" style="color:inherit;text-decoration:underline;text-underline-offset:3px">شرایط استفاده</a> را می‌پذیرید.`}</p></div></div></div>`};
/* Wallzz+ backdrop: images already in the cache come first; if there are more than needed, a random subset in random order; the rest is topped up from uncached ones. Picked once per visit so re-renders (choosing a plan) don't reshuffle. */
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* v1.9.174: Wallzz+ and the login screen use only pictures already on this device (shown in a list or opened before), so they appear without a new download. LD is that set, kept in S.ld. The login screen puts abstract wallpapers first, then still images before video. */
const LD=new Set(Array.isArray(S.ld)?S.ld:[]);
const onDevice=()=>{const L=walls.filter(w=>LD.has(w.id));return L.length?L:walls};
const byQuality=pool=>{const b=[[],[],[],[]];pool.forEach(w=>b[(w.cat==='abstract'?0:2)+(w.type==='img'?0:1)].push(w));return b.flatMap(x=>shuf(x))};
/* the base address of a thumbnail (no size, no format) identifies the wallpaper, whatever variant the browser loaded */
const thumbBase=u=>String(u||'').replace(/\?.*$/,'').replace(/-(av-)?w\d+\.\w+$/,'');
document.addEventListener('load',e=>{const im=e.target;if(!(im instanceof HTMLImageElement))return;const s=im.getAttribute('src')||'';if(!s||s.startsWith('data:'))return;const b=thumbBase(s);const w=walls.find(x=>x.src&&thumbBase(x.src)===b);if(!w||LD.has(w.id))return;LD.add(w.id);S.ld=[...LD].slice(-400);save()},true);
/* v1.9.1: login background - four of the app's own pictures, slow zoom + soft cross-fade (pure CSS, 9 s each) */
const lgBg=()=>{if(!ui.lgb)ui.lgb=byQuality(onDevice()).slice(0,4).map(w=>w.id);const pool=ui.lgb.map(byId).filter(Boolean);if(!pool.length)return'';return `<div class="lgbg" aria-hidden="true">${[0,1,2,3].map(i=>`<img alt="" src="${esc(art(pool[i%pool.length]))}" style="animation-delay:${i*9}s">`).join('')}</div>`};
const LGLOGO='<svg class="lgm" viewBox="100 132 312 250" aria-hidden="true"><g transform="translate(256 256) scale(2.5) translate(-256 -327)" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path class="sp-d" pathLength="1" stroke-width="13" d="M208 334A48 48 0 0 1 304 334"/><path class="sp-d s2" pathLength="1" stroke-width="13" d="M202 334H310"/><path class="sp-d s3" pathLength="1" stroke-width="10" d="M228 368H284"/></g></svg>';
/* v1.9.236: the Wallzz+ mosaic uses only pictures whose exact thumbnail address has already loaded on this device (SEEN / IMG_OK), so opening the page never starts a new download. Random only among those. If fewer than 12 qualify it is topped up from pictures shown before (LD), then from the rest. */
const mosSeen=w=>{const u=w.src?art(w):'';return !!u&&(IMG_OK.has(u)||SEEN.has(u))};
function mosPick(){const A=walls.filter(w=>w.src),ok=shuf(A.filter(mosSeen)),pick=ok.slice(0,32);if(pick.length<12){const ids=new Set(pick.map(w=>w.id));shuf(A.filter(w=>LD.has(w.id)&&!ids.has(w.id))).forEach(w=>{if(pick.length<32){pick.push(w);ids.add(w.id)}});if(pick.length<12)shuf(A.filter(w=>!ids.has(w.id))).forEach(w=>{if(pick.length<12)pick.push(w)})}return (pick.length?pick:shuf(onDevice()).slice(0,32)).map(w=>w.id)}
function mosRows(){
 if(!ui.mos)ui.mos=mosPick();
 const pool=ui.mos.map(byId).filter(Boolean),n=pool.length;if(!n)return {rows:[],cnt:0,stride:0};
 const W=innerWidth,H=innerHeight,m=Math.min(W,H),rowH=(.62*H+.14*W-16)/2,minRowH=(.62*m+.14*m-16)/2,
  stride=rowH*.85*9/16+16,worst=Math.max(51,Math.min(rowH,minRowH)*.85*9/16+16),
  cnt=Math.max(14,Math.min(40,Math.ceil(Math.max(W,H)*1.7/worst)));
 const take=off=>Array.from({length:cnt},(_,i)=>pool[(off+i)%n]),sh=Math.ceil(n/2)%n;
 return {rows:[take(0),take(sh)],cnt,stride}}
/* v1.6.6: one persistent frame (.npill) slides under the selected nav tab (light theme: black, dark theme: white, 25% opacity) */
function navPill(na){const N=document.getElementById('nav');if(!N||!N.querySelector('[data-tab]'))return;let P=N.querySelector('.npill');
 if(!P){P=document.createElement('i');P.className='npill npt';N.prepend(P);if(window.ResizeObserver)new ResizeObserver(()=>navPill(1)).observe(N);addEventListener('resize',()=>navPill(1));if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>navPill(1))}
 const b=N.querySelector('button.on');if(!b||!b.offsetWidth){P.classList.add('npt');P.style.opacity='0';return}
 const k=document.documentElement.dir+'|'+N.offsetWidth+'|'+N.offsetHeight;if(P.style.opacity!=='1'||P.dataset.k!==k)na=1;P.dataset.k=k;
 if(na)P.classList.add('npt');
 P.style.width=b.offsetWidth+'px';P.style.height=b.offsetHeight+'px';P.style.transform='translate('+b.offsetLeft+'px,'+b.offsetTop+'px)';P.style.borderRadius=getComputedStyle(b).borderRadius;P.style.opacity='1';
 if(na){void P.offsetWidth;requestAnimationFrame(()=>P.classList.remove('npt'))}}
/* v1.6.10: compact header - once the real home header (search + tabs) has scrolled away, a slim fixed bar keeps its icons at the top */
function miniHdr(){let M=document.getElementById('mh');if(!M){M=document.createElement('div');M.id='mh';M.setAttribute('role','toolbar');document.body.appendChild(M);addEventListener('scroll',miniPos,{passive:true});addEventListener('resize',miniPos)}
 if(!($('.tabs')&&$('#hb'))){M._h='';M.innerHTML='';M.classList.remove('on','nomts');return}
 const NOMTS=!walls.some(w=>w.type==='video'||w.type==='battery'||w.type==='dual'||w.type==='24h');M.classList.toggle('nomts',NOMTS);
 const h=`<div class="mhi"><button class="mb" data-act="opensearch" aria-label="${tl('جستجو در والز')}">${ic('search')}</button><div class="mts">${NOMTS?'<span class="mwm">Wallzz</span>':HT.filter(t=>t[0]==='all'||walls.some(w=>w.type===t[0])).map(t=>`<button class="mt ${ui.htab===t[0]?'on':''}" data-htab="${t[0]}" aria-label="${t[1]}" style="--gl:${t[3]}"><span class="ti">${ILL[t[0]]}</span></button>`).join('')}</div>${prem()?NT.bell():`<button class="mb vp" data-go="premium" aria-label="${tl('والز+')}">${ic('crown')}</button>`}</div>`;
 if(M._h!==h){M._h=h;M.innerHTML=h}miniPos()}
function miniPos(){if(miniPos.r)return;miniPos.r=requestAnimationFrame(()=>{miniPos.r=0;const M=document.getElementById('mh'),T=$('.tabs');if(!M)return;if(!T||!M.firstChild){M.classList.remove('on');return}M.classList.toggle('on',T.getBoundingClientRect().bottom<M.offsetHeight*.6)})}
/* v1.9.166: tells analytics.js which screen is showing, so an 'exit' is counted where the visit ended (no ids are sent) */
function wzScreen(){try{if(!window.WZAN||!WZAN.screen)return;const sb=ui.sub||'',k=sb.indexOf(':'),p=k<0?sb:sb.slice(0,k);let s='home';
 if(ui.d!=null)s='w';else if(p==='cat'||p==='tcat')s='cat';else if(p==='col'||p==='color')s='col';else if(p==='author')s='author';else if(p==='sres')s='search';else if(p==='settings'||p==='prefs')s='settings';else if(p==='premium'||p==='plan')s='plan';else if(p==='notifs')s='notifs';else if(p==='favs')s='favs';else if(p)s='other';
 else if(ui.tab==='popular')s='popular';else if(ui.tab==='categories')s='cat';else if(ui.tab==='favs')s='favs';else if(ui.tab==='me')s='me';else if(ui.tab==='notifs')s='notifs';
 WZAN.screen(s)}catch(e){}}
function render(nv){wzScreen();IMGP.reset();regColourCols();adRot={};const N=$('#nav');if(!N.querySelector('button'))N.innerHTML=NAV.map(k=>`<button data-tab="${k[0]}" aria-label="${k[1]}">${ic(k[2])}<span class="nl">${k[1]}</span></button>`).join('');[...N.children].forEach(b=>b.classList.toggle('on',b.dataset.tab===ui.tab));navMe();navPill();
document.body.classList.toggle('nonav',/^(premium|login|search|sres|prefs|profile)$/.test(ui.sub||''));document.body.classList.toggle('pfp',ui.sub==='profile'||ui.sub==='prefs');
if(meGate())return;const V=$('#view');clearTimeout(render.t);V.removeAttribute('aria-busy');if(ui.sk){ui.sk=0;V.classList.remove('enter');V.innerHTML=SK();render.t=setTimeout(()=>render(1),180);return}
const sp=(ui.sub||'').split(':'),s=sp[0],a=sp.slice(1).join(':'),pg=s||ui.tab;
const sy=scrollY,same=render.k===(ui.sub||ui.tab);render.k=ui.sub||ui.tab;const ts0=$('.tabs'),tl0=ts0?ts0.scrollLeft:0;const HTML=(!navigator.onLine&&!walls.length&&/^(home|popular|categories)$/.test(pg))?emp('wifi','اینترنت وصل نیست','برای دیدن والپیپرها به اینترنت وصل شوید و دوباره تلاش کنید.',['تلاش دوباره','retry'],1):(PG[pg]||PG.home)(a);
/* v1.4.1: on the home page keep the existing tab strip (icons, glow, green line) and swap only the search bar + content, so the tabs never re-create/flash */
let kept=false;if(pg==='home'&&same&&ts0&&ts0.isConnected&&ts0.parentNode===V){const tm=document.createElement('div');tm.innerHTML=HTML;const nt0=tm.querySelector('.tabs'),oldTabs=[...ts0.querySelectorAll('.tab')],newTabs=nt0?[...nt0.querySelectorAll('.tab')]:[];if(nt0&&oldTabs.length&&oldTabs.length===newTabs.length&&oldTabs.every((b,i)=>b.dataset.htab===newTabs[i].dataset.htab)&&V.querySelector('#hb')&&tm.querySelector('#hb')){oldTabs.forEach((b,i)=>b.classList.toggle('on',newTabs[i].classList.contains('on')));const bt=V.querySelector('.bar-top'),nb0=tm.querySelector('.bar-top');if(bt&&nb0&&bt.innerHTML!==nb0.innerHTML)bt.replaceWith(nb0);V.querySelector('#hb').replaceWith(tm.querySelector('#hb'));kept=true}}
if(!kept)V.innerHTML=HTML;
V.classList.remove('enter');if(nv){void V.offsetWidth;V.classList.add('enter')}
keepScroll(V);watchMore();if(same&&!nv)scrollTo(0,sy);document.documentElement.classList.toggle('lock',/^(premium|login)$/.test(ui.sub||''));
const ts1=$('.tabs');if(ts1){ts1.scrollLeft=tl0;const a1=ts1.querySelector('.tab.on');if(a1){const tr=ts1.getBoundingClientRect(),ar=a1.getBoundingClientRect();if(ar.left<tr.left)ts1.scrollBy({left:ar.left-tr.left-12,behavior:'smooth'});else if(ar.right>tr.right)ts1.scrollBy({left:ar.right-tr.right+12,behavior:'smooth'})}}tind();swapIn();miniHdr()}

/* v1.8.1: pictures of the next two and previous two wallpapers are fetched and decoded ahead, so a recycled neighbour never shows blank */
/* v1.9.126: adaptive prefetch. The device tier is read once from deviceMemory, CPU cores, Save-Data and the connection type.
   strong: current + 2 neighbours each way, all variants (day/night/lock/home), decoded ahead (as before).
   medium: only the next wallpaper, and only its main file.
   weak (or slow / save-data): nothing ahead; the current image loads on demand and only a few decoded images are kept. */
const PF=(()=>{let tier=null;const get=()=>{if(tier)return tier;let t='strong';try{const c=navigator.connection||{},m=navigator.deviceMemory||8,n=navigator.hardwareConcurrency||8,et=c.effectiveType||'4g';
 if(c.saveData||/2g|3g/.test(et)||m<=2||n<=4)t='weak';else if(m<=4||n<=6)t='medium'}catch(e){}return tier=t};
 /* v1.9.146: budgets tightened. A decoded 1080x1920 RGBA bitmap is about 8 MB, so the number of decoded neighbours is the real RAM cost. Strong: 4 neighbours, decoded; medium: next wallpaper only, decoded; weak: nothing ahead of time. */
return{tier:get,offsets:()=>({strong:[1,-1,2,-2],medium:[1],weak:[]})[get()],keep:()=>({strong:10,medium:5,weak:3})[get()],variants:()=>get()==='strong',decodes:k=>{const t=get();return t==='strong'||(t==='medium'&&k===1)}}})();
const WK=[],WS=new Set();function warm(w,k){const M=MEDIA[w.id]||{};const list=PF.variants()?[bigUrl(w),M.day,M.night,M.lock,M.home]:[bigUrl(w)];list.forEach(u=>{if(!u||/^data:/.test(u)||WS.has(u))return;WS.add(u);const i=new Image();i.decoding='async';i.onload=()=>{try{SEEN.add(u)}catch(e){}};i.src=u;if((k==null||PF.decodes(k))&&i.decode)i.decode().catch(()=>{});WK.push(i);if(WK.length>PF.keep()){WK.shift();WS.clear();WK.forEach(x=>WS.add(x.src))}})}
/* v1.9.69: the viewer banner used to stay the same while swiping. Now it is reloaded after 5 new wallpapers AND at least 30 s since it was last loaded (never while the page is hidden or for Wallzz+ / gift users). */
let advW=null,advN=0,advT=0;
function advTick(){if(ui.d==null){advW=null;return}const w=cur&&cur[ui.d];if(!w)return;if(advW===null){advW=w.id;advN=0;advT=Date.now();return}if(w.id===advW)return;advW=w.id;advN++;/* v1.9.244: no timed reload any more - the viewer banner stays as it is until the advertiser changes it (ADS.refresh) */}
function detail(){if(ui.d!=null&&cur[ui.d])trackW(cur[ui.d],'view');wzScreen();if(ui.d!=null)lzShare().catch(()=>{});advTick();document.body.classList.toggle('dtopen',ui.d!=null);document.body.classList.toggle('nolive',S.live===false&&ui.d==null);detail0();{const o=$('#dt');if(ui.d==null){if(fx)fxAbort();ui.fs=0;ui.fh=0;if(o)o.classList.remove('fdrag','fsx-in','fsx-out')}if(o){o.classList.toggle('fs',!!ui.fs);o.classList.toggle('fh',!!ui.fh)}}if(ui.d!=null&&cur.length>1)PF.offsets().forEach(k=>{const x=cur[(ui.d+k+cur.length)%cur.length];if(x)warm(x,k)});const c=$('#dt .car');if(c){c.classList.add('ntr');lay(0);/* v1.4.1: a recycled neighbour fades in at the edge instead of popping */const rc=[...c.querySelectorAll('[data-rc]')];rc.forEach(p=>{p.style.opacity=0;delete p.dataset.rc});requestAnimationFrame(()=>requestAnimationFrame(()=>{c.classList.remove('ntr');if(rc.length)lay(0)}))}}
function srcLbl(){
 const catL=n=>LANG==='en'?n+' category':'دسته‌بندی '+n;/* v1.9.232: "دسته‌بندی انتزاعی", "مجموعه‌ی رنگ قرمز" instead of "دسته‌بندی‌ها · انتزاعی", "رنگ · قرمز" */
 if(ui.src==='@today'){const v=cur&&cur[ui.d];return v&&v.id===TODAY_ID?'پیشنهاد روز':'برای شما'}
 if(ui.src)return ui.src;
 const sb=ui.sub||'',i=sb.indexOf(':'),k=i<0?sb:sb.slice(0,i),v=i<0?'':sb.slice(i+1);
 try{
 if(k==='cat')return catL(cname(v));
 if(k==='tcat'){const[ty,sl]=v.split(':');return cname(sl)+' · '+TL[ty]}
 if(k==='col')return 'مجموعه‌ی «'+COL[+v][0]+'»';
  if(k==='color'){const c=CLR(),l=c&&c.label(v);return LANG==='en'?(l?l.en:v)+' colour collection':'مجموعه‌ی رنگ '+(l?l.fa:v)}
 if(k==='author')return 'سازندگان · '+AU[+v];
 if(k==='dl')return 'دانلودها';
 if(k==='sres')return 'نتایج جستجو';
 if(k==='favs'||(!k&&ui.tab==='favs')){const c=S.cols.find(c=>c.id===ui.fcol);return c?'علاقه‌مندی‌ها · '+c.name:'علاقه‌مندی‌ها'}
 if(k)return '';
 if(ui.tab==='home'){if(ui.q)return 'نتایج جستجو';let t='برای شما';if(ui.cat)t+=' · '+cname(ui.cat);if(ui.htab&&ui.htab!=='all'&&TL[ui.htab])t+=' · '+TL[ui.htab];return t}
 if(ui.tab==='popular'){const r=RANGES.find(r=>r[0]===ui.range);return 'محبوب‌ترین‌ها'+(r?' · '+r[1]:'')}
 if(ui.tab==='categories')return ui.cat?catL(cname(ui.cat)):'دسته‌بندی‌ها';
 if(ui.tab==='me')return 'فعالیت اخیر';
 }catch(e){}
 return ''}
function detail0(){const o=$('#dt');if(ui.d==null){o.hidden=true;o.innerHTML='';return}
const L=cur.length,w=cur[ui.d],f=isFav(w),at=i=>cur[(ui.d+i+L)%L],fc=x=>`<div class="fc t-${x.type}" data-wid="${x.id}">${face(x,0,1).split('loading="lazy"').join('loading="eager"')}</div>`;const wasOpen=!o.hidden&&!!o.querySelector('.car');o.hidden=false;
const html=`<div class="dh"><button class="ib2" data-act="close" aria-label="بازگشت"><span class="ibb">${ic('back')}</span><span class="ibx">${ic('x')}</span></button><button class="au" data-act="author" aria-label="${esc(w.author)}"><span class="av2 pav">${AVLOGO}</span></button><span class="wtw"><b class="wt">${esc(w.title)}</b>${(x=>x?`<small class="ws">${esc(x)}</small>`:'')(srcLbl())}</span><span class="sp"></span><span class="tp">${TL[w.type]}${cname(w.cat)?`<i class="tc"> · ${cname(w.cat)}</i>`:''}</span><label class="fsc"><input type="checkbox" data-fh aria-label="پیش‌نمایش" ${ui.fh?'checked':''}><span class="e1">${ic('eye')}</span><span class="eo">${ic('eyeoff')}</span></label></div>
<div class="car">${L>1?`<div class="pk" style="--o:${RTL?-1:1}" data-act="next">${fc(at(1))}</div><div class="pk" style="--o:${RTL?1:-1}" data-act="prev">${fc(at(-1))}</div>`:''}<div class="pk" style="--o:0" data-main>${fc(w)}</div><div class="fab"><button class="fbp" data-act="setwp">${ic('phone')}تنظیم والپیپر</button></div></div>
<div class="ctl"><button class="ib2" data-act="share" aria-label="اشتراک‌گذاری">${ic('share')}</button><button class="dlb" data-act="setwp" aria-label="تنظیم والپیپر">${ic('download')}</button><button class="ib2 ${f?'on':''}" data-act="like" aria-label="پسندیدن">${ic('favorites')}</button><button class="ib2" data-act="more" aria-label="بیشتر">${ic('more')}</button></div><div class="dad">${DAD()}</div>`
+(ui.pv?`<div class="pvw ${ui.pv}" data-act="unpv"><img src="${esc(art(w))}" alt="${esc(tl(w.title)||'Wallzz')}"><div class="fake"><div class="clk">۹:۴۱</div><div class="dt">شنبه ۷ آذر</div><div class="dock"></div></div></div>`:'');
if(wasOpen&&patchDetail(o,html,w,at,L,fc))return;o.innerHTML=html}
/* v1.4.1: update the open viewer in place. The carousel keeps its DOM nodes (images stay decoded, loops keep their phase),
   so sliding / liking no longer re-creates every picture (that re-creation was the flash). */
function patchDetail(o,html,w,at,L,fc){const car=o.querySelector('.car');if(!car)return false;const pks=[...car.querySelectorAll('.pk')],want=L>1?3:1;if(pks.length!==want)return false;
const tm=document.createElement('div');tm.innerHTML=html;const dh=o.querySelector('.dh'),ch=o.querySelector('.ctl'),nd=tm.querySelector('.dh'),nc=tm.querySelector('.ctl');if(!dh||!ch||!nd||!nc)return false;
if(dh.innerHTML!==nd.innerHTML)dh.replaceWith(nd);ch.replaceWith(nc);
if(!o.querySelector('.dad')&&tm.querySelector('.dad'))o.insertBefore(tm.querySelector('.dad'),o.querySelector('.pvw'));const oldPv=o.querySelector('.pvw'),newPv=tm.querySelector('.pvw');if(oldPv)oldPv.remove();if(newPv)o.appendChild(newPv);
const slots=L>1?[['main',w,'0'],['next',at(1),String(RTL?-1:1)],['prev',at(-1),String(RTL?1:-1)]]:[['main',w,'0']],used=new Set(),as={};
const wid=p=>{const f=p.querySelector('.fc');return f&&f.dataset.wid};
slots.forEach(sl=>{const p=pks.find(x=>!used.has(x)&&wid(x)===sl[1].id);if(p){used.add(p);as[sl[0]]=p}});
slots.forEach(sl=>{if(as[sl[0]])return;const p=pks.find(x=>!used.has(x));used.add(p);as[sl[0]]=p;p.innerHTML=fc(sl[1]);p.dataset.rc=1});
slots.forEach(sl=>{const p=as[sl[0]];p.style.setProperty('--o',sl[2]);if(sl[0]==='main'){p.setAttribute('data-main','');p.removeAttribute('data-act')}else{p.removeAttribute('data-main');p.setAttribute('data-act',sl[0])}});
const fab=car.querySelector('.fab');if(fab)fab.classList.remove('on');
return true}

function tIcon(m,er,k){if(er)return 'alert';if(k==='notifs'||k==='autonext')return 'bell';if(k==='newws')return 'image';const R=[[/برای خروج/,'info'],[/تولدتان مبارک/,'gift'],[/اینترنت وصل شد/,'wifion'],[/اعلان.*(روشن|فعال)/,'bell'],[/HTTPS|امن/,'lock'],[/اینترنت|آفلاین|اتصال/,'wifi'],[/نشد|معتبر نیست|نمی.?تواند|ممکن/,'alert'],[/خارج شدید/,'logout'],[/وارد/,'user'],[/اشتراک|والز\+|Wallzz\+|ارتقا|تبلیغ|رایگان/,'crown'],[/کپی|پیوند/,'copy'],[/گزارش/,'flag'],[/تور/,'compass'],[/علاقه/,'favorites'],[/حذف|پاک/,'trash'],[/تغییر کرد/,'edit'],[/مجموعه/,'layers'],[/بازیابی/,'refresh'],[/هدیه|تولد/,'gift'],[/نصب/,'phone'],[/دانلود|تصویر|Save Image/,'download'],[/بروزرسانی|نسخه.?ی جدید/,'refresh'],[/تنظیم والپیپر|گالری/,'phone'],[/تلاش|دوباره/,'refresh']];for(const[r,n]of R)if(r.test(m))return n;return 'check'}
/* v1.6.5: toast icon colour follows what the toast means (data-tone, styled in the CSS block at the end) */
function tTone(m,er,n){if(er)return 'er';if(/خاموش شد/.test(m))return 'mu';if(n==='favorites')return /اضافه/.test(m)?'fav':'mu';return({crown:'pro',gift:'gift',trash:'del',logout:'warn',lock:'warn',wifi:'warn',flag:'warn',alert:'er',bell:'info',info:'info',compass:'info',refresh:'info'})[n]||'ok'}
function toast(m,a,k,er){const t=$('#toast');if(toast.abort)toast.abort();const ni=tIcon(m,er,k);t.dataset.tone=tTone(m,er,ni);hapToast(t.dataset.tone,m);t.innerHTML=ic(ni).replace('class="i ',/اضافه شد/.test(m)&&/علاقه/.test(m)?'class="i fillh ':'class="i ')+`<span style="flex:1">${esc(m)}</span>`+(a?`<button class="tact" data-act="${k||'addcol'}">${a}</button>`:'');t.classList.toggle('er',!!er);t.classList.add('on');t.classList.toggle('act',!!a);clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),a?5000:2600)}
/* v1.9.108: "what's new". Each release lists what the user will notice. After an update, the first start of the new version shows the list once. */
const WHATS={
 '1.9.300':["ورود با بازار با یک بار زدن کامل می‌شود.","مشخصات حساب مطمئن‌تر ذخیره می‌شود و بعد از ورود دوباره برمی‌گردد.","خرید والز+ حالا در صفحه‌ی پرداخت بازارپی انجام می‌شود."],
 '1.9.105':["بهبود نمایش کارت‌ها و نام دسته‌ها در حالت انگلیسی."],
 '1.9.106':["ساده‌تر شدن بخش «من» و پیش‌نمایش زنده."],
 '1.9.108':["نمایش تغییرات هر نسخه‌ی جدید بعد از به‌روزرسانی."],
 '1.9.109':["کارت والپیپرها ساده‌تر و خلوت‌تر شد."],
 '1.9.110':["نمایش سریع‌تر و نرم‌تر تصاویر."],
 '1.9.111':["چیدمان بهتر بنرها بین کارت‌ها."],
 '1.9.114':["لینک‌های اشتراک‌گذاری و پیش‌نمایش آن‌ها بهتر شد."],
 '1.9.115':["اسپلش پیشرفت بارگذاری را نشان می‌دهد و تصاویر نرم‌تر ظاهر می‌شوند."],
 '1.9.116':["بهبود صفحه‌ی اعلان‌ها."],
 '1.9.117':["تغییرات نسخه‌ها بعد از اسپلش نمایش داده می‌شود."],
 '1.9.118':["بارگذاری هوشمندتر تصاویر."],
 '1.9.119':["اسپلش ساده‌تر شد."],
 '1.9.120':["نمایش بدون مکث تصاویر ذخیره‌شده."],
 '1.9.121':["افکت شیشه‌ای برای سربرگ‌ها."],
 '1.9.122':["کارت اشتراک خلوت‌تر شد."],
 '1.9.123':["ظاهر کارت اشتراک یکدست‌تر شد."],
 '1.9.124':["بهبود بخش مجموعه‌ها."],
 '1.9.125':["نوار پایین کمی عریض‌تر شد."],
 '1.9.126':["پیش‌نمایش تصاویر در نمایشگر هوشمندتر شد."],
 '1.9.130':["افکت شیشه‌ای سربرگ هنگام اسکرول."],
 '1.9.132':["افزودن سریع به مجموعه با نگه‌داشتن دکمه‌ی علاقه‌مندی."],
 '1.9.133':["بنر قطع اینترنت خودکار کنار می‌رود."],
 '1.9.135':["سربرگ نرم‌تر و نوار پایین مرتب‌تر شد."],
 '1.9.137':["بازخوانی با کشیدن صفحه و بارگذاری خودکار محتوای تازه.","نمایش نام و نسخه روی اسپلش."],
 '1.9.138':["سربرگ‌های نرم‌تر و ترجیحات محتوای تصویری‌تر و راحت‌تر."],
 '1.9.139':["نوار پایین بلندتر و عریض‌تر شد."],
 '1.9.140':["کارت اشتراک جمع‌وجورتر شد و کارت «رو به پایان» دکمه‌ی تمدید دارد."],
 '1.9.141':["فهرست تغییرات از جدیدترین نسخه شروع می‌شود و توضیحات خلاصه‌تر شد."],
 '1.9.142':["تب انتخاب‌شده‌ی نوار پایین باریک‌تر شد و فاصله‌ی بقیه‌ی آیتم‌ها بیشتر شد."],
 '1.9.143':["نوار پایین با انیمیشن‌های نرم‌تر و آرام‌تر و ظاهری مینیمال و فلت."],
 '1.9.144':["نگه‌داشتن دکمه‌ی پسند در نمایش والپیپر، «افزودن به مجموعه» را باز می‌کند."],
 '1.9.145':["پس‌زمینه‌ی سربرگ‌ها هم‌رنگ صفحه شد و محو شدنش بیشتر و نرم‌تر است."],
 '1.9.146':["مصرف حافظه‌ی نمایش والپیپر در دستگاه‌های ضعیف و متوسط کم‌تر شد."],
 '1.9.147':["بارگذاری ظاهر برنامه سریع‌تر و بهینه‌تر شد."],
 '1.9.148':["حجم فایل‌های برنامه کم‌تر شد."],
 '1.9.149':["ساختار داخلی برنامه مرتب‌تر و پایدارتر شد."],
 '1.9.150':["آماده‌سازی نسخه‌ی اندروید و بهبود پایداری انتشار."],
 '1.9.152':["ورود نمایشی حذف شد و ادامه‌ی بدون حساب شفاف‌تر شد."],
 '1.9.153':["طرح اشتراک در صفحه‌ی من داخل دکمه‌ی مدیریت نمایش داده می‌شود."],
 '1.9.161':["نمای بزرگ تصویر با تاری نرم باز می‌شود و تصویر شفاف می‌شود؛ اگر تصویری بارگذاری نشد، با یک ضربه دوباره تلاش می‌کند."],
 '1.9.164':["بارگذاری سریع‌تر تصاویر با فرمت سبک‌تر؛ دانلود والپیپر اکنون فایل اصلی را با کیفیت کامل ذخیره می‌کند."],
 '1.9.165':["فیلتر والپیپرها بر اساس رنگ غالب و مجموعه‌های رنگی که همیشه به‌روز می‌مانند."],
 '1.9.166':["بهبود اندازه‌گیری کیفیت برنامه؛ تغییر ظاهری ندارد."],
 '1.9.167':["بهبود اندازه‌گیری کیفیت برنامه؛ تغییر ظاهری ندارد."],
 '1.9.168':["متن حریم خصوصی درباره‌ی آمار ناشناس استفاده به‌روز شد؛ هیچ شناسه‌ی شخصی ثبت نمی‌شود."],
 '1.9.169':["رفع گیرکردن صفحه‌ی آغازین بعد از به‌روزرسانی."],
 '1.9.170':["فاصله‌ی دکمه‌ی کارت اشتراک با نوار پیشرفت و جای دکمه‌ی رفتن به بالا اصلاح شد."],
 '1.9.171':["هدر صفحه‌ی اصلی هنگام اسکرول پس‌زمینه‌ی شیشه‌ای دارد و وقتی تب‌ها نیستند، نام Wallzz وسط آن نمایش داده می‌شود."],
  '1.9.172':["نام دسته‌ها، مجموعه‌ها، سازنده‌ها و متن اعلان‌ها در حالت انگلیسی، اگر ترجمه‌ی انگلیسی داشته باشند، به انگلیسی نمایش داده می‌شوند."],
  '1.9.173':["شرایط استفاده و حریم خصوصی حالا داخل خود برنامه باز می‌شوند، نه در تب تازه."],
  '1.9.174':["صفحه‌ی والز+ و صفحه‌ی ورود فقط از تصاویری استفاده می‌کنند که از قبل روی دستگاه هستند؛ صفحه‌ی ورود تصاویر انتزاعی را اول نشان می‌دهد.","متن اشتراک‌گذاری مرتب‌تر شده و با ایموجی نمایش داده می‌شود."],
  '1.9.175':["مجموعه‌های رنگی حالا خودکار و هوشمندترند: والپیپرها بر اساس رنگ غالب و تُن آن (تیره، روشن، پررنگ، ملایم) در مجموعه‌های جدا قرار می‌گیرند و مجموعه‌های گرم، سرد و خنثی هم ساخته می‌شوند.","لینک‌های اشتراک‌گذاری والپیپر حالا با تصویر پیش‌نمایش نمایش داده می‌شوند."],
  '1.9.176':["مجموعه‌های رنگی هوشمند حالا با محتوای خروجی ادمین هم درست کار می‌کنند."],
  '1.9.177':["ادمین حالا می‌تواند مجموعه‌های رنگی هوشمند را خاموش و روشن کند و والپیپرهای هر مجموعه را کم و زیاد کند."],
  '1.9.178':["مجموعه‌های رنگی حالا نام، نام انگلیسی و ایموجی مثل بقیه‌ی مجموعه‌ها دارند."],
  '1.9.179':["با زدن روی کارت، نمایشگر عادی باز می‌شود و می‌توانید بین عکس‌ها اسلاید کنید.","در حالت تمام‌صفحه، نگه‌داشتن انگشت روی عکس مثل دکمه‌ی چشم دکمه‌ها را پنهان می‌کند و با رها کردن برمی‌گردند."],
  '1.9.180':["لیست‌های افقی حالا تمام‌عرض نمایش داده می‌شوند و فقط اول و آخر لیست حاشیه دارند.","در رایانه می‌توانید لیست‌های افقی را با ماوس بکشید و اسکرول کنید."],
  '1.9.181':["متن اشتراک‌گذاری والپیپر تازه شد: نوع و دسته‌ی همان والپیپر در متن می‌آید و پیوند با ایموجی مناسب دسته در خط بعد قرار می‌گیرد."],
  '1.9.182':["کنار زدن پیام‌های پایین صفحه و نوار «اینترنت وصل نیست» روان‌تر شد: فقط به یک جهت کشیده می‌شوند، با یک حرکت سریع هم کنار می‌روند و در صورت رها کردن زود، نرم برمی‌گردند."],
  '1.9.183':["اعلان هوشمند والپیپر جدید: وقتی والپیپر تازه‌ای اضافه شود، تعداد آن‌ها را اعلام می‌کند و با یک لمس همان‌ها را باز می‌کند. این اعلان روی خود دستگاه ساخته می‌شود و به سرور اعلان نیاز ندارد.","یادآوری دوری: اگر چند روز سر نزنید (۳، ۷، ۱۴ و ۳۰ روز) یک اعلان دوستانه می‌گیرید. هر دو را از صفحه‌ی اعلان‌ها می‌توانید خاموش کنید."],
  '1.9.184':["پس‌زمینه‌ی بلر بالای صفحه‌ها سبک‌تر، کوتاه‌تر و نرم‌تر شد و پله‌ی دیده‌شده‌اش از بین رفت."],
  '1.9.185':["در صفحه‌ی «من» نام‌ها تغییر کرد: «تصویر»، «اولویت دلخواه» و «پیشنهاد تغییر پس‌زمینه»."],
  '1.9.186':["هنگام بارگذاری، کارت‌ها روی یک پایه‌ی بلر واقعی از رنگ خود والپیپر نمایش داده می‌شوند و بعد تصویر شفاف می‌شود. مصرف حافظه‌ی گوشی هم در فهرست‌های بلند کمتر شد."],
  '1.9.187':["مجموعه‌های رنگی خودکار حالا کنار مجموعه‌های محبوب در خانه نمایش داده می‌شوند، حتی وقتی مجموعه‌ی دستی وجود ندارد."],
  '1.9.188':["بروزرسانی حالا حتی وقتی یکی از فایل‌های اختیاری روی سرور نباشد نصب می‌شود.","در «من ← فضای ذخیره‌شده» گزینه‌ی «ریست کلی کش برنامه» اضافه شد؛ با تأیید، کش پاک و برنامه دوباره راه‌اندازی می‌شود."],
  '1.9.189':["ردیف‌های افقی خانه (دسته‌ها و مجموعه‌های محبوب) حالا مثل «فعالیت اخیر» تا لبه‌ی صفحه کشیده می‌شوند.","در «مجموعه‌های محبوب» عنوان «مجموعه‌های هوشمند رنگ» حذف شد و حاشیه‌ی کارت‌ها مثل صفحه‌ی دسته‌ها شد؛ کارت‌ها به‌جای نوشته، آیکون تصویر و علاقه‌مندی را نشان می‌دهند.","ضربه روی کارت مجموعه‌های هوشمند رنگ دوباره والپیپرهای آن مجموعه را باز می‌کند.","مجموعه‌ی «سیاه و سفید» اضافه شد، مجموعه‌های رنگی دیگر به تیره و روشن تقسیم نمی‌شوند و تشخیص رنگ تصویرها دقیق‌تر شد."],
  '1.9.190':["صفحه‌ی «مجموعه‌های محبوب» حالا کارت‌ها را با همان شکل و اندازه‌ی صفحه‌ی اصلی در یک لیست شبکه‌ای نشان می‌دهد، همراه با آیکون تصویر و قلب.","صفحه‌ی داخل مجموعه‌های هوشمند رنگ مثل مجموعه‌های معمولی شد (ذخیره با قلب، منوی بیشتر، جلد و شمارنده) و دکمه‌ی «ساخت مجموعه از این رنگ» حذف شد."],
  '1.9.191':["مجموعه‌ی «سیاه و سفید» حالا فقط عکس‌های واقعاً سیاه‌وسفید (grayscale) را نشان می‌دهد؛ عکس‌هایی که فقط بخشی سیاه یا سفید دارند یا کمی رنگ دارند در آن نمی‌آیند."],
  '1.9.192':["تشخیص رنگ دقیق‌تر شد: یک رنگ حالا باید بخش واقعی از عکس را بگیرد (حداقل ۲۵٪ پیکسل‌ها)، پس عکسی که فقط یک لکه‌ی کوچک رنگی دارد دیگر در مجموعه‌ی آن رنگ نمی‌آید."],
  '1.9.193':["ترتیب نمایش مجموعه‌ها (هم دستی و هم هوشمند رنگ)، کاور هر مجموعه و ترتیب والپیپرهای داخل آن‌ها حالا از پنل ادمین قابل تنظیم است."],
  '1.9.194':["بنر پیش‌فرض فقط زیر پیش‌نمایش تصویر نمایش داده می‌شود؛ بقیه‌ی جاها فقط وقتی بنر دارند که از پنل ادمین برایشان بنر ساخته شده باشد."],
  '1.9.204':["تنظیمات اعلان‌ها حالا با یک آیکن بالای صفحه‌ی اعلان‌ها باز می‌شود و گزینه‌ی یادآوری از آن برداشته شد.","روشن یا خاموش بودن کلی اعلان‌ها را مدیر برنامه تعیین می‌کند؛ تنظیمات شما فقط وقتی اثر دارد که اعلان‌ها روشن باشند."],
  '1.9.205':["در صفحه‌ی نمایش والپیپر، لمس یا کلیک روی تصویر بزرگ آن را با همان انیمیشنِ کشیدن به پایین تمام‌صفحه می‌کند، و در حالت تمام‌صفحه لمس تصویر دوباره آن را کوچک می‌کند."],
  '1.9.206':["بنر تبلیغ زیر تصویر در صفحه‌ی نمایش والپیپر دیگر بعد از چند بار عوض کردن عکس ناپدید نمی‌شود."],
  '1.9.207':["اگر اعلان‌های سیستم روشن نباشد، هنگام باز کردن برنامه یادآوری می‌شود که آن را روشن کنید (حداکثر هر ۳ روز یک بار)."],
  '1.9.208':["در صفحه‌ی هر مجموعه، ایموجی مجموعه حالا کم‌رنگ و بزرگ پشت عنوان قرار می‌گیرد و رنگ بالای صفحه دو برابر پررنگ‌تر شد."],
  '1.9.209':["انیمیشن‌های نوار پایین برنامه حدوداً دو برابر سریع‌تر شد."],
  '1.9.210':["پس‌زمینه‌ی شیشه‌ای هدر صفحه‌ها حالا از ۶۰٪ در بالای هدر تا ۰٪ در پایین آن محو می‌شود، و پشت نوار پایین هم یک پس‌زمینه‌ی شیشه‌ای کم‌رنگ‌تر اضافه شد که از پایین صفحه به بالا محو می‌شود."],
  '1.9.211':["رنگ خط دور مجموعه‌ها حالا می‌تواند از پنل ادمین دستی تعیین شود."],
  '1.9.212':["در صفحه‌ی مجموعه، ایموجی حالا اول خط و پیش از عنوان، هم‌اندازه با آن می‌آید و رنگ بالای صفحه دو برابر پررنگ‌تر شد."],
  '1.9.213':["شیشه‌ی هدر کمی پررنگ‌تر و شیشه‌ی پشت نوار پایین کمی کم‌رنگ‌تر شد."],
  '1.9.214':["در صفحه‌ی مجموعه، هدر بالای صفحه خالی است و با اسکرول، کاور و نام مجموعه در آن نمایش داده می‌شود."],
  '1.9.215':["اگر رنگ خط دور مجموعه‌ها در ادمین تغییر کند، در برنامه هم به‌روز می‌شود."],
  '1.9.216':["در تم روشن، پس‌زمینه‌ی هدر صفحه‌ها ۱۰٪ پررنگ‌تر شد."],
  '1.9.217':["ایموجی ابتدای عنوان در صفحه‌ی مجموعه یک سایز کوچک‌تر شد."],
  '1.9.218':["نسخه‌ی برنامه برای دریافت تغییرات اخیر صفحه‌ی مجموعه و هدرها به‌روز شد."],
  '1.9.219':["تصویر پس‌زمینه‌ی صفحه‌ی ورود کم‌رنگ‌تر و محوتر شد."],
  '1.9.220':["«بررسی بروزرسانی» حالا نسخه‌ی روی سرور را مستقیم می‌خواند و اگر جدیدتر بود، برنامه را خودش به‌روز می‌کند."],
  '1.9.221':["خط دور کاور کوچک در هدر صفحه‌ی مجموعه همرنگ خط دور کارت مجموعه شد."],
  '1.9.222':["پس‌زمینه‌ی بلر زیر نوار پایین حذف شد و بلر پس‌زمینه‌ی هدر صفحه‌ها ۱۰٪ بیشتر شد."],
  '1.9.223':["لایک با دوبار ضربه روی تصویر دیگر گاهی با یک ضربه اشتباه گرفته نمی‌شود و تصویر ناخواسته تمام‌صفحه نمی‌شود."],
  '1.9.224':["ترتیب پکیج‌های والز+ حالا از پنل ادمین تنظیم می‌شود و در برنامه به همان ترتیب نمایش داده می‌شود."],
  '1.9.226':["لینک اشتراک‌گذاری والپیپرها حالا خود والپیپر را باز می‌کند."],
  '1.9.227':["لینک اشتراک‌گذاری مجموعه‌های رنگی حالا خود مجموعه را باز می‌کند."],
  '1.9.228':["اشتراک‌گذاری فقط لینک می‌فرستد (نه فایل عکس) و همه‌ی مجموعه‌ها آدرس مستقل دارند."],
  '1.9.229':["«بازیابی خرید» فقط برای کسی که خرید موفق داشته نمایش داده می‌شود."],
  '1.9.230':["تنظیمات اعلان‌ها از صفحه‌ی اعلان‌ها به «تنظیمات» برنامه منتقل شد."],
  '1.9.231':["لوگوی صفحه‌ی شروع ۳۰ درصد کوچک‌تر شد و متن بالای نوار پیشرفت حذف شد."],
  '1.9.232':["عنوان زیر اسم والپیپر در پیش‌نمایش حالا «مجموعه‌ی رنگ قرمز» و «دسته‌بندی انتزاعی» است."],
  '1.9.233':["متن چند پیام و صفحه‌ی خالی روشن‌تر شد و لحن هدیه‌ی تولد با بقیه‌ی برنامه یکی شد."],
  '1.9.234':["صفحه‌ی لینک اشتراکی تصویر و مجموعه حالا تبلیغ نشان می‌دهد."],
  '1.9.235':["کشیدن صفحه برای تازه‌سازی دیگر کارت‌ها را چند بار چشمک نمی‌زند؛ کارت‌ها فقط یک بار و بعد از نتیجه‌ی نهایی عوض می‌شوند."],
  '1.9.236':["مجموعه‌های رنگی هم مثل دسته‌ها در پایگاه‌داده ثبت می‌شوند؛ ظاهر برنامه تغییری نکرده است."],
  '1.9.237':["مجموعه‌های رنگی که از پایگاه‌داده می‌رسند حالا در برنامه نمایش داده می‌شوند."],
  '1.9.238':["رنگ خط دور کارت و هدر مجموعه‌ها دوباره همان رنگی است که در پنل ادمین برایشان تعیین شده."],
  '1.9.239':["پس‌زمینه‌ی صفحه‌ی مجموعه‌ها کمی پررنگ‌تر شد.","تصاویر صفحه‌ی والز+ کوچک‌تر شدند و فقط از عکس‌هایی ساخته می‌شوند که از قبل روی دستگاه بارگذاری شده‌اند.","گزینه‌ی «تنظیمات اعلان‌ها» از صفحه‌ی من برداشته شد."],
  '1.9.240':["صفحه‌ی والز+: شیب تصاویر نصف شد و کمی سریع‌تر حرکت می‌کنند.","دور هر تصویر یک قاب نازک و کم‌رنگ شبیه گوشی اضافه شد و فاصله‌ی دو ردیف مثل فاصله‌ی کارت‌ها شد."],
  '1.9.241':["در پیام اشتراک‌گذاری، به‌جای ستاره ایموجی 🌄 آمد و ایموجی جلوی لینک برداشته شد.","پیش‌نمایش همه‌ی لینک‌های اشتراک‌گذاری (والپیپر، مجموعه و صفحه‌ی اصلی) همان تصویر og-card است."],
  '1.9.242':["صفحه‌ی والز+: متن «یک طرح انتخاب کنید» و ویژگی‌ها کوچک‌تر و کم‌فاصله‌تر شدند و سایه‌ی زیر تصاویر پررنگ‌تر شد."],
  '1.9.243':["صفحه‌ی ورود: جای دو جمله عوض شد، متن پایین کوتاه شد و نام «Wallzz» کمی پایین‌تر آمد.","صفحه‌ی اسپلش پس‌زمینه‌ی تمام‌صفحه‌ی کم‌رنگ شبیه صفحه‌ی ورود دارد، نام برنامه پایین‌تر آمد و شماره‌ی نسخه کوچک‌تر شد."],
  '1.9.244':["ایموجی متن اشتراک‌گذاری اول جمله آمد.","بنر زیر تصویر در نمایش‌گر دیگر هر چند دقیقه عوض نمی‌شود و ثابت می‌ماند تا تبلیغ‌کننده آن را تغییر دهد؛ اگر بنر پیش‌فرض بار نشد، دوباره تلاش می‌شود.","صفحه‌ی ورود: جمله‌ی علاقه‌مندی‌ها حذف شد و متن پایین به پذیرش شرایط استفاده تغییر کرد.","پس‌زمینه‌ی اسپلش دوباره مشکی ساده شد."],
  '1.9.251':["صفحهٔ ورود: جملهٔ «با ورود، شرایط استفاده را می‌پذیرید» یک سایز کوچک‌تر شد."],
  '1.9.273':["لینک اشتراک مجموعه‌های رنگی صفحه‌ی مستقل خودش را دارد."],
  '1.9.279':["بهبودهای داخلی و رفع اشکال."],
  '1.9.278':["«برای شما» حالا محتوای متنوع و تصادفی نشان می‌دهد و چند ایراد صفحه‌ی «من» برطرف شد."],
  '1.9.277':["هدر کوچک خانه فقط تب‌هایی را نشان می‌دهد که والپیپر دارند."],
  '1.9.276':["در تب‌های خانه، دسته‌ها و مجموعه‌ها فقط همان نوع والپیپر را نشان می‌دهند. ظاهر صفحه‌ی آغازین هم به‌روز شد."],
  '1.9.275':["اگر برنامه دیر باز شود، پیام و دکمه‌ی «تلاش دوباره» نشان داده می‌شود."],
  '1.9.274':["عکس‌های جایگزین‌شده حالا تازه می‌شوند."],
  '1.9.272':["نام مجموعه‌ها در زبان انگلیسی، انگلیسی نشان داده می‌شود."],
  '1.9.271':["«محبوب‌ترین‌ها» ۳۰ والپیپر دارد و در همه‌ی دستگاه‌ها یک ترتیب نشان می‌دهد. خاموش‌کردن پیش‌نمایش زنده فقط تصویرهای کوچک را ثابت می‌کند."],
  '1.9.270':["در پیشنهاد تغییر پس‌زمینه زمان پیشنهاد بعدی نشان داده می‌شود و مجموعه‌ها داخل «علاقه‌مندی‌ها» انتخاب می‌شوند."],
  '1.9.269':["ویدیوهای «فعالیت اخیر» با روشن بودن پیش‌نمایش زنده پخش می‌شوند."],
  '1.9.268':["دسته‌های انتخابی شما در «اولویت دلخواه» حالا بالاتر نمایش داده می‌شوند."],
  '1.9.267':["گوشی فقط عمودی است و در تبلت و کامپیوتر والپیپر بزرگ در قاب عمودی موبایل دیده می‌شود."],
  '1.9.266':["متن اعلان‌های خودکار به‌روز شد."],
  '1.9.265':["خاموش کردن «پیش‌نمایش زنده» حالا همه‌ی کارت‌ها را ثابت می‌کند."],
  '1.9.264':["متن‌های باقی‌مانده‌ی فارسی در حالت انگلیسی اصلاح شد."],
  '1.9.263':['کارت‌های ویدیو پیش‌نمایش سبک‌تری بارگذاری می‌کنند.'],
  '1.9.262':['آیکن ناتیفیکیشن در نوار وضعیت دیگر مربع سفید نیست و نسخه‌ی آینه‌ی گیت‌هاب دیگر ناتیفیکیشن تکراری نمی‌فرستد.'],
  '1.9.261':['صفحهٔ ورود کوتاه‌تر و در انگلیسی کامل ترجمه شد، نشان ویدیو همه‌جا روی کارت‌ها آمد و گزینه‌ی «خودکار» پوسته از صفحه‌ی من حذف شد.'],
  '1.9.260':["«محبوب‌ترین‌ها» حالا واقعی و ثابت است: بر اساس پسند، دانلود و بازدید هر والپیپر در همان بازه مرتب می‌شود."],
  '1.9.259':["اگر کاور یک ویدیو بارگذاری نشود، به‌جای کادر «بارگذاری نشد» اولین فریم خود ویدیو نشان داده می‌شود."],
  '1.9.258':["دسته‌ی «سایر» دیگر کارت و برچسب ندارد؛ والپیپرهایش همچنان در خانه و محبوب‌ها دیده می‌شوند."],
  '1.9.257':["گزینه‌ی «خودکار» پوسته حذف شد؛ در شروع پوسته مطابق دستگاه است و بعد می‌توانید بین تیره و روشن جابه‌جا شوید."],
  '1.9.256':["دانلودها، علاقه‌مندی‌ها و مجموعه‌های ذخیره‌شده هر کدام جدا به سرور فرستاده می‌شوند."],
  '1.9.255':["اگر ورود با پیامک انجام نشود، علت خطا هم نشان داده می‌شود."],
  '1.9.254':["ورود با شماره‌ی همراه و کد پیامکی جای ورود با گوگل را گرفت."],
  '1.9.253':["مجموعه‌های رنگیِ «سرد» و «گرم» حذف شدند.","تشخیص رنگ صورتی بهتر شد: صورتیِ روشن و صورتیِ پررنگ هم در مجموعه‌ی «صورتی» می‌آیند."],
  '1.9.252':["اسپلش فقط یک‌بار، هنگام ورود به برنامه نشان داده می‌شود؛ بعد از به‌روزرسانی، بارگذاری دوباره یا برگشت از پس‌زمینه تکرار نمی‌شود.","پس‌زمینهٔ اسپلش دوباره مشکی ساده است.","صفحهٔ ورود: جملهٔ پایین کمی کوچک‌تر شد و «امکانات تازه را زودتر ببینید» بدون نقطه و کمی بالاتر آمد."],
  '1.9.250':["صفحهٔ والز پلاس: علامت + ویژگی‌ها کمی کوچک‌تر شد و فاصله‌اش با متن کمی بیشتر شد.","اسپلش: پس‌زمینه یک عکس بزرگ مثل صفحهٔ ورود است، کمی تیره و بدون بلر، فقط از عکس‌هایی که قبلاً روی دستگاه لود شده‌اند."],
  '1.9.249':["خبرنامه: ایمیل‌هایی که اخبار را روشن کرده‌اند در پایگاه‌داده ثبت می‌شوند و هر ایمیل پیوند لغو اشتراک دارد."],
  '1.9.248':["ویرایش مشخصات: گزینهٔ «اخبار والز را به ایمیلم بفرستید» به‌صورت پیش‌فرض روشن است (برای مهمان هم) و جملهٔ زیرش حذف شد.","دکمهٔ ذخیره مشخصات را در پایگاه‌دادهٔ اصلی هم ذخیره می‌کند، حتی برای ورود مهمان، همراه با شناسهٔ یکتای دستگاه و چند مشخصهٔ ساده‌ی دستگاه."],
  '1.9.247':["صفحهٔ ورود: «شرایط استفاده» در جملهٔ آخر لینک شد و صفحهٔ شرایط را باز می‌کند.","صفحهٔ والز پلاس: برچسب طرح‌ها (مثلاً «یک بار پرداخت برای همیشه») کمی کوچک‌تر شد و قاب دورش هم کوچک‌تر."],
  '1.9.246':["صفحهٔ والز پلاس: پس‌زمینهٔ دکمهٔ بستن (ضربدر) برداشته شد.","لوگو و جملهٔ «حتی بهتر» کمی بالاتر آمد.","علامت + ویژگی‌ها کمی بزرگ‌تر و ضخیم‌تر شد و فاصله‌اش با متن کمتر شد."],
  '1.9.245':["باز کردن لینک اشتراک‌گذاری: دیگر به‌خاطر به‌روزرسانی هنگام اسپلش صفحه دوباره لود نمی‌شود و به‌جای صفحه‌ی اصلی، همان تصویر باز می‌ماند.","یک لینک یا یک تصویر دوبار پشت‌سرهم باز نمی‌شود."],
  '1.9.286':["ورود حالا با حساب بازار انجام می‌شود.","وضعیت والز+ فقط بعد از خرید تأییدشده نمایش داده می‌شود.","بازیابی خرید فعال شد."],
  '1.9.287':["ورود فقط با حساب بازار انجام می‌شود."],
  '1.9.288':["«ادامه بدون حساب» دیگر شما را به‌عنوان کاربر واردشده نشان نمی‌دهد.","صفحه‌ی من: کاربری که وارد نشده با نام مهمان و دکمه‌ی ورود دیده می‌شود."],
  '1.9.289':["ویرایش مشخصات: روش ورود و نوع حساب نمایش داده می‌شود و ایمیل هم روی حسابتان ذخیره می‌ماند.","«والپیپر روز» شد «پیشنهاد روز» و میان‌برهای آیکن در حالت انگلیسی، انگلیسی شدند."],
  '1.9.290':["ویرایش مشخصات ساده‌تر شد؛ خبرنامه را هر وقت بخواهید از پیوند داخل خود ایمیل متوقف می‌کنید.","صفحه‌ی ورود: دکمه‌ی بازار به رنگ و نشان بازار درآمد و عکس‌های پشت بیشتر دیده می‌شوند."],
  '1.9.291':["صفحه‌ی «اولویت دلخواه» عنوان و توضیح کوتاه‌تری دارد."],
  '1.9.292':["صفحه‌ی ورود: فاصله‌ی متن و دکمه بیشتر شد و نشان بازار شبیه آیکن‌های برنامه شد."],
  '1.9.293':["پیشنهاد تغییر پس‌زمینه: «صرفه‌جویی در اینترنت» توضیح روشن‌تری دارد و گزینه‌ی صفحه‌ی قفل برداشته شد."],
  '1.9.294':["پیشنهاد تغییر پس‌زمینه: پیش‌فرض «هر چند وقت» حالا هر ۶ ساعت است."],
  '1.9.295':["صرفه‌جویی در اینترنت: وقتی روشن است، می‌گوید الان به چه وصل است و پیشنهاد می‌دهد یا نه."],
  '1.9.296':["صفحه‌ی من: دکمه‌ی مهمان حالا «ورود به حساب» است."],
  '1.9.297':["ویرایش مشخصات: تاریخ تولد را حالا با تقویم شمسی انتخاب می‌کنید.","«اولویت دلخواه» حالا «دسته‌های انتخابی» نام دارد."],
  '1.9.298':["نام پیش‌فرض حساب در زبان انگلیسی هم انگلیسی نشان داده می‌شود."],
  '1.9.299':["ورود با بازار حالا با یک بار زدن کامل می‌شود.","خرید والز+ حالا در صفحه‌ی پرداخت بازارپی انجام می‌شود."]
};
const vcmp=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0};
/* every release note after `from` up to `to`, newest first (v1.9.141); notes are short and general - the exact details live in CHANGELOG.md (a user who skipped releases sees all of them) */
function whatsItems(from,to){if(typeof window!=='undefined'&&window.LANG==='en')return[[to,['Bug fixes and performance improvements.']]];return Object.keys(WHATS).filter(k=>WHATS[k]&&WHATS[k].length&&(!from||vcmp(k,from)>0)&&vcmp(k,to)<=0).sort((a,b)=>vcmp(b,a)).map(k=>[k,WHATS[k]])}
function whatsHtml(v,from){const body=whatsItems(from,v).map(([k,L])=>`<p class="sub" style="padding:0 16px 4px;margin:0"><bdi dir="ltr">${pfa(k)}</bdi></p><ul class="wn" style="margin:0 16px 14px;padding:0;list-style:none;display:grid;gap:10px">${L.map(t=>`<li style="display:flex;gap:10px;align-items:flex-start"><span style="flex:none;width:7px;height:7px;border-radius:50%;background:var(--ac,#2ecc71);margin-top:9px"></span><span style="line-height:1.8">${t}</span></li>`).join('')}</ul>`).join('');return `<b>نسخه‌ی جدید والز</b><p class="sub" style="padding:0 16px 8px">تغییرات نسخه‌ی <bdi dir="ltr">${pfa(v)}</bdi></p><div style="max-height:52vh;overflow:auto;-webkit-overflow-scrolling:touch">${body}</div><div style="padding:0 16px"><button class="btn" data-act="shx2" style="width:100%">متوجه شدم</button></div>`}
/* shows the notes once, on the first start after an update. A first install only records the version. Waits while a sheet, the tour or a detail page is open. */
function whatsNew(){if(S.seenVer===APP_VER)return;if(!S.seenVer){S.seenVer=APP_VER;save();return}
 if(T||ui.sh||ui.d!=null){setTimeout(whatsNew,3000);return}
 const from=S.seenVer;S.seenVer=APP_VER;save();if(whatsItems(from,APP_VER).length){ui.sh={type:'whatsnew',v:APP_VER,from};sheet()}}
/* v1.9.173: Terms of use / Privacy policy open inside the app (a sheet), not in a new tab. The text is read from terms.html / privacy.html (same files the search engines see), cleaned and shown in the chosen language. System Back closes it like any sheet. */
const LGC={};
function legalClean(n){const OK={H1:1,H2:1,H3:1,P:1,UL:1,OL:1,LI:1,B:1,STRONG:1,I:1,EM:1,SPAN:1,DIV:1,SMALL:1,CODE:1,A:1,BLOCKQUOTE:1};let h='';
 n.childNodes.forEach(c=>{if(c.nodeType===3){h+=esc(c.nodeValue);return}if(c.nodeType!==1)return;const g=c.tagName;
  if(g==='BR'){h+='<br>';return}
  if(!OK[g]){if(!/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|NOSCRIPT|TEMPLATE|FORM|INPUT|BUTTON|SVG|TABLE)$/.test(g))h+=legalClean(c);return}
  let at='';
  if(g==='DIV'||g==='P'){const k=(c.getAttribute('class')||'').match(/\b(note|meta)\b/);if(k)at=` class="${k[1]}"`}
  if(g==='A'){const u=c.getAttribute('href')||'';
   if(/^(terms|privacy)\.html(#.*)?$/.test(u)){const d=u.indexOf('terms')===0?'terms':'privacy';at=` href="${d}.html" data-act="legal" data-d="${d}"`}
   else if(/^(https?:|mailto:)/i.test(u))at=` href="${esc(u)}" target="_blank" rel="noopener"`}
  const q=g.toLowerCase();h+=`<${q}${at}>${legalClean(c)}</${q}>`});
 return h}
function legalLoad(d){if(LGC[d]==='ld'||(LGC[d]&&LGC[d]!=='err'))return;LGC[d]='ld';
 fetch(d+'.html').then(r=>{if(!r.ok)throw 0;return r.text()}).then(x=>{const D=new DOMParser().parseFromString(x,'text/html'),o={};D.querySelectorAll('main[data-c]').forEach(m=>{o[m.getAttribute('data-c')]=legalClean(m)});if(!o.fa&&!o.en)throw 0;LGC[d]=o}).catch(()=>{LGC[d]='err'}).then(()=>{if(ui.sh&&ui.sh.type==='legal'&&ui.sh.d===d)sheet()})}
function legalHtml(s){const d=s.d,c=LGC[d],fa=s.l==='fa',
 hd=`<div class="lgh"><button class="ib2" data-act="shx2" aria-label="بستن">${ic('x')}</button><span class="sp"></span><span class="lgt"><button class="chip ${fa?'on':''}" data-act="legalang" data-l="fa">فارسی</button><button class="chip ${fa?'':'on'}" data-act="legalang" data-l="en">English</button></span></div>`;
 if(!c||c==='ld'){legalLoad(d);return hd+'<p class="sub c" style="padding:30px 16px">…</p>'}
 if(c==='err')return hd+`<p class="sub" style="padding:16px">بارگذاری نشد؛ اتصال اینترنت را بررسی کنید.</p><a class="shl" href="${d}.html" target="_blank" rel="noopener">باز کردن در مرورگر</a>`;
 const k=c[s.l]?s.l:(c.fa?'fa':'en');return hd+`<div class="lgb" lang="${k}" dir="${k==='fa'?'rtl':'ltr'}">${c[k]}</div>`}
function sheet(){regColourCols();const o=$('#sh'),s=ui.sh;if(s&&s.type==='auto'&&!WZME){lzMe().then(()=>sheet(),()=>toast('بارگذاری نشد؛ دوباره تلاش کنید',null,null,1));return}if(!s){if(!ui.ab)ui.ad=null;document.body.classList.remove('shopen');
if(!sheet.skip&&!o.hidden&&o.firstElementChild&&!matchMedia('(prefers-reduced-motion: reduce)').matches){if(!o.classList.contains('out')){o.classList.remove('in');o.classList.add('out');clearTimeout(sheet.t);sheet.t=setTimeout(()=>{if(!ui.sh){o.hidden=true;o.innerHTML='';o.classList.remove('out')}},260)}return}
sheet.skip=0;clearTimeout(sheet.t);o.classList.remove('out');o.hidden=true;o.innerHTML='';return}
clearTimeout(sheet.t);document.body.classList.toggle('shopen',!!s);const was=!o.hidden&&!o.classList.contains('out');o.classList.remove('out');o.hidden=false;o.classList.toggle('in',!was);let b='';
if(s.type==='new'||s.type==='name'){const nm=s.type==='name';b=`<b>${nm?'ویرایش نام':'مجموعه‌ی جدید'}</b><div style="padding:4px 16px 12px"><input id="cn" class="inp" maxlength="24" value="${nm&&S.user?esc(nmShow(S.user.name)):''}" placeholder="${nm?'نام شما':'نام مجموعه، مثلاً «شاهکارها»'}"></div><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="${nm?'setname':'mkcol'}" style="flex:1">${nm?'ذخیره':'ساخت'}</button></div>`}
else if(s.type==='sub'){const u=S.sub,ex=!!(u&&u.end&&u.end<=Date.now()),SL=t=>`<b style="font-size:12px;color:var(--mu);padding-top:14px">${t}</b>`;b=`<b>مدیریت حساب</b>`+(u?`<p class="sub" style="padding:0 16px">اشتراک والز+</p><div class="rows" style="padding:0 16px;margin:2px 0 6px"><div>${ic('layers')}<span>طرح اشتراک</span><b>${PN[u.plan]}</b></div><div>${ic('calendar')}<span>شروع اشتراک</span><b>${dstr(u.start)}</b></div><div>${ic('clock')}<span>${u.end?(!ex&&u.auto?'تمدید بعدی':'پایان اشتراک'):'مدت'}</span><b>${u.end?dstr(u.end):'همیشگی'}</b></div></div>`:`<p class="sub" style="padding:0 16px">اشتراک فعالی ندارید.</p>`)+(u&&u.end&&!ex&&u.auto?`<div class="subsep"></div><div class="rows" style="padding:0 16px"><div>${ic('refresh')}<span>تمدید خودکار</span><b>${u.auto?'روشن':'خاموش'}</b></div></div><p class="sub" style="padding:6px 16px 0">تمدید خودکار را در برنامه‌ی بازار، بخش اشتراک‌ها تغییر دهید.</p>`:'')+(u&&u.end?`<button data-act="subplan">${ic('layers')}تغییر یا تمدید طرح</button>`:`<button data-act="subplan">${ic('crown')}${u?'والز+':'دیدن پیشنهاد والز+'}</button>`)}

else if(s.type==='inst')b=`<b>نصب والز روی دستگاه</b><p class="sub" style="padding:0 16px 8px">${instHelp()}</p><div id="idg" style="padding:4px 0 12px"></div><div style="padding:0 16px"><button class="btn" data-act="shx2" style="width:100%">متوجه شدم</button></div>`;
else if(s.type==='setwp')b=`<b>تنظیم والپیپر</b><button data-act="setwp1">${ic('phone')}صفحه‌ی اصلی</button><button data-act="setwp2">${ic('lock')}صفحه‌ی قفل</button><button data-act="setwp3">${ic('layers')}هر دو صفحه</button>${ADP('setwp')}`;
else if(s.type==='pvsel')b=`<b>پیش‌نمایش والپیپر</b><button data-act="pvhome">${ic('phone')}پیش‌نمایش صفحه‌ی اصلی</button><button data-act="pvlock">${ic('lock')}پیش‌نمایش صفحه‌ی قفل</button>`;
else if(s.type==='clr'){const T={seen:['پاک‌کردن تصاویر دیده‌شده؟','تصاویر ذخیره‌شده و سابقه‌ی بازدیدها پاک می‌شود. در صورت نیاز، تصاویر دوباره بارگذاری می‌شوند.'],dl:['پاک‌کردن تصاویر دانلودشده؟','فهرست دانلودها پاک می‌شود. فایل‌هایی که در گالری گوشی‌تان ذخیره کرده‌اید پاک نمی‌شوند.'],all:['پاک‌کردن همه؟','تصاویر ذخیره‌شده، سابقه‌ی بازدیدها و فهرست دانلودها پاک می‌شود. علاقه‌مندی‌ها و مجموعه‌ها می‌مانند.']}[s.what];b=`<b>${T[0]}</b><p class="sub" style="padding:0 16px 12px">${T[1]}</p><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="clrok" data-w="${s.what}" style="flex:1">پاک‌کردن</button></div>`}
else if(s.type==='rst')b=`<b>ریست کلی کش برنامه؟</b><p class="sub" style="padding:0 16px 12px">تصاویر ذخیره‌شده، سابقه‌ی بازدیدها، فهرست دانلودها، فایل‌های ذخیره‌شده‌ی برنامه و نسخه‌ی آفلاین محتوا پاک می‌شود و برنامه دوباره باز می‌شود تا آخرین نسخه نصب شود. علاقه‌مندی‌ها، مجموعه‌ها، حساب و تنظیمات می‌مانند. تا پایان بارگذاری دوباره به اینترنت نیاز دارید.</p><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="rstok" style="flex:1">پاک‌کردن و راه‌اندازی دوباره</button></div>`
else if(s.type==='more'){const w=byId(s.wid);b=`<div class="si"><h3 class="stl">${esc(w.title)}</h3><div class="sdl">${ic('download')}${fa(dls(w))}</div><p class="sds" style="margin-top:6px">${wdesc(w)}</p><div class="sft2" data-date="${new Date(w.date||wdate(w)).toISOString()}"><div class="stg tg2">${wtags(w).map(t=>`<span class="chip">${t}</span>`).join('')}</div><button class="chip rpb" data-act="report">${ic('flag')}گزارش</button></div><button class="btn big" data-act="addcol" style="margin-top:18px">${ic('plus')}افزودن به مجموعه</button></div>`}
else if(s.type==='report'){const c=s.what==='col',R=RPT[c?'col':'wall'],sel=s.sel||[];b=`<b>${c?'گزارش این مجموعه؟':'گزارش این والپیپر؟'}</b><p class="sub" style="padding:0 16px 8px">پس از تأیید شما، برای بررسی به تیم والز ارسال می‌شود. اگر دوست دارید، نوع مشکل را هم انتخاب کنید (اختیاری، فقط یک گزینه).</p><div class="stg" style="padding:0 16px 14px">${R.map((t,i)=>`<button class="chip ${sel.includes(i)?'on':''}" data-act="rptsel" data-k="${i}">${t}</button>`).join('')}</div><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="rptok" style="flex:1">ارسال برای بررسی</button></div>${!c&&byId(s.ref)?`<div dir="ltr" class="uid rid">ID: ${byId(s.ref).uid||wuid(byId(s.ref))}</div>`:''}`}
else if(s.type==='whatsnew')b=whatsHtml(s.v,s.from);
else if(s.type==='legal')b=legalHtml(s);
else if(s.type==='restore')b=`<b>بازیابی خرید؟</b><p class="sub" style="padding:0 16px 12px">خریدهای بازارِ همین حساب دوباره از سرور بررسی می‌شود.</p><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="restok" style="flex:1">تأیید</button></div>`;
else if(s.type==='nask')b=`<b>اعلان‌ها را روشن کنید</b><p class="sub" style="padding:0 16px 12px">وقتی زمان تغییر خودکار والپیپر برسد یا خبر تازه‌ای باشد، والز با اعلان سیستم به شما خبر می‌دهد.</p><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="naskno" style="flex:1">الان نه</button><button class="btn" data-act="naskok" style="flex:1">روشن کردن</button></div>`;
else if(s.type==='nden')b=`<b>اعلان‌های والز خاموش است</b><p class="sub" style="padding:0 16px 12px">برای خبردار شدن از والپیپر جدید و تغییر خودکار والپیپر، اعلان‌ها را روشن کنید: تنظیمات گوشی ← برنامه‌ها ← والز ← اعلان‌ها (یا تنظیمات سایت در مرورگر ← اعلان‌ها ← اجازه).</p><div style="display:flex;gap:8px;padding:0 16px"><button class="btn" data-act="naskno" style="flex:1">متوجه شدم</button></div>`;
else if(s.type==='noff')b=`<b>اعلان‌های سیستم خاموش است</b><p class="sub" style="padding:0 16px 12px">وقتی والپیپر تازه‌ای بیاید یا زمان تغییر خودکار والپیپر برسد، والز با اعلان سیستم به شما خبر می‌دهد.</p><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="naskno" style="flex:1">الان نه</button><button class="btn" data-act="naskon" style="flex:1">روشن کردن</button></div>`;
else if(s.type==='logout')b=`<b>خروج از حساب؟</b><p class="sub" style="padding:0 16px 12px">برای استفاده از امکانات حساب باید دوباره وارد شوید.</p><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="logoutok" style="flex:1;background:#e5384f;color:#fff">خروج</button></div>`;
else if(s.type==='cedit')b=`<b>ویرایش مجموعه</b><button data-act="rncol">${ic('edit')}تغییر نام مجموعه</button><button class="dg" data-act="delcol">${ic('trash')}حذف مجموعه</button>`;
else if(s.type==='rncol'){const c=S.cols.find(c=>c.id===ui.fcol);b=`<b>تغییر نام مجموعه</b><div style="padding:4px 16px 12px"><input id="cn" class="inp" maxlength="24" value="${c?esc(c.name):''}" placeholder="نام مجموعه"></div><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="rnsave" style="flex:1">ذخیره</button></div>`}
else if(s.type==='delc'){const c=S.cols.find(c=>c.id===ui.fcol),on=!!ui.delfav;b=`<b>حذف مجموعه‌ی «${c?esc(c.name):''}»؟</b><p class="sub" style="padding:0 16px 8px">${on?'والپیپرهای این مجموعه از علاقه‌مندی‌ها هم پاک می‌شوند.':'والپیپرهای این مجموعه پاک نمی‌شوند و در «همه» می‌مانند.'}</p><button class="li lm" data-act="delfavt" style="padding:6px 16px 14px"><span class="ck${on?' on':''}">${on?ic('check'):''}</span><span style="flex:1;text-align:start">والپیپرها را از علاقه‌مندی‌ها هم حذف کنید</span></button><div style="display:flex;gap:8px;padding:0 16px"><button class="btn o" data-act="shx2" style="flex:1">انصراف</button><button class="btn" data-act="delcolok" style="flex:1;background:#e5384f;color:#fff">حذف</button></div>`}
else if(s.type==='cmenu')b=`<b>${s.ck!=null?(()=>{const c=CLR(),l=c&&c.names(s.ck,(COLOV.names||{})[s.ck]);return esc(l?(window.LANG==='en'?l.en:tl(l.fa)):s.ck)})():COL[s.c][0]}</b><button data-act="cshare">${ic('share')}اشتراک‌گذاری مجموعه</button><button data-act="report">${ic('flag')}گزارش مجموعه</button>`;
else if(s.type==='nset')b=NW.sheetHtml();
else if(s.type==='auto')b=`<div class="sthr"><b class="sht">پیشنهاد تغییر پس‌زمینه</b>${WZME.autoTog()}</div><div style="padding:0 16px 8px">${WZME.autoForm()}</div>`;
else{const w=byId(s.wid);b=`<b>افزودن «${esc(w.title)}» به مجموعه</b>`+(S.cols.filter(c=>!c.colour).length?S.cols.filter(c=>!c.colour).map(c=>{const on=c.ids.includes(w.id);return `<button data-act="tcol" data-cid="${c.id}">${ic('folder')}<span style="flex:1">${esc(c.name)}</span><span class="ck ${on?'on':''}">${on?ic('check'):''}</span></button>`}).join(''):'<p class="sub" style="padding:0 16px">هنوز مجموعه‌ای نساخته‌اید. همه‌ی علاقه‌مندی‌ها در «همه» نگهداری می‌شوند.</p>')+`<button data-act="newcol">${ic('plus')}مجموعه‌ی جدید</button><div style="padding:8px 16px 0"><button class="btn" data-act="shx2" style="width:100%">تأیید</button></div>`}
o.innerHTML=`<div class="sheet ${s.type==='more'?'info':s.type==='legal'?'lgs':''}" data-act="shx"><div><i class="gb"></i>${b}</div></div>`;if(s.type==='new'||s.type==='name'||s.type==='rncol')setTimeout(()=>{const i=$('#cn');i&&i.focus()},50);if(s.type==='inst')instDiag();requestAnimationFrame(()=>{const P=o.querySelector('.sheet>div');if(P&&s.type!=='legal'&&P.scrollHeight<=P.clientHeight+1)P.style.touchAction='none'})}
function mk(){const nm=($('#cn').value||'').trim();if(!nm)return bad('یک نام برای مجموعه بنویسید');
if(S.cols.some(c=>c.name===nm))return bad('مجموعه‌ای با این نام دارید');
if(!prem()&&S.cols.length>=3){toast('در نسخه‌ی رایگان فقط ۳ مجموعه می‌توانید بسازید','ارتقا','goprem',1);return}
const c={id:'c'+Date.now(),name:nm,ids:[]};S.cols.push(c);const wid=ui.sh.wid;if(wid){c.ids.push(wid);if(!S.favs.includes(wid))S.favs.push(wid)}
save();ui.sh=wid?{type:'pick',wid}:null;sheet();if(!wid){ui.fcol=c.id;if(ui.d==null)render()}toast('مجموعه‌ی «'+nm+'» ساخته شد')}
function rnCol(){const c=S.cols.find(c=>c.id===ui.fcol);if(!c)return;const nm=($('#cn').value||'').trim();if(!nm)return bad('یک نام برای مجموعه بنویسید');if(S.cols.some(x=>x.id!==c.id&&x.name===nm))return bad('مجموعه‌ای با این نام دارید');c.name=nm;save();ui.sh=null;sheet();render();toast('نام مجموعه تغییر کرد')}
function setName(){const nm=($('#cn').value||'').trim();if(!nm)return bad('نام نمی‌تواند خالی باشد');S.user.name=nmSave(nm);save();ui.sh=null;sheet();render()}
function pcFocus(){setTimeout(()=>{const i=$('#pcin');i&&i.focus()},30)}
function pcBad(m){const i=$('#pcin');if(i){i.classList.remove('shk');void i.offsetWidth;i.classList.add('shk');i.focus()}toast(m,null,null,1)}
function pcAdd(){const i=$('#pcin');if(!i)return;const t=i.value.replace(/\s+/g,' ').trim();if(t.length<2)return pcBad('نام دسته را بنویسید');
const pc=ui.pc||(ui.pc=[]),hit=CATS.find(c=>c[1]===t||c[0]===t);
if(hit){ui.pd=ui.pd||[...S.prefs];if(!ui.pd.includes(hit[0]))ui.pd.push(hit[0]);render();toast('این دسته از قبل هست و انتخاب شد');return}
if(pc.some(x=>x.toLowerCase()===t.toLowerCase()))return pcBad('این دسته را قبلاً اضافه کرده‌اید');
if(pc.length>=5)return pcBad('حداکثر ۵ دسته‌ی دلخواه می‌توانید اضافه کنید');
pc.push(t);render();pcFocus()}
function step(d){if(ui.d==null||ui.fs)return;ui.d=(ui.d+d+cur.length)%cur.length;ui.pv='';detail()}
async function dl(w,msg){wzEv('download');const B=$('.dlb');if(!navigator.onLine){toast('دانلود انجام نشد؛ اینترنت وصل نیست','تلاش دوباره','retrydl',1);return}
if(B){if(B.classList.contains('busy'))return;B.classList.add('busy')}
if(w.type==='video')toast('در حال دانلود ویدیو…');
let ok=false;try{const o=await origFile(w),a=document.createElement('a');a.href=URL.createObjectURL(o.blob);a.download='wallzz-'+w.id+'.'+o.ext;S.dlz[w.id]=o.blob.size;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
trackW(w,'download');if(!S.dl.includes(w.id))S.dl.unshift(w.id);save();ok=true;setWall.f=typeof File==='function'?new File([o.blob],a.download,{type:o.blob.type}):null;toast(msg||'دانلود شروع شد');if(B){B.classList.add('done');B.innerHTML=ic('check');setTimeout(()=>{B.classList.remove('done');B.innerHTML=ic('download')},1400)}}
catch(e){toast('دانلود انجام نشد','تلاش دوباره','retrydl',1)}
if(B)B.classList.remove('busy');return ok}
/* v1.9.114: share links use the static address structure (/w/<id>/, /collection/<slug>/) instead of hash routes. Hash links stay valid in the app but crawlers and link previews cannot read them. */
function siteRoot(){try{return new URL('./',baseUrl()).href.split('#')[0].split('?')[0]}catch(e){return 'https://wallzz.ir/'}}
function wallLink(id){return siteRoot()+'w/'+encodeURIComponent(String(id))+'/'}
function colorLink(k){return siteRoot()+'color/'+encodeURIComponent(String(k).replace(':','-'))+'/'}
function collLink(c){const sl=COLX[c]&&COLX[c][3];return sl?siteRoot()+'collection/'+encodeURIComponent(sl)+'/':siteRoot()+'#col-'+c+'-'+encodeURIComponent(COL[c][0])}
/* v1.9.174: share texts are laid out on lines with an emoji each. The link is passed separately (the share sheet puts it on its own line). */
/* v1.9.181: wallpaper share text, filled from the wallpaper itself:
   "پس‌زمینه طبیعت مناسب موبایل در والز ✨" + a second line "🌄 <link>". The noun comes from the type (image / video / 24-hour / dual / battery), the subject from its
   category (left out when the category name is already in the noun, or for "other"), the emoji from the category, else from the type. */
const WSHE={nature:'🌄',girls:'🌸',boys:'😎','3d':'🧊',live:'🎞️',couple:'💞',car:'🏎️',football:'⚽',messi:'🐐',ronaldo:'⚽',game:'🎮',gta:'🌆',abstract:'🎨',space:'🌌',minimal:'◽',neon:'💜',sunset:'🌅'},WSHT={img:'🖼️',video:'🎬','24h':'🕒',dual:'🌗',battery:'🔋'},
WSHN={img:'پس‌زمینه',video:'والپیپر زنده','24h':'پس‌زمینه ۲۴ ساعته',dual:'پس‌زمینه دوتایی',battery:'پس‌زمینه باتری‌نما'},WSHNE={img:'background',video:'live wallpaper','24h':'24-hour background',dual:'dual background',battery:'battery background'};
const wallShareEmoji=w=>WSHE[w.cat]||WSHT[w.type]||'✨';
const wallShareText=w=>{const ty=WSHN[w.type]?w.type:'img';let nm='';try{nm=w.cat&&w.cat!=='_other'?cname(w.cat):''}catch(e){}if(nm&&WSHN[ty].includes(nm))nm='';
 return LANG==='en'?'🌄 '+(nm?tl(nm)+' ':'')+WSHNE[ty]+' for mobile on Wallzz':'🌄 '+WSHN[ty]+(nm?' '+nm:'')+' مناسب موبایل در والز'};
const colShareText=c=>{const nm=COL[c][0]+(COLX[c]&&COLX[c][0]?' '+COLX[c][0]:'');return '📚 '+tl('مجموعه‌ی')+' '+nm+' '+tl('در والز:')};
function share(w){wzEv('share');withShare(SH=>shareWith(SH,w))}
async function shareWith(SH,w){SH.shareAny({title:tl(w.title)+' · '+'Wallzz',text:wallShareText(w),url:wallLink(w.id)})}
/* v1.9.159: the share code is a chunk. withShare() runs at once when it is loaded (keeps the tap's user activation for navigator.share), otherwise loads it first. */
let WZSHM=null,WZSHP=null,WZCM=null,WZCP=null;
function lzShare(){if(WZSHM)return Promise.resolve(WZSHM);return WZSHP||(WZSHP=import('./chunks/share.js?v='+APP_VER).then(m=>(WZSHM=m,m)).catch(e=>{WZSHP=null;throw e}))}
function lzCel(){if(WZCM)return Promise.resolve(WZCM);return WZCP||(WZCP=import('./chunks/celebrate.js?v='+APP_VER).then(m=>(WZCM=m,m)).catch(e=>{WZCP=null;throw e}))}
function withShare(fn){if(WZSHM)return fn(WZSHM);return lzShare().then(fn,()=>toast('بارگذاری نشد؛ دوباره تلاش کنید',null,null,1))}
const push=()=>ui.hist.push(ui.sub);
/* v1.9.20: the Wallzz+ button label is shared by the page template and the in-place plan switch */
function planCta(){return active()&&S.sub&&ui.plan===S.sub.plan?'عضو والز+ هستید':window.WZBazaar&&WZBazaar.inApp()?'ادامه':'خرید فقط در برنامه‌ی اندروید'}
function go(g){if(g==='notifs')ui.ntab='all';if(g==='premium'){ui.mos=null;ui.plan=2}if(g==='prefs'){ui.pd=[...S.prefs];ui.pc=[...(S.pcustom||[])]}if(g==='profile'&&S.user)ui.pf=pfOf(S.user);if(['home','popular','categories','favs','me'].includes(g)){ui.tab=g;ui.sub=null;ui.hist=[];if(g==='popular')setRange('month')}else{push();ui.sub=g}}

const SEL='[data-tab],[data-cat],[data-pcat],[data-range],[data-open],[data-act],[data-plan],[data-plansel],[data-pick],[data-theme-set],[data-lang-set],[data-fcol],[data-ntab],[data-fc],[data-go],[data-col],[data-ccol],[data-htab],[data-pref],[data-tpick],[data-sq],[data-sfill],[data-rt],[data-nopen],[data-ndel]';
document.addEventListener('click',e=>{const t=e.target.closest(SEL);if(!t)return;const D=t.dataset,w=cur[ui.d],a=D.act;let sc=0;
if(D.ndel){e.stopPropagation();NT.del(D.ndel);return}if(D.nopen){NT.open(D.nopen);return}
if(a){if(a==='shx'&&e.target!==t)return;
if(a==='legal'){e.preventDefault();const d=D.d==='privacy'?'privacy':'terms';if(LGC[d]==='err')delete LGC[d];ui.sh={type:'legal',d,l:LANG==='en'?'en':'fa'};sheet();return}
if(a==='legalang'){if(ui.sh&&ui.sh.type==='legal'){ui.sh.l=D.l==='en'?'en':'fa';sheet()}return}
if(a==='close'){if(ui.fs){fsGo(0);return}ui.d=null;ui.sh=null;ui.pv='';detail();render();if(ui.ab){ui.ab=0;ui.sh={type:'auto'};sheet()}else setTimeout(maybeIb,600)}
else if(a==='back'){ui.sub=ui.hist.pop()||null;render(1);scrollTo(0,0)}
else if(a==='nreadall')NT.readAll();else if(a==='nsys')NT.toggleSys();else if(a==='newws'){$('#toast').classList.remove('on');NW.open()}else if(a==='nwtog')NW.tog('nw');else if(a==='nset'){if(NCFG.on){ui.sh={type:'nset'};sheet()}}else if(a==='admin'){S.adm=true;save();location.href='admin.html'}else if(a==='notifs'){$('#toast').classList.remove('on');if(ui.d!=null||ui.sh){ui.ab=0;ui.d=null;ui.pv='';ui.sh=null;sheet();detail()}go('notifs');render(1);scrollTo(0,0)}
else if(a==='next')slide(1);else if(a==='prev')slide(-1);
else if(a==='unpv'){ui.pv='';detail()}
else if(a==='like'){if(isFav(w)){S.favs=S.favs.filter(x=>x!==w.id);S.cols.forEach(c=>c.ids=c.ids.filter(x=>x!==w.id));toast('از علاقه‌مندی‌ها حذف شد')}else{S.favs=[...S.favs,w.id]}save();detail();if(isFav(w)){const x=$('#dt [data-act=like] .i');x&&x.classList.add('pop');likeFx();heart()}/* v1.9.20: the page behind the viewer is not rebuilt on like (its list stays stable while the viewer is open); it refreshes when the viewer closes */return}
else if(a==='download')dl(w);else if(a==='share')share(w);
else if(a==='more'){ui.sh={type:'more',wid:w.id};sheet()}
else if(a==='setwp'){ui.sh={type:'setwp',wid:w.id};sheet()}
else if(a==='pvsel'){ui.sh={type:'pvsel',wid:w.id};sheet()}
else if(/^setwp[123]$/.test(a)){ui.sh=null;sheet();setWall(w,['روی صفحه‌ی اصلی','روی صفحه‌ی قفل','روی هر دو صفحه'][a[5]-1])}
else if(a==='openwp'){$('#toast').classList.remove('on');setWall.f&&navigator.share({files:[setWall.f]}).catch(e=>{if(!e||e.name!=='AbortError')toast('باز نشد؛ فایل را از گالری باز کنید',null,null,1)})}
else if(a==='pvhome'||a==='pvlock'){ui.pv=a==='pvhome'?'home':'lock';ui.sh=null;sheet();detail()}
else if(a==='author'){if(!w)return;const k=AU.indexOf(w.author);ui.ab=0;ui.d=null;ui.pv='';ui.sh=null;sheet();detail();push();ui.sub='author:'+k;render(1);scrollTo(0,0);return}
else if(a==='cauthor'){push();ui.sub='author:'+D.k;render(1);scrollTo(0,0);return}
else if(a==='cfav'&&D.ck!=null&&D.ck!==''){const k=D.ck,on=S.cfavc.includes(k);S.cfavc=on?S.cfavc.filter(x=>x!==k):[...S.cfavc,k];save();toast(on?'مجموعه از ذخیره‌شده‌ها حذف شد':'مجموعه ذخیره شد');t.classList.toggle('on',!on);return}
else if(a==='cfav'){const k=+D.c,on=S.cfav.includes(k);S.cfav=on?S.cfav.filter(x=>x!==k):[...S.cfav,k];save();toast(on?'مجموعه از ذخیره‌شده‌ها حذف شد':'مجموعه ذخیره شد');/* v1.9.20: only the heart changes - no page rebuild */t.classList.toggle('on',!on);return}
else if(a==='giftclaim'){S.gift={y:new Date().getFullYear(),until:Date.now()+864e5};save();toast('تولدتان مبارک! ۲۴ ساعت بدون تبلیغ');render()}
else if(a==='cmenu'){ui.sh=D.ck!=null&&D.ck!==''?{type:'cmenu',ck:D.ck}:{type:'cmenu',c:+D.c};sheet()}
else if(a==='cshare'){const c=ui.sh&&ui.sh.c,ck=ui.sh&&ui.sh.ck;ui.sh=null;sheet();withShare(SH=>{if(ck!=null&&ck!==''){const cl=CLR(),l=cl&&cl.names(ck,(COLOV.names||{})[ck]),nm=l?(window.LANG==='en'?l.en:tl(l.fa)):String(ck);SH.shareAny({title:nm+' · '+'Wallzz',text:'📚 '+tl('مجموعه‌ی')+' '+nm+' '+tl('در والز:'),url:colorLink(ck)});return}if(c==null||!COL[c]){SH.shareAny({title:tl('مجموعه')+' · '+'Wallzz',url:baseUrl()});return}const nm=COL[c][0]+(COLX[c]&&COLX[c][0]?' '+COLX[c][0]:'');SH.shareAny({title:nm+' · '+'Wallzz',text:colShareText(c),url:collLink(c)})})}
else if(a==='report'){const c=ui.sh&&ui.sh.type==='cmenu';ui.sh={type:'report',what:c?'col':'wall',ref:c?(ui.sh.ck!=null?ui.sh.ck:ui.sh.c):(w?w.id:null),sel:[]};sheet()}
else if(a==='rptsel'){const k=+D.k;ui.sh.sel=(ui.sh.sel||[]).includes(k)?[]:[k];sheet()}
else if(a==='rptok'){const r=ui.sh||{};S.reports=S.reports||[];S.reports.push({kind:r.what,ref:r.ref,reasons:(r.sel||[]).map(i=>RPT[r.what==='col'?'col':'wall'][i]),at:Date.now()});save();try{if(DB.cloudOn()){const c=r.what==='col',row={user_id:(S.user&&S.user.sbid)||null,kind:c?'collection':'wallpaper',ref:String(c?(COLX[r.ref]&&COLX[r.ref][2])||r.ref:r.ref),reason:(r.sel||[]).map(i=>RPT[c?'col':'wall'][i]).join(', ')||null},later=()=>BGS.q('reports',row);/* v1.9.79: offline or failed -> kept in the outbox and sent by Background Sync */if(navigator.onLine)SB.rest.post('reports',[row]).catch(later);else later()}}catch(e){}/* TODO(backend): POST /api/reports {kind, ref} */ui.sh=null;sheet();toast('گزارش برای بررسی ارسال شد؛ سپاس از کمکتان')}
else if(a==='addcol'){if(w){$('#toast').classList.remove('on');/* v1.9.22: tapping "Add to collection" also likes the wallpaper when it is not liked yet */if(!isFav(w)){S.favs=[...S.favs,w.id];save();detail();const x=$('#dt [data-act=like] .i');x&&x.classList.add('pop');likeFx()}ui.sh={type:'pick',wid:w.id};sheet()}}
else if(a==='newcol'){ui.sh={type:'new',wid:ui.sh?ui.sh.wid:null};sheet()}
else if(a==='mkcol')mk();else if(a==='setname')setName();
else if(a==='rename'){ui.sh={type:'name'};sheet()}
else if(a==='tcol'){const c=S.cols.find(c=>c.id===D.cid),id=ui.sh.wid;if(c.ids.includes(id))c.ids=c.ids.filter(x=>x!==id);else{c.ids.push(id);if(!S.favs.includes(id))S.favs.push(id)}save();sheet()}
else if(a==='shx'||a==='shx2'){ui.sh=null;sheet();if(ui.d==null)render()}
else if(a==='editcol'){ui.sh={type:'cedit'};sheet()}
else if(a==='rncol'){ui.sh={type:'rncol'};sheet()}
else if(a==='rnsave')rnCol()
else if(a==='delcol'){ui.delfav=false;ui.sh={type:'delc'};sheet()} else if(a==='delfavt'){ui.delfav=!ui.delfav;sheet()}
else if(a==='delcolok'){const dc=S.cols.find(c=>c.id===ui.fcol),rf=!!ui.delfav;ui.delfav=false;ui.sh=null;sheet();S.cols=S.cols.filter(c=>c.id!==ui.fcol);if(rf&&dc&&!dc.colour){const gone=new Set(dc.ids);S.favs=S.favs.filter(x=>!gone.has(x));S.cols.forEach(c=>{c.ids=c.ids.filter(x=>!gone.has(x))})}ui.fcol=null;save();render();toast(rf?'مجموعه و والپیپرهایش از علاقه‌مندی‌ها حذف شد':'مجموعه حذف شد؛ والپیپرها در «همه» می‌مانند')}
else if(a==='restore'){ui.sh={type:'restore'};sheet()}
else if(a==='restok'){ui.sh=null;sheet();window.WZBazaar&&WZBazaar.restore()}
else if(a==='bzlogin')WZBazaar.login();
 else if(a==='demologin'){afterLogin('بدون حساب ادامه دادید')}
else if(a==='chkupd'){if(ui.upd!=='checking')chkUpd()}else if(a==='reload'){location.reload()}else if(a==='logout'){ui.sh={type:'logout'};sheet()}
else if(a==='logoutok'||a==='logoutf'){
/* v1.9.300: signing out first sends what is not on the account yet; if that fails, the person decides */
if(a==='logoutok'&&S.user&&S.user.sbid&&SYNC.dirty()){ui.sh=null;sheet();toast('در حال ذخیره…');Promise.race([SYNC.flush(),new Promise(r=>setTimeout(r,8e3))]).catch(()=>0).then(ok=>{if(ok)signOutNow();else toast('مشخصات تازه هنوز روی حساب ذخیره نشده','خروج','logoutf',1)});return}
signOutNow()}
else if(a==='retry'){if(!navigator.onLine)toast('هنوز به اینترنت وصل نیستید',null,null,1);else{ui.sk=1;render()}}
else if(a==='opensearch'){push();ui.sv='';ui.sub='search';render(1);scrollTo(0,0);setTimeout(()=>{const i=$('#sq');i&&i.focus()},60);return}
else if(a==='sback'){ui.sub=ui.hist.pop()||null;render(1);scrollTo(0,0);return}
else if(a==='sclr'){ui.sv='';const i=$('#sq');if(i){i.value='';i.focus();i.closest('.srb').classList.remove('has')}$('#sl').innerHTML=histList('');return}
else if(a==='sgo'){const i=$('#sq');doSearch(i?i.value:'');return}
else if(a==='shclr'){S.sh=[];save();$('#sl').innerHTML=histList(ui.sv||'');return}
else if(a==='sedit'){ui.sv=ui.rq||'';ui.sub='search';render(1);scrollTo(0,0);setTimeout(()=>{const i=$('#sq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},60);return}
else if(a==='scats'){ui.tab='categories';ui.sub=null;ui.hist=[];render(1);scrollTo(0,0);return}
else if(a==='clearq'){ui.q='';render();if(t.closest('.sr')){const i=$('#q');i&&i.focus()}}
else if(a==='colfrom'){const k=D.c,c=CLR(),l=c&&c.label(k);if(!l)return;const ids=walls.filter(w=>inKey(w,k)).map(w=>w.id);if(!colourOn())return;if(!ids.length)return toast(tl('هنوز والپیپری با این رنگ نیست'));if(!prem()&&S.cols.length>=3){toast(tl('در نسخه‌ی رایگان فقط ۳ مجموعه می‌توانید بسازید'),tl('ارتقا'),'goprem',1);return}const cn=(COLOV.names||{})[k],base=(cn&&cn.n)||tl(l.fa);let nm=base;for(let i=2;S.cols.some(x=>x.name===nm);i++)nm=base+' '+fa(i);S.cols.push({id:'c'+Date.now(),name:nm,colour:k,ids:[]});save();toast(tl('مجموعه‌ی «')+nm+tl('» ساخته شد'));render()}
else if(a==='clearcat'){ui.cat=null;render()}else if(a==='clearpcat'){ui.pcat=null;render()}
else if(a==='gohome'){ui.tab='home';ui.sub=null;ui.hist=[];render(1);scrollTo(0,0)}
else if(a==='golog'||a==='goprem'||a==='adx'){ui.ab=0;ui.d=null;ui.pv='';detail();ui.sh=null;sheet();$('#toast').classList.remove('on');if(a==='golog'){push();ui.sub='login'}else go('premium');render(1);scrollTo(0,0)}
else if(a==='retrybuy'){$('#toast').classList.remove('on');const b=$('[data-plan]');b&&buy(b)}
else if(a==='retrylog'){$('#toast').classList.remove('on');const b=$('.lb');b&&b.click()}
else if(a==='retrydl'){$('#toast').classList.remove('on');w&&dl(w)}else if(a==='retrysh'){$('#toast').classList.remove('on');w&&share(w)}
else if(a==='pcadd')pcAdd();
else if(a==='pcdel'){ui.pc=(ui.pc||[]).filter((x,i)=>i!==+D.k);render();pcFocus()}
else if(a==='prefall'){ui.pd=CATS.map(c=>c[0]);render()}
else if(a==='prefnone'){ui.pd=[];render()}
else if(a==='prefok'){S.prefs=(ui.pd||[]).slice();const pc=(ui.pc||[]).slice(),sent=(S.psug||[]).map(x=>x.text),fresh=pc.filter(t=>!sent.includes(t));S.pcustom=pc;if(fresh.length){S.psug=(S.psug||[]).concat(fresh.map(t=>({text:t,at:Date.now()})));/* TODO(backend): POST /api/category-suggestions {texts} */}ui.pd=null;ui.pc=null;save();goBack();toast(fresh.length?'ذخیره شد؛ دسته‌ی پیشنهادی شما ارسال شد':(S.prefs.length||pc.length?'ذخیره شد':'ذخیره شد؛ همه‌ی دسته‌ها نمایش داده می‌شوند'));return}
else if(a==='prefno'){ui.pd=null;ui.pc=null;goBack();return}
else if(a==='clrask'){ui.sh={type:'clr',what:D.w};sheet();return}
else if(a==='clrok'){clr(D.w);ui.sh=null;sheet();render();toast({seen:'تصاویر ذخیره‌شده و سابقه‌ی بازدیدها پاک شد',dl:'فهرست دانلودها پاک شد',all:'تصاویر ذخیره‌شده، سابقه‌ی بازدیدها و فهرست دانلودها پاک شد'}[D.w]||'پاک شد');return} else if(a==='rstask'){ui.sh={type:'rst'};sheet();return} else if(a==='rstok'){appCacheReset();return}
else if(a==='liveset'){S.live=S.live===false;save();document.body.classList.toggle('nolive',S.live===false);render();document.querySelectorAll('video[data-lv]').forEach(v=>{vio.unobserve(v);vio.observe(v)})}
else if(a==='autoset'){const A=ui.ad;if(!A)return;if(D.v==='t')A[D.k]=!A[D.k];else if(D.k==='cols'||D.k==='types'){const L=A[D.k]||[];A[D.k]=!D.v?[]:L.includes(D.v)?L.filter(x=>x!==D.v):[...L,D.v]}else A[D.k]=D.v;if(ui.sh&&ui.sh.type==='auto')sheet()}
else if(a==='autosave'){const N=ui.ad;if(!N)return;const O=S.auto,onCh=!!N.on!==!!O.on,evCh=N.every!==O.every;if(N.src!==O.src||String(N.cols)!==String(O.cols)||String(N.types||'')!==String(O.types||''))O.nid=null;['on','every','src','wifi','lock'].forEach(k=>O[k]=N[k]);O.cols=N.cols.slice();O.types=(N.types||[]).slice();O.wv=1;O.lv=1;save();if(O.on&&(onCh||evCh))AUTON.arm();else AUTON.toSW();ui.ad=null;ui.sh=null;sheet();if(ui.d==null)render();toast(onCh?(O.on?'تغییر خودکار پس‌زمینه فعال شد':'تغییر خودکار پس‌زمینه خاموش شد'):'تنظیمات تغییر خودکار ذخیره شد');if(onCh&&O.on)AUTON.ask();return}
else if(a==='autonext'){$('#toast').classList.remove('on');nextWall();return}
else if(a==='naskno'){ui.sh=null;sheet()}
else if(a==='naskok'){ui.sh=null;sheet();AUTON.ask()}
else if(a==='naskon'){ui.sh=null;sheet();NT.toggleSys()}
else if(a==='autosheet'){ui.ad=null;ui.sh={type:'auto'};sheet();return}
else if(a==='autoprev'){ui.ab=!!(ui.sh&&ui.sh.type==='auto');ui.sh=null;sheet();const w=pickWall();if(w){S.auto.last=w.id;ui.pv='';ui.fs=1;openWall([w],0,'پس‌زمینه‌ی بعدی');requestAnimationFrame(showFab)}return}
else if(a==='avrm'){if(ui.pf){ui.pf.av='';render()}}
else if(a==='pfno'){ui.pf=null;goBack();return}
else if(a==='pfok'){const f=ui.pf,nm=(f.name||'').trim();if(!nm){toast('نام نمی‌تواند خالی باشد',null,null,1);return}if(bdPart()){toast('روز، ماه و سال تولد را کامل انتخاب کنید',null,null,1);return}if(f.birth&&(!(new Date(f.birth)<=new Date())||f.birth<'1900-01-01')){toast('تاریخ تولد معتبر نیست',null,null,1);return}
let em=S.user.email,ph=S.user.phone;if(S.user.method==='phone'){const d=String(f.phone||'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[\s-]/g,'');if(!/^09\d{9}$/.test(d)){toast('شماره‌ی همراه معتبر نیست؛ مثل ۰۹۱۲۳۴۵۶۷۸۹',null,null,1);return}ph=d}else if(S.user.method==='google'){em=S.user.email}else{const e2=String(f.email||'').trim();if(e2&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e2)){toast('ایمیل معتبر نیست؛ مثل name@example.com',null,null,1);return}em=e2}
const was=S.user.news!==false&&!!S.user.email;/* v1.9.290: no switch any more. Adding an address turns the newsletter on, removing it turns it off; an unsubscribe made from an e-mail stays */if(S.user.method!=='phone')f.news=em?(S.user.email?S.user.news!==false:true):false;const emCh=S.user.method!=='phone'&&em!==S.user.email;{const o=f.o||{},ch={};if(nm!==o.name)ch.name=1;if((f.birth||'')!==o.birth)ch.birth=1;if((f.av||'')!==o.av)ch.avatar=1;if(emCh)ch.email=1;if(f.news!==was)ch.news=1;SYNC.touch(ch)}S.user.name=nmSave(nm);S.user.birth=f.birth||'';if(f.av)S.user.avatar=f.av;else delete S.user.avatar;S.user.news=f.news;if(S.user.method==='phone')S.user.phone=ph;else S.user.email=em;save();ui.pf=null;/* pull first: it brings an unsubscribe made from an e-mail, so this save cannot undo it */(S.user.sbid?SYNC.pull().catch(async e=>{SYNC.retry();await SYNC.run();throw e}):Promise.resolve()).catch(e=>{if(navigator.onLine&&SYNC.dirty())toast('هنوز روی حساب ذخیره نشده؛ دوباره تلاش می‌کنیم (کد: '+(e&&e.status||'net')+')',null,null,1)}).then(()=>DEVP.save()).catch(()=>{});if((was!==f.news||emCh)&&S.user.email)newsSync(S.user.email,f.news);goBack();toast(!navigator.onLine&&S.user.sbid?'روی این دستگاه ذخیره شد؛ با وصل شدن اینترنت همگام می‌شود':was===f.news?'مشخصات ذخیره شد':f.news?'مشخصات ذخیره شد و به خبرنامه اضافه شدید':'مشخصات ذخیره شد و از خبرنامه خارج شدید');return}
else if(a==='golog'){push();ui.sub='login';render(1);scrollTo(0,0);return}
else if(a==='subm'){ui.sh={type:'sub'};sheet()}
else if(a==='tour')startTour(1);else if(a==='tnext')tourNext();else if(a==='tskip')tourEnd(1);
else if(a==='install'||a==='ibgo'){ib(0);doInstall()}else if(a==='ibno')ibSnooze();
else if(a==='copyln'){const u=baseUrl()+'#today';copyText(u).then(ok=>ok?toast('پیوند میان‌بر کپی شد'):toast('کپی نشد؛ دوباره امتحان کنید',null,null,1))}
else if(a==='subplan'){ui.sh=null;sheet();go('premium');render(1);scrollTo(0,0)}
return}
if('open'in D){ui.src='';ui.d=+D.open;const v=cur[ui.d];S.recent=[v.id,...S.recent.filter(x=>x!==v.id)].slice(0,10);S.seen[v.id]=art(v).length;save();detail();/* v1.9.179: a card tap opens the normal viewer (neighbours can be slid); full size is reached by swiping down (growIn() is no longer called here) */return}
if('tab'in D){const same=ui.tab===D.tab,root=same&&!ui.sub&&tabIsRoot(D.tab);ui.tab=D.tab;ui.sub=null;ui.hist=[];if(same)tabRoot(D.tab);if(D.tab==='popular')setRange('month');if(root){scrollTo({top:0,behavior:'smooth'});return}sc=1}
else if('go'in D){go(D.go);sc=1}
else if('sq'in D){doSearch(D.sq);return}
else if('sfill'in D){ui.sv=D.sfill;const i=$('#sq');if(i){i.value=D.sfill;i.focus();i.setSelectionRange(i.value.length,i.value.length);i.closest('.srb').classList.add('has')}$('#sl').innerHTML=histList(D.sfill);return}
else if('rt'in D){ui.rt=D.rt;ui.sx=0}
else if('pick'in D){push();ui.sub='cat:'+D.pick;sc=1}
else if('tpick'in D){push();ui.sub='tcat:'+D.tpick;sc=1}
else if('col'in D){push();ui.sub='col:'+D.col;sc=1}
else if('ccol'in D){push();ui.sub='color:'+D.ccol;sc=1}
else if('fc'in D){push();ui.fcol=D.fc||null;ui.sub='favs';sc=1}
else if('htab'in D){const o=HT.findIndex(t=>t[0]===ui.htab),n=HT.findIndex(t=>t[0]===D.htab);ui.sx=n>o?-30:30;ui.sw=o!==n;ui.htab=D.htab;ui.cat=null}
else if('color'in D)ui.color=D.color||'';
else if('cat'in D)ui.cat=D.cat||null;
else if('pcat'in D)ui.pcat=D.pcat||null;
else if('range'in D)setRange(D.range);
else if('fcol'in D)ui.fcol=D.fcol||null;
else if('ntab'in D)ui.ntab=D.ntab==='unread'?'unread':'all';
else if('pref'in D){ui.pd=ui.pd||[...S.prefs];ui.pd=ui.pd.includes(D.pref)?ui.pd.filter(x=>x!==D.pref):[...ui.pd,D.pref]}
else if('plansel'in D){/* v1.9.20: choosing a plan only moves the highlight + button label; the page (backdrop, animations) is not rebuilt */ui.plan=+D.plansel;hap('soft');document.querySelectorAll('.pm .pl[data-plansel]').forEach(b=>b.classList.toggle('on',+b.dataset.plansel===ui.plan));const cb=document.querySelector('.pm .btn.big[data-plan]');if(cb)cb.textContent=planCta();return}
else if('langSet'in D){if(D.langSet!==LANG){S.lang=D.langSet;save();location.reload()}return}
else if('themeSet'in D){const f=()=>{S.theme=D.themeSet;save();applyTheme();render()};document.startViewTransition?document.startViewTransition(f):f();return}
else if('plan'in D){if(active()&&S.sub&&ui.plan===S.sub.plan)toast('شما همین حالا عضو والز+ هستید');else{buy(t);return}}
render(sc);if(sc)scrollTo(0,0)});
document.addEventListener('input',e=>{if(e.target.id==='q'){ui.q=e.target.value;e.target.closest('.sr').classList.toggle('has',!!ui.q);$('#hb').innerHTML=homeBody();keepScroll($('#hb'));watchMore()}if(e.target.id==='pn'&&ui.pf)ui.pf.name=e.target.value;if(e.target.id==='pe'&&ui.pf){ui.pf.email=e.target.value;const o=$('#peo');if(o)o.hidden=!!e.target.value}if(e.target.id==='pt'&&ui.pf)ui.pf.phone=e.target.value;if(ui.pf&&['pb','jd','jm','jy'].includes(e.target.id)){if(e.target.id==='pb')ui.pf.birth=e.target.value;else bdPick();const g=$('#gc');if(g)g.innerHTML=giftCard(ui.pf.birth);}if(ui.pf&&['pn','pe','pt','pb','jd','jm','jy'].includes(e.target.id))pfLive();if(e.target.id==='cn'){e.target.classList.remove('bad');const x=$('#ce');x&&x.remove()}});
document.addEventListener('keydown',e=>{if(e.target.id==='pcin'&&e.key==='Enter'){e.preventDefault();pcAdd();return}if(e.target.id==='cn'&&e.key==='Enter'){ui.sh.type==='name'?setName():ui.sh.type==='rncol'?rnCol():mk();return}if(ui.d==null||ui.sh)return;if(e.key===(RTL?'ArrowLeft':'ArrowRight'))slide(1);else if(e.key===(RTL?'ArrowRight':'ArrowLeft'))slide(-1);else if(e.key==='Escape'){ui.d=null;ui.pv='';detail();render();if(ui.ab){ui.ab=0;ui.sh={type:'auto'};sheet()}}});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(ui.tab==='me'&&!ui.sub)render()})}catch(e){}
/* v1.9.72: page pinch-zoom is allowed (accessibility); it stays blocked only while the wallpaper viewer or a sheet is open (the v1.9.37 behaviour) */
['gesturestart','gesturechange','gestureend'].forEach(n=>document.addEventListener(n,e=>{if(ui.d!=null||ui.sh)e.preventDefault()},{passive:false}));
document.addEventListener('touchmove',e=>{if((ui.d!=null||ui.sh)&&e.touches&&e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
/* v1.9.41: drag a bottom menu down to close it */
(()=>{const o=$('#sh');if(!o)return;let P=null,Sh=null,y0=0,dy=0,on=0,mv=0,ly=0,lt=0,vy=0,kind='';
const base=()=>Sh.classList.contains('info')?.32:.55;
const start=(y,tg,k)=>{if(!ui.sh||o.classList.contains('out'))return;P=o.querySelector('.sheet>div');Sh=o.querySelector('.sheet');if(!P||!P.contains(tg))return;if(tg.closest&&tg.closest('input,textarea,select'))return;if(k==='m'&&!tg.closest('.gb'))return;y0=ly=y;lt=Date.now();dy=0;vy=0;on=1;mv=0;kind=k};
const move=(y,e)=>{if(!on)return;const d=y-y0;if(!mv){if(Math.abs(d)<6)return;if(d<0||P.scrollTop>0){on=0;return}mv=1;P.style.animation='none';Sh.style.animation='none';P.style.transition=Sh.style.transition='none'}
if(e.cancelable)e.preventDefault();dy=Math.max(0,d);const n=Date.now();if(n>lt){vy=(y-ly)/(n-lt);ly=y;lt=n}P.style.transform='translateY('+dy+'px)';Sh.style.background='rgba(0,0,0,'+(base()*Math.max(0,1-dy/Math.max(200,P.offsetHeight))).toFixed(3)+')'};
const end=()=>{if(!on)return;on=0;if(!mv)return;mv=0;const h=P.offsetHeight||300,Pp=P,Ss=Sh;
if(dy>Math.min(120,h*.35)||(vy>.7&&dy>24)){Pp.style.transition='transform .24s cubic-bezier(.4,0,.9,.6)';Ss.style.transition='background .24s';Pp.style.transform='translateY(100%)';Ss.style.background='rgba(0,0,0,0)';setTimeout(()=>{if(!ui.sh||!o.contains(Pp))return;ui.sh=null;sheet.skip=1;sheet();if(ui.d==null)render()},240)}
else{Pp.style.transition='transform .28s cubic-bezier(.2,.9,.3,1)';Ss.style.transition='background .28s';Pp.style.transform='';Ss.style.background='';setTimeout(()=>{Pp.style.transition='';Ss.style.transition=''},300)}};
o.addEventListener('touchstart',e=>{if(e.touches.length===1)start(e.touches[0].clientY,e.target,'t')},{passive:true});
o.addEventListener('touchmove',e=>{if(e.touches.length===1)move(e.touches[0].clientY,e)},{passive:false});
o.addEventListener('touchend',end);o.addEventListener('touchcancel',end);
o.addEventListener('mousedown',e=>{if(e.button===0)start(e.clientY,e.target,'m')});
document.addEventListener('mousemove',e=>{if(on&&kind==='m')move(e.clientY,e)});
document.addEventListener('mouseup',()=>{if(kind==='m')end()})})();
function showFab(){const f=$('#dt .fab');if(!f)return;f.classList.add('on');clearTimeout(showFab.t);showFab.t=setTimeout(()=>f.classList.remove('on'),4500)}
/* v1.9.205: tap / click on the big picture. Normal view: it grows to full screen with the same animation as the swipe down (fsGo(1)).
   Full screen: it shrinks back (fsGo(0)). The grow waits 260 ms so that a double tap (like) still works: a second click cancels it. A swipe, a hold or a button never counts (fxNoClick / closest). */
let tapT=0;
document.addEventListener('click',e=>{if(ui.d==null||ui.sh||ui.pv||busy||fx)return;const t=e.target;if(!t||!t.closest||!t.closest('[data-main]')||t.closest('button,label,input,a,.fab,.dad'))return;
if(ui.fs){clearTimeout(tapT);tapT=0;fsGo(0);return}
/* v1.9.223: the second tap of a double tap likes by itself (it no longer depends on the browser's dblclick event, which only fires within its own, shorter or longer, interval) and the wait before full screen is 420 ms, so a slow double tap is never taken for a single tap */
if(tapT){clearTimeout(tapT);tapT=0;dtLike();return}
tapT=setTimeout(()=>{tapT=0;if(ui.d!=null&&!ui.fs&&!fx&&!ui.sh&&!ui.pv&&!busy)fsGo(1)},420)});
let dtAt=0;function dtLike(){if(Date.now()-dtAt<600)return;dtAt=Date.now();const w=cur[ui.d];if(!w)return;if(!isFav(w)){S.favs=[...S.favs,w.id];save();detail();const x=$('#dt [data-act=like] .i');x&&x.classList.add('pop');likeFx()}heart()}
document.addEventListener('dblclick',e=>{if(ui.d==null||ui.sh||ui.fs||fx||!e.target.closest('[data-main]'))return;dtLike()});
document.addEventListener('pointerdown',e=>{const t=e.target.closest('.btn,.lb,.chip,.pill,.pl,.dlb');if(!t)return;const r=t.getBoundingClientRect(),z=Math.max(r.width,r.height),d=document.createElement('span');d.className='rp';d.style.cssText=`width:${z}px;height:${z}px;left:${e.clientX-r.left-z/2}px;top:${e.clientY-r.top-z/2}px`;t.appendChild(d);setTimeout(()=>d.remove(),600)});
/* v1.9.259: when the picture of a video fails to load (no cover yet, or its file is missing), the first frame of the video itself is shown instead of the "could not load" box. */
 const wallKey=u=>String(u||'').split('?')[0].replace(/-(?:av-)?w(?:360|720|1080)\.(?:webp|avif)$/,'');
 function vidFall(img){try{if(img.dataset.vf)return false;const k=wallKey(img.currentSrc||img.src);if(!k)return false;const w=walls.find(x=>x.type==='video'&&(MEDIA[x.id]||{}).video&&wallKey(art(x))===k);if(!w)return false;img.dataset.vf=1;const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='metadata';v.setAttribute('aria-hidden','true');v.className=img.className;v.style.cssText='width:100%;height:100%;object-fit:cover;display:block';v.src=MEDIA[w.id].video+'#t=0.1';v.onloadeddata=()=>{const p=v.closest('.rc');p&&p.classList.add('imok')};v.onerror=()=>{const p=v.closest('.card,.rc,.wide,.tall,.pk');p&&p.classList.add('err')};img.replaceWith(v);return true}catch(x){return false}}
 addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'){if(vidFall(t))return;const p=t.closest('.card,.rc,.wide,.tall,.pk');p&&p.classList.add('err')}},true);
addEventListener('offline',()=>{net();render()});addEventListener('online',()=>{net();toast('اینترنت وصل شد');render()});
const Wd=c=>{const m=c&&c.querySelector('.pk[data-main]');return m?m.offsetWidth*.92+26:1};
function lay(dx){const c=$('#dt .car');if(!c)return;const w=Wd(c);c.querySelectorAll('.pk').forEach(p=>{const o=+p.style.getPropertyValue('--o'),x=o+dx/w,a=Math.min(1,Math.abs(x));p.style.transform=`translateX(calc(-50% + ${x*w}px)) scale(${1-.16*a})`;p.style.opacity=1-.3*a;p.style.zIndex=a<.5?2:1})}
let busy=0;function slide(d){const c=$('#dt .car');if(fx)return;if(!c||ui.d==null||ui.fs||cur.length<2){lay(0);return}if(busy)return;busy=1;c.classList.remove('drag');lay(d*(RTL?1:-1)*Wd(c));setTimeout(()=>{busy=0;step(d)},360)}
let dg=null,mv=0;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('#dt .car');if(!c||ui.sh||ui.pv||ui.fs||busy||fx)return;dg={x:e.clientX,t:Date.now(),id:e.pointerId};mv=0});
document.addEventListener('pointermove',e=>{if(!dg||e.pointerId!==dg.id)return;const dx=e.clientX-dg.x;if(Math.abs(dx)>6&&!mv){const c=$('#dt .car');c&&c.setPointerCapture&&c.setPointerCapture(e.pointerId)}mv=Math.max(mv,Math.abs(dx));if(mv>6){const c=$('#dt .car');c&&c.classList.add('drag');lay(dx)}});
const pend=e=>{if(!dg||e.pointerId!==dg.id)return;const dx=e.clientX-dg.x,v=Math.abs(dx)/(Date.now()-dg.t+1),c=$('#dt .car');dg=null;if(!c)return;c.classList.remove('drag');if(mv<=6)return;if(Math.abs(dx)>Wd(c)*.25||(v>.5&&Math.abs(dx)>30))slide((dx>0?1:-1)*(RTL?1:-1));else lay(0)};
document.addEventListener('pointerup',pend);document.addEventListener('pointercancel',pend);
document.addEventListener('click',e=>{if(mv>6&&e.target.closest('#dt .car')){e.stopPropagation();e.preventDefault();mv=0}},true);
/* v1.9.11: swipe down = full-screen preview (Set wallpaper button stays visible), swipe up = back; the top checkbox hides every label/button over the image */
/* v1.9.24: interactive full-screen preview.
   fx = one gesture / settle animation: n = the picture's normal box, f = its full-screen box (both measured, viewport px), p = progress 0..1.
   The picture's box is interpolated on every pointer move (so it follows the finger), the controls slide / fade with the same p, and on release it
   settles (ease-out) to the nearer state. The .fs class is switched only at the very end, from the exact same box, so there is no visual jump. */
var fx=null,fxNoClick=0;
const FXK=['left','top','width','height','maxWidth','aspectRatio','transform','borderRadius','zIndex'];
const fxRM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const fxC=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function fxGeo(o,from){const car=o.querySelector('.car'),pk=car&&car.querySelector('.pk[data-main]');if(!pk)return null;const fab=car.querySelector('.fab');
o.classList.add('fdrag');car.classList.remove('drag');lay(0);
const had=o.classList.contains('fs'),rd=()=>{const r=pk.getBoundingClientRect(),c=car.getBoundingClientRect(),fo=fab?fab.style.transform:'';let fy=0;if(fab){fab.style.transform='translate(-50%,0)';fy=fab.getBoundingClientRect().top;fab.style.transform=fo}return{x:r.left,y:r.top,w:r.width,h:r.height,cx:c.left,cy:c.top,fy,rad:parseFloat(getComputedStyle(pk).borderTopLeftRadius)||0}};
const a=rd();o.classList.toggle('fs',!had);const b=rd();o.classList.toggle('fs',had);
const n=had?b:a,f=had?a:b,st=had?f:n;
return{from,n,f,ox:st.cx,oy:st.cy,p:from?1:0,on0:!!(fab&&fab.classList.contains('on')),base:from?f.fy:n.fy,raf:0,settle:0}}
function fxBegin(from){const o=$('#dt');if(!o||ui.d==null||fx)return false;clearTimeout(fxEnd.t);o.classList.remove('fsx-in','fsx-out');const g=fxGeo(o,from);if(!g){o.classList.remove('fdrag');return false}fx=g;fxSet(g.p);return true}
function fxSet(p){const g=fx,o=$('#dt');if(!g||!o)return;const car=o.querySelector('.car'),pk=car&&car.querySelector('.pk[data-main]');if(ui.d==null||!pk){fxAbort();return}
p=fxC(p);g.p=p;const n=g.n,f=g.f,s=pk.style;
s.left=(n.x+(f.x-n.x)*p-g.ox).toFixed(2)+'px';s.top=(n.y+(f.y-n.y)*p-g.oy).toFixed(2)+'px';s.width=(n.w+(f.w-n.w)*p).toFixed(2)+'px';s.height=(n.h+(f.h-n.h)*p).toFixed(2)+'px';
s.maxWidth='none';s.aspectRatio='auto';s.transform='none';s.borderRadius=(n.rad*(1-p)).toFixed(2)+'px';s.zIndex='3';
const dh=o.querySelector('.dh'),ctl=o.querySelector('.ctl'),dad=o.querySelector('.dad'),fab=car.querySelector('.fab');
if(!g.from){const k=fxC(1-p*1.8);if(dh){dh.style.opacity=k;dh.style.transform=`translateY(${(-(1-k)*18).toFixed(1)}px)`}[ctl,dad].forEach(e=>{if(e){e.style.opacity=k;e.style.transform=`translateY(${((1-k)*46).toFixed(1)}px)`}});
car.querySelectorAll('.pk:not([data-main])').forEach(e=>{e.style.opacity=(.7*fxC(1-p*2.2)).toFixed(3)})}
else if(dh){const k=fxC(p*2.2-1.2);dh.style.opacity=k;dh.style.transform=`translateY(${(-(1-k)*14).toFixed(1)}px)`}
if(fab){const o0=g.on0?1:0,sy=g.on0?0:24,sc=g.on0?1:.9;fab.style.opacity=(o0+(1-o0)*p).toFixed(3);fab.style.transform=`translate(-50%,${(n.fy+(f.fy-n.fy)*p-g.base+sy*(1-p)).toFixed(2)}px) scale(${(sc+(1-sc)*p).toFixed(4)})`}}
function fxClean(o){const car=o.querySelector('.car'),pk=car&&car.querySelector('.pk[data-main]');if(pk)FXK.forEach(k=>pk.style[k]='');
o.querySelectorAll('.dh,.ctl,.dad,.fab').forEach(e=>{e.style.opacity='';e.style.transform=''});car&&car.querySelectorAll('.pk:not([data-main])').forEach(e=>{e.style.opacity=''})}
function fxAbort(){const o=$('#dt'),g=fx;fx=null;if(g)cancelAnimationFrame(g.raf);if(o){fxClean(o);o.classList.remove('fdrag','fsx-in','fsx-out')}}
function fxEnd(on){const g=fx,o=$('#dt');fx=null;if(g)cancelAnimationFrame(g.raf);if(!o)return;const was=!!ui.fs;
fxClean(o);ui.fs=on?1:0;if(!on)ui.fh=0;o.classList.toggle('fs',!!ui.fs);o.classList.toggle('fh',!!ui.fh);const cb=o.querySelector('.fsc input');if(cb)cb.checked=!!ui.fh;
lay(0);void o.offsetWidth;
if(!!on!==was){o.classList.remove('fsx-in','fsx-out');o.classList.add(on?'fsx-in':'fsx-out');clearTimeout(fxEnd.t);fxEnd.t=setTimeout(()=>o.classList.remove('fsx-in','fsx-out'),460)}
requestAnimationFrame(()=>{if(!fx)o.classList.remove('fdrag')})}
function fxAnim(to,done){const g=fx;if(!g)return;cancelAnimationFrame(g.raf);g.settle=1;const p0=g.p,d=Math.abs(to-p0);
if(fxRM()||d<.002){fxSet(to);done();return}
const t0=performance.now(),T=170+d*190,step=t=>{if(fx!==g)return;const k=fxC((t-t0)/T);fxSet(p0+(to-p0)*(1-Math.pow(1-k,3)));if(fx!==g)return;if(k<1)g.raf=requestAnimationFrame(step);else done()};g.raf=requestAnimationFrame(step)}
function fsGo(on){const o=$('#dt');if(!o||fx)return;on=on?1:0;if(on===(ui.fs?1:0))return;
if(fxRM()||!fxBegin(on?0:1)){ui.fs=on;if(!on)ui.fh=0;o.classList.toggle('fs',!!ui.fs);o.classList.toggle('fh',!!ui.fh);const cb=o.querySelector('.fsc input');if(cb)cb.checked=!!ui.fh;lay(0);hap('soft');return}
hap('soft');fxAnim(on,()=>fxEnd(on))}
/* card tap: the picture grows to full screen with the same animation as the swipe down (fxAnim 0 -> 1); reduced motion or a busy state just opens it */
function growIn(){requestAnimationFrame(()=>{if(ui.d==null||ui.fs||fx||ui.sh||ui.pv||busy||fxRM())return;const o=$('#dt');if(!o||!fxBegin(0))return;hap('soft');fxAnim(1,()=>fxEnd(1))})}
/* gesture: swipe DOWN (normal view) = the picture grows with the finger; in full screen a swipe in ANY direction shrinks it back. Release past ~40% (or a quick flick) completes it, otherwise it springs back. */
let vg=null;
document.addEventListener('pointerdown',e=>{if(e.isPrimary===false||fx||ui.d==null||ui.sh||ui.pv||busy||!e.target.closest('#dt')||e.target.closest('button,label,input,a,.dad'))return;vg={x:e.clientX,y:e.clientY,id:e.pointerId,m:0,lt:e.timeStamp,mt:0,h:[]}});
document.addEventListener('pointermove',e=>{if(!vg||e.pointerId!==vg.id||vg.m===-1)return;const dx=e.clientX-vg.x,dy=e.clientY-vg.y;
if(!vg.m){const ax=Math.abs(dx),ay=Math.abs(dy);if(ax<8&&ay<8)return;
if(ui.d==null||ui.sh||ui.pv||busy){vg.m=-1;return}
const fs=ui.fs?1:0;if(fs||(dy>0&&ay>ax*1.2)){dg=null;mv=0;if(!fxBegin(fs)){vg.m=-1;return}vg.m=1;vg.from=fs;vg.D=Math.round(fxC(innerHeight*.3,150,260))}else{vg.m=-1;return}}
if(!fx||vg.m!==1)return;const t=e.timeStamp,mt=vg.from?Math.hypot(dx,dy):dy;
vg.mt=mt;vg.lt=t;vg.h.push([t,mt]);while(vg.h.length>2&&t-vg.h[0][0]>120)vg.h.shift();
const q=fxC((mt-8)/vg.D);fxSet(vg.from?1-q:q)});
const fxRel=(e,cancel)=>{if(!vg||e.pointerId!==vg.id)return;const v=vg;vg=null;if(v.m!==1||!fx)return;fxNoClick=Date.now()+350;const g=fx;let to;
if(cancel)to=g.from;else{const h=v.h,a=h[0],z=h[h.length-1],sp=h.length<2||e.timeStamp-v.lt>80?0:(z[1]-a[1])/Math.max(1,z[0]-a[0]),fast=sp>.5&&v.mt-8>=18;to=g.from?((g.p<=.6||fast)?0:1):((g.p>=.4||fast)?1:0)}
if(to!==g.from)hap('soft');fxAnim(to,()=>fxEnd(to))};
document.addEventListener('pointerup',e=>fxRel(e,0));document.addEventListener('pointercancel',e=>fxRel(e,1));
document.addEventListener('click',e=>{if(Date.now()<fxNoClick){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches||!t.matches('#dt .fsc input'))return;ui.fh=t.checked?1:0;const o=$('#dt');o&&o.classList.toggle('fh',!!ui.fh)});
/* v1.9.179: full-screen viewer - touch and hold the picture = the eye button for as long as the finger stays down: the header, the buttons and the eye itself hide (class fh + lp);
   they come back when the finger lifts (or the touch is cancelled). If the eye was already switched on by hand (ui.fh), it stays on after the release.
   A move of more than 10px before the hold starts is a swipe (it shrinks the picture as before); once the hold has started the swipe gesture is dropped, so lifting the finger never closes full screen. */
(function(){const HOLD=320,MOVE=10;let tm=0,sx=0,sy=0,pid=-1,on=0;
const clr=()=>{clearTimeout(tm);tm=0};
const rel=()=>{clr();if(!on)return;on=0;fxNoClick=Date.now()+350;const o=$('#dt');if(!o)return;o.classList.remove('lp');o.classList.toggle('fh',!!ui.fh)};
document.addEventListener('pointerdown',e=>{if(on)return;clr();if(e.isPrimary===false||(e.pointerType==='mouse'&&e.button)||ui.d==null||!ui.fs||fx||ui.sh||ui.pv||busy)return;const t=e.target;if(!t||!t.closest||!t.closest('#dt .car')||t.closest('button,label,input,a,.fab,.dad'))return;
sx=e.clientX;sy=e.clientY;pid=e.pointerId;
tm=setTimeout(()=>{tm=0;if(ui.d==null||!ui.fs||fx||ui.sh||ui.pv)return;const o=$('#dt');if(!o)return;on=1;vg=null;o.classList.add('fh','lp');hap('soft')},HOLD)},true);
document.addEventListener('pointermove',e=>{if(tm&&e.pointerId===pid&&(Math.abs(e.clientX-sx)>MOVE||Math.abs(e.clientY-sy)>MOVE))clr()},true);
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,e=>{if(e.pointerId===pid||!on)rel()},true));
window.addEventListener('blur',rel);document.addEventListener('visibilitychange',()=>{if(document.hidden)rel()})})();
document.addEventListener('keydown',e=>{if(ui.d==null||ui.sh||ui.pv||/^(INPUT|TEXTAREA)$/.test((e.target||{}).tagName||''))return;if(ui.fs&&/^Arrow(Up|Down|Left|Right)$/.test(e.key))fsGo(0);else if(e.key==='ArrowDown'&&!ui.fs)fsGo(1)});
let wl=0;document.addEventListener('wheel',e=>{if(ui.d==null||ui.sh||ui.pv||!e.target.closest('#dt'))return;e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(wl||Math.abs(d)<12)return;wl=1;setTimeout(()=>wl=0,500);if(ui.fs){fsGo(0);return}slide(d>0?1:-1)},{passive:false});
const vio=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting&&(S.live!==false||v.closest('#dt')))v.play().catch(()=>{});else v.pause()}),{threshold:.4});
const lv=()=>document.querySelectorAll('video[data-lv]').forEach(v=>{if(!v.dataset.o){v.dataset.o=1;vio.observe(v)}});
new MutationObserver(lv).observe(document.body,{childList:true,subtree:true});
document.body.classList.toggle('nolive',S.live===false);
/* keep horizontal scrollers (chips, rows) in place across re-renders */
function keepScroll(root){const pg=(ui.sub||ui.tab).split(':')[0],n={};(root||document).querySelectorAll('.chips,.hrow').forEach(el=>{const t=el.classList.contains('hrow')?'h':'c';n[t]=n[t]||0;const k=pg+':'+t+n[t]++;el.dataset.sk=k;const v=ui.cs[k];if(v)el.scrollLeft=v})}
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.sk)ui.cs[t.dataset.sk]=t.scrollLeft},true);
function doSearch(q){q=(q||'').trim();if(!q)return;wzEv('search');addSq(q);ui.rq=q;ui.rt='all';ui.sub='sres';if(document.activeElement)document.activeElement.blur();render(1);scrollTo(0,0)}
document.addEventListener('input',e=>{if(e.target.id==='sq'){ui.sv=e.target.value;e.target.closest('.srb').classList.toggle('has',!!ui.sv);const l=$('#sl');l&&(l.innerHTML=histList(ui.sv.trim()))}});
document.addEventListener('keydown',e=>{if(e.target.id==='sq'&&e.key==='Enter'){e.preventDefault();doSearch(e.target.value)}});
/* search caret only while focused */
document.addEventListener('pointerdown',e=>{const a=document.activeElement;if(a&&a.id==='q'&&!e.target.closest('.sr'))a.blur()});
document.addEventListener('keydown',e=>{if(e.target.id==='q'&&e.key==='Enter')e.target.blur()});
/* open a wallpaper / shortcut links */
function openWall(l,i,src){wzEv('view');lzShare().catch(()=>{});cur=l;ui.d=i;ui.src=src||'';const v=l[i];S.recent=[v.id,...S.recent.filter(x=>x!==v.id)].slice(0,10);S.seen[v.id]=art(v).length;save();detail()}
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='pav'||!ui.pf)return;const f=t.files&&t.files[0];t.value='';if(!f)return;avProc(f).then(d=>{if(ui.pf){ui.pf.av=d;render()}}).catch(er=>toast(er==='big'?'حجم عکس زیاد است؛ عکس کوچک‌تری انتخاب کنید':er==='type'?'فقط فایل تصویر قابل انتخاب است':'این تصویر باز نشد؛ عکس دیگری انتخاب کنید',null,null,1))});
/* v1.4.4: auto wallpaper change is announced as a system notification; after install we ask for the notification permission */
const AUTOMS={h6:216e5,day:864e5,week:6048e5};
/* v1.9.270: 'wifi' (or cable), 'other' (mobile data, Bluetooth, offline) or '' when the browser does not say (iOS, Firefox, most desktops).
   effectiveType is a speed class, not the kind of network, so it is not used. */
function netKind(){const t=(navigator.connection||{}).type;return t==='wifi'||t==='ethernet'?'wifi':t==='cellular'||t==='bluetooth'||t==='wimax'||t==='none'?'other':''}
try{navigator.connection.addEventListener('change',()=>{AUTON.tick();if(WZME)WZME.autoLive()})}catch(e){}
const AUTON={
 ms(){return AUTOMS[S.auto.every]||864e5},
 arm(){S.auto.due=Date.now()+this.ms();save();this.toSW()},
 prep(){if(!walls.length)return;if(!S.auto.nid||!byId(S.auto.nid)){const w=pickWall();if(w)S.auto.nid=w.id}},
 txt(id){const w=byId(id||S.auto.nid),o={title:ntx('auto_t',tl('والپیپر جدید شما آماده است')),body:ntx('auto_b',tl('برای دیدن و تنظیم لمس کنید یا همین حالا دانلودش کنید')),wid:w?w.id:''};if(w){o.body=tl(w.title)+' · '+o.body;let u=w.src;if(typeof u==='string'&&!/^data:/.test(u)){try{o.img=new URL(u,location.href).href}catch(e){}}}o.dl=ntx('auto_dl',tl('دانلود'));return o},
 netOk(){return !S.auto.wifi||netKind()!=='other'},
 toSW(){try{this.prep();if(S.auto.on&&this.sysOk())NT.periodic();const m=Object.assign({t:'auto',on:!!S.auto.on,due:S.auto.due||0,every:this.ms(),wifi:!!S.auto.wifi,sys:sysOn()},this.txt());navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage(m)).catch(()=>{})}catch(e){}},
 sysOk(){return 'Notification'in window&&Notification.permission==='granted'&&sysOn()&&!!navigator.serviceWorker},
 async tick(){if(!S.auto.on)return;if(!S.auto.due){this.arm();return}if(Date.now()<S.auto.due)return;if(!this.netOk())return;
  this.prep();const sid=S.auto.nid,x=this.txt(sid);S.auto.cur=sid;S.auto.nid=null;S.auto.due=Date.now()+this.ms();save();this.toSW();
  if(document.hidden){if(this.sysOk()){try{const r=await navigator.serviceWorker.ready,o={body:x.body,icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'walls-auto',data:{go:'next',wid:x.wid},actions:[{action:'dl',title:x.dl}]};if(x.img)o.image=x.img;r.showNotification(x.title,o)}catch(e){}}return}
  let shown=[];try{const r=await navigator.serviceWorker.ready;shown=await r.getNotifications({tag:'walls-auto'})}catch(e){}
  if(shown.length)shown.forEach(n=>n.close());else toast('والپیپر جدید آماده است','دیدن','autonext')},
 async ask(){if(!('Notification'in window)||Notification.permission!=='default')return;let p;try{p=await Notification.requestPermission()}catch(e){return}
  if(p==='granted'){S.nr.sys=true;save();NT.periodic();PUSH.enable();this.toSW();toast('اعلان‌ها روشن شد؛ از والپیپر تازه خبردار می‌شوید')}
  else if(p==='denied')toast('اعلان‌ها مسدود است؛ برای خبردارشدن از والپیپر جدید در تنظیمات مرورگر اجازه بدهید.',null,null,1);render()},
 /* v1.9.207: on open, if the system notifications are not on, say so. default = ask for permission; denied = explain where to allow it (the browser will not ask again); granted but the in-app switch is off = offer to switch it on. Shown at most once every 3 days. Not shown when the admin turned notifications off for everyone. */
 maybeAsk(k){if(!('Notification'in window)||!navigator.serviceWorker||NCFG.on===false||!isStandalone())return;const pm=Notification.permission;if(pm==='granted'&&sysOn())return;if((S.nr.ask||0)+3*864e5>Date.now())return;
  if(T||ui.d!=null||ui.sh||/^(premium|login)$/.test(ui.sub||'')){if((k||0)<8)setTimeout(()=>AUTON.maybeAsk((k||0)+1),15000);return}
  S.nr.ask=Date.now();save();ui.sh={type:pm==='default'?'nask':pm==='denied'?'nden':'noff'};sheet()}};
setTimeout(()=>{AUTON.tick();AUTON.toSW();AUTON.maybeAsk()},5000);setInterval(()=>AUTON.tick(),6e4);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)AUTON.tick()});
/* v1.9.183: smart local notifications. They are built on the device, so they work with Supabase off or unreachable (the catalog may come from the cloud, the saved copy, content.js or data/catalog.json).
   1) New wallpapers: the ids of the catalog the app just loaded are compared with the ids this device already knows. The difference is announced ("N new wallpapers": toast, bell item and, in the background, a system notification) and a tap opens the sliding viewer on exactly those wallpapers.
   2) Come-back reminder: the page tells the service worker when the app was last used; Periodic Background Sync shows one reminder after 3 / 7 / 14 / 30 days away (never at night, never twice in 12 h, nothing after 30 days).
   Both need the system-notification switch; each has its own switch on the notifications page. Pure rules are mirrored in src/features/notifications/logic.js (planNewWalls, awayStep). sw.js holds the background half (checkWalls, checkLife). */
const NW={K:'walls:nw',st:null,pend:'',pat:0,done:0,away:0,src:[],tot:0,cloud:0,tm:0,
en(){return LANG==='en'},
s(){if(this.st)return this.st;let o=null;try{o=JSON.parse(localStorage.getItem(this.K)||'null')}catch(e){}const s=this.st=Object.assign({init:0,kind:'',ids:[],fresh:[],at:0,last:Date.now(),nw:true,lo:true,sent:''},o&&typeof o==='object'?o:{});if(!Array.isArray(s.ids))s.ids=[];if(!Array.isArray(s.fresh))s.fresh=[];return s},
put(){if(PREVIEW)return;try{localStorage.setItem(this.K,JSON.stringify(this.s()))}catch(e){}},
title(n){return n===1?ntx('new1_t',this.en()?'1 new wallpaper':'یک والپیپر جدید'):ntx('newn_t',this.en()?'{n} new wallpapers':'{n} والپیپر جدید').replace('{n}',this.en()?n:fa(n))},
list(){return this.s().fresh.map(byId).filter(Boolean).sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0))},
items(){const s=this.s(),n=(s.nw===false||!NCFG.on)?0:this.list().length;return n?[{id:'nw-new',type:'wallpaper',title:this.title(n),body:ntx('box_b',this.en()?'Tap to see them':'برای دیدن لمس کنید'),date:new Date(s.at||Date.now()).toISOString(),link:{k:'new'},loc:1}]:[]},
/* called by applyCatalog with the catalog as it came in; a half-loaded cloud catalog (_partial) is ignored until the last page is in */
soon(c){if(!c||!Array.isArray(c.wallpapers)||c._partial)return;this.src=c.wallpapers.map((x,i)=>String(x.id||x.slug||'w'+(i+1)));this.cloud=c._cloud?1:0;this.tot=c._cloud?(+c._total||this.src.length):0;clearTimeout(this.tm);this.tm=setTimeout(()=>this.check(),1500)},
check(){if(PREVIEW||!this.src.length||!walls.length)return;const s=this.s(),kind=this.cloud?'cloud':'local',ids=this.src;let nu=[];
 /* first run, or the catalog came from another kind of source (ids differ): learn the ids silently */
 if(!s.init||s.kind!==kind){s.init=1;s.kind=kind;s.ids=ids.slice(-6000);s.fresh=[]}
 else{const k=new Set(s.ids);nu=ids.filter(i=>!k.has(i));if(nu.length){s.ids=[...s.ids,...nu].slice(-6000);s.fresh=[...new Set([...s.fresh,...nu])];s.at=Date.now()}}
 s.fresh=s.fresh.filter(i=>byId(i));
 const n=s.fresh.length,away=this.away;this.away=0;this.done=1;this.put();this.toSW(1);
 /* a tap on the notification can arrive before the catalog is in: it waits here (20 s) */
 if(this.pend&&Date.now()-this.pat<2e4){const h=this.pend;this.pend='';if(n)this.open();else if(h==='back'&&walls.length)todayWall();return}
 if(NCFG.on&&s.nw!==false&&n&&(nu.length||away))this.say(n,away);
 if(nu.length&&ui.d==null&&!ui.sh&&(ui.sub==='notifs'||(!ui.sub&&ui.tab==='home')))render()},
say(n,away){const m=(away?(this.en()?'Welcome back! ':'خوش برگشتید! '):'')+this.title(n),sp=()=>{if(document.hidden){this.sys(n);return}toast(m,this.en()?'See':'دیدن','newws')};BOOT.done?sp():addEventListener('walls:splashgone',()=>setTimeout(sp,500),{once:true})},
sys(n){if(!AUTON.sysOk())return;const w=this.list()[0],o={body:this.en()?'Fresh wallpapers just landed. Tap to see them':'والپیپرهای تازه اضافه شد؛ برای دیدن لمس کنید',icon:'icons/icon-192.png',badge:'icons/badge-96.png',tag:'walls-new',dir:'auto',data:{go:'new'}};if(w&&typeof w.src==='string'&&!/^data:/.test(w.src)){try{o.image=new URL(w.src,location.href).href}catch(e){}}navigator.serviceWorker.ready.then(r=>r.showNotification(this.title(n),o)).catch(()=>{})},
open(){const L=this.list();if(!L.length)return false;const s=this.s();s.fresh=[];this.put();ui.sh=null;ui.pv='';openWall(L,0,this.en()?'New wallpapers':'والپیپرهای جدید');return true},
/* #new / #back (notification tap): open the new wallpapers; with none, #back shows today's wallpaper */
go(h){if(!this.done&&!this.list().length){this.pend=h;this.pat=Date.now();return}if(!this.open()&&h==='back'&&walls.length)todayWall()},
tog(k){const s=this.s();s[k]=s[k]===false;this.put();this.toSW();toast(s.nw?'خبر والپیپر جدید روشن شد':'خبر والپیپر جدید خاموش شد');NT.again()},
sheetHtml(){const s=this.s(),r=(a,i,l,on)=>`<button data-act="${a}">${ic(i)}<span style="flex:1;text-align:start">${l}</span><span class="sw ${on?'on':''}"><i></i></span></button>`;return `<b>تنظیمات اعلان‌ها</b><p class="sub" style="padding:0 16px 8px">انتخاب کنید کدام اعلان‌ها را بگیرید.</p>${NT.canSys()?r('nsys','bell','اعلان‌های سیستم',Notification.permission==='granted'&&sysOn()):''}${r('nwtog','image','خبر والپیپرهای جدید',s.nw!==false)}<div style="padding:8px 16px 0"><button class="btn" data-act="shx2" style="width:100%">تمام</button></div>`},
/* texts for the four come-back steps, written in the app language because the service worker cannot translate; {n} is the count of new wallpapers when there are any */
tx(){return (this.en()?[
 {t:'We miss you',b:"You haven't dropped by in a few days. Come and see what is waiting",bn:'{n} new wallpapers are waiting for you. Come and take a look'},
 {t:'It has been a week',b:"See today's wallpaper and give your phone a fresh look",bn:'{n} new wallpapers have been added. Come and take a look'},
 {t:'Still the same wallpaper?',b:'It has been two weeks. Come and pick something new',bn:'{n} new wallpapers have been added. Come and pick one'},
 {t:'We are still here',b:'It has been a month. New wallpapers are waiting whenever you are ready',bn:'{n} new wallpapers are waiting whenever you are ready'}]:[
 {t:'دلمان برایتان تنگ شده',b:'چند روزی است سر نزده‌اید؛ بیایید ببینید چه والپیپرهایی منتظر شماست',bn:'{n} والپیپر جدید منتظر شماست؛ بیایید ببینید'},
 {t:'یک هفته شد',b:'والپیپر امروز را ببینید و صفحه‌ی گوشی‌تان را تازه کنید',bn:'{n} والپیپر جدید اضافه شده؛ بیایید ببینید'},
 {t:'والپیپر گوشی‌تان هنوز همان است؟',b:'دو هفته گذشت؛ یک سر بزنید و چیز تازه‌ای انتخاب کنید',bn:'{n} والپیپر جدید اضافه شده؛ بیایید یکی انتخاب کنید'},
 {t:'هنوز اینجا هستیم',b:'یک ماه گذشت. هر وقت خواستید، والپیپرهای تازه منتظر شماست',bn:'{n} والپیپر جدید هر وقت خواستید منتظر شماست'}]).map((x,i)=>({t:ntx('away'+i+'_t',x.t),b:ntx('away'+i+'_b',x.b),bn:ntx('away'+i+'_bn',x.bn)}))},
toSW(ids){try{const s=this.s(),k=s.ids.length+'|'+s.ids[0]+'|'+s.ids[s.ids.length-1]+'|'+this.tot+'|'+this.cloud,m={t:'life',last:s.last,nw:NCFG.on!==false&&s.nw!==false,lo:NCFG.on!==false&&s.lo!==false,sys:sysOn(),lang:LANG,tx:this.tx(),nx:{one:ntx('new1_t',''),many:ntx('newn_t',''),body:ntx('new_b','')}},w=ids&&s.init&&k!==s.sent?{t:'wids',ids:s.ids,tot:this.tot,cloud:this.cloud}:null;if(w){s.sent=k;this.put()}navigator.serviceWorker.ready.then(r=>{if(r.active){r.active.postMessage(m);if(w)r.active.postMessage(w)}}).catch(()=>{})}catch(e){}},
visit(){const s=this.s(),now=Date.now(),d=now-(s.last||now);this.away=s.init&&d>=3*864e5?d:0;s.last=now;this.put();this.clear();this.toSW()},
leave(){const s=this.s();s.last=Date.now();this.put();this.toSW()},
clear(){try{navigator.serviceWorker.ready.then(r=>['walls-back','walls-new'].forEach(g=>r.getNotifications({tag:g}).then(l=>l.forEach(n=>n.close())).catch(()=>{}))).catch(()=>{})}catch(e){}}};
document.addEventListener('visibilitychange',()=>{document.hidden?NW.leave():NW.visit()});addEventListener('pagehide',()=>NW.leave());NW.visit();setInterval(()=>{if(!document.hidden){NW.s().last=Date.now();NW.put()}},3e5);
function pickWall(skip){const A=S.auto,B=(ui.ab&&ui.ad)||A;let p=[];if(B.src==='favs'){const sel=S.cols.filter(c=>(B.cols||[]).includes(c.id));p=[...new Set(sel.flatMap(colIds))].map(byId).filter(Boolean);if(!p.length)p=S.favs.map(byId).filter(Boolean)}if(!p.length){const T=B.src!=='favs'&&B.types||[],tp=walls.filter(w=>T.includes(w.type)),base=tp.length?tp:walls,pp=base.filter(w=>prefScore(w)>0);p=pp.length&&Math.random()<.8?pp:base}if(p.length>1)p=p.filter(w=>w.id!==A.last&&w.id!==skip);return p[Math.floor(Math.random()*p.length)]}
function nextWall(pv,wid){const A=S.auto;let w=wid&&byId(wid)||(!pv&&A.cur&&byId(A.cur))||pickWall();if(!pv&&A.cur){A.cur=null}A.last=w.id;ui.pv=pv||'';openWall([w],0,'پس‌زمینه‌ی بعدی');if(!pv)requestAnimationFrame(showFab)}
/* v1.9.53: the next auto wallpaper is chosen ahead of time, so the notification can name/show it and offer a Download button */
function autoOpen(kind,wid){S.tourSeen=true;nextWall('',wid);if(kind==='dl')setTimeout(()=>{const w=cur&&cur[ui.d];w&&dl(w,'والپیپر دانلود شد؛ حالا تنظیمش کنید')},500)}
/* v1.9.42: app-icon shortcut (#today) = wallpaper of the day (same for everyone, changes at local midnight) + one random pick from the user's content preferences. #next stays for the auto-change notification. */
let TODAY_ID=null;
function dayWall(){if(!walls.length)return null;const l=walls.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),d=new Date(),k=d.getFullYear()*372+d.getMonth()*31+d.getDate();return l[(k*2654435761>>>0)%l.length]}
function todayWall(){const d=dayWall();if(!d){nextWall();return}TODAY_ID=d.id;let p=walls.filter(w=>w.id!==d.id&&prefScore(w)>0);if(!p.length)p=walls.filter(w=>w.id!==d.id);const r=p.length?p[Math.floor(Math.random()*p.length)]:null;ui.pv='';openWall(r?[d,r]:[d],0,'@today');requestAnimationFrame(showFab)}
/* v1.9.83: deep links. One place turns every kind of link into an in-app route (#w-<id>, #c-<category>, #a-<author>, #cs-<collection>, #popular ...):
   https://site/#w-x (hash), https://site/w/x/ c/x/ a/x/ collection/x/ (the static SEO pages), web+wallzz://w/x (protocol handler),
   a link shared into the app (Web Share Target) and the address an installed app is launched with (launchQueue). Used by route(), boot and launchQueue. */
const DL={
 dec(s){try{return decodeURIComponent(s)}catch(e){return s}},
 hash(u){try{u=String(u||'').trim();if(!u)return'';let x,own=1;
  if(/^web\+wallzz:/i.test(u))x=new URL('https://app.invalid/'+u.replace(/^web\+wallzz:\/*/i,''));
  else{x=new URL(u,location.href);own=x.origin===location.origin}
  if(!own)return'';
  if(/^#[a-z]/i.test(x.hash))return x.hash;
  let p=x.pathname;const base=new URL('./',document.baseURI).pathname;if(p.indexOf(base)===0)p=p.slice(base.length);p=p.replace(/^\/+/,'');
  let m=/^(w|c|a|collection|color)\/([^/]+)/.exec(p);
  if(m)return'#'+{w:'w-',c:'c-',a:'a-',collection:'cs-',color:'cc-'}[m[1]]+m[2];
  m=/^(popular|categories|favs|me|notifs|today)\/?$/.exec(p);
  return m?'#'+m[1]:''}catch(e){return''}},
 go(u){const h=this.hash(u);if(!h)return false;
  if(this.recent&&this.recent.h===h&&Date.now()-this.recent.t<5000)return true; /* the same link arriving twice (page load + launchQueue) opens once */
  if(location.hash===h)route();else location.hash=h;return true},
 boot(){try{const q=new URLSearchParams(location.search);let l=q.get('link');
  if(!l){const m=((q.get('url')||'')+' '+(q.get('text')||'')).match(/(?:https?:\/\/|web\+wallzz:)[^\s]+/i);if(m)l=m[0]} /* Web Share Target: a link shared into the app */
  if(!l&&!q.has('share'))return;['link','url','text','title','share'].forEach(k=>q.delete(k));const qs=q.toString(),h=l?this.hash(l):'';
  history.replaceState(history.state,'',location.pathname+(qs?'?'+qs:'')+(h||location.hash))}catch(e){}}};
/* v1.9.226: a shared link can arrive before the catalog does (first visit, or a picture beyond the first page), so keep looking for a while. A touch or key press cancels it. */
function waitWall(id){let n=0;const stop=()=>{clearInterval(t);removeEventListener('pointerdown',stop,true);removeEventListener('keydown',stop,true)},t=setInterval(()=>{if(byId(id)&&ui.d==null&&!ui.sh){stop();openWall([byId(id)],0)}else if(++n>80)stop()},250);addEventListener('pointerdown',stop,true);addEventListener('keydown',stop,true)}
function route(){const h=location.hash.slice(1);
/* v1.9.245: a link is never opened twice in a row: if the viewer already shows that wallpaper, or the same link was handled a moment ago, only the address is cleaned. */
if(h&&((/^w-/.test(h)&&ui.d!=null&&cur&&cur[ui.d]&&cur[ui.d].id===h.slice(2))||(DL.recent&&DL.recent.h==='#'+h&&Date.now()-DL.recent.t<4000))){try{history.replaceState(history.state,'',location.href.split('#')[0])}catch(e){}return}
if(/^(next|dl)(-.+)?$/.test(h)){const m=h.match(/^(next|dl)(?:-(.+))?$/);autoOpen(m[1],m[2])}else if(h==='new'||h==='back'){S.tourSeen=true;NW.go(h)}else if(h==='today'){S.tourSeen=true;todayWall()}else if(/^w-/.test(h)&&byId(h.slice(2))){S.tourSeen=true;openWall([byId(h.slice(2))],0)}else if(/^w-/.test(h)){S.tourSeen=true;waitWall(h.slice(2))}else if(/^col-\d+/.test(h)){const m=h.match(/^col-(\d+)(?:-(.*))?$/);let t='';try{t=decodeURIComponent(m[2]||'')}catch(e){}let i=t?COL.findIndex(c=>c[0]===t):-1;if(i<0)i=+m[1];if(COL[i]&&colWalls(i).length){S.tourSeen=true;ui.d=null;ui.sh=null;ui.tab='home';ui.htab='all';ui.hist=[];ui.sub='col:'+i;render(1);scrollTo(0,0)}}else if(/^c-./.test(h)){const s=DL.dec(h.slice(2));if(CATS.some(c=>c[0]===s)){S.tourSeen=true;ui.d=null;ui.sh=null;ui.pv='';ui.tab='home';ui.htab='all';ui.hist=[];ui.sub='cat:'+s;render(1);scrollTo(0,0)}}else if(/^a-./.test(h)){const s=DL.dec(h.slice(2));let k=AUS.indexOf(s);if(k<0)k=AU.indexOf(s);if(k>=0){S.tourSeen=true;ui.d=null;ui.sh=null;ui.pv='';ui.tab='home';ui.htab='all';ui.hist=[];ui.ab=0;ui.sub='author:'+k;render(1);scrollTo(0,0)}}else if(/^cc-./.test(h)){const k=DL.dec(h.slice(3));S.tourSeen=true;ui.d=null;ui.sh=null;ui.pv='';ui.tab='home';ui.htab='all';ui.hist=[];ui.sub='color:'+k;render(1);scrollTo(0,0)}else if(/^cs-./.test(h)){const s=DL.dec(h.slice(3)),i=COLX.findIndex(x=>x[3]===s);if(i>=0){S.tourSeen=true;ui.d=null;ui.sh=null;ui.pv='';ui.tab='home';ui.htab='all';ui.hist=[];ui.sub='col:'+i;render(1);scrollTo(0,0)}}else if(/^(popular|categories|favs|me)$/.test(h)){ui.tab=h;render(1)}else if(h==='notifs'){ui.d=null;go('notifs');render(1)}else if(/^n-/.test(h)){NT.open(h.slice(2))}else if(h==='admin'){S.adm=true;save();location.href='admin.html';return}if(h){DL.recent={h:'#'+h,t:Date.now()};try{history.replaceState(history.state,'',location.href.split('#')[0])}catch(e){}}}
addEventListener('hashchange',route);
/* v1.4.7: update + notification check during the splash.
   If a newer version exists it is downloaded and activated while the splash is shown, then the page reloads once (no "update" toast).
   A guard stops reload loops (only one automatic reload per 30 s). After the splash is gone updates fall back to the normal toast. */
/* v1.5.11: a new version is applied by itself (no toast / button). The page reloads as soon as nothing is being typed, viewed or edited. */
function autoApply(){ui.upd='new';try{render()}catch(e){}clearInterval(autoApply.t);
 const safe=()=>BOOT.login!==1&&(document.hidden||!BOOT.login&&ui.d==null&&!ui.sh&&!/^(profile|login|premium|prefs)$/.test(ui.sub||'')&&!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||''));
 autoApply.t=setInterval(()=>{if(!safe())return;clearInterval(autoApply.t);let last=0;try{last=+sessionStorage.getItem('walls:ur')||0}catch(e){}if(Date.now()-last<30000)return;try{sessionStorage.setItem('walls:ur',String(Date.now()))}catch(e){}location.reload()},1500)}
BOOT.upd=async function(){
 if(PREVIEW||!('serviceWorker'in navigator)||!window.REGP)return;
 let r;try{r=await REGP}catch(e){return}if(!r)return;
 const had=!!navigator.serviceWorker.controller;
 BOOT.upd1=1;
 try{await Promise.race([r.update(),new Promise((_,j)=>setTimeout(j,3000))])}catch(e){BOOT.upd1=0;return}
 const nw=r.installing||r.waiting;
 if(!had||!nw||BOOT.done){BOOT.upd1=0;return}
 await new Promise(res=>{if(nw.state==='activated')return res();nw.addEventListener('statechange',()=>{if(nw.state==='activated'||nw.state==='redundant')res()});setTimeout(res,3500)});
 if(BOOT.done||nw.state!=='activated'){BOOT.upd1=0;return}
 let last=0;try{last=+sessionStorage.getItem('walls:ur')||0}catch(e){}
 if(BOOT.login||Date.now()-last<30000){BOOT.upd1=0;autoApply();return}
 /* v1.9.245: a launch from a shared link (#w-.. etc., or one opened in the last minute) is never reloaded for an update: the reload dropped the link and the app came up on the home page. The update is applied by autoApply() once the viewer is closed. */
 if(/^#(w|c|a|cs|cc|col|n)-/.test(location.hash)||(DL.recent&&Date.now()-DL.recent.t<6e4)){BOOT.upd1=0;autoApply();return}
 try{sessionStorage.setItem('walls:ur',String(Date.now()))}catch(e){}
 location.reload();await new Promise(()=>{})};
BOOT.run=f=>Promise.all([BOOT.upd().catch(()=>0),f?BOOT.np:NT.poll()]);

/* v1.4.5: system Back (Android / tablets / iOS swipe) walks back through the app's own flows and never drops out of the app by accident.
   One guard entry always sits ahead in the browser history. Back closes the top layer (tour > sheet > wallpaper viewer > sub-page > open category/collection > other tab -> home).
   On the home screen the first Back shows a toast; a second Back right after really leaves. */
const BK={armed:0,t:0,
 g:0,
 guard(){try{history.pushState({w:1},'');this.g=1}catch(e){}},
 /* Chrome ignores history entries added before the user has touched the page (so Back would leave at once): the guard is pushed on the first real touch/click/key instead of at load */
 init(){const s=history.state;if(s&&s.w===1){this.g=1;return}if(!(s&&s.w===0)){try{history.replaceState({w:0},'')}catch(e){}}},
 act(){if(this.g||this.armed)return;const s=history.state;if(s&&s.w===1){this.g=1;return}this.guard()},
 step(){
  if(CEL){celEnd();return true}
  if(T){tourEnd(1);return true}
  if(ui.sh){ui.sh=null;sheet();if(ui.d==null)render();return true}
  if(ui.d!=null){if(ui.pv){ui.pv='';detail();return true}if(ui.fs){fsGo(0);return true}ui.d=null;ui.pv='';detail();render();if(ui.ab){ui.ab=0;ui.sh={type:'auto'};sheet()}else setTimeout(maybeIb,600);return true}
  if(ui.sub){ui.sub=ui.hist.pop()||null;render(1);scrollTo(0,0);return true}
  if(ui.tab==='categories'&&ui.cat){ui.cat=null;render();return true}
  if(ui.tab==='popular'&&ui.pcat){ui.pcat=null;render();return true}
  if(ui.tab==='favs'&&ui.fcol){ui.fcol=null;render();return true}
  if(ui.tab!=='home'){ui.tab='home';ui.htab='all';ui.hist=[];render(1);scrollTo(0,0);return true}
  return false},
 pop(e){const s=e.state;if(!s||s.w!==0)return;
  this.g=0;if(this.step()){this.guard();return}
  this.armed=1;toast('برای خروج، یک بار دیگر بازگشت را بزنید');clearTimeout(this.t);this.t=setTimeout(()=>this.rearm(),2700)},
 rearm(){if(!this.armed)return;this.armed=0;clearTimeout(this.t);this.guard()}};
BK.init();addEventListener('popstate',e=>BK.pop(e));
document.addEventListener('pointerdown',()=>BK.rearm(),true);
['pointerup','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,()=>{BK.rearm();BK.act()},true));

/* installable web app */
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isTouchDev=()=>isIOS()||/android|mobile|tablet/i.test(navigator.userAgent);
let PW=null,T=null,ICO='',REG=null,HAD=!!(navigator.serviceWorker&&navigator.serviceWorker.controller);const isDesk=()=>!isTouchDev();
/* v1.9.267: phone = touch device whose SHORT screen side is under 600 CSS px (tablets, unfolded foldables and computers are not).
   Phones stay portrait: the orientation is locked where the browser allows it (installed app / TWA on Android); where it does not
   (browser tab, iOS) a "turn your phone upright" cover is shown in landscape. The screen's orientation is used, not the viewport's,
   so an open keyboard is never mistaken for landscape. */
const isPhone=()=>{const m=Math.min(screen.width,screen.height);return m>0&&m<600&&(isTouchDev()||matchMedia('(hover:none) and (pointer:coarse)').matches)};
(function(){const r=document.documentElement;if(!isPhone()){return}r.classList.add('is-phone');
const lock=()=>{try{const p=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('portrait');if(p&&p.catch)p.catch(()=>{})}catch(e){}};
const land=()=>{const t=screen.orientation&&screen.orientation.type;return t?t.indexOf('landscape')===0:Math.abs(+window.orientation||0)===90};
let c=null;const upd=()=>{const on=isPhone()&&land();if(on&&!c){c=document.createElement('div');c.id='rot';c.setAttribute('role','alert');document.body.appendChild(c)}
if(c){c.textContent=r.lang==='en'?'Turn your phone upright':'گوشی را عمودی نگه دارید';c.hidden=!on}};
const all=()=>{lock();upd()};
try{screen.orientation.addEventListener('change',upd)}catch(e){}
addEventListener('orientationchange',upd);addEventListener('resize',upd);addEventListener('pageshow',all);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)all()});all()})();
const desktopManual=()=>isDesk()&&/macintosh|mac os x/i.test(navigator.userAgent)&&/safari/i.test(navigator.userAgent)&&!/chrome|chromium|crios|edg|firefox|fxios|opr\//i.test(navigator.userAgent);
const canInstall=()=>!isStandalone()&&(!!PW||isTouchDev()||desktopManual());
function mkIcon(n){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),s=n/512,g=x.createLinearGradient(0,0,n,n);g.addColorStop(0,'#2ecc71');g.addColorStop(1,'#6c5ce7');x.fillStyle=g;x.fillRect(0,0,n,n);
x.fillStyle='#fff';x.beginPath();x.roundRect(150*s,84*s,212*s,344*s,36*s);x.fill();const h=x.createLinearGradient(0,84*s,0,428*s);h.addColorStop(0,'#7c5cff');h.addColorStop(1,'#12b886');x.fillStyle=h;x.beginPath();x.roundRect(164*s,98*s,184*s,316*s,24*s);x.fill();
x.fillStyle='#ffe27a';x.beginPath();x.arc(290*s,190*s,26*s,0,7);x.fill();x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.moveTo(164*s,414*s);x.lineTo(164*s,320*s);x.lineTo(236*s,256*s);x.lineTo(296*s,330*s);x.lineTo(348*s,290*s);x.lineTo(348*s,414*s);x.fill();return c.toDataURL('image/png')}
ICO='icons/icon-192.png';
addEventListener('beforeinstallprompt',e=>{e.preventDefault();PW=e;maybeIb()});
try{matchMedia('(display-mode: standalone)').addEventListener('change',e=>{if(e.matches)ib(0)})}catch(e){}
addEventListener('appinstalled',()=>{PW=null;S.inst.never=true;save();ib(0);toast('والز نصب شد');setTimeout(()=>AUTON.ask(),1200)});
async function doInstall(){if(PW){const p=PW;PW=null;try{await p.prompt();await p.userChoice}catch(e){}}else{ui.sh={type:'inst'};sheet()}}
/* v1.9.188: full reset of the app cache (Me > stored space). Clears the saved pictures, the viewed / downloaded lists, every browser cache of the app (shell, data, pages, pictures; the notification bookkeeping cache stays), the saved catalog copy and the service worker, then reloads so a fresh worker installs the newest version. Favourites, collections, account and settings are not touched. Needs internet, because the offline copies are gone until the reload has downloaded them again. */
async function appCacheReset(){
 if(navigator.onLine===false){ui.sh=null;sheet();toast('برای ریست کلی کش باید به اینترنت وصل باشید',null,null,1);return}
 ui.sh=null;sheet();toast('در حال پاک‌کردن کش برنامه…');
 try{clr('all')}catch(e){}
 try{localStorage.removeItem('wz-seen-img');localStorage.removeItem('walls:cat')}catch(e){}
 try{if(window.caches)for(const k of await caches.keys())if(k!=='walls-known')await caches.delete(k)}catch(e){}
 try{if(navigator.serviceWorker){const rs=await navigator.serviceWorker.getRegistrations();for(const r of rs)await r.unregister()}}catch(e){}
 setTimeout(()=>location.reload(),500)}
async function chkUpd(){if(!('serviceWorker'in navigator)||!REG){toast('بروزرسانی فقط روی اتصال امن (HTTPS) یا برنامه‌ی نصب‌شده کار می‌کند',null,null,1);return}
ui.upd='checking';render();
try{await REG.update()}catch(e){
/* REG.update() also rejects when the new worker fails to install or is already updating, not only when offline: find the real cause before blaming the connection */
try{console.warn('[update]',e)}catch(x){}
let sv='',reach=false;
if(navigator.onLine!==false){try{const r=await fetch('sw.js?_='+Date.now(),{cache:'no-store'});if(r.ok){reach=true;const m=(await r.text()).match(/const VER='([^']+)'/);sv=m?m[1]:''}}catch(x){}}
if(!reach){ui.upd='idle';render();toast('بررسی انجام نشد؛ اتصال اینترنت را ببینید',null,null,1);return}
if(!(REG.installing||REG.waiting)&&sv&&sv!==APP_VER){ui.upd='idle';render();toast('نسخه‌ی جدید پیدا شد ولی نصب نشد؛ کمی بعد دوباره تلاش کنید','ریست کش','rstask',1);return}
/* server reachable and same version (or a new worker is already coming): carry on with the normal check below */}
await new Promise(r=>setTimeout(r,1500));
/* v1.9.220: REG.update() compares sw.js byte by byte and can be answered with an old copy by the host / CDN, so "up to date" could be wrong. Ask the server directly (cache-busted, no store): if its version is newer than ours and no new worker is coming, drop the cached shell and the old worker and reload, so the newest version is installed (once per 60 s, never for an older or equal version). */
if(!(REG.installing||REG.waiting)&&ui.upd!=='new'&&navigator.onLine!==false){let sv2='';try{const r=await fetch('sw.js?_='+Date.now(),{cache:'no-store'});if(r.ok){const m=(await r.text()).match(/const VER='([^']+)'/);sv2=m?m[1]:''}}catch(x){}
 if(sv2&&vcmp(sv2,APP_VER)>0){let last=0;try{last=+sessionStorage.getItem('walls:fu')||0}catch(x){}
  if(Date.now()-last>60000){try{sessionStorage.setItem('walls:fu',String(Date.now()))}catch(x){}
   toast('نسخه‌ی جدید '+sv2+' پیدا شد؛ در حال به‌روزرسانی…');
   try{if(window.caches)for(const k of await caches.keys())if(k!=='walls-known')await caches.delete(k)}catch(x){}
   try{const rs=await navigator.serviceWorker.getRegistrations();for(const r of rs)await r.unregister()}catch(x){}
   setTimeout(()=>location.reload(),600);return}
  ui.upd='idle';render();toast('نسخه‌ی جدید '+sv2+' پیدا شد ولی نصب نشد؛ کمی بعد دوباره تلاش کنید','ریست کش','rstask',1);return}}
const nwk=REG.installing||REG.waiting;if(nwk&&nwk.state!=='activated'&&ui.upd!=='new'){await new Promise(r=>{const tm=setTimeout(r,8000);nwk.addEventListener('statechange',()=>{if(nwk.state==='activated'||nwk.state==='redundant'){clearTimeout(tm);r()}})})}
if(ui.upd!=='new'){ui.upd='latest';render();toast('نسخه‌ی شما به‌روز است')}}
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!HAD){HAD=true;return}if(!BOOT.done&&BOOT.upd1)return;autoApply()});
function ib(on){const e=$('#ib');if(!on){e.classList.remove('on');return}e.innerHTML=`<img alt="" src="${ICO}"><span><b>${isDesk()?'والز را به‌عنوان برنامه نصب کنید':'والز را نصب کنید'}</b>${isDesk()?'در پنجره‌ی جداگانه و بدون نوار مرورگر باز می‌شود، آیکون روی دسکتاپ و نوار وظیفه دارد و میان‌بر «پیشنهاد روز» هم دارد':'سریع‌تر باز می‌شود و میان‌بر «پیشنهاد روز» هم دارد'}</span><button class="btn o" data-act="ibno">الان نه</button><button class="btn" data-act="ibgo">نصب</button>`;e.classList.add('on')}
function ibSnooze(){S.inst.n++;S.inst.snooze=Date.now()+7*DAY;if(S.inst.n>=2)S.inst.never=true;save();ib(0)}
function maybeIb(){if(T||ui.d!=null||ui.sh||/^(premium|login)$/.test(ui.sub||'')||!canInstall()||S.inst.never||S.inst.snooze>Date.now()||!(isDesk()||S.visits>=2||S.recent.length>=3))return;ib(1)}
/* first-run tour: shown once, skippable, replayable from settings */
const TS=[{t:'به والز خوش آمدید',d:'تور ۳۰ ثانیه‌ای با بخش‌های اصلی آشنایتان می‌کند. فقط همین یک‌بار نشان داده می‌شود؛ بعداً از «من ← دیدن دوباره‌ی تور» می‌توانید دوباره ببینید.'},
{s:'.sr',t:'جستجو',d:'نام دسته، سازنده یا والپیپر را اینجا جستجو کنید.'},
{s:'.tabs',t:'انواع والپیپر',d:'۲۴ ساعته، ویدیویی، دوتایی یا باتری را جدا ببینید.'},
{s:'.hrow',t:'دسته‌ها و مجموعه‌ها',d:'به چپ و راست بکشید. روی هر والپیپر بزنید تا باز شود؛ دوبار ضربه یعنی پسندیدن و دکمه‌ی سبز پایین صفحه، والپیپر را تنظیم می‌کند. به پایین بکشید تا تمام‌صفحه شود و به بالا بکشید تا برگردد.'},
{s:'#nav [data-tab="favs"]',t:'علاقه‌مندی‌ها',d:'والپیپرهای پسندیده و مجموعه‌هایتان اینجاست.'},
{s:'#nav [data-tab="me"]',t:'حساب من',d:'دانلودها، مجموعه‌ها، تنظیمات و سوالات متداول در همین صفحه است.'}];
function startTour(rep){ui.ab=0;ui.d=null;detail();ui.sh=null;sheet();ib(0);ui.tab='home';ui.sub=null;ui.hist=[];ui.htab='all';ui.q='';ui.cat=null;render(1);scrollTo(0,0);S.tourSeen=true;save();T={i:rep?1:0};setTimeout(tourShow,350)}
function tourShow(){const o=$('#tour');if(!T){o.hidden=true;return}o.hidden=false;let st=TS[T.i],el=st.s&&document.querySelector(st.s);
while(st.s&&!el&&T.i<TS.length-1){st=TS[++T.i];el=st.s&&document.querySelector(st.s)}
if(el)el.scrollIntoView({block:'center'});const last=T.i===TS.length-1;
o.innerHTML=`<div class="tsp"></div><div class="ttp" role="dialog" aria-live="polite"><b>${st.t}</b><p>${st.d}</p><div class="ta">${T.i?`<span class="td">${TS.slice(1).map((x,k)=>`<i class="${k+1===T.i?'on':''}"></i>`).join('')}</span><span class="sp"></span><button class="tsk" data-act="tskip">رد کردن</button><button class="btn" data-act="tnext">${last?'تأیید':'بعدی'}</button>`:`<span class="sp"></span><button class="tsk" data-act="tskip">بعداً</button><button class="btn" data-act="tnext">شروع تور</button>`}</div></div>`;
requestAnimationFrame(tourPos)}
function tourPos(){if(!T)return;const sp=$('.tsp'),tp=$('.ttp');if(!sp||!tp)return;const st=TS[T.i],el=st.s&&document.querySelector(st.s),vw=innerWidth,vh=innerHeight,m=12,w=tp.offsetWidth,h=tp.offsetHeight;let x,y;
if(!el){sp.style.cssText=`left:${vw/2}px;top:${vh/2}px;width:0;height:0;outline:0`;x=(vw-w)/2;y=(vh-h)/2}
else{const r=el.getBoundingClientRect(),p=6,L=r.left-p,Tp=r.top-p,W=r.width+2*p,H=r.height+2*p,below=vh-(Tp+H)-m,above=Tp-m;sp.style.cssText=`left:${L}px;top:${Tp}px;width:${W}px;height:${H}px`;
x=L+W/2-w/2;if(el.closest('nav')&&vw>=860){x=L-w-m;y=Tp+H/2-h/2}else if(below>=h)y=Tp+H+m;else if(above>=h)y=Tp-h-m;else{y=Tp+H/2-h/2;x=L-w-m>=m?L-w-m:L+W+m}
x=Math.min(Math.max(x,m),vw-w-m);y=Math.min(Math.max(y,m),vh-h-m)}
tp.style.left=x+'px';tp.style.top=y+'px'}
function tourNext(){if(!T)return;if(T.i>=TS.length-1)return tourEnd();T.i++;tourShow()}
function tourEnd(sk){if(!T)return;const early=T.i<TS.length-1;T=null;setTimeout(maybeIb,2500);const o=$('#tour');o.hidden=true;o.innerHTML='';if(sk&&early)toast('هر وقت خواستید: من ← دیدن دوباره‌ی تور')}
addEventListener('resize',tourPos);addEventListener('scroll',tourPos,true);
addEventListener('keydown',e=>{if(T&&e.key==='Escape')tourEnd(1);if(CEL&&(e.key==='Escape'||e.key==='Enter'||e.key===' ')){e.preventDefault();celEnd()}});
document.addEventListener('wheel',e=>{if(T)e.preventDefault()},{passive:false});
/* v1.9.23: drag to skip - the first-run tour (any direction) and the install banner (sideways / down) can be flicked away with a finger or the mouse */
function dragAway(el,opt){let x0=0,y0=0,dx=0,dy=0,on=0,mv=0;const tgt=()=>opt.tg?opt.tg():el;
el.addEventListener('pointerdown',e=>{if(opt.ok&&!opt.ok())return;on=1;mv=0;x0=e.clientX;y0=e.clientY;dx=dy=0});
el.addEventListener('pointermove',e=>{if(!on)return;dx=e.clientX-x0;dy=e.clientY-y0;if(opt.down)dy=Math.max(0,dy);if(!mv&&Math.hypot(dx,dy)>10){mv=1;try{el.setPointerCapture(e.pointerId)}catch(_){}}
 if(mv){const t=tgt();if(t){t.style.transition='none';t.style.transform='translate('+dx+'px,'+dy+'px)';t.style.opacity=Math.max(.25,1-Math.hypot(dx,dy)/240)}}});
const end=()=>{if(!on)return;on=0;const t=tgt();if(mv&&Math.hypot(dx,dy)>56){if(t){t.style.transition='transform .22s ease-in,opacity .22s';t.style.transform='translate('+dx*3+'px,'+dy*3+'px)';t.style.opacity='0'}setTimeout(()=>{if(t){t.style.transition=t.style.transform=t.style.opacity=''}opt.done()},170)}
 else if(t){t.style.transition='transform .2s,opacity .2s';t.style.transform='';t.style.opacity=''}};
el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
el.addEventListener('click',e=>{if(mv){e.preventDefault();e.stopPropagation();mv=0}},true)}
dragAway($('#tour'),{ok:()=>!!T,tg:()=>document.querySelector('#tour .ttp'),done:()=>tourEnd(1)});
dragAway($('#ib'),{ok:()=>$('#ib').classList.contains('on'),done:()=>ibSnooze()});
/* lazy-load more wallpapers near the end of the list */
const mo=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))loadMore()},{rootMargin:'700px'});
function watchMore(){mo.disconnect();const m=$('#more');if(m)mo.observe(m)}
function loadMore(){const g=$('#hb .grid'),pl=ui.pl;if(!g||!pl||ui.n>=pl.length)return;const f=ui.n;ui.n=Math.min(f+18,pl.length);cur=pl.slice(0,ui.n);g.insertAdjacentHTML('beforeend',pl.slice(f,ui.n).map((w,k)=>cardH(w,f+k)).join(''));if(ui.n>=pl.length){const m=$('#more');m&&m.remove();mo.disconnect()}else watchMore()}
/* ===== v3: Zedge-style type pages + new tab icons ===== */
const IG=(id,st,x2,y2)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${st.map((c,i)=>`<stop offset="${i/(st.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const SHN='<defs><linearGradient id="shG" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect class="shn" x="-26" y="-4" width="24" height="56" fill="url(#shG)"/>',SUN=(i,c)=>`<radialGradient id="${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbc4"/><stop offset="1" stop-color="${c}"/></radialGradient>`,TILE=i=>`<clipPath id="${i}"><rect x="3" y="3" width="42" height="42" rx="12"/></clipPath>`,RING='<rect x="3" y="3" width="42" height="42" rx="12" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>';
Object.assign(ILL,{
all:`<svg class="il" viewBox="0 0 48 48" aria-hidden="true"><defs>${IG('zA1',['#8b5cf6','#3b82f6','#22d3ee'],1,1)}${SUN('zA2','#fbbf24')}${TILE('zA3')}</defs><g clip-path="url(#zA3)"><rect x="3" y="3" width="42" height="42" fill="url(#zA1)"/><g class="m-sun"><circle cx="33" cy="15.5" r="5.2" fill="url(#zA2)"/></g><path class="m-h1" d="M0 38 14 23l9 10 6-7 19 20v6H0z" fill="#fff" opacity=".5"/><path class="m-h2" d="M0 43c8-8 16-9 23-3 7 5 15 3 25-4v14H0z" fill="#fff" opacity=".92"/><rect x="3" y="3" width="42" height="15" fill="#fff" opacity=".12"/>${SHN}</g>${RING}</svg>`,
'24h':`<svg class="il" viewBox="0 0 48 48" aria-hidden="true"><defs>${IG('zH1',['#2f9bff','#8fd3ff','#e3f4ff'],0,1)}${IG('zH5',['#080826','#25298a','#5a56c8'],0,1)}${IG('zH6',['#34c97a','#13804d'],0,1)}${SUN('zH2','#f59e0b')}${TILE('zH3')}<mask id="zH4"><rect width="48" height="48" fill="#fff"/><circle cx="28.5" cy="13.5" r="5.6" fill="#000"/></mask></defs><g clip-path="url(#zH3)"><rect x="3" y="3" width="42" height="42" fill="url(#zH1)"/><rect class="c24-n" x="3" y="3" width="42" height="42" fill="url(#zH5)"/><g class="c24-st"><g class="m-st"><circle cx="10" cy="12" r="1.1" fill="#fff"/><circle cx="36" cy="9" r="1" fill="#c7d2fe"/><circle cx="14" cy="23" r=".9" fill="#fff"/><circle cx="39" cy="22" r=".8" fill="#c7d2fe"/></g></g><ellipse class="c24-gl" cx="24" cy="33" rx="17" ry="7" fill="#ff8a3d"/><g class="c24-sun"><g class="m-rays" stroke="#fde047" stroke-width="1.7" stroke-linecap="round"><path d="M24 4.5v2.5M24 27v2.5M12.5 16h2.5M33 16h2.5M16 8l1.8 1.8M30.2 22.2 32 24M32 8l-1.8 1.8M17.8 22.2 16 24"/></g><circle cx="24" cy="16" r="6.4" fill="url(#zH2)"/></g><g class="c24-moon"><circle cx="24" cy="16" r="9" fill="#a5b4fc" opacity=".2"/><circle cx="24" cy="16" r="6.4" fill="#fff6cf" mask="url(#zH4)"/></g><path d="M3 33c8-6 14-7 21-3 7 4 14 3 21-2v17H3z" fill="url(#zH6)"/><path d="M3 40c9-4 17-3 24 0s13 2 18-1v6H3z" fill="#0f7a4b"/><path class="c24-hn" d="M3 33c8-6 14-7 21-3 7 4 14 3 21-2v17H3z" fill="#050818"/><path class="c24-hn" d="M3 40c9-4 17-3 24 0s13 2 18-1v6H3z" fill="#050818"/>${SHN}</g>${RING}</svg>`,
video:`<svg class="il" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="zV1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb02e"/><stop offset=".5" stop-color="#ff4d8d"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient>${IG('zV2',['#5ad1ff','#2563eb'],0,1)}</defs><g class="m-bd"><rect x="2" y="12.5" width="32" height="24" rx="8" fill="url(#zV1)"/><rect x="4.5" y="14.5" width="27" height="7" rx="3.5" fill="#fff" opacity=".22"/></g><path class="m-wd" d="M36.5 21.6 44.3 17.6c1.3-.7 2.9.3 2.9 1.8v10.2c0 1.5-1.6 2.5-2.9 1.8L36.5 28.4z" fill="url(#zV2)"/><path class="m-pl" d="M14.4 19.2v10.6c0 1 1.1 1.7 2 1.1l8.8-5.3c.8-.5.8-1.7 0-2.2l-8.8-5.3c-.9-.5-2 .1-2 1.1z" fill="#fff"/><path class="m-sp" d="M41 4l1.1 3 3 1.1-3 1.1L41 12.2l-1.1-3-3-1.1 3-1.1z" fill="#ffe58a"/></svg>`,
battery:`<svg class="il" viewBox="0 0 48 48" aria-hidden="true"><defs>${IG('zB1',['#4ade80','#facc15','#fb923c','#f472b6'],0,1)}</defs><rect class="m-cap" x="18.5" y="2.5" width="11" height="5.5" rx="2.7" fill="#4ade80"/><rect x="10.5" y="7.5" width="27" height="38" rx="8.5" fill="#0b1220" stroke="url(#zB1)" stroke-width="3"/><rect class="m-b m-b1" x="15" y="12.5" width="18" height="6" rx="2.6" fill="#4ade80"/><rect class="m-b m-b2" x="15" y="20.2" width="18" height="6" rx="2.6" fill="#bef264"/><rect class="m-b m-b3" x="15" y="27.9" width="18" height="6" rx="2.6" fill="#fb923c"/><rect class="m-b m-b4" x="15" y="35.6" width="18" height="6" rx="2.6" fill="#f472b6"/></svg>`,
dual:`<svg class="il" viewBox="0 0 48 48" aria-hidden="true"><defs>${IG('zD1',['#ff3d71','#ffa62b','#8b5cf6','#3b82f6'],1,1)}${IG('zD2',['#ffffff','#ffb3d1','#8fd3ff'],1,1)}${IG('zD3',['#1a2260','#0a0e2c'],0,1)}</defs><rect class="dg-bd" x="4.5" y="4.5" width="39" height="39" rx="11.5" fill="url(#zD3)" stroke="url(#zD1)" stroke-width="3.2"/><g class="dg-h" fill="none" stroke="url(#zD2)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 25 24 16l10 9v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 14 34z"/><path d="M20.5 36.5v-7h7v7"/></g><g class="dg-l" fill="none" stroke="url(#zD2)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="15.5" y="22.5" width="17" height="13.5" rx="3.5"/><path d="M19.5 22.5v-3.6a4.5 4.5 0 0 1 9 0v3.6M24 28v3"/></g></svg>`});
const TCFG={video:{cats:['live','nature','car','neon','space','game','abstract'],col:1},'24h':{cats:['space','nature','sunset','abstract','minimal','3d','neon']},dual:{cats:['nature','car','couple','girls','boys','neon','game']},battery:{cats:[]}};
const tw=(ty,sl,i)=>{const cv=ty==='video'&&(COLOV.covers||{})['video:'+sl],w=(cv&&walls.find(x=>x.id===cv&&x.type===ty&&inCat(x,sl)))||walls.find(x=>inCat(x,sl)&&x.type===ty)||walls.find(x=>inCat(x,sl)),M=MEDIA[w.id]||{},A=esc(art(w));
const im=ty==='dual'?`<span class="sp2"><img alt="" loading="lazy" src="${M.lock||A}"><img alt="" loading="lazy" src="${M.home||A}" style="filter:hue-rotate(70deg)"></span>`:`<img alt="" loading="lazy" src="${M.day||A}">`;
return `<button class="wide" style="--k:${i}" data-tpick="${ty}:${sl}">${im}<div><b>${cname(sl)}</b></div><span class="bd">${ic(BD[ty])}</span></button>`};
function typeHead(ty){if(!walls.some(w=>w.type===ty))return '';const C=TCFG[ty]||{cats:[]},order=[...new Set([...C.cats,...CATS.map(c=>c[0])])];let h='';const own=new Set(walls.filter(w=>w.type===ty).flatMap(wcats)),cs=order.filter(s=>own.has(s)&&CATS.some(c=>c[0]===s)).sort((a,b)=>S.prefs.includes(b)-S.prefs.includes(a));
if(cs.length)h+=`<div class="hrow zr">${cs.map((s,i)=>tw(ty,s,i)).join('')}</div>`;
if(ty==='img')h+=homeColRow();if(h)h+=AD(1); return h+'<div class="sh"><h3>'+(TL[ty]||'محبوب')+'</h3></div>'}
/* v1.9.12: tapping the active tab again goes back to that tab's main page */
function tabIsRoot(t){return t==='home'?(ui.htab==='all'&&!ui.cat&&!ui.q):t==='popular'?(!ui.pcat&&ui.range==='month'):t==='categories'?!ui.cat:t==='favs'?!ui.fcol:true}
/* same behaviour for every tab: tap = back to the tab's main page; tap again on the main page = smooth scroll to top */
function tabRoot(t){ui.cs={};if(t==='home'){ui.htab='all';ui.cat=null;ui.q=''}else if(t==='popular'){ui.pcat=null}else if(t==='categories'){ui.cat=null}else if(t==='favs'){ui.fcol=null}}
function tind(k){const T=$('.tabs'),a=T&&T.querySelector('.tab.on'),i=T&&T.querySelector('.tind');if(!a||!i)return;
const pos=e=>e.offsetLeft+(e.offsetWidth-44)/2,x=pos(a),pv=!k&&ui.tixk&&ui.tixk!==ui.htab?T.querySelector('.tab[data-htab="'+ui.tixk+'"]'):null;
/* a fresh element has no "before" state: pin it under the previous tab with transitions off, then slide */
i.style.transition='none';i.style.transform='translateX('+(pv?pos(pv):x)+'px)';void i.offsetWidth;i.style.transition='';i.style.transform='translateX('+x+'px)';ui.tixk=ui.htab}
addEventListener('resize',()=>tind(1));
function swapIn(){if(!ui.sw)return;ui.sw=0;const h=$('#hb');if(!h)return;h.style.setProperty('--sx',ui.sx+'px');h.classList.remove('swap');void h.offsetWidth;h.classList.add('swap');if(scrollY>0)scrollTo({top:0,behavior:'smooth'})}
PG.tcat=a=>{const[ty,sl]=a.split(':');cur=byPop(walls.filter(w=>w.type===ty&&inCat(w,sl)),'week','tcat|'+ty+'|'+sl);return hdr(cname(sl)+' · '+TL[ty])+`<div class="zg"><p class="sub tch">${ic(BD[ty])}${fa(cur.length)} والپیپر ${TL[ty]}</p>${cur.length?grid(cur):emp('image','هنوز والپیپری در این فهرست نیست','وقتی والپیپر تازه‌ای اضافه شود، اینجا نمایش داده می‌شود.')}</div>`};
/* v1.9.238: the outline colour follows the admin. Set by hand = that colour. Otherwise: an automatic colour collection (an online colour row) takes the colour it is made of, a hand-made one takes a hue from its position among the HAND-MADE ones (the online colour rows between them no longer shift it) */
const cci=i=>{let n=0;for(let j=0;j<i;j++)if(!colKeyOf((COLX[j]||[])[3]))n++;return n};
const cc=i=>{const ck=colKeyOf((COLX[i]||[])[3]);if(ck){const c=CLR(),lb=c&&c.label&&(c.label(ck)||c.label(String(ck).split(/[-:]/)[0]));return '--c:'+colHex(ck,(lb&&lb.hex)||(COL[i]&&COL[i][2])||'#888')}return '--c:'+colHex(colKey(i),'hsl('+((cci(i)*47+23)%360)+',70%,60%)')};
function domCol(im){try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(im,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let r=0,g=0,b=0,w=0;
for(let i=0;i<d.length;i+=4){const mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]),sa=(mx-mn)/(mx||1),k=.05+sa*sa;r+=d[i]*k;g+=d[i+1]*k;b+=d[i+2]*k;w+=k}
r/=w*255;g/=w*255;b/=w*255;const M=Math.max(r,g,b),m=Math.min(r,g,b),df=M-m;let h=0;if(df){h=M===r?((g-b)/df)%6:M===g?(b-r)/df+2:(r-g)/df+4;h=(h*60+360)%360}
return 'hsl('+Math.round(h)+','+Math.round(Math.min(85,Math.max(55,(M?df/M:0)*100+15)))+'%,60%)'}catch(e){return null}}
function tint(){document.querySelectorAll('.tall:not([data-t]),.cli:not([data-t]),.cov:not([data-t])').forEach(e=>{e.dataset.t=1;const im=e.querySelector('img');if(!im)return;const go=()=>{const c=domCol(im);if(c)e.style.setProperty('--c',c)};im.complete&&im.naturalWidth?go():im.addEventListener('load',go,{once:true})})}
new MutationObserver(tint).observe(document.body,{childList:true,subtree:true});
try{history.scrollRestoration='manual'}catch(e){}
net();render(1);window.APP_UP=1;dispatchEvent(new Event('walls:up'));DL.boot();route();save();tint();if(!location.hash)scrollTo(0,0);addEventListener('pageshow',e=>{if(!location.hash&&!ui.d&&!ui.sub&&scrollY>0)scrollTo(0,0)});
setTimeout(()=>{if(!S.tourSeen&&!T&&ui.tab==='home'&&!ui.sub&&ui.d==null)startTour(0);else maybeIb()},1500);

/* ===== v5 runtime ===== */
/* v1.9.115: splash progress from real steps (catalog, first images, update check). SP.set only moves forward. */
const SP={p:0,target:0,raf:0,
  /* the bar is drawn every frame: it eases toward the last real step and, while a step is still running, creeps forward slowly (never past target+8), so it does not freeze */
  set(v,label){if(v>this.target)this.target=Math.min(100,v);const s=document.getElementById('splash');if(!s)return;/* v1.9.231: no status text above the progress bar (it flashed); `label` is accepted and ignored */if(!this.raf)this.raf=requestAnimationFrame(()=>this.frame())},
  frame(){const s=document.getElementById('splash');if(!s){this.raf=0;return}const T=this.target;if(this.p<T)this.p=Math.min(T,this.p+Math.max(0.25,(T-this.p)*0.08));else if(T<100&&this.p<T+8)this.p=Math.min(T+8,this.p+0.06);const i=s.querySelector('.sp-pg i');if(i)i.style.transform='scaleX('+(this.p/100).toFixed(4)+')';const cap=T>=100?100:Math.min(100,T+8);this.raf=this.p<cap?requestAnimationFrame(()=>this.frame()):0}};
/* home is ready when the images the user can see have loaded or failed (lazy images below the fold are not counted). Times out, so the splash can never wait forever. */
function homeWait(){const t0=performance.now(),isFa=document.documentElement.lang==='fa',num=n=>isFa?fa(n):String(n);return new Promise(res=>{const finish=()=>{SP.set(100,['آماده','Ready']);dispatchEvent(new Event('walls:homeready'));res()};const tick=()=>{const V=document.getElementById('view');if(!V)return finish();const el=performance.now()-t0,loading=!!V.querySelector('.sk');const vis=[...V.querySelectorAll('img')].filter(im=>!im.closest('.ad,.abi,.nx')&&!im.classList.contains('nx')&&im.getBoundingClientRect().top<innerHeight&&im.getBoundingClientRect().bottom>0);const ok=vis.filter(im=>(im.complete&&!im.hasAttribute('data-src'))||im.classList.contains('ld')).length;SP.set(40+Math.round(55*(vis.length?ok/vis.length:0)),['تصاویر صفحه‌ی اصلی '+num(ok)+' از '+num(vis.length),'Home images '+num(ok)+' of '+num(vis.length)]);const ready=!loading&&(vis.length?ok>=vis.length:el>1500);if(ready||el>2500)return finish();setTimeout(tick,120)};tick()})}
/* splash: first load + resume after a long absence (installed app) */
(()=>{const s=document.getElementById('splash');if(!s){/* v1.9.252: index.html removes the splash when this visit has already shown it (reload after an update etc.): behave as if it had ended once the home page is ready */const H=new Promise(r=>addEventListener('walls:homeready',r,{once:true}));Promise.race([H,new Promise(r=>setTimeout(r,2500))]).then(()=>{BOOT.done=1;dispatchEvent(new Event('walls:splashgone'))});return}{const vv=s.querySelector('.sp-v');if(vv)vv.textContent='v'+APP_VER}const html=s.outerHTML;let hid=0;
const hide=(el,min,t0)=>{const w=Math.max(0,min-(performance.now()-t0));setTimeout(()=>{BOOT.done=1;el.classList.add('out');dispatchEvent(new Event('walls:splashgone'));setTimeout(()=>el.remove(),650)},w)};
/* v1.4.7: while the splash is up the app looks for a new version and for new notifications (BOOT.run, defined further down); the splash stays until both finished (1.5 s at most) */
const checks=f=>Promise.race([Promise.resolve().then(()=>BOOT.run&&BOOT.run(f)).catch(()=>0),new Promise(r=>setTimeout(r,1500))]);
const HOME=new Promise(r=>addEventListener('walls:homeready',r,{once:true})),cap=new Promise(r=>setTimeout(r,3000));
const first=()=>{if(hid)return;hid=1;SP.set(12,['در حال بررسی به‌روزرسانی…','Checking for updates…']);Promise.all([checks(1).then(()=>SP.set(30,['در حال آماده‌سازی…','Preparing…'])),Promise.race([HOME,cap])]).then(()=>{SP.set(100,['آماده','Ready']);hide(s,1100,0)})};document.readyState==='complete'?first():addEventListener('load',first);setTimeout(first,3500);
let away=0,lastUc=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){away=Date.now();return}
if(Date.now()-lastUc>3e5&&window.REGP&&!PREVIEW){lastUc=Date.now();REGP.then(r=>r&&r.update()).catch(()=>0)}
if(away&&Date.now()-away>10*60*1000){/* v1.9.252: no splash on resume (the splash shows once, when the app is opened); only the quiet notification check */Promise.resolve().then(()=>NT.poll()).catch(()=>0)}away=0})})();
/* service worker (needed for real install on https) */
let SWERR='';if('serviceWorker'in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)))(window.REGP=navigator.serviceWorker.register('sw.js',{updateViaCache:'none'})).then(r=>{REG=r}).catch(e=>{SWERR=String(e&&e.message||e);window.WZERR&&WZERR.report('sw','Service worker registration failed: '+SWERR)});
/* ---- ads: panel-agnostic slot standard ----
   Every placement is a STATIC fixed-size box (.ad[data-k]): the only default slot is vw (viewer, 320x100) on every screen, custom banners use the size set in the admin. Nothing shifts when an ad loads and the size never follows the creative.
   Paste the snippet your ad panel gives you into ADS.slots.vw.html.
   Tokens: {{id}} unique container id, {{w}} / {{h}} the slot's fixed size. <script> tags in the snippet are executed. */
(()=>{let pr=null,rt=0;
/* v1.7.9: ADS.scripts entries are either an address or a full script block (inline code, e.g. Yektanet). Slot HTML without a script tag (just a div) is put on the page first and the network script is started right after, so the network finds its div; slot HTML that has its own script waits for the main script (max 6 s). */
/* CSP (v1.9.97): ad code is never run as inline script. An admin block is reduced to the address of its network script; only yektanet hosts are allowed. */
const AD_SRC_OK=/^https:\/\/cdn\.yektanet\.(ir|com)\//;
const ld=s=>new Promise(r=>{s=String(s||'').trim();if(!s)return r();let src=s;
if(/^</.test(s)){const m=/https:\/\/cdn\.yektanet\.(?:ir|com)\/[^"'\s,)\\]+/.exec(s);if(!m)return r();src=m[0].replace(/\?v=?$/,'');window.yektanetAnalyticsObject='yektanet';window.yektanet=window.yektanet||function(){window.yektanet.q.push(arguments)};window.yektanet.q=window.yektanet.q||[]}
if(!AD_SRC_OK.test(src))return r();const e=document.createElement('script');e.dataset.ads=1;e.async=true;e.src=src+'?v='+new Date().toISOString().slice(0,13).replace(/\D/g,'');e.onload=e.onerror=()=>r();document.head.append(e)});
/* v1.9.100: the ad network script is third-party code, so it no longer starts with the first slot. It waits for the first user interaction (started when the browser is idle, so the tap itself is never slowed down) or, for a visitor who only looks, AD_WAIT ms after the page's load event. Slots stay collapsed meanwhile (v1.9.16: no space until the creative has loaded), so nothing shifts. rum.js reports ads on/off, the app version and the time the script finished (metric ADS) so the effect can be compared per release (supabase/migrations/011_rum_ads.sql). */
const AD_WAIT=3500;let gOpen=0,gate=null;
const adGate=()=>gate||(gate=new Promise(res=>{const EV=['pointerdown','touchstart','keydown','scroll','wheel'];
 const open=()=>{if(gOpen)return;gOpen=1;EV.forEach(n=>removeEventListener(n,tap,true));res()};
 const idle=()=>'requestIdleCallback'in window?requestIdleCallback(open,{timeout:1200}):setTimeout(open,300);
 const tap=()=>{EV.forEach(n=>removeEventListener(n,tap,true));idle()};
 EV.forEach(n=>addEventListener(n,tap,{capture:true,passive:true}));
 const after=()=>setTimeout(idle,AD_WAIT);document.readyState==='complete'?after():addEventListener('load',after,{once:true})}));
const runAll=()=>{if(ADS.scripts.length)window.WZ_ADS_ON=1;document.querySelectorAll('script[data-ads]').forEach(x=>x.remove());const all=Promise.all(ADS.scripts.map(ld)).then(()=>{if(ADS.scripts.length&&!window.WZ_ADS_T)window.WZ_ADS_T=Math.round(performance.now())});return Promise.race([all,new Promise(r=>setTimeout(r,6e3))])};
const load=()=>pr||(pr=adGate().then(runAll));
/* a slot that appears after the network script already ran: run the script again (throttled) so the network scans the new div */
const again=()=>{if(!gOpen)return;clearTimeout(rt);rt=setTimeout(()=>{pr=runAll()},700)}; /* before the gate opens, the one pending run scans every slot that is on the page by then */
/* v1.8.2: one network id can live in only one slot at a time. A visible, filled slot is never emptied by another one any more (that was the "ad shows, then vanishes" flicker): the newcomer waits, collapsed, until the holder leaves the screen. The viewer's slot may always take over from a slot behind it. */
const vis=s=>{const r=s.getBoundingClientRect();return s.isConnected&&r.height>0&&r.bottom>0&&r.top<innerHeight};
/* v1.9.70: static size - the slot is always exactly its declared size (data-fw x data-fh). The creative is never measured. Only when the screen is narrower than the banner is it scaled down as a whole (so it is never cut off). */
function fit(el){const b=el.querySelector('.ab');if(!b||!b.classList.contains('on'))return;const n=+el.dataset.fw>0?{w:+el.dataset.fw,h:+el.dataset.fh}:null;if(!n)return;const cw=el.clientWidth||innerWidth,k=n.w>cw?cw/n.w:1,w=Math.round(n.w*k),h=Math.round(n.h*k),c=b.firstElementChild;
if(c){const tr=k<1?'scale('+k+')':'';if(c.style.transform!==tr){c.style.transform=tr;c.style.transformOrigin='center'}}
if(Math.abs((parseInt(el.style.getPropertyValue('--w'))||0)-w)>1||Math.abs((parseInt(el.style.getPropertyValue('--h'))||0)-h)>1){el.style.setProperty('--w',w+'px');el.style.setProperty('--h',h+'px');el.dataset.size=w+'x'+h}b.dataset.nw=w;b.dataset.nh=h}
/* v1.9.16: a slot takes no space until its creative has really loaded (image decoded / frame loaded / sized widget); then it fades in. Once shown it never collapses again by itself. */
function rdy(b){let pend=false;for(const n of b.querySelectorAll('img,iframe,ins,canvas,video,embed,object')){const tg=n.tagName;if(tg==='IMG'){if(n.complete&&n.naturalWidth>20&&n.naturalHeight>20)return true;if(n.complete&&n.naturalWidth>0)continue;pend=true;continue}const r=n.getBoundingClientRect();if(r.width<=20||r.height<=20)continue;if(tg==='IFRAME'){if(n.dataset.l)return true}else if(tg==='INS'){const t=n.getAttribute('data-ad-status');if(n.classList.contains('adsbygoogle')?t==='filled':(!t||t==='filled'))return true}else return true;pend=true}
if(pend)return false;for(const n of b.querySelectorAll('div:not(.abi),a,span,section,article')){const r=n.getBoundingClientRect();if(r.width>20&&r.height>20)return true}return false}
function chk(el){const b=el.querySelector('.ab');if(!b||!b.classList.contains('on')||el.hasAttribute('data-ld'))return;if(rdy(b)){b.dataset.ld=1;el.setAttribute('data-ld','')}}
function watch(el){const b=el.querySelector('.ab');if(!b||b._w)return;b._w=1;let q=0;const go=()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{fit(el);chk(el)})};new MutationObserver(go).observe(b,{childList:true,subtree:true,attributes:true,attributeFilter:['width','height','style','src']});b.addEventListener('load',e=>{const t=e.target;if(t&&t.tagName==='IFRAME')t.dataset.l=1;go()},true);[300,1000,2500,5000].forEach(t=>setTimeout(go,t));go()}
function mount(el){if(el.dataset.m)return;el.dataset.m=1;el.removeAttribute('data-wait');const FX=+el.dataset.fw>0?[+el.dataset.fw,+el.dataset.fh]:null;if(FX){el.style.setProperty('--w',FX[0]+'px');el.style.setProperty('--h',FX[1]+'px')}else{el.style.removeProperty('--w');el.style.removeProperty('--h')}const cs=getComputedStyle(el),w=FX?FX[0]:parseInt(cs.getPropertyValue('--w')),h=FX?FX[1]:parseInt(cs.getPropertyValue('--h')),b=el.querySelector('.ab'),sn=((ADS.slots[el.dataset.k]||{}).html||'').trim();el.dataset.size=w+'x'+h;
if(!sn){el.removeAttribute('data-ld');const p=b.querySelector('.adph');if(p)p.textContent='جای بنر '+fa(w)+'×'+fa(h);return}
/* v1.8.1: a slot that was rebuilt (page re-rendered) gets the already filled ad content of the slot it replaces instead of starting empty */
const sg=sn+'|'+w+'x'+h,kp=ADS.keep[el.dataset.k];if(kp&&kp!==b&&!kp.isConnected&&kp.dataset.sig===sg&&kp.firstElementChild){b.innerHTML='';b.append(...kp.childNodes);b.classList.add('on');b.dataset.sig=sg;if(kp.dataset.nw){b.dataset.nw=kp.dataset.nw;b.dataset.nh=kp.dataset.nh;el.style.setProperty('--w',kp.dataset.nw+'px');el.style.setProperty('--h',kp.dataset.nh+'px')}ADS.keep[el.dataset.k]=b;watch(el);chk(el);return}
const html=sn.replace(/{{id}}/g,el.id).replace(/{{w}}/g,w).replace(/{{h}}/g,h).replace(/<script\b[\s\S]*?<\/script\s*>/gi,''),hasS=false;
const put=()=>{const ids=[...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)].map(m=>m[1]),inV=!!el.closest('#dt');
for(const id of ids){const o=document.getElementById(id),s=o&&o.closest('.ad');if(s&&s!==el&&s.querySelector('.ab.on')&&vis(s)&&!(inV&&!s.closest('#dt'))){delete el.dataset.m;el.dataset.wait=1;return false}}
ids.forEach(id=>{const o=document.getElementById(id),s=o&&o.closest('.ad');if(s&&s!==el){const bb=s.querySelector('.ab');bb.innerHTML='<span class="adph"></span>';bb.classList.remove('on');delete bb.dataset.ld;s.removeAttribute('data-ld');bb.dataset.stolen=1;s.style.removeProperty('--w');s.style.removeProperty('--h')}});
const t=document.createElement('template');t.innerHTML=html;t.content.querySelectorAll('script').forEach(o=>{const n=document.createElement('script');[...o.attributes].forEach(a=>n.setAttribute(a.name,a.value));n.text=o.textContent;o.replaceWith(n)});const wr=document.createElement('div');wr.className='abi';wr.style.width=w+'px';wr.style.height=h+'px';wr.append(t.content);b.innerHTML='';b.append(wr);b.classList.add('on');delete b.dataset.stolen;b.dataset.sig=sg;ADS.keep[el.dataset.k]=b;watch(el);return true};
if(hasS)load().then(put);else if(pr){if(put())again()}else{put();load()}}
const seen=new WeakSet();
/* v1.8.1: slots stay observed; one that was emptied (another slot took its fixed id) is filled again when it scrolls back into view */
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target,b=el.querySelector('.ab');if(!el.dataset.m)mount(el);else if(b&&!b.classList.contains('on')&&((ADS.slots[el.dataset.k]||{}).html||'').trim()){delete el.dataset.m;mount(el)}}),{rootMargin:'300px'}):null;
let tm;const scan=()=>document.querySelectorAll('.ad[data-k]').forEach(el=>{if(seen.has(el))return;seen.add(el);if(io)io.observe(el);else mount(el)});
new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(scan,60)}).observe(document.body,{childList:true,subtree:true});scan();
/* v1.8.2: waiting / emptied slots are retried every 1.5 s while they are near the screen (the holder left, or the viewer closed) */
setInterval(()=>{if(document.hidden)return;document.querySelectorAll('.ad[data-k]').forEach(el=>{const b=el.querySelector('.ab');if(!b)return;const r=el.getBoundingClientRect();if(r.bottom<-300||r.top>innerHeight+300)return;if(el.closest('#dt')&&el.dataset.m&&!el.hasAttribute('data-ld')&&b.classList.contains('on')&&(el._tr=(el._tr||0)+1)>=2&&el._tr<=10&&el._tr%2===0)again();if(el.dataset.wait){delete el.dataset.wait;delete el.dataset.m;mount(el)}else if(b.dataset.stolen&&!b.classList.contains('on')&&((ADS.slots[el.dataset.k]||{}).html||'').trim()){delete b.dataset.stolen;delete el.dataset.m;mount(el)}})},1500);
/* v1.7.10: when the ad settings change (late load, refresh, new publish) slots that were already on screen are filled again */
ADS.refresh=()=>{const sg=JSON.stringify([ADS.slots.vw.html,ADS.slots.md.html,ADS.scripts,ADS.items]);if(sg===ADS.sig)return;ADS.sig=sg;pr=null;clearTimeout(rt);ADS.keep={};document.querySelectorAll('.ad[data-k][data-m],.ad[data-k][data-wait]').forEach(el=>{delete el.dataset.m;el.removeAttribute('data-wait');el.style.removeProperty('--w');el.style.removeProperty('--h');if(io)io.unobserve(el);seen.delete(el);el.removeAttribute('data-ld');const b=el.querySelector('.ab');if(b){b.classList.remove('on');delete b.dataset.ld;b.innerHTML='<span class="adph"></span>'}});scan()};
/* v1.9.69: load a slot's ad again (viewer banner refresh). The slot keeps its height while the new creative loads. */
ADS.reload=el=>{try{const b=el&&el.querySelector('.ab');if(!b||!el.dataset.m||el._rl||ADS.rlFail)return;
/* v1.9.206: the viewer banner vanished after a few wallpapers. The refresh emptied the slot and relied on the network script to fill it again; when it did not (the network skips a position it already served), the slot stayed collapsed (.ad:not([data-ld]) = height 0) for the rest of the visit. Now the current creative is kept aside and put back if the new one has not loaded in time; after one failed refresh the viewer banner is simply left alone. */
const k=el.dataset.k,keep=b.classList.contains('on')&&b.firstChild?[...b.childNodes]:null,sig=b.dataset.sig,nw=b.dataset.nw,nh=b.dataset.nh;
const h=el.offsetHeight;if(h>0){el.style.minHeight=h+'px';setTimeout(()=>{el.style.minHeight=''},8e3)}
delete ADS.keep[k];delete el.dataset.m;el.removeAttribute('data-ld');b.classList.remove('on');delete b.dataset.ld;delete b.dataset.sig;b.innerHTML='<span class="adph"></span>';
el._rl=1;mount(el);
setTimeout(()=>{el._rl=0;if(el.hasAttribute('data-ld'))return;ADS.rlFail=1;if(!keep||!el.isConnected)return;b.innerHTML='';b.append(...keep);b.classList.add('on');b.dataset.ld=1;if(sig)b.dataset.sig=sig;if(nw){b.dataset.nw=nw;b.dataset.nh=nh}el.dataset.m=1;ADS.keep[k]=b;el.setAttribute('data-ld','');el.style.minHeight=''},7500)}catch(e){}}})();
/* ---- sharing: native sheet where it exists (Android, iOS, Windows, macOS), otherwise our own sheet ---- */
let APP_URL=''; /* e.g. 'https://walls.example.com/' — empty = detect automatically */
const PLAT=(()=>{const u=navigator.userAgent,ip=/iphone|ipad|ipod/i.test(u)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);return{ios:ip,android:/android/i.test(u),win:/windows/i.test(u),mac:!ip&&/macintosh|mac os x/i.test(u),ff:/firefox|fxios/i.test(u),sam:/samsungbrowser/i.test(u),edge:/edg(e|a|ios)?\//i.test(u),safari:/safari/i.test(u)&&!/chrome|crios|chromium|android|fxios|edg/i.test(u),chrome:/chrome|crios/i.test(u)&&!/edg|opr\/|samsungbrowser/i.test(u),ioschr:ip&&/crios|fxios|edgios/i.test(u),linux:/linux/i.test(u)&&!/android/i.test(u),cros:/cros/i.test(u)}})();
const latin=v=>String(v||'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g,'');
/* 0912…, 98912…, 0098912…, 912… -> 09XXXXXXXXX, or '' */
const ir09=v=>{const d=latin(v).replace(/^(0098|98|0)?/,'');return /^9\d{9}$/.test(d)?'0'+d:''};
/* where Google sends the user back to: always the page the login started on (the session lives in this origin's storage) */
function loginUrl(){try{if(/^https?:/.test(location.href)&&window.top===window.self)return location.origin+location.pathname}catch(e){}return baseUrl().split('?')[0]}
function loginReset(){document.querySelectorAll('.lb').forEach(x=>{x.disabled=false;x.classList.remove('ld')})}
addEventListener('pageshow',e=>{if(e.persisted)loginReset()});
/* v1.8.8: readable reason when Google / Supabase reports a failed sign-in */
function authMsg(e){const m=String(e||'');return /access_denied/i.test(m)?'ورود با گوگل لغو شد':/provider is not enabled|unsupported provider/i.test(m)?'ورود با گوگل در سرور فعال نیست':/redirect_uri_mismatch|invalid_client|exchange external code|oauth secret/i.test(m)?'کلید گوگل در سرور درست تنظیم نشده':/saving new user/i.test(m)?'ساخت حساب در سرور انجام نشد':'ورود با گوگل انجام نشد'}
function baseUrl(){if(APP_URL)return APP_URL.split('#')[0].replace(/^http:\/\/(?!localhost|127\.)/i,'https://');let u=location.href.split('#')[0];if(!/^https?:/.test(u)){try{u=top.location.href.split('#')[0]}catch(e){}}if(!/^https?:/.test(u)&&document.referrer)u=document.referrer.split('#')[0];return u}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;opacity:0';document.body.append(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}}
/* share helpers (canNative, shareAny, shareSheet) moved to chunks/share.js: loaded by lzShare() */
/* ---- install help per browser/OS ---- */
function instHelp(){let framed=false;try{framed=top!==self}catch(e){framed=true}
if(framed)return 'این صفحه داخل یک قاب باز شده؛ آدرس سایت را در تب خود مرورگر باز کنید، بعد دوباره «نصب» را بزنید.';
if(PLAT.ios&&PLAT.ioschr)return 'در این مرورگر دکمه‌ی اشتراک‌گذاری را بزنید و «Add to Home Screen» (افزودن به صفحه‌ی اصلی) را انتخاب کنید. اگر گزینه را ندیدید، والز را در Safari باز کنید.';
if(PLAT.ios)return 'در Safari دکمه‌ی اشتراک‌گذاری (مربع با فلش رو به بالا) را بزنید، «Add to Home Screen» (افزودن به صفحه‌ی اصلی) و بعد «Add». برنامه با آیکون خودش و تمام‌صفحه باز می‌شود.';
if(PLAT.android&&PLAT.ff)return 'در Firefox منوی ⋮ را باز کنید و «Install» (نصب) را بزنید تا آیکون برنامه به صفحه‌ی اصلی اضافه شود.';
if(PLAT.android&&PLAT.sam)return 'در Samsung Internet منو را باز کنید و «افزودن صفحه به» ← «صفحه‌ی اصلی» یا «نصب» را بزنید.';
if(PLAT.android)return 'از منوی مرورگر (⋮) گزینه‌ی «Install app» یا «Add to Home screen» را بزنید. اگر دکمه‌ی نصب بالا فعال نبود، چند ثانیه بعد از باز شدن صفحه دوباره امتحان کنید.';
if(PLAT.mac&&PLAT.safari)return 'در Safari از منوی File گزینه‌ی «Add to Dock» را بزنید؛ والز مثل یک برنامه‌ی مک در Dock و Launchpad می‌آید.';
if(PLAT.ff)return 'Firefox روی کامپیوتر نصب برنامه‌ی وب را پشتیبانی نمی‌کند. با Chrome یا Edge'+(PLAT.mac?' (یا Safari)':'')+' باز کنید و آیکون نصب نوار آدرس را بزنید.';
if(PLAT.edge)return 'در Edge آیکون نصب (مانیتور با علامت +) را در نوار آدرس بزنید، یا منوی ⋯ ← «Apps» ← «Install this site as an app». والز در پنجره‌ی جداگانه باز می‌شود.';
if(PLAT.chrome&&PLAT.mac)return 'در Chrome آیکون نصب (مانیتور با فلش) را در سمت راست نوار آدرس بزنید، یا منوی ⋮ ← «Save and share» ← «Install page as app». والز در پنجره‌ی جداگانه باز می‌شود و در Dock و Launchpad می‌آید.';
return 'آیکون نصب (مانیتور با فلش) در سمت راست نوار آدرس یا منوی ⋮ ← «Install والز» را بزنید؛ برنامه در پنجره‌ی جداگانه و بدون نوار مرورگر باز می‌شود.'}

/* ---- v1.9.182: swipe a toast or the offline banner away ----
   One gesture for both. It locks to one axis after 10 px: sideways (either way) or away from the screen edge the bar sits on (the toast down, the banner up); pushing the
   other way does nothing, so the bar never wanders diagonally or into the middle of the screen. The bar follows the finger through --dx / --dy (the CSS builds its transform from them),
   fades a little, and on release either goes (past 72 px sideways / 40 px away, or a quick flick) or springs back. The click that ends a drag is swallowed. */
function swipeAway(el,o){let on=0,mv=0,ax='',x0=0,y0=0,dx=0,dy=0,lx=0,ly=0,lt=0,vx=0,vy=0,pid=0,sup=0;const sgn=o.up?-1:1;
 const clear=()=>{el.style.removeProperty('--dx');el.style.removeProperty('--dy');el.style.removeProperty('opacity')};
 const put=()=>{el.style.setProperty('--dx',dx+'px');el.style.setProperty('--dy',dy+'px');el.style.opacity=Math.max(.3,1-Math.max(Math.abs(dx)/260,Math.abs(dy)/100)).toFixed(2)};
 const stop=()=>{on=0;mv=0;el.classList.remove('sw')};
 el.addEventListener('pointerdown',e=>{sup=0;if(e.button>0||!o.active())return;on=1;mv=0;ax='';x0=lx=e.clientX;y0=ly=e.clientY;lt=e.timeStamp;dx=dy=vx=vy=0;pid=e.pointerId;if(o.hold)o.hold()});
 el.addEventListener('pointermove',e=>{if(!on||e.pointerId!==pid)return;const mx=e.clientX-x0,my=e.clientY-y0;
  if(!mv){if(Math.hypot(mx,my)<(e.target.closest&&e.target.closest('.tact')?20:10))return;
   if(Math.abs(mx)>=Math.abs(my))ax='x';else if(my*sgn>0)ax='y';else{stop();if(o.release)o.release();return}
   mv=1;el.classList.add('sw');try{el.setPointerCapture(pid)}catch(_){}}
  if(e.timeStamp>lt){vx=(e.clientX-lx)/(e.timeStamp-lt);vy=(e.clientY-ly)/(e.timeStamp-lt);lx=e.clientX;ly=e.clientY;lt=e.timeStamp}
  dx=ax==='x'?mx:0;dy=ax==='y'?sgn*Math.max(0,my*sgn):0;put()});
 const end=()=>{if(!on)return;const moved=mv;stop();if(!moved){if(o.release)o.release();return}
  sup=1;setTimeout(()=>{sup=0},400);
  const far=ax==='x'?Math.abs(dx):Math.abs(dy),v=ax==='x'?Math.abs(vx):vy*sgn;
  if(far>(ax==='x'?72:40)||(far>14&&v>.5)){
   if(ax==='x'){const d=dx||vx;dx+=(d<0?-1:1)*Math.max(240,el.offsetWidth||0)}else dy+=sgn*80;
   el.style.setProperty('--dx',dx+'px');el.style.setProperty('--dy',dy+'px');el.style.removeProperty('opacity');o.dismiss();
   setTimeout(()=>{if(o.hidden())clear()},450)}
  else{clear();if(o.release)o.release()}};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
 el.addEventListener('click',e=>{if(sup){sup=0;e.preventDefault();e.stopPropagation()}},true);
 return{abort(){stop();clear()}}}
(()=>{const t=document.getElementById('toast'),f=document.getElementById('off');
 const hide=()=>t.classList.remove('on');
 if(t)toast.abort=swipeAway(t,{active:()=>t.classList.contains('on'),hold:()=>clearTimeout(toast.t),
  release:()=>{clearTimeout(toast.t);if(t.classList.contains('on'))toast.t=setTimeout(hide,t.classList.contains('act')?5000:2600)},
  dismiss:()=>{clearTimeout(toast.t);hide()},hidden:()=>!t.classList.contains('on')}).abort;
 if(f)swipeAway(f,{up:true,active:()=>f.classList.contains('on')&&!f.classList.contains('dis'),dismiss:()=>f.classList.add('dis'),hidden:()=>f.classList.contains('dis')||!f.classList.contains('on')})})();
/* ---- performance: pause what is off-screen or hidden, lighter mode on weak devices ---- */
(()=>{const de=document.documentElement,weak=(navigator.deviceMemory&&navigator.deviceMemory<=3)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.connection&&navigator.connection.saveData);if(weak)de.classList.add('lite');
document.addEventListener('visibilitychange',()=>de.classList.toggle('paused',document.hidden));
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('off',!e.isIntersecting)),{rootMargin:'120px'}):null;
if(io){let tm;const scan=()=>document.querySelectorAll('.card:not([data-o]),.wide:not([data-o]),.tall:not([data-o])').forEach(el=>{el.dataset.o=1;io.observe(el)});
new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(scan,80)}).observe(document.getElementById('view'),{childList:true,subtree:true});scan()}})();
/* ---- set wallpaper: best the web allows ---- */
async function wallFile(w){const o=await origFile(w);let b=o.blob,x=o.ext;if(w.type==='video')return new File([b],'wallzz-'+w.id+'.'+x,{type:b.type||'video/mp4'});if(x!=='jpg'&&x!=='png'){b=await pngOf(b);x='png'}else if(!/^image\//.test(b.type))b=new Blob([b],{type:x==='png'?'image/png':'image/jpeg'});return b&&new File([b],'wallzz-'+w.id+'.'+x,{type:b.type})}
async function setWall(w,where){wzEv('set_wall');
if(PLAT.ios&&navigator.share){try{const f=await wallFile(w);if(f&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});if(w.type==='video'){toast('«Save Video» را بزنید تا ویدیو ذخیره شود');return}toast('«Save Image» را بزنید؛ بعد در Photos ← اشتراک ← Use as Wallpaper '+where);return}}catch(e){if(e&&e.name==='AbortError')return}}
const vid=w.type==='video';if(!await dl(w,vid?'ویدیو ذخیره شد':'تصویر ذخیره شد'))return;
if(PLAT.android&&!PLAT.ff&&setWall.f&&navigator.canShare&&navigator.canShare({files:[setWall.f]}))toast(vid?'ویدیو ذخیره شد؛ برای تنظیم بازش کنید':'تصویر ذخیره شد؛ برای تنظیم بازش کنید','باز کردن','openwp');
else toast('از گالری آن را '+where+' تنظیم کنید')}

/* no right-click menu and no text selection, except inside text fields */
(function(){const ok=n=>{const el=n&&n.nodeType===3?n.parentElement:n;return !!(el&&el.closest&&el.closest('input,textarea'))};
document.addEventListener('contextmenu',e=>{if(!ok(e.target))e.preventDefault()},true);
document.addEventListener('selectstart',e=>{if(!ok(e.target))e.preventDefault()},true);
document.addEventListener('dragstart',e=>{if(!ok(e.target))e.preventDefault()},true)})();

/* install diagnostics (shown in the install sheet) */
async function instDiag(){const el=$('#idg');if(!el)return;
const ok=(b,x)=>`<div class="dgr ${b?'y':'n'}"><i>${b?'✓':'✕'}</i><span>${x}</span></div>`;let h='';
const sec=!!window.isSecureContext;h+=ok(sec,sec?'اتصال امن (HTTPS) است':'اتصال امن نیست؛ نصب فقط روی HTTPS یا localhost کار می‌کند');
let mf=false,mi=false;try{const l=document.querySelector('link[rel=manifest]'),r=await fetch(l.href,{cache:'no-store'});if(r.ok){const j=await r.json(),ic2=j.icons||[];mf=!!(j.name&&j.start_url&&/standalone|fullscreen|minimal-ui/.test(j.display||''));mi=ic2.some(i=>/192/.test(i.sizes||''))&&ic2.some(i=>/512/.test(i.sizes||''))}}catch(e){}
h+=ok(mf,mf?'فایل manifest درست خوانده شد':'فایل manifest پیدا یا خوانده نشد');h+=ok(mi,mi?'آیکن‌های ۱۹۲ و ۵۱۲ تعریف شده‌اند':'آیکن ۱۹۲ یا ۵۱۲ در manifest نیست');
let sw=false;try{const r=await navigator.serviceWorker.getRegistration();sw=!!(r&&(r.active||r.waiting||r.installing))}catch(e){}
h+=ok(sw,sw?'Service Worker فعال است':'Service Worker فعال نیست'+(SWERR?' ('+esc(SWERR)+')':''));
const inst=isStandalone();h+=ok(!inst,inst?'همین حالا به‌صورت برنامه‌ی نصب‌شده باز است':'در حالت برنامه‌ی نصب‌شده نیست');
h+=ok(!!PW,PW?'مرورگر پیشنهاد نصب را فرستاده است':'مرورگر هنوز پیشنهاد نصب نفرستاده');
if(sec&&mf&&mi&&sw&&!PW&&!inst)h+='<p class="sub">همه‌ی شرط‌ها درست است. وقتی Chrome پیشنهاد نمی‌دهد معمولاً علتش یکی از این‌هاست: همین برنامه قبلاً (حتی با نسخه‌ی قدیمی) نصب شده، حالت ناشناس، یا پیشنهاد را چند بار رد کرده‌اید. از منوی ⋮ گزینه‌ی «Install app» را بزنید، یا داده‌ی سایت را از تنظیمات Chrome پاک کنید و دوباره باز کنید.</p>';
const e2=$('#idg');if(e2)e2.innerHTML=h}

/* ===== data layer: static catalog now, online database later =====
   Shape of the catalog (data/catalog.json) is the contract between the app and any backend:
   { categories:[{slug,name,h1,h2}], authors:[{slug,name,verified}], collections:[{title,emoji,color,author,categories[]}],
     wallpapers:[{id,title,type,category,author,added,likes:{week,month,all},media:{main,thumb,video,poster,day,night,lock,home}}] }
   Step 2 (online): set DB.provider='supabase' and fill DB.cloud; data/schema.sql has the tables and the catalog_json() function. */
/* DB (catalog sources) moved to services/catalog-source.js */
/* admin content -> the catalog shape applyCatalog() understands */
function adminToCatalog(c){const hue=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h%360},COLORS=['#e8893a','#4f7cff','#b44cff','#ff4c5c','#2ecc71','#8aa0b8','#ff6fa5','#f5b800'];
const cats=(c.categories||[]).map(x=>({slug:x.slug,name:x.name,nameEn:x.nameEn||'',cover:x.cover||'',h1:hue(x.slug),h2:(hue(x.slug)+45)%360})),authors=(c.authors||[]).map(a=>({slug:a.id,name:a.name,nameEn:a.nameEn||'',verified:!!a.verified}));
const wallpapers=(c.walls||[]).map(w=>{const f=w.files||{},p=Math.max(0,+w.pop||0),m={};
if(w.type==='video'){m.video=f.video;m.poster=f.cover;if(f.preview)m.preview=f.preview}else if(w.type==='24h'){m.day=f.day;m.night=f.night}else if(w.type==='dual'){m.lock=f.lock;m.home=f.home}else m.main=f.cover;
if(w.thumb)m.thumb=w.thumb;
let added;const t=parseInt(String(w.id).slice(1,9),36);if(t>1.6e12&&t<4.1e12)added=new Date(t).toISOString();
return {id:w.id,title:w.title||'',type:w.type,category:w.cat,categories:w.cats,author:w.author,added,likes:{week:p,month:p,all:p},media:m,dom:w.dom||''}});
const ids=new Set(wallpapers.map(w=>w.id)),collections=(c.collections||[]).map((x,i)=>({title:x.name,titleEn:x.nameEn||'',emoji:x.emoji||'',color:COLORS[i%COLORS.length],author:x.author,cid:x.id||'',wallIds:(x.walls||[]).filter(id=>ids.has(id))}));
return {categories:cats,authors,collections,wallpapers}}
/* plans, ads, app URL and notifications from the admin */
function applySettings(c){{const was=NCFG.on;NCFG.on=!(c&&c.notif&&c.notif.on===false);const tx=(c&&c.notif&&c.notif.texts)||{},changed=JSON.stringify(tx)!==JSON.stringify(NCFG.tx);NCFG.tx=tx;
if(was!==NCFG.on||changed)try{NW.toSW();AUTON.toSW();PUSH.sync();NT.sig=''}catch(e){}}
if(c&&c.colour&&typeof c.colour==='object'){COLOUR_ON=c.colour.on!==false;COLOV=colov(c.colour)}const IX={monthly:0,yearly:1,lifetime:2};(c.plans||[]).forEach(p=>{const i=IX[String(p.name||'').toLowerCase()];if(i!=null&&PLANS[i]){if(p.title)PLANS[i][0]=p.title;if('note'in p)PLANS[i][1]=p.note||'';if(p.price)PLANS[i][2]=p.price}});
if(Array.isArray(c.plans)){const ps=c.plans.filter(p=>p&&typeof p.pos==='number'&&IX[String(p.name||'').toLowerCase()]!=null);PLORD=ps.length===3&&new Set(ps.map(p=>p.pos)).size===3?ps.slice().sort((a,b)=>a.pos-b.pos).map(p=>IX[String(p.name).toLowerCase()]):[2,1,0]}
if(c.ads){ADS.feed=(c.ads.feed&&typeof c.ads.feed==='object')?{first:Math.round(+c.ads.feed.first)||0,every:Math.round(+c.ads.feed.every)||0}:{};ADS.slots.vw.html=c.ads.vw||c.ads.b||'';ADS.slots.md.html=c.ads.md||'';ADS.scripts=Array.isArray(c.ads.scripts)?c.ads.scripts:[];
ADS.items=[];Object.keys(ADS.slots).forEach(k=>{if(k.slice(0,3)==='bn_')delete ADS.slots[k]});
(Array.isArray(c.ads.items)?c.ads.items:[]).forEach(it=>{if(!it||!/^[\w-]+$/.test(String(it.id||''))||it.on===false)return;const w=Math.round(+it.w),h=Math.round(+it.h),html=String(it.html||'').trim(),pl=(Array.isArray(it.place)?it.place:[]).filter(x=>x==='list'||x==='viewer'||x==='home'||x==='cats'||x==='favs'||x==='search'||x==='me'||x==='dl'||x==='col'||x==='author'||x==='notifs'||x==='setwp');if(!(w>=20&&h>=20&&w<=2000&&h<=2000)||!html||!pl.length)return;ADS.items.push({id:it.id,w,h,place:pl,dev:/^(phone|tablet|desktop)$/.test(it.dev)?it.dev:'all',html});ADS.slots['bn_'+it.id]={html}})}
if(c.appUrl&&!APP_URL)APP_URL=c.appUrl;
if(!PREVIEW)try{localStorage.setItem('walls:set',JSON.stringify({plans:c.plans||[],ads:c.ads||null,appUrl:c.appUrl||'',colour:c.colour||null,notif:c.notif||null}))}catch(e){}
if(ADS.refresh)ADS.refresh()}
/* catalog text comes from the admin / database and is rendered into HTML: drop < > and turn " into ” once, here, so every template below is safe without escaping each use */
const san=s=>s==null?s:String(s).replace(/[<>]/g,'').replace(/"/g,'\u201d');
function sanCat(c){const o=Object.assign({},c),cp=(a,f)=>(Array.isArray(a)?a:[]).map(x=>{const y=Object.assign({},x);f.forEach(k=>{if(y[k]!=null)y[k]=san(y[k])});return y});
o.categories=cp(c.categories,['name','nameEn']);o.authors=cp(c.authors,['name','nameEn']);o.wallpapers=cp(c.wallpapers,['title']);o.collections=cp(c.collections,['title','titleEn','emoji']);return o}
function applyCatalog(c){
if(!c||!Array.isArray(c.wallpapers)||!c.wallpapers.length||!Array.isArray(c.categories)||!c.categories.length)return false;
c=sanCat(c);
const au=c.authors&&c.authors.length?c.authors:[{slug:'walls',name:'Wallzz',verified:true}],aN={};au.forEach(a=>aN[a.slug]=a);
const cm={};c.categories.forEach(x=>cm[x.slug]=x);const OTH='_other',isOth=x=>x.slug===OTH||/^(سایر|other|others)$/i.test(String(x.name||'').trim())||/^(other|others)$/i.test(String(x.nameEn||'').trim()),UA={slug:'_walls',name:'Wallzz',verified:true};if(c.wallpapers.some(x=>!cm[x.category]))cm[OTH]={slug:OTH,name:'سایر',h1:200,h2:260};
const TYPES=['img','video','24h','dual','battery'];
Object.keys(MEDIA).forEach(k=>delete MEDIA[k]);Object.keys(cache).forEach(k=>delete cache[k]);
const W=[];c.wallpapers.forEach((x,i)=>{const xl=(Array.isArray(x.categories)&&x.categories.length?x.categories:[x.category]).filter(s=>cm[s]),ct=cm[x.category]||cm[xl[0]]||cm[OTH];if(!ct)return;const cl=[...new Set([ct.slug,...xl])];const m=x.media||{},a=aN[x.author]||(au.find(z=>z.name===UA.name)||UA),id=String(x.id||x.slug||'w'+(i+1)),ty=TYPES.includes(x.type)?x.type:'img',L=x.likes||{};
MEDIA[id]={video:m.video||undefined,preview:m.preview||undefined,day:m.day||m.main,night:m.night||undefined,lock:m.lock||m.main,home:m.home||undefined};
const t={id,cat:ct.slug,cats:cl,type:ty,dom:x.dom||'',author:a.name,ver:!!a.verified,title:x.title||ct.name+' '+fa(i+1),tags:[ct.name],seed:i+1,h:[ct.h1==null?200:ct.h1,ct.h2==null?260:ct.h2],likes:{week:+L.week||0,month:+L.month||0,all:+L.all||0},pop:x.pop?{week:+x.pop.week||0,month:+x.pop.month||0,all:+x.pop.all||0,dl:+x.pop.dl||0}:null};
const s=m.thumb||m.main||m.day||m.lock||m.poster||'',f=m.main||m.day||m.lock||m.thumb||'';if(s)t.src=s;if(f)t.full=f;if(x.added)t.date=x.added;if(x.uid)t.uid=x.uid;if(c._cloud&&window.__own&&window.__own(id))t.own=1;W.push(t)});
if(!W.length)return false;
walls.splice(0,walls.length,...W);Object.keys(CCOV).forEach(k=>delete CCOV[k]);c.categories.forEach(x=>{if(x.cover)CCOV[x.slug]=x.cover});
const used=new Set(W.flatMap(w=>w.cats));
CATS.splice(0,CATS.length,...[...c.categories,...(cm[OTH]?[cm[OTH]]:[])].filter(x=>used.has(x.slug)&&!isOth(x)).map(x=>[x.slug,x.name,x.h1==null?200:x.h1,x.h2==null?260:x.h2]));c.categories.forEach(x=>{if(x.nameEn&&window.catNameEn)window.catNameEn(x.name,x.nameEn)});if(window.LANG==='en'&&window.catNameEn)c.categories.forEach(x=>{if(!x.nameEn&&/^[a-z]+(-[a-z]+)*$/.test(x.slug||'')&&/[\u0600-\u06FF]/.test(window.trTxt(x.name)))window.catNameEn(x.name,x.slug.split('-').map(p=>p[0].toUpperCase()+p.slice(1)).join(' '))});
/* v1.9.172: optional English texts from the admin for authors and collections (shown when the app language is English) */
au.forEach(x=>{if(x.nameEn&&window.catNameEn)window.catNameEn(x.name,x.nameEn)});(c.collections||[]).forEach(x=>{if(!window.catNameEn||!x.title)return;const en=x.titleEn||(window.LANG==='en'?colFallbackEn(x,c):'');if(en)window.catNameEn(x.title,en)});
const auUsed=(au.some(a=>a.name===UA.name)?au:[...au,UA]).filter(a=>W.some(w=>w.author===a.name));
AU.splice(0,AU.length,...auUsed.map(a=>a.name));AUS.splice(0,AUS.length,...auUsed.map(a=>a.slug||''));AUV.length=0;auUsed.forEach((a,i)=>AUV[i]=!!a.verified);
/* v1.9.237: online rows named colour-<key> are the automatic colour collections (same as the categories: a row each). They are shown like any collection, but only for a colour this app cannot build by itself (a group it builds from the wallpaper colours always wins, so nothing appears twice) */
const skNow=new Set((()=>{try{return smartGroupsNow().map(g=>g.key)}catch(e){return[]}})());
const cols=(c.collections||[]).filter(x=>{const k=colKeyOf(x.slug);return !k||(colourOn()&&COLOV.off.indexOf(k)<0&&!skNow.has(k))}).map((x,xi)=>{const cats=(x.categories||[]).filter(s=>used.has(s)),ws=x.wallIds?x.wallIds.map(id=>W.find(w=>w.id===id)).filter(Boolean):W.filter(w=>cats.some(s=>inCat(w,s)));if(!ws.length)return null;const a=aN[x.author],nm=a&&W.some(w=>w.author===a.name)?a.name:ws[0].author;return {c:[x.title,cats,x.color||'#4f7cff',x.wallIds?ws.map(w=>w.id):null],x:[x.emoji||'',nm,x.uid||'',x.slug||('col-'+(xi+1)),x.cid||'']}}).filter(Boolean);
COL.splice(0,COL.length,...cols.map(o=>o.c));COLX.splice(0,COLX.length,...cols.map(o=>o.x));
const ok=id=>W.some(w=>w.id===id);
S.favs=S.favs.filter(ok);S.cols.forEach(x=>x.ids=x.ids.filter(ok));S.dl=S.dl.filter(ok);S.recent=S.recent.filter(ok);S.cfav=S.cfav.filter(i=>COL[i]);S.prefs=S.prefs.filter(s=>used.has(s));if(S.auto.last&&!ok(S.auto.last))S.auto.last='';
save();return true}
/* v1.9.183: every catalog that was applied is handed to NW (new-wallpaper detection); wrapped here so applyCatalog itself stays as it was */
{const ac0=applyCatalog;applyCatalog=function(c){const ok=ac0(c);if(ok){NW.soon(c);try{SYNC.list()}catch(e){}}return ok}}
const DIAG={src:'',err:[]};
/* v1.9.154 speed: the catalog never blocks the first paint for longer than needed.
   - a saved copy (walls:cat) is shown at once on normal starts, and the cloud is refreshed in the background (BOOT.bg);
   - on a first start the cloud gets 3 s; after that the content.js / data copy is shown and the cloud keeps loading (BOOT.bg picks it up);
   - content.js is requested in parallel with the cloud, not after it fails. */
const timed=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
async function loadAll(f,fresh){let ad=null,c=null;DIAG.err=[];DIAG.src='';
const adP=PREVIEW?null:DB.fromContent(f).then(v=>({v}),e=>({e}));
if(!PREVIEW&&DB.cloudOn()){const net=DB.fromSupabase().then(j=>{if(!j._partial)DB.cache(j);return j}),saved=!f&&!fresh?DB.cached():null,hasSaved=!!(saved&&saved.wallpapers&&saved.wallpapers.length);
 try{if(hasSaved){net.catch(()=>{});c=saved;DIAG.src='cloud (saved copy, refreshing)'}else{c=await timed(net,f||fresh?12000:3000);DIAG.src='cloud'}}
 catch(e){DIAG.err.push('cloud: '+(e&&e.message||e));c=DB.cached();if(c)DIAG.src='cloud (saved copy)'}
 if(c&&c.wallpapers&&c.wallpapers.length){if(!('plans'in c)||!('ads'in c))DIAG.err.push('the online catalog has no plans/ads: run supabase/schema.sql again');else if(!(c.ads&&(c.ads.vw||c.ads.b||(c.ads.items&&c.ads.items.length)))&&!(c.plans&&c.plans.length))DIAG.err.push('online settings are empty: press Publish in the admin');applySettings(c);return {c,ad:c}}
 c=null}
let r;if(PREVIEW){try{r={v:await DB.fromAdmin()}}catch(e){r={e}}}else r=await adP;
if(r.e)DIAG.err.push((PREVIEW?'admin preview: ':'content.js: ')+(r.e&&r.e.message||r.e));else{ad=r.v;DIAG.src=PREVIEW?'admin preview':'content.js'}
if(ad)applySettings(ad);
if(ad&&ad.walls&&ad.walls.length)c=adminToCatalog(ad);else if(!PREVIEW){try{c=await DB.load(f);DIAG.src=(ad?'content.js (no wallpapers) + ':'')+'data/catalog.json'}catch(e){DIAG.err.push('catalog.json: '+(e&&e.message||e))}}
return {c,ad}}
/* v1.9.156: the rest of the wallpapers, 60 per request, in the background. Only the first page blocks the start. Deduplicated: a second caller gets the running job. Saves the full catalog when it is complete. */
window.BOOT.more=function(c){if(!c||!c._partial)return Promise.resolve();if(window.BOOT.moreP)return window.BOOT.moreP;
 const run=async()=>{let off=c._next||0,fails=0;while(c._partial&&off<(c._total||0)){let part;try{part=await DB.rpc('wallpaper_feed',{p_offset:off,p_limit:60})}catch(e){if(++fails>2)break;await new Promise(r=>setTimeout(r,1500));continue}
   if(!part.length)break;c.wallpapers=c.wallpapers.concat(part);off+=part.length;c._next=off;if(off>=(c._total||0))c._partial=false;
   if(window.BOOT.hold)continue;/* v1.9.235: a refresh in progress collects every page first; the screen is touched once, at the end */
   if(applyCatalog(c)){ui.pk=null;ui.mos=null}
   if(ui.d==null&&!ui.sh&&!(typeof T!=='undefined'&&T))render();}
 if(!c._partial){DB.cache(c)}};
 window.BOOT.moreP=run().catch(()=>{}).finally(()=>{window.BOOT.moreP=null});return window.BOOT.moreP};
/* background refresh: fetch the cloud catalog without blocking anything; re-render only when it really changed and the screen is idle */
window.BOOT.bg=async()=>{try{const L=await loadAll(true,true);if(DIAG.src!=='cloud')return;if(L.c&&L.c._partial){window.BOOT.hold=(window.BOOT.hold||0)+1;try{await window.BOOT.more(L.c);if(L.c._partial)await window.BOOT.more(L.c)}finally{window.BOOT.hold--}}if(L.c&&L.c._partial)return;const sg=sigOf(L);if(sg===window.BOOT.sig)return;window.BOOT.sig=sg;if(applyCatalog(L.c)){ui.pk=null;ui.mos=null}NT.set(L.ad&&L.ad.notifications);if(ui.d==null&&!ui.sh&&!(typeof T!=='undefined'&&T))render()}catch(e){}};
/* diagnostics: open index.html?diag=1 to see where the settings came from */
function showDiag(){let o=document.getElementById('dgx');if(!o){o=document.createElement('div');o.id='dgx';o.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;max-height:60vh;overflow:auto;z-index:99999;background:#111;color:#eee;font:12px/1.6 monospace;padding:10px;border-radius:12px;direction:ltr;white-space:pre-wrap;user-select:text';o.onclick=()=>showDiag();document.body.append(o)}
const sl=[...document.querySelectorAll('.ad[data-k]')].map(e=>{const b=e.querySelector('.ab');return e.dataset.k+' '+(e.dataset.size||'-')+' '+(!b?'?':b.querySelector('.adph')?'placeholder (no snippet reached the app)':b.classList.contains('on')?'snippet inserted ('+b.innerHTML.length+' chars)':'empty')});
o.textContent=['Wallzz '+APP_VER+'  (tap to refresh)','source: '+(DIAG.src||'none'),'errors: '+(DIAG.err.join(' | ')||'-'),'google sign-in: '+(DIAG.auth||'-'),'wallpapers: '+walls.length,'plans: '+PLANS.map(p=>p[0]+' / badge="'+p[1]+'" / '+p[2]).join(' ; '),'ads.vw: '+(ADS.slots.vw.html||'').length+' chars','ads.md: '+((ADS.slots.md||{}).html||'').length+' chars','ads.scripts: '+ADS.scripts.length,'ad-free (Wallzz+ / gift): '+(adfree()?'YES - ads are hidden':'no'),'slots on screen: '+(sl.join(' ; ')||'none')].join('\n')}
try{if(!PREVIEW){const z=JSON.parse(localStorage.getItem('walls:set')||'null');if(z)applySettings(z)}}catch(e){}
/* v1.9.137: a short fingerprint of what the admin published, so a refresh can tell whether anything really changed. v1.9.215: the colour settings (outline colours, names, covers, order) are part of it, so a colour-only change in the admin re-draws the collections. */
function sigOf(L){try{const c=L.c||{},d=L.ad||{},s=JSON.stringify([c.wallpapers,c.categories,c.collections,c.authors,d.ads,d.plans,d.notifications,c.notif,c.colour,d.colour]);let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h^s.charCodeAt(i))|0;return s.length+':'+h}catch(e){return ''}}
BOOT.np=(async()=>{const L=await loadAll(),ad=L.ad,c=L.c;BOOT.sig=sigOf(L);BOOT.at=Date.now();
const ok=applyCatalog(c);if(ok){ui.pk=null;ui.mos=null}
NT.set(ad&&ad.notifications);if((ok||ad)&&ui.d==null)render();SP.set(40,['کاتالوگ آماده شد','Catalog ready']);homeWait();if(DB.cloudOn()&&DIAG.src!=='cloud')window.BOOT.bg();if(c&&c._partial)window.BOOT.more(c);
if(PREVIEW)document.body.insertAdjacentHTML('beforeend','<div class="prvb">پیش‌نمایش پنل مدیریت</div>');
if(/[?&]diag=1(&|$)/.test(location.search))setTimeout(showDiag,1200);
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.t==='nopen'){if(e.data.go==='next'||e.data.go==='dl')autoOpen(e.data.go,e.data.wid);else if(e.data.go==='new'||e.data.go==='back')NW.go(e.data.go);else NT.open(e.data.id)}});if(window.Notification&&Notification.permission==='granted'&&sysOn())NT.periodic()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)NT.poll()});setInterval(()=>{if(!document.hidden)NT.poll()},6e5)})();
/* v1.9.137: re-read the admin content. f = bypass every cache (pull to refresh), q = quiet (resume / timer: nothing is touched unless the content really changed and the screen is idle).
   Returns {changed, fail}: fail = the server could not be reached (only a saved copy came back). */
BOOT.np2=async(f,q)=>{
 if(q&&(ui.d!=null||ui.sh||(typeof T!=='undefined'&&T)||document.documentElement.classList.contains('lock')))return {changed:0,fail:0,busy:1};
 BOOT.at=Date.now();
 const L=await loadAll(f,true);if(L.c&&L.c._partial){window.BOOT.hold=(window.BOOT.hold||0)+1;try{await window.BOOT.more(L.c);if(L.c._partial)await window.BOOT.more(L.c)}finally{window.BOOT.hold--}}const ad=L.ad,c=L.c,sg=sigOf(L),fail=!c||/saved copy/.test(DIAG.src),changed=!fail&&sg!==BOOT.sig;
 /* v1.9.235: the cards are only touched when the final result is in AND it differs from what is on the screen; unchanged or failed = nothing is redrawn */
 if(changed){if(applyCatalog(c)){ui.pk=null;ui.mos=null}NT.set(ad&&ad.notifications);BOOT.sig=sg;if(q&&ui.d==null)render()}else if(!fail)NT.set(ad&&ad.notifications)
 try{await NT.poll()}catch(e){}try{SYNC.start()}catch(e){}
 return {changed:changed?1:0,fail:fail?1:0}};
/* the app stays in memory when the user leaves it, so check for new admin content when it comes back to the foreground and every 10 minutes while it is open */
document.addEventListener('visibilitychange',()=>{if(document.hidden||PREVIEW||!navigator.onLine||Date.now()-(BOOT.at||0)<12e4)return;BOOT.np2(1,1).catch(()=>{})});
setInterval(()=>{if(!document.hidden&&!PREVIEW&&navigator.onLine&&Date.now()-(BOOT.at||0)>6e5)BOOT.np2(1,1).catch(()=>{})},6e4);
/* ===== v1.7.0 cloud account: Google sign-in (Supabase Auth) + favorites / personal collections / saved collections / downloads =====
   Local state S stays the working copy (offline works). SYNC keeps a snapshot of what the server had ("base") and does a 3-way merge
   (base / local / server) on start and when the app returns to the foreground; every save() schedules a push of the local changes.
   Wallpapers are matched by w.uid (the database id the catalog sends); user collections are matched by name. */
const CL=window.SB||{on:()=>false,signedIn:()=>false};
/* v1.9.248: pressing Save on "Edit profile" also stores the profile (guests too) in Supabase (table device_profiles, function save_device_profile, migration 028) together with a per-install random device id and coarse device facts. If it cannot be sent (offline), it is retried when the connection is back / at the next start. */
const DEVP=(()=>{const K='walls:devid',P='walls:devp';let busy=0;
 const rnd=()=>{try{if(crypto.randomUUID)return crypto.randomUUID()}catch(e){}const b=new Uint8Array(16);try{crypto.getRandomValues(b)}catch(e){for(let i=0;i<16;i++)b[i]=Math.random()*256}b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
 function id(){let v='';try{v=localStorage.getItem(K)||''}catch(e){}if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)){v=rnd();try{localStorage.setItem(K,v)}catch(e){}}return v}
 async function info(){const n=navigator,d={},ud=n.userAgentData,mq=q=>{try{return matchMedia(q).matches}catch(e){return false}};
  d.ua=String(n.userAgent||'').slice(0,300);d.platform=String((ud&&ud.platform)||n.platform||'').slice(0,40);if(ud)d.mobile=!!ud.mobile;
  try{if(ud&&ud.getHighEntropyValues){const h=await Promise.race([ud.getHighEntropyValues(['model','platformVersion','architecture']),new Promise(r=>setTimeout(()=>r(null),800))]);if(h){if(h.model)d.model=String(h.model).slice(0,60);if(h.platformVersion)d.osVer=String(h.platformVersion).slice(0,30);if(h.architecture)d.arch=String(h.architecture).slice(0,20)}}}catch(e){}
  d.screen=(screen.width||0)+'x'+(screen.height||0);d.dpr=Math.round((devicePixelRatio||1)*100)/100;d.viewport=(innerWidth||0)+'x'+(innerHeight||0);
  d.lang=String(n.language||'').slice(0,20);try{d.tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
  d.standalone=mq('(display-mode: standalone)')||n.standalone===true;d.touch=n.maxTouchPoints||0;if(n.hardwareConcurrency)d.cores=n.hardwareConcurrency;if(n.deviceMemory)d.mem=n.deviceMemory;
  try{const c=n.connection;if(c&&c.effectiveType)d.net=c.effectiveType}catch(e){}
  return d}
 async function send(){if(busy||!CL.on()||!S.user)return;let want='';try{want=localStorage.getItem(P)||''}catch(e){}if(!want)return;if(!navigator.onLine)return;busy=1;
  try{const u=S.user;await CL.rest.rpc('save_device_profile',{p_device:id(),p_data:{method:u.method||'guest',name:u.name||'',birth:u.birth||'',email:u.email||'',phone:u.phone||'',news:u.news!==false,appVer:String(window.APP_VER||''),device:await info()}});try{localStorage.removeItem(P)}catch(e){}}
  catch(e){console.warn('device profile',e)}finally{busy=0}}
 addEventListener('online',()=>{setTimeout(send,5000)}); /* after the account sync */
 return {id,save(){try{localStorage.setItem(P,'1')}catch(e){}send()},retry(){send()}}})();
BOOT.np.then(()=>setTimeout(()=>DEVP.retry(),4000)).catch(()=>{});
const SYNC=(()=>{const K='walls:sync';let base=null,tm=0,busy=0,more=0,last=0,lastSet=0,force=0;
try{base=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
const sv=()=>{try{localStorage.setItem(K,JSON.stringify(base))}catch(e){}};
const me=()=>S.user&&S.user.sbid||'';
const uidOf=id=>{const w=walls.find(x=>x.id===id);return w&&w.uid},idOf=u=>{const w=walls.find(x=>x.uid===u);return w&&w.id},known=id=>!!uidOf(id);
const colU=i=>COLX[i]&&COLX[i][2]||'',colI=u=>COLX.findIndex(x=>x[2]===u);
/* v1.9.300: the profile does not need the wallpapers; favorites, collections and downloads do (their ids come with the online list) */
const here=()=>CL.on()&&CL.signedIn()&&!!me(),live=()=>here()&&walls.some(w=>w.uid);
/* S.user.dt = the fields edited here that the server does not have yet. They are kept in the app until the server has taken them. */
const PF=['name','birth','news','avatar','email'],touch=o=>{if(S.user&&S.user.sbid)S.user.dt=Object.assign(S.user.dt||{},o)};
const dirty=()=>{if(!S.user||!S.user.sbid)return false;const pr=prof(),b=base&&base.u===me()&&base.prof;return PF.some(k=>S.user.dt&&S.user.dt[k]||b&&pr[k]!==b[k])};
let again=0,tries=0;const retry=()=>{clearTimeout(again);if(!here())return;again=setTimeout(()=>{if(!here())return;pull().catch(e=>{console.warn('sync pull',e);retry()})},[3e3,1e4,3e4][tries++]||6e4)};
const prof=()=>({name:S.user.name||'',birth:S.user.birth||'',news:S.user.news!==false,avatar:/^data:/.test(S.user.avatar||'')?S.user.avatar:'',email:S.user.email||''});
/* v1.9.289: the email is part of the synced profile; a snapshot saved by an older version has none */
if(base&&base.prof&&base.prof.email===undefined)base.prof.email=S.user&&S.user.email||'';
/* 3-way merge of two lists against their common base: an item survives unless one side deleted it */
const m3=(b,l,r)=>{const B=new Set(b||[]),L=new Set(l||[]),R=new Set(r||[]),o=[];[...(l||[]),...(r||[])].forEach(x=>{if(o.includes(x))return;if(!B.has(x)||(L.has(x)&&R.has(x)))o.push(x)});return o};
/* v1.9.87: values that go into a PostgREST filter must be UUIDs - anything else is dropped, so a tampered value cannot add filters */
const UU=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,uq=s=>UU.test(String(s))?String(s):'00000000-0000-0000-0000-000000000000',inl=a=>'in.('+a.filter(x=>UU.test(String(x))).join(',')+')';
/* settings that follow the account (NOT synced: subscription/premium state, 'auto change on' switch, per-device notification bookkeeping) */
const pick=d=>{d=d||{};const a=d.auto||{};return {prefs:d.prefs||[],pcustom:d.pcustom||[],auto:{every:a.every||'h6',src:a.src||'favs',wifi:!!a.wifi,lock:!!a.lock},theme:d.theme||'system',lang:d.lang||'',sh:(d.sh||[]).slice(0,12),recent:(d.recent||[]).slice(0,10),nrRead:(d.nrRead||[]).slice(-200),nrDel:(d.nrDel||[]).slice(-200)}};
const mine=()=>({prefs:S.prefs,pcustom:S.pcustom,auto:S.auto,theme:S.theme,lang:S.lang,sh:S.sh,recent:S.recent,nrRead:S.nr.read,nrDel:S.nr.del});
const cur=()=>JSON.stringify(pick(mine()));
const un=(a,b)=>[...new Set([...(a||[]),...(b||[])])];
function applySet(r){const d=pick(r);S.prefs=d.prefs;S.pcustom=d.pcustom;S.auto.every=d.auto.every;S.auto.wifi=d.auto.wifi;S.auto.lock=d.auto.lock;if(d.auto.src!=='col'&&S.auto.src!=='col')S.auto.src=d.auto.src;S.sh=d.sh;S.recent=un(S.recent,d.recent).slice(0,10);
 if(d.theme!==S.theme){S.theme=d.theme;try{applyTheme()}catch(e){}}if(d.lang)S.lang=d.lang}
async function who(){let u=CL.session().user;if(!u||!u.id){try{u=await CL.user()}catch(e){return false}}if(!u||!u.id)return false;const m=u.user_metadata||{};
 if(S.user&&S.user.sbid&&S.user.sbid!==u.id){S.favs=[];S.cols=[];S.cfav=[];S.cfavc=[];S.dl=[];base=null}
 if(!S.user||S.user.sbid!==u.id)S.user=u.app_metadata&&u.app_metadata.bazaar?{name:m.full_name||NM0,email:'',method:'bazaar',news:false,sbid:u.id}:u.phone?{name:'کاربر والز',email:'',phone:ir09(u.phone)||u.phone,method:'phone',news:true,sbid:u.id}:{name:m.full_name||m.name||'کاربر والز',email:u.email||'',method:'google',news:true,sbid:u.id};
 if(!/^data:/.test(S.user.avatar||'')){const a=m.avatar_url||m.picture;if(a)S.user.avatar=a}
 save();return true}
async function pull(){if(!here())return;last=Date.now();const u0=me();
 const r=await CL.rest.rpc('my_sync'),u=me();if(!here()||u!==u0)return;const b=base&&base.u===u?base:{u,favs:[],cols:{},colIds:{},saved:[],dl:[],prof:null},p=r.profile||{};
 const rf=(r.favorites||[]).map(idOf).filter(Boolean),rd=(r.downloads||[]).map(idOf).filter(Boolean),rs=(r.saved||[]).filter(x=>colI(x)>=0),rc={},ids={};
 (r.collections||[]).forEach(c=>{rc[c.name]=(c.items||[]).map(idOf).filter(Boolean);ids[c.name]=c.id});
 clearTimeout(again);
 /* field by field: what was edited here and not sent yet stays, everything else comes from the account */
 if(p.name){const dt=S.user.dt||{},pr=prof(),mine1=k=>dt[k]||b.prof&&pr[k]!==b.prof[k],bz=S.user.method==='bazaar',same=pr.email===(p.email||'');
  if(!mine1('name'))S.user.name=p.name;if(!mine1('birth'))S.user.birth=p.birth||'';
  if(!mine1('avatar')){if(p.avatar)S.user.avatar=p.avatar;else if(/^data:/.test(S.user.avatar||''))delete S.user.avatar}
  /* a Bazaar account has no address of its own: it is the one typed in the profile, and without it there is no newsletter */
  if(bz&&!mine1('email'))S.user.email=p.email||'';
  if(!mine1('news')||b.prof&&b.prof.news&&p.news===false&&same)S.user.news=p.news!==false; /* the second part: unsubscribed from an e-mail while something else was edited here */
  if(bz&&!S.user.email)S.user.news=false;
  /* the edit page is open: show what arrived in the fields the person has not changed */
  if(ui.pf&&ui.pf.o){const n=pfOf(S.user);['name','birth','email','av'].forEach(k=>{if(ui.pf[k]===ui.pf.o[k])ui.pf[k]=n[k]});ui.pf.o=n.o}}
 const pf1=p.name?{name:p.name,birth:p.birth||'',news:p.news!==false,avatar:p.avatar||'',email:p.email||''}:null;
 if(!live()){base=Object.assign(b,{prof:pf1,part:1});sv();save();if(ui.d==null)render();await push();tries=0;return}
 S.favs=m3(b.favs,S.favs,rf);
 const dynC=S.cols.filter(c=>c.colour);S.cols=m3(Object.keys(b.cols),S.cols.filter(c=>!c.colour).map(c=>c.name),Object.keys(rc)).map((n,i)=>{const c=S.cols.find(x=>!x.colour&&x.name===n)||{id:'c'+Date.now()+i,name:n,ids:[]};c.ids=m3(b.cols[n],c.ids,rc[n]);return c});
 S.favs=[...new Set([...S.favs,...S.cols.flatMap(c=>c.ids)])];
 S.cfav=m3(b.saved,S.cfav.map(colU).filter(Boolean),rs).map(colI).filter(i=>i>=0);
 S.dl=m3(b.dl,S.dl,rd);
 const rem=r.settings;if(rem&&(b.setj==null||cur()===b.setj))applySet(rem);
 if(rem){S.nr.read=un(S.nr.read,rem.nrRead);S.nr.del=un(S.nr.del,rem.nrDel)}
 base={u,favs:rf,cols:rc,colIds:ids,saved:rs,dl:rd,prof:pf1,setj:rem?JSON.stringify(pick(rem)):null,psent:b.psent||[]};sv();
 walls.forEach(w=>{w.own=rf.includes(w.id)?1:0});
 save();if(ui.d==null)render();await push();tries=0}
async function push(){if(!here()||!base||base.u!==me())return;const u=me(),R=CL.rest,b=base;
 let bad=null;
  /* each part is sent on its own: one failing table must not stop the others; the first error is re-thrown for the retry */
  const step=async fn=>{try{await fn()}catch(e){bad=bad||e;console.warn('sync part',e)}};
  await step(async()=>{
  const pr=prof(),D=JSON.stringify(S.user.dt||{});if(JSON.stringify(pr)!==JSON.stringify(b.prof)){await R.upsert('profiles',[{id:u,name:pr.name||'کاربر والز',email:S.user.email||null,birth:pr.birth||null,news:pr.news,avatar_url:pr.avatar||null}],'id');b.prof=pr;sv()}
  if(S.user&&S.user.sbid===u&&S.user.dt&&JSON.stringify(S.user.dt)===D&&JSON.stringify(prof())===JSON.stringify(pr)){delete S.user.dt;save()}
  });
  if(!live()){if(bad)throw bad;return}
  await step(async()=>{
  if(cur()!==b.setj&&!force&&Date.now()-lastSet<=45e3)arm(46e3-(Date.now()-lastSet));
 const sc=cur();if(sc!==b.setj&&(force||Date.now()-lastSet>45e3)){lastSet=Date.now();await R.upsert('user_settings',[{user_id:u,data:pick(mine()),updated_at:new Date().toISOString()}],'user_id');b.setj=sc;sv()}
  });
  await step(async()=>{
  const ps=(S.psug||[]).map(x=>x.text).filter(t=>t&&!(b.psent||[]).includes(t));if(ps.length){await R.post('category_suggestions',ps.map(t=>({user_id:u,text:String(t).slice(0,60)})));b.psent=[...(b.psent||[]),...ps];sv()}
  });
  await step(async()=>{
  const fa=S.favs.filter(known).filter(x=>!b.favs.includes(x)),fd=b.favs.filter(x=>!S.favs.includes(x)&&known(x));
 if(fa.length){await R.post('favorites',fa.map(x=>({user_id:u,wallpaper_id:uidOf(x)})),{qs:'on_conflict=user_id,wallpaper_id',prefer:'resolution=ignore-duplicates,return=minimal'});b.favs=[...b.favs,...fa];sv()}
 if(fd.length){await R.del('favorites','user_id=eq.'+uq(u)+'&wallpaper_id='+inl(fd.map(uidOf)));b.favs=b.favs.filter(x=>!fd.includes(x));sv()}
  });
  await step(async()=>{
  const seen=new Set();
 for(const c of S.cols){if(c.colour||seen.has(c.name))continue;seen.add(c.name);let id=b.colIds[c.name];
  if(!id){const o=await R.post('user_collections',[{user_id:u,name:c.name}],{prefer:'return=representation'});id=o&&o[0]&&o[0].id;if(!id)continue;b.colIds[c.name]=id;b.cols[c.name]=[];sv()}
  const have=b.cols[c.name]||[],a=c.ids.filter(known).filter(x=>!have.includes(x)),d=have.filter(x=>!c.ids.includes(x)&&known(x));
  if(a.length)await R.post('user_collection_items',a.map(x=>({collection_id:id,wallpaper_id:uidOf(x)})),{qs:'on_conflict=collection_id,wallpaper_id',prefer:'resolution=ignore-duplicates,return=minimal'});
  if(d.length)await R.del('user_collection_items','collection_id=eq.'+uq(id)+'&wallpaper_id='+inl(d.map(uidOf)));
  b.cols[c.name]=[...have.filter(x=>!d.includes(x)),...a];sv()}
 for(const n of Object.keys(b.colIds))if(!seen.has(n)){await R.del('user_collections','id=eq.'+uq(b.colIds[n]));delete b.colIds[n];delete b.cols[n];sv()}
  });
  await step(async()=>{
  const want=S.cfav.map(colU).filter(Boolean),sa=want.filter(x=>!b.saved.includes(x)),sd=b.saved.filter(x=>!want.includes(x)&&colI(x)>=0);
 if(sa.length){await R.post('saved_collections',sa.map(x=>({user_id:u,collection_id:x})),{qs:'on_conflict=user_id,collection_id',prefer:'resolution=ignore-duplicates,return=minimal'});b.saved=[...b.saved,...sa];sv()}
 if(sd.length){await R.del('saved_collections','user_id=eq.'+uq(u)+'&collection_id='+inl(sd));b.saved=b.saved.filter(x=>!sd.includes(x));sv()}
  });
  await step(async()=>{
  const da=S.dl.filter(known).filter(x=>!b.dl.includes(x));
 if(da.length){await R.post('downloads',da.map(x=>({user_id:u,wallpaper_id:uidOf(x)})));b.dl=[...b.dl,...da];sv()}
  });
  if(bad)throw bad}
function arm(ms){clearTimeout(tm);tm=setTimeout(run,ms)}
async function run(){if(busy){more=1;return}if(!here()||!base||base.u!==me())return;busy=1;try{await push()}catch(e){console.warn('sync',e);arm(6e4);try{BGS.reg('walls-user')}catch(x){}}finally{busy=0;if(more){more=0;arm(1500)}}}
window.__sync=()=>{if(here()&&base)arm(1500)};
window.__own=id=>!!(base&&base.favs&&base.favs.includes(id));
async function start(){if(!CL.on()||PREVIEW)return;const ar=AUTHR;AUTHR=null;
 if(ar&&ar.error){DIAG.auth=ar.error;console.warn('google sign-in:',ar.error,ar.code||'');toast(authMsg(ar.error),'تلاش دوباره','retrylog',1)}
 if(!CL.signedIn()){if(S.user&&(S.user.sbid||S.user.method==='google')){S.user=null;save();if(ui.d==null)render();if(!ar)toast('نشست شما تمام شده؛ دوباره وارد شوید',null,null,1)}return}
 if(!(await who()))return;
 const fresh=!!(ar&&ar.access_token);
 try{await (fresh?Promise.race([pull(),new Promise(r=>setTimeout(r,2500))]):pull())}catch(e){console.warn('sync pull',e)}
 /* the name from Bazaar replaces only the default one, never a name the person wrote */
 const bn=((CL.session()||{}).user||{}).user_metadata;if(fresh&&bn&&bn.full_name&&S.user.method==='bazaar'&&S.user.name===NM0){S.user.name=bn.full_name;save()}
 if(fresh)afterLogin('وارد شدید');if(base)arm(3e3);else retry()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(here()&&base){force=1;run().finally(()=>{force=0})}}else if(here()&&Date.now()-last>3e5)pull().catch(()=>{})});
addEventListener('online',()=>{if(here())pull().catch(()=>run())});
/* send what is not on the server yet, now; true = the profile is safe */
async function flush(){clearTimeout(tm);for(let i=0;busy&&i<40;i++)await new Promise(r=>setTimeout(r,100));force=1;try{if(!base||base.u!==me())await pull();else await push()}finally{force=0}return !dirty()}
return {start,pull,run,flush,list(){if(base&&base.part&&live()){delete base.part;pull().catch(retry)}},dirty,touch,retry,logout(){clearTimeout(tm);clearTimeout(again);tries=0;S.favs=[];S.cols=[];S.cfav=[];S.cfavc=[];S.dl=[];S.prefs=[];S.pcustom=[];S.sh=[];base=null;try{localStorage.removeItem(K)}catch(e){}CL.signOut()}}})();
BOOT.np.then(()=>SYNC.start()).catch(()=>{});
BOOT.np.then(()=>{if(BOOT.done)setTimeout(whatsNew,800);else addEventListener('walls:splashgone',()=>setTimeout(whatsNew,800),{once:true})}).catch(()=>{});
/* v1.4.8: pull down to refresh - only the current page refreshes (data re-fetched, view re-rendered in place; tab / sub-page stay). Native browser pull-to-refresh is switched off in CSS. */
const PTR=(()=>{const el=document.createElement('div');el.id='ptr';el.innerHTML=ic('refresh');document.body.append(el);let y0=0,x0=0,on=0,d=0,busy=0,dir=0,rd=0;
/* v1.9.137: easier to trigger (about 60 px of finger travel instead of ~96), shows when it is armed, never starts under the splash, and tells the user what happened */
const TH=36;
const ok=t=>!(document.getElementById('splash')||T||ui.sh||ui.d!=null||document.documentElement.classList.contains('lock')||(t.closest&&t.closest('.sheet,#dt,#tour,.pm,.car,input,textarea,select,[data-no-ptr]')));
const top=()=>(window.scrollY||document.documentElement.scrollTop||document.body.scrollTop||0)<=2;
const pos=v=>{el.style.transform='translateY('+(v-70)+'px) rotate('+v*4+'deg)';el.style.opacity=Math.min(1,v/30);const r=v>=TH;if(r!==!!rd){rd=r?1:0;el.classList.toggle('rd',r);if(r)hap('soft')}};
const end=()=>{el.classList.add('bk');el.classList.remove('go','rd');rd=0;el.style.transform='translateY(-70px)';el.style.opacity=0;setTimeout(()=>el.classList.remove('bk'),300);busy=0};
async function run(){if(!navigator.onLine){toast('هنوز به اینترنت وصل نیستید',null,null,1);end();return}
 el.classList.add('bk','go');el.classList.remove('rd');el.style.opacity=1;el.style.transform='translateY(18px)';
 let r=null;
 try{r=(await Promise.all([BOOT.np2?BOOT.np2(1):null,new Promise(x=>setTimeout(x,700))]))[0]}catch(e){r={fail:1}}
 if(r&&r.changed&&ui.d==null)render();end();
 if(r&&r.fail)toast('اتصال به سرور برقرار نشد؛ نسخه‌ی ذخیره‌شده نمایش داده شد',null,null,1);
 else if(r&&r.changed)toast('محتوا به‌روز شد');
 else toast('همه‌چیز به‌روز است')}
addEventListener('touchstart',e=>{on=0;dir=0;d=0;if(busy||e.touches.length!==1)return;if(!top()||!ok(e.target))return;y0=e.touches[0].clientY;x0=e.touches[0].clientX;on=1},{passive:true});
addEventListener('touchmove',e=>{if(!on)return;const t=e.touches[0],dy=t.clientY-y0,dx=t.clientX-x0;if(!dir){if(Math.abs(dy)<8&&Math.abs(dx)<8)return;dir=Math.abs(dy)>Math.abs(dx)&&dy>0?1:-1;if(dir<0){on=0;return}}if(!top()){on=0;pos(0);return}d=Math.min(84,dy*.6);el.classList.remove('bk');pos(d)},{passive:true});
addEventListener('touchend',()=>{if(!on)return;on=0;if(d>=TH){busy=1;hap('soft');run()}else{end()}d=0});
addEventListener('touchcancel',()=>{if(on){on=0;end()}});
return {}})();

/* ===== v1.9.79: Background Sync =====
   BGS.q  = hand a row to the service worker outbox (IndexedDB) - it is sent when a connection exists, even if the app is closed (Chromium).
   BGS.reg = ask the browser to wake us ('walls-user' -> the open page pushes favorites/collections/settings).
   BGS.flush = for browsers without Background Sync: ask the service worker to send the outbox now (on open and when the connection returns). */
const BGS={
 sw(f){try{if('serviceWorker'in navigator)navigator.serviceWorker.ready.then(r=>r.active&&f(r)).catch(()=>{})}catch(e){}},
 q(table,row){this.sw(r=>r.active.postMessage({t:'queue',table,row}))},
 reg(tag){this.sw(r=>r.sync&&r.sync.register(tag).catch(()=>{}))},
 flush(){this.sw(r=>r.active.postMessage({t:'flush'}))}};
if('serviceWorker'in navigator&&!PREVIEW){
 navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};
  if(d.t==='bgsync'){try{SYNC.run()}catch(x){}}
  else if(d.t==='outbox'&&d.sent)toast('گزارش ذخیره‌شده‌ی شما ارسال شد')});
 addEventListener('online',()=>BGS.flush());
 setTimeout(()=>BGS.flush(),4000)}

/* ===== v1.9.82: Web Push =====
   Nothing here asks for permission. The browser prompt only appears through the existing, user-started flows (Notifications page switch,
   the "allow notifications" sheet after install, turning on auto change). Once permission is granted and the switch is on, enable() subscribes
   this device and registers it with the server (save_push_subscription); turning the switch off unsubscribes and deletes the row.
   Needs vapidKey in cloud-config.js; without it every method returns at once. */
const PUSH={
 key(){return String((window.WALLS_CLOUD||{}).vapidKey||'').trim()},
 ok(){return !PREVIEW&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window&&!!this.key()&&!!window.SB&&SB.on()},
 u8(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))},
 b64(buf){let s='';new Uint8Array(buf).forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
 same(sub){try{const a=new Uint8Array(sub.options.applicationServerKey),b=this.u8(this.key());return a.length===b.length&&a.every((v,i)=>v===b[i])}catch(e){return true}},
 async enable(){
  if(!this.ok()||Notification.permission!=='granted'||!sysOn())return;
  try{const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
   if(sub&&!this.same(sub)){await sub.unsubscribe();sub=null} /* the server key was changed */
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:this.u8(this.key())});
   const plan=prem()?'premium':'free',lang=(typeof LANG!=='undefined'&&LANG)||document.documentElement.lang||'fa',sig=sub.endpoint+'|'+plan+'|'+lang,R=S.nr;
   if(R.psub&&R.psub.s===sig&&Date.now()-R.psub.at<6048e5)return; /* already registered this week with the same data */
   await SB.rest.rpc('save_push_subscription',{p_endpoint:sub.endpoint,p_p256dh:this.b64(sub.getKey('p256dh')),p_auth:this.b64(sub.getKey('auth')),p_lang:lang,p_plan:plan});
   R.psub={s:sig,at:Date.now()};save()}catch(e){console.warn('push',e)}},
 async disable(){
  if(!('serviceWorker'in navigator)||!('PushManager'in window))return;
  try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
   if(sub){const ep=sub.endpoint;await sub.unsubscribe();if(window.SB&&SB.on())await SB.rest.rpc('delete_push_subscription',{p_endpoint:ep}).catch(()=>{})}
   S.nr.psub=null;save()}catch(e){}},
 sync(){if(PREVIEW||!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))return;
  if(Notification.permission==='granted'&&sysOn())this.enable();else this.disable()}};
if('serviceWorker'in navigator&&!PREVIEW){
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.t==='npull')NT.poll()});
 setTimeout(()=>PUSH.sync(),7000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)PUSH.sync()})}

/* ===== v1.9.83: launchQueue - an installed app opened (or focused again) by a link, a shortcut or a protocol link gets its address here =====
   manifest launch_handler is focus-existing, so without this a shortcut or a link tapped while the app is already open would only bring the window forward. */
if('launchQueue'in window&&!PREVIEW)launchQueue.setConsumer(p=>{const u=p&&p.targetURL;if(!u)return;
 if(!DL.first){DL.first=1;if(u===LAUNCH0)return} /* the very first launch with this address was already routed at start-up */
 DL.go(u)});

/* image placeholders and lazy-load logic moved to services/image-loader.js */

/* v1.9.111: a full-width ad inside a card grid always comes right after a complete row of cards, and the cards continue below it. planAds() decides the position (tested in tests/grid-ads.test.mjs); arrangeGrids() applies it after each render and on resize. */
function planAds(counts,total,cols){const out=[];let P=0;
 for(let c of counts){c=Math.max(c,P);const s=c-P;let d=c;
  if(cols>1&&s%cols!==0){const up=P+Math.ceil(s/cols)*cols,down=P+Math.floor(s/cols)*cols;d=up<=total?up:(down>P?down:c)}
  out.push(d);P=d}
 return out}
function arrangeGrids(){document.querySelectorAll('.grid').forEach(g=>{
 const ads=[...g.children].filter(e=>e.classList.contains('ad'));if(!ads.length)return;
 const cs=getComputedStyle(g);if(cs.display!=='grid')return;
 const cols=Math.max(1,(cs.gridTemplateColumns||'').trim().split(/\s+/).filter(Boolean).length);
 const items=[...g.children].filter(e=>!e.classList.contains('ad')&&e.id!=='more');
 const counts=[];let n=0;for(const e of g.children){if(e.classList.contains('ad'))counts.push(n);else if(e.id!=='more')n++}
 const want=planAds(counts,items.length,cols);
 if(want.every((v,i)=>v===counts[i]))return;
 ads.forEach(a=>a.remove());
 ads.forEach((a,i)=>g.insertBefore(a,items[want[i]]||g.querySelector('#more')||null))})}
let arrQ=0;const schedArr=()=>{if(!arrQ)arrQ=requestAnimationFrame(()=>{arrQ=0;try{arrangeGrids()}catch(e){}})};
new MutationObserver(schedArr).observe(document.body,{childList:true,subtree:true});
addEventListener('resize',schedArr);schedArr();

/* v1.9.214: collection header. At the top the header shows no brand or cover; once the big collection name has scrolled under the header, its small cover and name slide in there (class ct on .cph). */
(function(){let q=0;const f=()=>{q=0;const h=document.querySelector('.cph .cmt')&&document.querySelector('.cph .cmt').closest('.cph'),t=document.querySelector('.chd h1');if(!h||!t)return;h.classList.toggle('ct',t.getBoundingClientRect().bottom<=h.getBoundingClientRect().bottom)};const sch=()=>{if(!q)q=requestAnimationFrame(f)};addEventListener('scroll',sch,{passive:true});addEventListener('resize',sch);try{new MutationObserver(sch).observe(document.body,{childList:true,subtree:true})}catch(e){}f()})();

/* v1.9.130: header glass fades in with the scroll. --hs on <html> goes from 0 (top) to 1 (40px down); CSS draws the glass under every .ph/.cph/.srb with that opacity. It is re-read after every page change too, so a header drawn on a page that is already at the top never keeps the previous page's value. */
(function(){const r=document.documentElement;let on=-1,q=0;const f=()=>{const y=window.scrollY||r.scrollTop||0,v=Math.round(Math.min(1,Math.max(0,y/56))*100)/100;if(v!==on){on=v;r.style.setProperty('--hs',v);r.classList.toggle('hs',v>0)}};addEventListener('scroll',f,{passive:true});addEventListener('pageshow',f);addEventListener('resize',f);try{new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;f()})}).observe(document.body,{childList:true,subtree:true})}catch(e){}f()})();

/* v1.9.132 / v1.9.144: touch and hold the like (heart) button in the viewer to open "Add to collection" (the same action as the sheet's button: it likes the wallpaper if needed and opens the collection picker).
   v1.9.144 fix: since 1.9.132 the hold never worked - the click that triggers the action was itself swallowed by the "swallow the ending tap" listener (fired was set before the click). Now the action runs first and the flag is set after it; the flag swallows only the next click (up to 5 s, cleared by the next press), so a long hold still never toggles the like on release. While holding, the heart shrinks softly (class lkh) as feedback. A move of more than 10px or an early release cancels the hold; pointerleave no longer cancels it. */
(function(){const HOLD=450,MOVE=10;let tm=0,sx=0,sy=0,fired=0,bt=null;const isLike=t=>t&&t.closest&&t.closest('[data-act="like"]');
const clr=()=>{clearTimeout(tm);tm=0;if(bt){bt.classList.remove('lkh');bt=null}};
document.addEventListener('pointerdown',e=>{fired=0;if(!isLike(e.target)||(e.pointerType==='mouse'&&e.button)||e.isPrimary===false)return;clr();sx=e.clientX;sy=e.clientY;bt=isLike(e.target);bt.classList.add('lkh');tm=setTimeout(()=>{const b0=bt;tm=0;if(b0)b0.classList.remove('lkh');bt=null;if(ui.d==null||!cur[ui.d]||ui.sh)return;try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}const b=document.createElement('button');b.dataset.act='addcol';b.hidden=true;document.body.appendChild(b);b.click();b.remove();fired=Date.now()},HOLD)},true);
document.addEventListener('pointermove',e=>{if(tm&&(Math.abs(e.clientX-sx)>MOVE||Math.abs(e.clientY-sy)>MOVE))clr()},true);
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,clr,true));
document.addEventListener('click',e=>{if(fired&&Date.now()-fired<5000){fired=0;e.stopImmediatePropagation();e.preventDefault()}},true)})();

/* v1.9.163: scroll-to-top button. Once a page has been scrolled about a screen and a half, a round button fades in above the navigation (any page); a tap scrolls smoothly back to the top (instantly with reduced motion). It hides again by itself near the top, and while the viewer or a bottom sheet is open (CSS). */
(()=>{let b=document.getElementById('tt');if(!b){b=document.createElement('button');b.id='tt';b.type='button';b.setAttribute('aria-label',window.LANG==='en'?'Back to top':'رفتن به بالای صفحه');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';document.body.appendChild(b)}
let on=false,raf=0;const place=()=>{const n=document.querySelector('nav');if(innerWidth>=860||document.body.classList.contains('nonav')||!n||!n.getClientRects().length){b.style.bottom='';return}const t=n.getBoundingClientRect().top;if(t>0)b.style.bottom=Math.round(innerHeight-t+12)+'px'};const upd=()=>{raf=0;place();const y=window.scrollY||document.documentElement.scrollTop||0,v=y>Math.max(700,(window.innerHeight||700)*1.5);if(v!==on){on=v;b.classList.toggle('on',v)}};
addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(upd)},{passive:true});addEventListener('resize',upd);
b.addEventListener('click',()=>{let rm=false;try{rm=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}scrollTo({top:0,behavior:rm?'auto':'smooth'})});upd()})();
/* v1.9.180: a mouse can drag the horizontal lists (touch scrolls them natively). Capture starts only after 5 px, so a plain click still opens the card; the click that ends a drag is swallowed. */
(function(){const SEL='.hrow,.chips,.rchips,.crow';let d=null,moved=false;
const end=()=>{if(!d)return;const el=d.el;el.classList.remove('dragging');try{if(d.cap)el.releasePointerCapture(d.id)}catch(e){}d=null};
document.addEventListener('pointerdown',e=>{moved=false;if(e.pointerType!=='mouse'||e.button!==0)return;const el=e.target.closest&&e.target.closest(SEL);if(!el||el.scrollWidth<=el.clientWidth+1)return;d={el,x:e.clientX,s:el.scrollLeft,id:e.pointerId,on:false,cap:false}},true);
document.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x;if(!d.on){if(Math.abs(dx)<5)return;d.on=true;moved=true;d.el.classList.add('dragging');try{d.el.setPointerCapture(d.id);d.cap=true}catch(_){}}d.el.scrollLeft=d.s-dx;e.preventDefault()},true);
document.addEventListener('pointerup',end,true);document.addEventListener('pointercancel',end,true);
document.addEventListener('click',e=>{if(moved){moved=false;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest(SEL))e.preventDefault()},true);
})();
