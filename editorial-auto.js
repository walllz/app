/* Editorial outbox (send when the connection returns) and the autopilot. Both run while the admin panel is open. */
(function(){
'use strict';
const S=window.WallzzEditorialSEO, BOX='wz:outbox', SET='wz:auto';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const uid=()=>{const id=typeof CL!=='undefined'&&CL.session()?.user?.id;if(id)try{write('wz:uid',id)}catch{}return id||read('wz:uid','')};
const DEF={on:true,drafts:true,perWeek:1,maxOpen:3,fill:true,schedule:false,days:[6,2],hour:10};
const cfg=()=>({...DEF,...read(SET,{})});
const state=()=>({held:[],made:[],log:[],...read(SET+':state',{})});
const keep=s=>write(SET+':state',s);
/* Worth retrying later: no connection, expired session, busy or failing server, site page not built yet. */
const transient=e=>!navigator.onLine||!e.status||[401,408,429].includes(e.status)||e.status>=500||/rebuild|canonical page/i.test(e.message);
const items=()=>read(BOX,[]).filter(o=>o.uid===uid());
const changed=()=>window.dispatchEvent(new Event('wz:outbox'));
function put(op){
  const all=read(BOX,[]),old=all.find(o=>o.key===op.key&&o.uid===uid());
  if(old&&old.state!=='blocked'&&['insert','update'].includes(op.type)){op.type=old.type;op.base=old.base??op.base}
  write(BOX,[...all.filter(o=>o!==old),{...op,uid:uid(),v:Date.now()+Math.random(),at:old?.at||Date.now(),state:'wait',error:''}]);changed();
}
const serverRow=async id=>(await CL.rest.get('blog_posts','select=*&id=eq.'+encodeURIComponent(id)))?.[0];
const same=(a,row)=>a&&['title','body','slug','seo_title','seo_description','status'].every(k=>a[k]===row[k]);
const fail=(m,status)=>Object.assign(Error(m),{status});
async function patch(id,base,row){
  const q=new URLSearchParams({id:'eq.'+id,updated_at:'eq.'+base});
  const r=await CL.json('/rest/v1/blog_posts?'+q,{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(row)});
  if(r?.length)return;
  if(!same(await serverRow(id),row))throw fail('نسخه سرور تغییر کرده است؛ مقاله را باز و بررسی کنید.',412);
}
async function exec(o){
  if(o.type==='insert'){
    try{await CL.rest.post('blog_posts',{id:o.id,...o.row})}
    catch(e){if(e.status!==409)throw e;const cur=await serverRow(o.id);
      if(!cur)await CL.rest.post('blog_posts',{id:o.id,...o.row,slug:o.row.slug.slice(0,90)+'-'+o.id.slice(0,6)});
      else if(!same(cur,o.row))await patch(o.id,cur.updated_at,o.row)}
  }else if(o.type==='update')await patch(o.id,o.base,o.row);
  else if(o.type==='schedule'){
    const at=Math.max(Date.parse(o.args.p_at),Date.now()+120000);
    try{await CL.rest.rpc('editorial_schedule_share',{...o.args,p_at:new Date(at).toISOString()})}catch(e){if(!/duplicate key/i.test(e.message))throw e}
  }else await CL.json('/functions/v1/social-publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'publish',...o.args})});
}
let flushing=false;
async function flush(){
  if(flushing||!navigator.onLine||typeof CL==='undefined'||!CL.on()||!CL.session())return;
  flushing=true;
  const run=async()=>{
    for(const o of items().filter(o=>o.state==='wait')){
      let err=null;try{await exec(o)}catch(e){err=e}
      const all=read(BOX,[]),i=all.findIndex(x=>x.key===o.key&&x.uid===o.uid&&x.v===o.v);
      if(i<0)continue; /* a newer version was queued meanwhile */
      if(!err)all.splice(i,1);else all[i]={...o,error:err.message,state:transient(err)?'wait':'blocked'};
      write(BOX,all);changed();
      if(err&&!err.status)break;
    }
  };
  try{navigator.locks?await navigator.locks.request(BOX,run):await run()}finally{flushing=false}
}
/* Try now; if the connection is the problem, keep it and send later. Returns true when queued. */
async function send(op){
  if(items().some(o=>o.key===op.key)){put(op);await flush();return items().some(o=>o.key===op.key)}
  if(navigator.onLine){try{await exec(op);return false}catch(e){if(!transient(e))throw e}}
  put(op);return true;
}
function slots(posts,n=4){
  const c=cfg(),out=[],d=new Date();d.setHours(c.hour,0,0,0);
  const taken=new Map(posts.filter(p=>p.scheduled_at).map(p=>[new Date(p.scheduled_at).toDateString(),p]));
  for(let i=0;i<90&&out.length<n&&c.days.length;i++,d.setDate(d.getDate()+1))
    if(c.days.includes(d.getDay())&&d>Date.now())out.push({at:new Date(d),post:taken.get(d.toDateString())||null});
  return out;
}
const ready=(p,posts)=>p.status==='draft'&&!p.scheduled_at&&S.audit(p,posts).score>=85&&!S.tips(p,posts).length;
let running=false;
async function run(){
  await flush();
  const c=cfg();
  if(running||!c.on||!navigator.onLine||typeof CL==='undefined'||!CL.on()||!CL.session()||items().length)return;
  running=true;
  const work=async()=>{
    if(await CL.rest.rpc('is_admin')!==true)return;
    const posts=[];for(;;){const part=await CL.rest.get('blog_posts','select=*&order=created_at.desc,id.desc&limit=500&offset='+posts.length)||[];if(!part.length)break;posts.push(...part)}
    const st=state(),walls=C.walls||[],cats=C.categories||[],links=p=>S.related(p,walls,cats).map(w=>w.id);
    const note=t=>{st.log=[{t,at:Date.now()},...st.log].slice(0,8)};
    const busy=window.WZEditingId;
    for(const p of posts.filter(p=>p.status==='draft'&&p.id!==busy)){
      const row={};
      if(c.fill){const s=S.suggested(p);if(!p.seo_title)row.seo_title=s.seo_title;if(!p.seo_description)row.seo_description=s.seo_description;
        if(!p.related_wall_ids?.length){const l=links(p);if(l.length)row.related_wall_ids=l}}
      const next={...p,...row};
      if(c.schedule&&!st.held.includes(p.id)&&ready(next,posts)){const free=slots(posts,12).find(x=>!x.post);if(free){row.scheduled_at=next.scheduled_at=free.at.toISOString()}}
      if(Object.keys(row).length){try{await patch(p.id,p.updated_at,row);Object.assign(p,row);note((row.scheduled_at?'زمان‌بندی شد: ':'تکمیل شد: ')+p.title)}catch(e){if(e.status!==412)throw e}}
    }
    st.made=st.made.filter(t=>Date.now()-t<7*86400000);
    if(c.drafts&&st.made.length<c.perWeek&&posts.filter(p=>p.status==='draft'&&!p.scheduled_at).length<c.maxOpen){
      const used=new Set(posts.map(p=>S.topic(p,cats,walls)?.slug));
      const t=S.topicIdeas(walls,cats,posts).find(x=>!used.has(x.slug)&&!posts.some(p=>S.norm(p.title).includes(S.norm(x.name))));
      if(t){const p={id:crypto.randomUUID(),title:'راهنمای انتخاب والپیپر '+t.name,body:S.outline(t.name,t.examples),status:'draft'};
        await CL.rest.post('blog_posts',{...p,slug:S.freeSlug(p,posts),...S.suggested(p),related_wall_ids:links(p)});st.made.push(Date.now());note('پیش‌نویس تازه: '+p.title)}
    }
    keep({...st,held:state().held});changed();
  };
  try{navigator.locks?await navigator.locks.request(SET,work):await work()}catch(e){console.warn('autopilot',e)}finally{running=false}
}
window.WZAuto={send,put,flush,run,items,cfg,slots,ready,state,transient,
  set(v){write(SET,{...cfg(),...v});changed()},
  hold(id){const s=state();if(!s.held.includes(id))keep({...s,held:[...s.held,id].slice(-200)})},
  release(id){const s=state();keep({...s,held:s.held.filter(x=>x!==id)})},
  drop(key){write(BOX,read(BOX,[]).filter(o=>!(o.key===key&&o.uid===uid())));changed()},
  retry(){write(BOX,read(BOX,[]).map(o=>({...o,state:'wait'})));changed();return flush()}};
window.addEventListener('online',run);
setInterval(flush,30000);setInterval(run,600000);setTimeout(run,4000);
})();
