/* Editorial workspace. Draft recovery is scoped to the signed-in admin and this tab. */
(function(){
  'use strict';
  const seo=window.WallzzEditorialSEO, h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let serverPreview=null,socialForm={},posts=[],historyRows=[],queue=[],workerState=null,mentions=[],editing=null,mode='list',ready=false,busy=false,error='',userId='',autoTitle=true,autoDesc=true,dirty=false,storageOK=true;
  const root=()=>document.getElementById('editorial-root'), field=k=>document.getElementById('edblog-'+k);
  const prefix=()=> 'wz:editorial:'+userId+':';
  function snapshots(){
    if(!userId)return [];
    try{return Object.keys(sessionStorage).filter(k=>k.startsWith(prefix())).map(k=>JSON.parse(sessionStorage.getItem(k))).filter(Boolean)}catch{return []}
  }
  function forget(id){try{sessionStorage.removeItem(prefix()+id)}catch{}}
  function snapshot(){
    if(!editing||!userId)return;
    try{sessionStorage.setItem(prefix()+editing.id,JSON.stringify({post:readForm(),base:editing.updated_at||null,isNew:!!editing.isNew,autoTitle,autoDesc,saved:Date.now()}));storageOK=true}
    catch{storageOK=false}
  }
  function changed(){dirty=true;snapshot();feedback()}
  window.addEventListener('beforeunload',e=>{if(dirty&&!storageOK){e.preventDefault();e.returnValue=''}});
  async function fetchAll(table,order){
    const rows=[];let offset=0;
    for(;;){const part=await CL.rest.get(table,'select=*&order='+order+'&limit=500&offset='+offset)||[];
      if(!part.length)return rows;rows.push(...part);offset+=part.length}
  }
  const A=window.WZAuto;
  function overlay(){for(const o of A.items()){if(!o.row)continue;const i=posts.findIndex(p=>p.id===o.id);
    if(i<0)posts.unshift({id:o.id,...o.row,isNew:false,updated_at:o.base});else posts[i]={...posts[i],...o.row,updated_at:o.base||posts[i].updated_at}}}
  let offline=false;
  async function refresh(){
    try{await load();offline=false;try{localStorage.setItem('wz:posts:'+userId,JSON.stringify(posts))}catch{}}
    catch(e){const id=CL.session()?.user?.id||userId;let c=null;try{c=JSON.parse(localStorage.getItem('wz:posts:'+id))}catch{}
      if(!c||!A.transient(e))throw e;userId=id;posts=c;offline=true;ready=true}
    overlay();
  }
  async function load(){
    ready=false;
    if(!CL.on()||!CL.session())throw Error('برای مدیریت وبلاگ ابتدا در بخش «انتشار، پشتیبان و سوپابیس» وارد شوید.');
    if(await CL.rest.rpc('is_admin')!==true)throw Error('دسترسی مدیر لازم است.');
    const u=await CL.user();userId=u.id;
    posts=await fetchAll('blog_posts','created_at.desc,id.desc');
    historyRows=await CL.rest.get('social_actions','select=*&order=created_at.desc&limit=50')||[];
    queue=await CL.rest.get('editorial_social_queue','select=*&order=run_at.desc&limit=100')||[];
    const states=await CL.rest.get('editorial_worker_state','select=last_tick&limit=1')||[];
    workerState=states[0]||null;ready=true;
  }
  const blank=()=>({id:crypto.randomUUID(),isNew:true,slug:'',title:'',body:'',seo_title:'',seo_description:'',related_wall_ids:[],status:'draft',scheduled_at:null});
  const localTime=s=>{if(!s)return '';const d=new Date(s);if(isNaN(d))return '';return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
  const iso=s=>{const d=new Date(s);if(!s||isNaN(d))throw Error('زمان معتبر وارد کنید.');return d.toISOString()};
  function form(){
    const p=editing, f=(k,label,v,area=false,type='text')=>'<div class="row"><label for="edblog-'+k+'">'+label+'</label>'+
      (area?'<textarea id="edblog-'+k+'" dir="auto" rows="'+(k==='body'?14:3)+'" style="width:100%">'+h(v)+'</textarea>':
      '<input id="edblog-'+k+'" type="'+type+'" dir="auto" style="width:100%" value="'+h(v)+'" '+(k==='slug'&&p.published_at?'readonly':'')+'>')+'</div>';
    return '<div class="card"><h3>'+(p.isNew?'مقاله جدید':'ویرایش مقاله')+'</h3>'+
      f('title','عنوان',p.title)+f('slug','شناسه لاتین، اختیاری برای مقاله جدید',p.slug)+
      f('body','متن مقاله',p.body,true)+
      f('seo_title','عنوان سئو',p.seo_title)+f('seo_description','توضیح سئو',p.seo_description,true)+
      f('related','شناسه والپیپرهای مرتبط، جداشده با ویرگول (حداکثر ۱۲)',(p.related_wall_ids||[]).join(', '))+
      '<div id="edblog-links"></div><div id="edblog-options"></div>'+
      (p.status==='draft'?f('schedule','زمان انتشار با ساعت دستگاه',p.scheduleInput??localTime(p.scheduled_at),false,'datetime-local'):'')+
      '<div id="edblog-preview" class="card"></div><p id="edblog-feedback" class="sub"></p><div class="bar">'+
      '<button class="btn p" data-eb="auto">✨ تکمیل خودکار</button>'+
      '<button class="btn" data-eb="suggest">پیشنهاد سئو</button>'+
      '<button class="btn" data-eb="save">'+(p.status==='published'?'ذخیره تغییرات':'ذخیره پیش‌نویس')+'</button>'+
      (p.status==='published'?'<button class="btn" data-eb="unpublish">بازگشت به پیش‌نویس</button>':
      '<button class="btn p" data-eb="publish">انتشار اکنون</button> <button class="btn" data-eb="schedule">زمان‌بندی انتشار</button>'+
      (p.scheduled_at?'<button class="btn" data-eb="unschedule">لغو زمان‌بندی</button>':''))+
      '<button class="btn" data-eb="back">بازگشت</button></div>'+
      (p.id&&!p.isNew?'<button class="btn" data-eb="rebase">بررسی نسخه جدید سرور</button>':'')+
      (serverPreview?'<details open><summary>نسخه فعلی سرور</summary><p>'+h(serverPreview.title)+'</p><pre style="white-space:pre-wrap">'+h(serverPreview.body)+'</pre>'+
      '<button class="btn" data-eb="acceptbase">آماده‌سازی متن من برای ذخیره روی این نسخه</button> <button class="btn" data-eb="uselatest">باز کردن نسخه سرور</button></details>':'')+'</div>';
  }
  function readForm(){
    const p={...editing};for(const k of ['title','slug','body','seo_title','seo_description']){const v=field(k)?.value||'';p[k]=k==='body'?v:v.trim()}
    p.related_wall_ids=[...new Set((field('related')?.value||'').split(/[\s,،]+/).filter(Boolean))].slice(0,100);
    p.scheduleInput=field('schedule')?.value||'';return p;
  }
  function feedback(){
    if(!field('feedback'))return;
    const p=readForm(), a=seo.audit(p,posts), t=seo.topic(p,C.categories||[],C.walls||[]);
    const pv=field('preview');if(pv)pv.innerHTML='<small dir="ltr">wallzz.ir › blog › '+h(p.slug||seo.freeSlug(p,posts))+'</small><b style="display:block;color:var(--ac)">'+h(seo.clip(p.seo_title||p.title,60))+'</b><span class="sub">'+h(seo.clip(p.seo_description,155))+'</span>';
    field('feedback').textContent='امتیاز بررسی: '+a.score+'/100 · '+([...a.issues,...seo.tips(p,posts)].join(' · ')||'موردی پیدا نشد')+' · خوشه: '+(t?t.name:'عمومی')+(!storageOK?' · ذخیره محلی ممکن نیست؛ پیش از خروج ذخیره کنید.':'');
  }
  function linkSuggestions(){
    const el=field('links');if(!el)return;
    const p=readForm(), ids=new Set(p.related_wall_ids);
    const matches=seo.related(p,C.walls||[],C.categories||[],20).filter(w=>!ids.has(w.id)).slice(0,6);
    el.innerHTML=matches.length?'<p class="sub">پیشنهاد پیوند بر اساس واژه‌های مشترک</p>'+matches.map(w=>
      '<button class="btn" data-eb="addlink" data-id="'+h(w.id)+'">'+h(w.title)+' +</button>').join(' '):'';
  }
  function wireForm(){
    if(!field('title'))return;
    for(const k of ['title','body','slug','seo_title','seo_description','related','schedule']){
      if(!field(k))continue;
      field(k).addEventListener('input',()=>{
        if(k==='seo_title')autoTitle=false;if(k==='seo_description')autoDesc=false;
        if(k==='title'||k==='body'){const s=seo.suggested(readForm());if(autoTitle)field('seo_title').value=s.seo_title;if(autoDesc)field('seo_description').value=s.seo_description}
        changed();if(['title','body','related'].includes(k))linkSuggestions();
      });
    }
    feedback();linkSuggestions();
    window.WZEditor?.mount(field('body'),{toast:m=>(window.toast||alert)(m),upload:async file=>{
      if(!CL.on()||!CL.session())throw Error('اول وارد Supabase شوید.');
      if(file.size>30e6)throw Error('حجم فایل بیش از ۳۰ مگابایت است.');
      const blob=file.type.startsWith('image/')&&typeof fit==='function'?await fit(file):file;
      const ext=({'image/webp':'webp','image/jpeg':'jpg','image/png':'png','image/gif':'gif','video/mp4':'mp4','video/webm':'webm'})[blob.type];
      if(!ext)throw Error('فرمت فایل پشتیبانی نمی‌شود.');
      return CL.upload('wallpapers','blog/'+editing.id+'/'+Date.now().toString(36)+'.'+ext,blob)}});
  }
  function dashboard(){
    const published=posts.filter(p=>p.status==='published');
    const scored=published.map(p=>({p,...seo.audit(p,published)})).sort((a,b)=>a.score-b.score);
    const walls=C.walls||[], titles=new Map();
    for(const w of walls){const t=seo.norm(w.page?.title||'');if(t)titles.set(t,(titles.get(t)||0)+1)}
    const wallScores=walls.map(w=>{
      const p=w.page||{},t=seo.norm(p.title||''),issues=[];let score=100;
      if(!t){score-=35;issues.push('عنوان سئو خالی')}else if(titles.get(t)>1){score-=20;issues.push('عنوان تکراری')}
      if(!p.desc){score-=30;issues.push('توضیح خالی')}
      if(!(w.tags||[]).length){score-=15;issues.push('برچسب خالی')}
      if(!w.title){score-=20;issues.push('نام تصویر خالی')}
      return {w,score,issues};
    }).sort((a,b)=>a.score-b.score);
    const blogRows=scored.slice(0,30).map(({p,score,issues})=>'<li>'+h(p.title)+' · '+score+'/100 · '+h(issues.join('، '))+
      ' <button class="btn" data-eb="edit" data-id="'+h(p.id)+'">اصلاح سئو</button></li>').join('');
    const wallRows=wallScores.filter(x=>x.score<100).slice(0,30).map(({w,score,issues})=>'<li>'+h(w.title||w.id)+' · '+score+'/100 · '+h(issues.join('، '))+
      ' <button class="btn" data-edit="'+h(w.id)+'">اصلاح سئو</button></li>').join('');
    return '<div class="card"><h3>داشبورد سئو</h3><p class="sub">امتیاز بر اساس بررسی محلی محتواست و رتبه جستجو را نشان نمی‌دهد. حداکثر ۳۰ مورد کم‌امتیاز نمایش داده می‌شود.</p>'+
      '<h4>مقالات · '+published.length+'</h4><ul class="iss">'+(blogRows||'<li>هنوز مقاله‌ای منتشر نشده است. از تب «مقاله‌ها» یکی را منتشر کنید.</li>')+'</ul>'+
      '<h4>والپیپرهای محلی · '+walls.length+'</h4><ul class="iss">'+(wallRows||'<li>موردی برای اصلاح پیدا نشد.</li>')+'</ul>'+
      '<button class="btn" data-eb="wallseo">تازه‌سازی فیلدهای خودکار والپیپر و ذخیره محلی</button></div>';
  }
  const DAYS=[[6,'ش'],[0,'ی'],[1,'د'],[2,'س'],[3,'چ'],[4,'پ'],[5,'ج']];
  function autoPanel(){
    const c=A.cfg(),box=A.items(),st=A.state();
    const chk=(k,l)=>'<label class="chip'+(c[k]?' on':'')+'"><input type="checkbox" data-as="'+k+'"'+(c[k]?' checked':'')+'>'+l+'</label>';
    const num=(k,l,min,max)=>'<label>'+l+' <input type="number" data-as="'+k+'" min="'+min+'" max="'+max+'" value="'+c[k]+'" style="width:64px"></label>';
    const out=box.length?'<div class="card"><h3>در انتظار ارسال · '+box.length+'</h3><ul class="iss">'+box.map(o=>'<li>'+h(o.title||o.id)+' · '+(o.state==='wait'?'با وصل شدن ارسال می‌شود':'نیاز به بررسی: '+h(o.error))+
      ' <button class="btn" data-eb="dropop" data-id="'+h(o.key)+'">حذف از صف</button></li>').join('')+'</ul><button class="btn" data-eb="retry">تلاش همین حالا</button></div>':'';
    return {status:(offline?'<p class="bad">اتصال برقرار نیست؛ آخرین فهرست ذخیره‌شده نمایش داده می‌شود.</p>':'')+out,
      card:'<div class="card"><h3>دستیار خودکار</h3><div class="chips">'+chk('on','روشن')+(c.on?chk('drafts','ساخت پیش‌نویس')+chk('fill','تکمیل سئو')+chk('schedule','زمان‌بندی مقاله‌های آماده'):'')+'</div>'+
      (c.on?'<div class="bar">'+num('perWeek','پیش‌نویس در هفته',0,7)+num('maxOpen','سقف پیش‌نویس باز',1,20)+num('hour','ساعت انتشار',0,23)+'</div><div class="chips">'+
      DAYS.map(([d,l])=>'<label class="chip'+(c.days.includes(d)?' on':'')+'"><input type="checkbox" data-ad="'+d+'"'+(c.days.includes(d)?' checked':'')+'>'+l+'</label>').join('')+'</div>'+
      '<h4>برنامه پیش رو</h4><ul class="iss">'+A.slots(posts).map(x=>'<li>'+h(x.at.toLocaleString('fa-IR',{weekday:'long',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}))+' · '+h(x.post?.title||'خالی')+'</li>').join('')+'</ul>'+
      (st.log.length?'<details><summary>کارهای اخیر دستیار</summary><ul class="iss">'+st.log.map(l=>'<li>'+h(l.t)+'</li>').join('')+'</ul></details>':''):'')+'</div>'};
  }
  let tab='posts';
  const TABS=[['posts','مقاله‌ها'],['auto','دستیار و برنامه'],['seo','سئو'],['social','شبکه اجتماعی']];
  const tabs=()=>'<div class="etabs" role="tablist">'+TABS.map(([k,l])=>'<button role="tab" data-etab="'+k+'" aria-selected="'+(k===tab)+'">'+l+'</button>').join('')+'</div>';
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-etab]');if(!b)return;tab=b.dataset.etab;root().dataset.tab=tab;
    for(const x of root().querySelectorAll('[data-etab]'))x.setAttribute('aria-selected',x.dataset.etab===tab)});
  document.addEventListener('change',e=>{const k=e.target.dataset?.as,d=e.target.dataset?.ad;if(!k&&d==null)return;const c=A.cfg(),t=e.target;
    if(d!=null)A.set({days:t.checked?[...c.days,+d]:c.days.filter(x=>x!==+d)});
    else A.set({[k]:t.type==='checkbox'?t.checked:Math.min(+t.max,Math.max(+t.min,+t.value||0))});
    render();A.run()});
  let shown=0;
  window.addEventListener('wz:outbox',async()=>{if(mode!=='list'||!root()||busy||!ready||Date.now()-shown<1500)return;shown=Date.now();
    try{await refresh()}catch{}render()});
  function list(){
    const published=posts.filter(p=>p.status==='published');
    const tn=p=>seo.topic(p,C.categories||[],C.walls||[])?.name||'عمومی';
    const cards=[...posts].sort((x,y)=>tn(x).localeCompare(tn(y),'fa')).map(p=>'<li><span class="pill">'+h(tn(p))+'</span> <b>'+h(p.title)+'</b> · '+(p.status==='published'?'منتشرشده':p.scheduled_at?'زمان‌بندی‌شده':'پیش‌نویس')+
      ' <button class="btn" data-eb="edit" data-id="'+h(p.id)+'">ویرایش</button>'+
      (p.status==='published'?' <a class="btn" href="/blog/'+h(p.slug)+'/" target="_blank" rel="noopener">مشاهده</a> <button class="btn" data-eb="share" data-id="'+h(p.id)+'">ارسال به Mastodon</button>':'')+'</li>').join('');
    const recover=snapshots().map(s=>'<li>'+h(s.post?.title||'پیش‌نویس بدون عنوان')+
      ' <button class="btn" data-eb="restore" data-id="'+h(s.post?.id)+'">بازیابی</button> <button class="btn" data-eb="discard" data-id="'+h(s.post?.id)+'">حذف نسخه محلی</button></li>').join('');
    const ideas=seo.topicIdeas(C.walls||[],C.categories||[],posts).map(c=>
      '<li>'+h(c.name)+' · '+c.n+' والپیپر · '+c.covered+' مقاله مرتبط · '+h(c.examples.join('، '))+
      ' <button class="btn" data-eb="idea" data-name="'+h(c.name)+'">ساخت پیش‌نویس</button></li>').join('');
    const ideaHtml=ideas;
    const hist=historyRows.map(r=>'<li>'+h(r.action)+' · '+h(r.state)+' · '+h(r.post_id||r.target_id||'')+
      ' · '+h(r.remote_id||'')+' · '+h(r.error_code||'')+' · '+h(r.created_at)+'</li>').join('');
    const workerFresh=workerState&&Date.now()-Date.parse(workerState.last_tick)<5*60000;
    const workerLabel=workerFresh?'زمان‌بند فعال است. آخرین اجرا: '+h(workerState.last_tick):'زمان‌بند اخیراً اجرا نشده است. تنظیم فراخوان دوره‌ای Supabase را بررسی کنید.';
    const jobs=queue.map(q=>'<li>'+h(q.post_slug)+' · '+h(q.run_at)+' · '+h(q.state)+' · '+h(q.last_error||'')+
      (q.state==='pending'?' <button class="btn" data-eb="canceljob" data-id="'+h(q.id)+'">لغو</button>':'')+'</li>').join('');
    const options=posts.filter(p=>p.status==='published'||p.scheduled_at).map(p=>'<option value="'+h(p.id)+'">'+h(p.title)+'</option>').join('');
    const mentionHtml=mentions.map(m=>'<li>'+h(m.account)+' · '+h(String(m.content||'').replace(/<[^>]*>/g,' '))+
      ' <button class="btn" data-eb="target" data-id="'+h(m.id)+'">انتخاب</button></li>').join('');
    const auto=autoPanel();
    return tabs()+auto.status+'<div data-tab="posts">'+(recover?'<div class="card"><h3>نسخه‌های محلی بازیابی</h3><ul class="iss">'+recover+'</ul></div>':'')+
      '<div class="card"><div class="bar"><button class="btn p" data-eb="new">مقاله جدید</button><button class="btn" data-eb="refresh">تازه‌سازی</button><button class="btn" data-eb="autopilot">✨ ساخت پیش‌نویس برای موضوع‌های بدون مقاله</button></div><ul class="iss">'+(cards||'<li>هنوز مقاله‌ای ندارید. «مقاله جدید» را بزنید.</li>')+'</ul></div>'+
      '<div class="card"><h3>موضوع‌های پیشنهادی</h3><ul class="iss">'+(ideas||'<li>موضوع تازه‌ای نیست. با افزودن والپیپر و دسته، موضوع پیشنهاد می‌شود.</li>')+'</ul></div></div><div data-tab="auto">'+auto.card+'</div><div data-tab="seo">'+dashboard()+'</div><div data-tab="social">'+
      '<div class="card"><h3>صف انتشار اجتماعی</h3><p class="sub">'+workerLabel+'</p><p class="sub">ارسال زمان‌بندی‌شده با تأیید شما و پس از آماده شدن صفحه سایت انجام می‌شود.</p>'+
      '<div class="row"><label>مقاله منتشرشده یا زمان‌بندی‌شده</label><select id="edblog-jobpost">'+options+'</select></div>'+
      '<div class="row"><label>متن پیام</label><textarea id="edblog-caption" rows="3"></textarea></div>'+
      '<div class="row"><label>زمان ارسال</label><input id="edblog-jobtime" type="datetime-local"></div>'+
      '<button class="btn" data-eb="queue">تأیید و زمان‌بندی</button><ul class="iss">'+(jobs||'<li>ارسالی زمان‌بندی نشده است. مقاله و زمان را انتخاب کنید.</li>')+'</ul></div>'+
      '<div class="card"><h3>Mastodon</h3><button class="btn" data-eb="mentions">دریافت اشاره‌ها</button><ul class="iss">'+mentionHtml+'</ul>'+
      '<div class="row"><label>شناسه پیام</label><input id="edblog-target" dir="ltr"></div>'+
      '<div class="row"><label>متن پاسخ</label><textarea id="edblog-reply" rows="3"></textarea></div>'+
      '<button class="btn" data-eb="reply">ارسال پاسخ</button> <button class="btn" data-eb="favourite">پسندیدن</button>'+
      '<h4>۵۰ اقدام اخیر</h4><ul class="iss">'+(hist||'<li>هنوز اقدامی ثبت نشده است.</li>')+'</ul></div></div>';
  }
  function render(){
    const el=root();if(!el)return;
    for(const k of ['jobpost','caption','jobtime','target','reply'])if(field(k))socialForm[k]=field(k).value;
    if(el.dataset)el.dataset.tab=mode==='edit'?'':tab;
    el.innerHTML=(error?'<p class="bad">'+h(error)+'</p>':'')+(!ready?'<button class="btn" data-eb="refresh">تلاش دوباره</button>':mode==='edit'?form():list());
    window.WZEditingId=mode==='edit'?editing?.id:null;
    if(ready&&mode==='edit')wireForm();
    if(ready&&mode==='list')for(const k of ['jobpost','caption','jobtime','target','reply'])if(field(k)&&socialForm[k]!=null)field(k).value=socialForm[k];
  }
  VIEW.editorial=async function(){
    error='';try{await refresh()}catch(e){error=e.message||String(e)}
    setTimeout(render,0);
    return '<h2>وبلاگ و سئو</h2><p class="sub">مدیریت محتوا، بررسی سئو و انتشار تأییدشده.</p><div id="editorial-root"></div>';
  };
  const action=(kind,payload)=>CL.json('/functions/v1/social-publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:kind,...payload})});
  function open(p){
    editing={...p};mode='edit';dirty=false;serverPreview=null;autoTitle=!p.seo_title||p.seo_title===seo.suggested(p).seo_title;
    autoDesc=!p.seo_description||p.seo_description===seo.suggested(p).seo_description;render();
  }
  async function writePost(kind){
    const p=readForm();
    if(!p.slug&&p.isNew)p.slug=seo.freeSlug(p,posts);
    if(!p.title||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)||p.slug.length>100)throw Error('عنوان و شناسه لاتین معتبر لازم است.');
    if(p.related_wall_ids.length>12||p.related_wall_ids.some(x=>!/^[a-zA-Z0-9_-]+$/.test(x)))throw Error('شناسه‌های مرتبط معتبر نیستند.');
    if((['publish','schedule'].includes(kind)||p.scheduled_at&&kind==='save')&&!p.body)throw Error('متن برای انتشار لازم است.');
    let scheduled=p.scheduled_at||null,status=p.status;
    if(kind==='publish'){status='published';scheduled=null}
    if(kind==='unpublish'){status='draft';scheduled=null}
    if(kind==='unschedule')scheduled=null;
    if(kind==='schedule'){
      scheduled=iso(p.scheduleInput);const t=Date.parse(scheduled);
      if(t<=Date.now()||t>Date.now()+365*86400000)throw Error('زمان انتشار باید در آینده و حداکثر یک سال بعد باشد.');
      status='draft';
    }
    if((status==='published'||kind==='unpublish'||kind==='schedule'||scheduled)&&!confirm('این تغییر بر انتشار عمومی اثر می‌گذارد. ادامه می‌دهید؟'))return;
    const s=seo.suggested(p),row={title:p.title,slug:p.slug,body:p.body,seo_title:p.seo_title||s.seo_title,
      seo_description:p.seo_description||s.seo_description,related_wall_ids:p.related_wall_ids,status,scheduled_at:scheduled};
    if(kind==='unschedule'||kind==='unpublish')A.hold(p.id);else if(kind==='schedule')A.release(p.id);
    await A.send({key:'post:'+p.id,type:p.isNew?'insert':'update',id:p.id,base:p.updated_at,row,title:p.title});
    forget(p.id);dirty=false;mode='list';editing=null;await refresh();
  }
  document.addEventListener('click',e=>{
    if(mode==='edit'&&dirty&&!storageOK&&e.target.closest('[data-v]')){
      if(!confirm('نسخه محلی ذخیره نشده است. از ویرایش خارج می‌شوید؟')){e.preventDefault();e.stopImmediatePropagation()}
    }
  },true);
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-eb]');if(!b||busy)return;
    const a=b.dataset.eb;error='';
    if(a==='new')return open(blank());
    if(a==='edit'){const p=posts.find(x=>x.id===b.dataset.id);if(p)return open(p);return}
    if(a==='idea'){const i=seo.topicIdeas(C.walls||[],C.categories||[],posts).find(x=>x.name===b.dataset.name);
      return open({...blank(),title:'راهنمای انتخاب والپیپر '+b.dataset.name,body:seo.outline(b.dataset.name,i?.examples||[])})}
    if(a==='auto'){const p=readForm();if(!p.title){error='اول عنوان را بنویسید.';editing=p;return render()}
      if(p.isNew&&!p.slug)field('slug').value=seo.freeSlug(p,posts);
      const s=seo.suggested(p);if(!p.seo_title)field('seo_title').value=s.seo_title;if(!p.seo_description)field('seo_description').value=s.seo_description;
      if(!p.related_wall_ids.length)field('related').value=seo.related(p,C.walls||[],C.categories||[]).map(w=>w.id).join(', ');
      changed();return linkSuggestions()}
    if(a==='restore'){
      const s=snapshots().find(x=>x.post.id===b.dataset.id);if(!s)return;
      open({...s.post,updated_at:s.base,isNew:s.isNew});autoTitle=s.autoTitle;autoDesc=s.autoDesc;dirty=true;return;
    }
    if(a==='dropop'){if(await (window.ask||confirm)('از صف حذف شود؟ تغییر ارسال‌نشده از بین می‌رود.')){A.drop(b.dataset.id);try{await refresh()}catch{}}return render()}
    if(a==='retry'){await A.retry();try{await refresh()}catch{}return render()}
    if(a==='discard'){if(await (window.ask||confirm)('نسخه محلی حذف شود؟'))forget(b.dataset.id);return render()}
    if(a==='target'){field('target').value=b.dataset.id;return}
    if(a==='back'){snapshot();if(dirty&&!storageOK&&!confirm('نسخه محلی ذخیره نشده است. خارج می‌شوید؟'))return;mode='list';dirty=false;return render()}
    if(a==='suggest'){
      const p=readForm(),s=seo.suggested(p);field('seo_title').value=s.seo_title;field('seo_description').value=s.seo_description;
      autoTitle=autoDesc=true;field('options').innerHTML=seo.titleOptions(p).map(t=>
        '<button class="btn" data-eb="usetitle" data-value="'+h(t)+'">'+h(t)+'</button>').join(' ');return changed();
    }
    if(a==='usetitle'){field('seo_title').value=b.dataset.value;autoTitle=false;return changed()}
    if(a==='addlink'){const ids=readForm().related_wall_ids;if(ids.length<12){ids.push(b.dataset.id);field('related').value=ids.join(', ');changed();linkSuggestions()}return}
    if(mode==='edit'&&field('title')){editing=readForm();snapshot()}
    if(a==='acceptbase'&&serverPreview){
      if(confirm('متن فعلی شما روی نسخه بررسی‌شده سرور ذخیره خواهد شد. ادامه می‌دهید؟')){
        editing.updated_at=serverPreview.updated_at;editing.status=serverPreview.status;editing.published_at=serverPreview.published_at;
        editing.scheduled_at=serverPreview.scheduled_at;serverPreview=null;snapshot();render();
      }return;
    }
    if(a==='uselatest'&&serverPreview){const p=serverPreview;open(p);return}
    busy=true;b.disabled=true;
    try{
      if(['save','publish','unpublish','schedule','unschedule'].includes(a))await writePost(a);
      else if(a==='autopilot'){
        /* drafts only: a person reads and publishes each one */
        const todo=seo.topicIdeas(C.walls||[],C.categories||[],posts).filter(c=>!posts.some(p=>seo.topic(p,C.categories||[],C.walls||[])?.slug===c.slug)).slice(0,3);
        if(!todo.length)throw Error('همه موضوع‌های اصلی مقاله یا پیش‌نویس دارند.');
        if(confirm(todo.length+' پیش‌نویس ساخته شود؟ چیزی منتشر نمی‌شود.')){
          for(const c of todo){const p={id:crypto.randomUUID(),title:'راهنمای انتخاب والپیپر '+c.name,body:seo.outline(c.name,c.examples),status:'draft'};
            await CL.rest.post('blog_posts',{...p,slug:seo.freeSlug(p,posts),...seo.suggested(p),related_wall_ids:seo.related(p,C.walls||[],C.categories||[]).map(w=>w.id)});posts.push(p)}
          await refresh();
        }
      }
      else if(a==='rebase'){
        const latest=await CL.rest.get('blog_posts','select=*&id=eq.'+encodeURIComponent(editing.id));
        if(!latest?.length)throw Error('مقاله در سرور پیدا نشد.');
        serverPreview=latest[0];
      }else if(a==='wallseo'){fillAllSeo();await save();await refresh()}
      else if(a==='refresh')await refresh();
      else if(a==='mentions'){const r=await action('mentions',{});mentions=r.mentions||[]}
      else if(a==='share'){
        const p=posts.find(x=>x.id===b.dataset.id);if(!p)throw Error('مقاله پیدا نشد.');
        const text=prompt('متن پیام را بررسی کنید. نشانی خودکار اضافه می‌شود.',p.title);
        if(!text||!confirm('این پیام عمومی منتشر شود؟'))return;
        await A.send({key:'share:'+p.id,type:'share',args:{post_id:p.id,text},title:p.title});await refresh();
      }else if(a==='reply'||a==='favourite'){
        const target=field('target').value.trim(),text=field('reply').value.trim();
        if(!target||a==='reply'&&!text)throw Error('شناسه پیام و در صورت پاسخ، متن را وارد کنید.');
        if(!confirm(a==='reply'?'پاسخ ارسال شود؟':'این پیام پسندیده شود؟'))return;
        await action(a,{status_id:target,text});socialForm.reply='';if(field('reply'))field('reply').value='';await refresh();
      }else if(a==='queue'){
        const id=field('jobpost').value,caption=field('caption').value.trim(),at=iso(field('jobtime').value);
        if(!id||!caption||caption.length>350||Date.parse(at)<=Date.now())throw Error('مقاله، متن و زمان آینده معتبر لازم است.');
        if(confirm('ارسال عمومی این پیام در زمان انتخاب‌شده تأیید شود؟')){
          await A.send({key:'job:'+id,type:'schedule',args:{p_post:id,p_caption:caption,p_at:at},title:posts.find(p=>p.id===id)?.title});if(field('caption'))field('caption').value='';if(field('jobtime'))field('jobtime').value='';await refresh();
        }
      }else if(a==='canceljob'){
        if(confirm('این ارسال زمان‌بندی‌شده لغو شود؟')){
          if(!await CL.rest.rpc('editorial_cancel_share',{p_id:b.dataset.id}))throw Error('این کار دیگر در انتظار نیست.');
          await refresh();
        }
      }
    }catch(err){error=err.message||String(err)}
    finally{busy=false;b.disabled=false;render()}
  });
})();
