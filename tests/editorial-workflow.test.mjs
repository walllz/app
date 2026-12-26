import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {canonicalMatches,sameSecret,jobOutcome} from '../supabase/functions/_shared/editorial.mjs';
const require=createRequire(import.meta.url);
const seo=require('../editorial-seo.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('canonical validation rejects shell pages, duplicate canonicals and noindex',()=>{
  const url='https://wallzz.ir/blog/guide/';
  const head='<head><link href="'+url+'" rel="canonical"><meta name="robots" content="index,follow"></head>';
  assert.ok(canonicalMatches(head,url));
  assert.ok(!canonicalMatches('<head><title>Wallzz</title></head>',url));
  assert.ok(!canonicalMatches(head,url,'noindex'));
  assert.ok(!canonicalMatches(head.replace('index,follow','noindex,follow'),url));
  assert.ok(!canonicalMatches(head.replace('</head>','<link rel="canonical" href="'+url+'"></head>'),url));
  assert.ok(!canonicalMatches(head,'https://wallzz.ir/blog/other/'));
});

test('worker secret must be configured and match',async()=>{
  assert.equal(await sameSecret('',''),false);
  assert.equal(await sameSecret('secret','other'),false);
  assert.equal(await sameSecret('secret','secret'),true);
});

test('worker retries only an unready page and stops after the limit',()=>{
  assert.equal(jobOutcome(true,{state:'sent'},1).state,'sent');
  assert.equal(jobOutcome(false,{code:'page_not_ready'},23).state,'pending');
  assert.equal(jobOutcome(false,{code:'page_not_ready'},24).state,'review');
  assert.equal(jobOutcome(false,{code:'remote_unknown'},1).state,'review');
  assert.equal(jobOutcome(false,{},1).state,'review');
});

test('Persian guidance normalizes text and ranks real matching walls',()=>{
  assert.equal(seo.norm('عكس‌طبيعت'),'عکس طبیعت');
  const walls=[{id:'one',title:'جنگل مه‌آلود',cat:'nature'},{id:'two',title:'ماشین مسابقه',cat:'cars'}];
  assert.equal(seo.related({title:'جنگل مه آلود',body:''},walls,[{slug:'nature',name:'طبیعت'}])[0].id,'one');
  const p={id:'a',slug:'guide',title:'عنوان راهنمای جنگل',body:'متن '.repeat(60),seo_title:'عنوان راهنمای جنگل',seo_description:'توضیح '.repeat(20),related_wall_ids:['one']};
  assert.ok(seo.audit(p,[p]).score>=85);
  assert.ok(seo.audit(p,[p,{...p,id:'b'}]).issues.some(x=>x.includes('تکراری')));
});

test('scheduling is gated and worker claims use row locks',()=>{
  const sql=read('supabase/migrations/037_editorial_workflow.sql');
  assert.match(sql,/public\.is_admin\(\) is not true/);
  assert.match(sql,/for update skip locked/);
  assert.match(sql,/revoke all on function public\.editorial_tick\(\) from public, anon, authenticated/);
  assert.match(sql,/grant execute on function public\.editorial_tick\(\) to service_role/);
  assert.match(sql,/state='review'.*Worker lease expired/);
});

import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
function editorHarness(existing=[]){
  const fields=new Map(), listeners={}, storage=new class {
    getItem(k){return this[k]??null} setItem(k,v){this[k]=v} removeItem(k){delete this[k]}
  };
  const decode=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  const root={set innerHTML(html){
    fields.clear();
    for(const m of html.matchAll(/<input\b[^>]*id="edblog-([^"]+)"[^>]*>/g)){
      const v=m[0].match(/value="([^"]*)"/);fields.set('edblog-'+m[1],makeField(decode(v?.[1]||'')));
    }
    for(const m of html.matchAll(/<textarea\b[^>]*id="edblog-([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g))
      fields.set('edblog-'+m[1],makeField(decode(m[2])));
    for(const k of ['feedback','links'])fields.set('edblog-'+k,makeField(''));
  }};
  function makeField(value){return {value,innerHTML:'',textContent:'',events:{},addEventListener(k,f){this.events[k]=f}}}
  const doc={getElementById(k){return k==='editorial-root'?root:fields.get(k)||null},addEventListener(k,f){listeners[k]=f}};
  let patchResult=[];
  const CL={on:()=>true,session:()=>({}),user:async()=>({id:'admin'}),
    rest:{rpc:async()=>true,get:async (t,q)=>t==='blog_posts'&&q.endsWith('offset=0')?existing:[]},
    json:async()=>patchResult};
  const VIEW={},timers=[];
  const ctx={window:{WallzzEditorialSEO:seo,addEventListener(){}},document:doc,CL,VIEW,C:{walls:[],categories:[]},
    sessionStorage:storage,crypto:webcrypto,URLSearchParams,confirm:()=>true,setTimeout:f=>timers.push(f)};
  Object.assign(ctx,{localStorage:{getItem:()=>null,setItem(){}},navigator:{onLine:true},Event:class{},setInterval(){},setTimeout:f=>timers.push(f)});
  ctx.window.dispatchEvent=()=>{};
  vm.runInNewContext(read('editorial-auto.js'),ctx);timers.length=0;
  vm.runInNewContext(read('admin-editorial.js'),ctx);
  const click=async (action,id)=>listeners.click({target:{closest:()=>({dataset:{eb:action,id},disabled:false})}});
  return {fields,storage,VIEW,click,timers,setPatch:v=>patchResult=v};
}

test('failed save preserves entered text and a recoverable draft',async()=>{
  const h=editorHarness();
  await h.VIEW.editorial();h.timers.shift()();
  await h.click('new');
  h.fields.get('edblog-title').value='عنوان آزمایشی';
  h.fields.get('edblog-body').value='متن ارزشمند مقاله';
  h.fields.get('edblog-body').events.input();
  // Empty title fails validation. The entered body must survive the redraw.
  h.fields.get('edblog-title').value='';
  await h.click('save');
  assert.equal(h.fields.get('edblog-body').value,'متن ارزشمند مقاله');
  assert.ok(Object.keys(h.storage).some(k=>k.startsWith('wz:editorial:admin:')));
});

test('a concurrent update does not overwrite or discard the editor',async()=>{
  const post={id:'11111111-1111-4111-8111-111111111111',slug:'guide',title:'عنوان',body:'متن',
    seo_title:'',seo_description:'',status:'draft',updated_at:'2026-01-01T00:00:00Z',related_wall_ids:[]};
  const h=editorHarness([post]);
  await h.VIEW.editorial();h.timers.shift()();
  await h.click('edit',post.id);
  h.fields.get('edblog-body').value='ویرایش من';h.fields.get('edblog-body').events.input();
  h.setPatch([]);await h.click('save');
  assert.equal(h.fields.get('edblog-body').value,'ویرایش من');
  assert.ok(Object.keys(h.storage).some(k=>k.endsWith(post.id)));
});
