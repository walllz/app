/* Article editor: toolbar, templates, media, ads and live preview. The article stays plain text (blog_posts.body);
   the markup below is rendered the same way here and by blog_body() in tools/build-pages.py. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WZEditor=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const okUrl=u=>/^(https?:\/\/|\/(?!\/))[^\s<>"]+$/.test(u=String(u||'').trim())?u:'';
function inline(t){const keep=[],hold=h=>'\u0001'+(keep.push(h)-1)+'\u0001';
  return esc(String(t).replace(/\u0001/g,'')).replace(/\[([^\]]+)\]\(([^)\s]+)\)(\{ad\})?/g,(m,l,u,ad)=>{const v=okUrl(u.replace(/&amp;/g,'&'));if(!v)return m;
    return hold('<a href="'+esc(v)+'"'+(v[0]==='/'?'':' target="_blank" rel="'+(ad?'sponsored nofollow noopener':'noopener')+'"')+'>')+l+hold('</a>')})
   .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/\u0001(\d+)\u0001/g,(m,i)=>keep[i])}
function video(u){u=okUrl(u);if(!u)return'';let m;
  if((m=u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)))u='https://www.youtube-nocookie.com/embed/'+m[1];
  else if((m=u.match(/aparat\.com\/v\/([\w-]+)/)))u='https://www.aparat.com/video/video/embed/videohash/'+m[1]+'/vt/frame';
  else return'<video class="bm" controls preload="metadata" playsinline src="'+esc(u)+'"></video>';
  return'<iframe class="bm bframe" loading="lazy" allowfullscreen src="'+esc(u)+'"></iframe>'}
const img=(u,alt,size)=>okUrl(u)?'<figure class="bfig '+(size||'')+'"><img loading="lazy" src="'+esc(u)+'" alt="'+esc(alt)+'">'+(alt?'<figcaption>'+esc(alt)+'</figcaption>':'')+'</figure>':'';
function directive(name,arg,o){const a=arg.split('|').map(x=>x.trim());
  if(name==='video')return video(arg);
  if(name==='button')return okUrl(a[1])?'<p class="bc"><a class="bbtn" href="'+esc(a[1])+'">'+esc(a[0])+'</a></p>':'';
  if(name==='box')return'<div class="bbox '+(['tip','warn'].includes(a[0])?a[0]:'info')+'">'+inline(a.slice(1).join('|'))+'</div>';
  if(name==='gallery')return'<div class="bgal">'+arg.split(',').map(u=>img(u.trim(),'')).join('')+'</div>';
  if(name==='wall'){if(!/^[\w-]+$/.test(a[0]))return'';const w=(o.wall&&o.wall(a[0]))||null;if(!w)return'';
    return'<a class="bwall" href="/w/'+a[0]+'/">'+(w.thumb?'<img loading="lazy" src="'+esc(w.thumb)+'" alt="">':'')+'<b>'+esc(w.title||a[0])+'</b><span>دیدن و دانلود</span></a>'}
  if(name==='promo'){const[t,d,b,u,i]=a;return okUrl(u)?'<a class="bpromo" rel="sponsored nofollow noopener" target="_blank" href="'+esc(u)+'"><small>تبلیغ</small>'+(okUrl(i)?'<img loading="lazy" src="'+esc(i)+'" alt="">':'')+'<b>'+esc(t)+'</b><span>'+esc(d)+'</span><i>'+esc(b||'مشاهده')+'</i></a>':''}
  return''}
function render(text,o){o=o||{};const out=[];let list='',rows=[],ads=0;
  const close=()=>{if(list){out.push('</'+list+'>');list=''}if(rows.length){out.push('<div class="btw"><table>'+rows.map((r,i)=>{const g=i?'td':'th';return'<tr>'+r.map(c=>'<'+g+'>'+inline(c)+'</'+g+'>').join('')+'</tr>'}).join('')+'</table></div>');rows=[]}};
  for(let line of String(text||'').split('\n')){line=line.trim();let m;
    if((m=line.match(/^\|(.+)\|$/))){if(list)close();if(!/^[\s|:-]+$/.test(m[1]))rows.push(m[1].split('|').map(x=>x.trim()));continue}
    if((m=line.match(/^(- |\d+\. )(.+)/))){const tag=m[1]==='- '?'ul':'ol';if(list!==tag){close();out.push('<'+tag+'>');list=tag}out.push('<li>'+inline(m[2])+'</li>');continue}
    if(!line){if(rows.length)close();continue}
    close();
    if((m=line.match(/^(#{2,3}) (.+)/)))out.push('<h'+m[1].length+'>'+inline(m[2])+'</h'+m[1].length+'>');
    else if(line==='---')out.push('<hr>');
    else if(line.startsWith('> '))out.push('<blockquote>'+inline(line.slice(2))+'</blockquote>');
    else if(line.startsWith('^^ '))out.push('<p class="bc">'+inline(line.slice(3))+'</p>');
    else if((m=line.match(/^!\[([^\]|]*)(?:\|(small|wide))?\]\(([^)\s]+)\)$/)))out.push(img(m[3],m[1],m[2]));
    else if(line==='@ad'){if(!ads++)out.push(o.ad||'')}
    else if((m=line.match(/^@(video|button|box|wall|gallery|promo)\((.*)\)$/)))out.push(directive(m[1],m[2],o));
    else out.push('<p>'+inline(line)+'</p>')}
  close();return out.join('')}

const T={
 'راهنمای انتخاب':'## چرا مهم است\nیک مقدمه‌ی دو سه خطی بنویسید.\n\n## چطور انتخاب کنیم\n- خوانایی ساعت و آیکن‌ها\n- رنگ و روشنایی\n- مصرف باتری\n\n@box(tip|یک نکته‌ی کاربردی اینجا بنویسید.)\n\n## جمع‌بندی\nنتیجه را در چند خط بنویسید.\n\n@button(دیدن والپیپرها|/)',
 'فهرست برترین‌ها':'مقدمه‌ی کوتاه.\n\n## ۱. مورد اول\nتوضیح.\n\n## ۲. مورد دوم\nتوضیح.\n\n@ad\n\n## ۳. مورد سوم\nتوضیح.\n\n---\nکدام را بیشتر دوست داشتید؟',
 'آموزش قدم‌به‌قدم':'در این آموزش یاد می‌گیرید …\n\n## مراحل\n1. قدم اول\n2. قدم دوم\n3. قدم سوم\n\n@box(warn|اشتباه رایج را اینجا بنویسید.)\n\n## پرسش‌های پرتکرار\n### سؤال اول؟\nپاسخ.',
 'مقایسه':'## مقایسه در یک نگاه\n| ویژگی | گزینه‌ی اول | گزینه‌ی دوم |\n| کیفیت | … | … |\n| مصرف باتری | … | … |\n\n## نتیجه\nکدام برای چه کسی مناسب است.',
 'خبر و تازه‌ها':'خبر اصلی در یک پاراگراف.\n\n## چه چیزی تازه است\n- مورد اول\n- مورد دوم\n\n> یک نقل‌قول یا جمله‌ی مهم.\n\n@button(امتحان کنید|/)',
 'مقاله‌ی تبلیغاتی':'@box(info|این مطلب تبلیغاتی است.)\n\n## معرفی\nمتن معرفی.\n\n## مزیت‌ها\n- مزیت اول\n- مزیت دوم\n\n@promo(نام محصول|توضیح کوتاه|مشاهده|https://example.com|)'};

/* toolbar: [key, label, title] */
const BAR=[[['undo','↶','برگرداندن'],['redo','↷','دوباره']],[['h2','H2','تیتر'],['h3','H3','زیرتیتر'],['b','B','درشت Ctrl+B'],['i','I','کج Ctrl+I'],['center','≡','وسط‌چین']],
 [['ul','• فهرست','فهرست'],['ol','۱. شماره','فهرست شماره‌دار'],['quote','❝ نقل','نقل‌قول'],['hr','— خط','خط جداکننده'],['table','▦ جدول','جدول'],['box','💡 کادر','کادر نکته']],
 [['link','🔗 لینک','Ctrl+K'],['image','🖼 تصویر',''],['gallery','▤ گالری',''],['video','▶ ویدیو',''],['button','⬚ دکمه',''],['wall','📱 والپیپر','']],
 [['ad','📢 جای بنر','بنر تبلیغاتی پنل'],['promo','⭐ کارت تبلیغ','تبلیغ اختصاصی']]];
/* forms: [field, label, placeholder] */
const F={link:[['text','متن لینک'],['url','آدرس','https://…'],['ad','لینک تبلیغاتی (sponsored)']],image:[['url','آدرس تصویر','https://…'],['alt','توضیح تصویر'],['size','اندازه']],
 gallery:[['url','آدرس‌ها، با ویرگول']],video:[['url','فایل mp4/webm، یا لینک آپارات و یوتیوب']],button:[['text','متن دکمه'],['url','آدرس','https://… یا /']],
 box:[['kind','نوع'],['text','متن']],wall:[['q','نام والپیپر را جستجو کنید']],promo:[['text','عنوان'],['desc','توضیح'],['btn','متن دکمه'],['url','آدرس مقصد','https://…'],['img','آدرس تصویر (اختیاری)']]};
const PV_CSS='body{margin:0;padding:16px;font-family:Vazirmatn,system-ui,sans-serif;line-height:2;background:#101014;color:#ececf1;overflow-wrap:anywhere}a{color:#35d07f}h1{font-size:1.5em;line-height:1.6}';
const CSS='.wze{border:1px solid var(--ln);border-radius:12px;background:var(--sf)}.wze.full{position:fixed;inset:0;z-index:60;overflow:auto;border-radius:0}.wze-bar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:4px;padding:8px;background:var(--sf);border-bottom:1px solid var(--ln)}.wze-bar .g{display:flex;flex-wrap:wrap;gap:4px;padding-inline-end:6px}.wze-bar button,.wze-bar select{border:1px solid var(--ln);background:var(--bg);color:inherit;border-radius:8px;padding:4px 9px;cursor:pointer}.wze-bar button.on{border-color:var(--ac);color:var(--ac)}.wze-ins{padding:8px;border-bottom:1px solid var(--ln);display:flex;gap:8px;flex-wrap:wrap;align-items:end}.wze-ins:empty{display:none}.wze-ins label{display:grid;font-size:12px;gap:2px;flex:1;min-width:150px}.wze-body{display:grid;grid-template-columns:1fr 1fr}.wze-body textarea{border:0!important;border-radius:0;min-height:520px;line-height:2;resize:vertical}.wze-pv{border-inline-start:1px solid var(--ln);display:flex;justify-content:center;background:#000}.wze-pv iframe{border:0;width:100%;height:100%;min-height:520px}.wze[data-view=edit] .wze-pv,.wze[data-view=preview] textarea{display:none}.wze[data-view=edit] .wze-body,.wze[data-view=preview] .wze-body{grid-template-columns:1fr}.wze.mobile iframe{max-width:390px}.wze-st{padding:6px 10px;font-size:12px;color:var(--mu)}@media(max-width:900px){.wze-body{grid-template-columns:1fr}}';
let view='split',mobile=true,full=false;

function mount(ta,opt){
  if(!ta||ta.closest('.wze'))return;
  if(!document.getElementById('wze-css'))document.head.append(Object.assign(document.createElement('style'),{id:'wze-css',textContent:CSS}));
  const el=document.createElement('div');el.className='wze';
  el.innerHTML='<div class="wze-bar"><select data-tpl><option value="">📄 قالب آماده…</option>'+Object.keys(T).map(k=>'<option>'+k+'</option>').join('')+'</select>'+
    BAR.map(g=>'<span class="g">'+g.map(([k,l,t])=>'<button type="button" data-ed="'+k+'" title="'+esc(t||l)+'">'+l+'</button>').join('')+'</span>').join('')+
    '<span class="g">'+[['edit','نوشتن'],['split','کنار هم'],['preview','پیش‌نمایش'],['device','📱/🖥'],['full','⛶ تمام‌صفحه']].map(([k,l])=>'<button type="button" data-view="'+k+'">'+l+'</button>').join('')+'</span></div>'+
    '<div class="wze-ins"></div><div class="wze-body"><div></div><div class="wze-pv"><iframe title="پیش‌نمایش" sandbox="allow-scripts allow-same-origin allow-presentation"></iframe></div></div><div class="wze-st"></div>';
  ta.before(el);el.querySelector('.wze-body>div').append(ta);
  const q=s=>el.querySelector(s),ins=q('.wze-ins'),frame=q('iframe');let timer,sel=[0,0],kind='';
  const css=Array.from(new Set(['design-system/tokens.css','design-system/pages.css'])).map(h=>'<link rel="stylesheet" href="'+h+'">').join('');
  const walls=()=>(window.C||opt.C||{}).walls||[];
  const thumb=w=>w.thumb||((w.files||{}).cover||{}).url||'';
  function paint(){
    const title=(document.getElementById('edblog-title')||{}).value||'';
    const y=frame.contentWindow?.scrollY||0;
    frame.onload=()=>frame.contentWindow.scrollTo(0,y);
    frame.srcdoc='<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><base target="_blank">'+css+'<style>'+PV_CSS+'</style></head><body><main><article><h1>'+esc(title)+'</h1>'+
      render(ta.value,{ad:'<div class="bad-slot">جای بنر تبلیغاتی</div>',wall:id=>{const w=walls().find(x=>x.id===id);return w&&{title:w.title,thumb:thumb(w)}}})+'</article></main></body></html>';
    const words=(ta.value.replace(/^@.*$/gm,'').match(/[\p{L}\p{N}\u200c]+/gu)||[]).length;
    q('.wze-st').textContent=words+' کلمه · حدود '+Math.max(1,Math.ceil(words/200))+' دقیقه مطالعه · '+ta.value.length+' / 100000 نویسه';
  }
  const later=()=>{clearTimeout(timer);timer=setTimeout(paint,350)};
  function show(){el.dataset.view=view;el.classList.toggle('mobile',mobile);el.classList.toggle('full',full);el.querySelectorAll('[data-view]').forEach(b=>{if(b.tagName==='BUTTON')b.classList.toggle('on',b.dataset.view===view||(b.dataset.view==='full'&&full))})}
  /* insertText keeps the browser's own undo history */
  function put(text,block,range){ta.focus();const[a,b]=range||[ta.selectionStart,ta.selectionEnd];ta.setSelectionRange(a,b);
    if(block){const pre=ta.value.slice(0,a),post=ta.value.slice(b);if(pre&&!pre.endsWith('\n'))text='\n'+text;if(!post.startsWith('\n'))text+='\n'}
    if(!document.execCommand('insertText',false,text)){ta.setRangeText(text,a,b,'end');ta.dispatchEvent(new Event('input',{bubbles:true}))}}
  const picked=()=>ta.value.slice(ta.selectionStart,ta.selectionEnd);
  function lines(prefix){const a=ta.value.lastIndexOf('\n',ta.selectionStart-1)+1;let b=ta.value.indexOf('\n',ta.selectionEnd);if(b<0)b=ta.value.length;
    put(ta.value.slice(a,b).split('\n').map((l,i)=>(prefix==='1. '?(i+1)+'. ':prefix)+l.replace(/^(#{2,3} |- |\d+\. |> |\^\^ )/,'')).join('\n'),false,[a,b])}
  function form(k){kind=k;sel=[ta.selectionStart,ta.selectionEnd];
    const input=([n,l,p])=>'<label>'+l+(n==='kind'?'<select data-f="kind"><option value="tip">نکته</option><option value="info">اطلاع</option><option value="warn">هشدار</option></select>':
      n==='size'?'<select data-f="size"><option value="">معمولی</option><option value="small">کوچک</option><option value="wide">پهن</option></select>':
      n==='ad'?'<input type="checkbox" data-f="ad">':'<input data-f="'+n+'" dir="auto" placeholder="'+(p||'')+'">')+'</label>';
    ins.innerHTML=F[k].map(input).join('')+(['image','gallery','video','promo'].includes(k)?'<label>یا آپلود از دستگاه<input type="file" data-up accept="'+(k==='video'?'video/mp4,video/webm':'image/*')+'"'+(k==='gallery'?' multiple':'')+'></label>':'')+
      (k==='wall'?'<div data-res style="flex-basis:100%"></div>':'<button type="button" data-ed="ok">درج</button>')+'<button type="button" data-ed="cancel">بستن</button>';
    const f=n=>ins.querySelector('[data-f="'+n+'"]');if(f('text'))f('text').value=picked();(ins.querySelector('input,select')||{}).focus?.()}
  function done(){const v=n=>{const x=ins.querySelector('[data-f="'+n+'"]');return x?(x.type==='checkbox'?x.checked:x.value.trim()):''};
    const clean=s=>s.replace(/[|\n]/g,' ');let s='';
    if(kind==='box')s='@box('+v('kind')+'|'+v('text').replace(/\n/g,' ')+')';
    else{const urls=kind==='gallery'?v('url').split(/[,،]/).map(x=>x.trim()).filter(Boolean):[v(kind==='promo'&&!v('url')?'img':'url')];
      if(!urls.length||!urls.every(okUrl))return opt.toast('آدرس باید با https:// یا / شروع شود.');
      if(kind==='link'){const ls=ta.value.lastIndexOf('\n',sel[0]-1)+1;const nl=ta.value.slice(ls,sel[0]).startsWith('@')?'\n':'';s=nl+'['+(v('text')||urls[0]).replace(/[\[\]]/g,'')+']('+urls[0].replace(/\)/g,'%29')+')'+(v('ad')?'{ad}':'')}
      if(kind==='image')s='!['+v('alt').replace(/[\]|]/g,' ')+(v('size')?'|'+v('size'):'')+']('+urls[0].replace(/\)/g,'%29')+')';
      if(kind==='gallery')s='@gallery('+urls.join(', ')+')';
      if(kind==='video')s='@video('+urls[0]+')';
      if(kind==='button')s='@button('+clean(v('text')||'مشاهده')+'|'+urls[0]+')';
      if(kind==='promo')s='@promo('+[v('text'),v('desc'),v('btn'),v('url'),v('img')].map(clean).join('|')+')'}
    put(s,kind!=='link',sel);ins.innerHTML=''}
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.view){const k=b.dataset.view;if(k==='device')mobile=!mobile;else if(k==='full')full=!full;else view=k;show();return paint()}
    if(b.dataset.wall){put('@wall('+b.dataset.wall+')',true,sel);ins.innerHTML='';return}
    const k=b.dataset.ed;if(!k)return;
    if(k==='undo'||k==='redo'){ta.focus();document.execCommand(k)}
    else if(k==='b'||k==='i'){const m=k==='b'?'**':'*';put(m+(picked()||'متن')+m)}
    else if(k==='h2')lines('## ');else if(k==='h3')lines('### ');else if(k==='ul')lines('- ');else if(k==='ol')lines('1. ');else if(k==='quote')lines('> ');else if(k==='center')lines('^^ ');
    else if(k==='hr')put('---',true);else if(k==='ad')put('@ad',true);else if(k==='table')put('| ستون اول | ستون دوم |\n| … | … |',true);
    else if(k==='ok')done();else if(k==='cancel')ins.innerHTML='';else if(F[k])form(k)});
  el.addEventListener('input',e=>{if(e.target.dataset.f!=='q')return;const s=e.target.value.trim();
    ins.querySelector('[data-res]').innerHTML=s?walls().filter(w=>(w.title||w.id).includes(s)).slice(0,12).map(w=>'<button type="button" data-wall="'+esc(w.id)+'">'+esc(w.title||w.id)+'</button>').join(' '):''});
  el.addEventListener('change',async e=>{const t=e.target;
    if(t.dataset.tpl!==undefined){const x=T[t.value];t.value='';if(x&&(!ta.value.trim()||await (window.ask||confirm)('قالب به جای متن فعلی قرار بگیرد؟')))put(x,false,[0,ta.value.length]);return}
    if(t.dataset.up===undefined||!t.files.length)return;
    const at=kind;try{opt.toast('در حال آپلود…');const out=[];for(const f of t.files)out.push(await opt.upload(f));
      if(at!==kind||!ins.firstChild)return;const u=ins.querySelector('[data-f="'+(at==='promo'?'img':'url')+'"]');u.value=out.join(', ');opt.toast('آپلود شد؛ «درج» را بزنید.')}
    catch(err){opt.toast('آپلود نشد: '+(err.message||err))}});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){if(ins.firstChild)ins.innerHTML='';else if(full){full=false;show()}return}
    if(e.key==='Enter'&&e.target.dataset.f){e.preventDefault();return done()}
    const k={KeyB:'b',KeyI:'i',KeyK:'link'}[e.code];if(k&&(e.ctrlKey||e.metaKey)&&e.target===ta){e.preventDefault();q('[data-ed="'+k+'"]').click()}});
  ta.addEventListener('input',later);document.getElementById('edblog-title')?.addEventListener('input',later);
  if(innerWidth<900&&view==='split')view='edit';show();paint();
}
return{render,mount,templates:T};
});
