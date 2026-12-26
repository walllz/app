/* Deterministic editorial guidance. Scores are checks, not search rankings. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WallzzEditorialSEO=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const stop=new Set('برای روی در از به با و یا یک این آن که را تا است از برای والپیپر والپیپرهای موبایل گوشی راهنمای انتخاب نکات معرفی پیشنهادها متن دسته wallzz the and for with'.split(' '));
  function norm(s){return String(s||'').normalize('NFKC').replace(/ي|ى/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[\u200c\u200d]/g,' ').toLowerCase().trim()}
  function tokens(s){return new Set((norm(s).match(/[\p{L}\p{N}]+/gu)||[]).filter(x=>x.length>=3&&!stop.has(x)))}
  function clip(s,n){s=String(s||'').replace(/\s+/g,' ').trim();if(s.length<=n)return s;const x=s.slice(0,n-1),i=x.lastIndexOf(' ');return (i>n*.6?x.slice(0,i):x)+'…'}
  function suggested(p){
    const title=String(p.title||'').trim();
    const lines=String(p.body||'').split('\n').map(x=>x.trim()).map(x=>/^(@|!\[|\||---)/.test(x)?'':x.replace(/\[([^\]]*)\]\([^)]*\)(\{ad\})?/g,'$1').replace(/\*|^(> |\^\^ |- |\d+\. )/g,'')).filter(x=>x&&!x.startsWith('##')&&!/^(توضیح دهید|بررسی کنید|نمونه‌های مناسب را)/.test(x));
    const sentences=lines.join(' ').split(/(?<=[.!؟?])\s+/).filter(Boolean);
    const tt=tokens(title);
    const ranked=sentences.map((text,i)=>({text,i,score:[...tokens(text)].filter(t=>tt.has(t)).length*3+(i===0?2:0)}))
      .sort((a,b)=>b.score-a.score||a.i-b.i);
    const first=ranked[0]?.text||title;
    const second=ranked.find(x=>x.text!==first&&first.length+x.text.length<155)?.text||'';
    return {seo_title:clip(title,60),seo_description:clip((first+' '+second).trim(),155)};
  }
  function titleOptions(p){
    const t=String(p.title||'').trim();
    if(!t)return [];
    return [...new Set([clip(t,60),clip(t+' | Wallzz',60),
      ...(!t.includes('موبایل')?[clip(t+' برای موبایل',60)]:[])])];
  }
  function topicIdeas(walls,categories,posts){
    return categories.map(c=>{
      const members=walls.filter(w=>w.cat===c.slug||(w.cats||[]).includes(c.slug));
      const ct=tokens(c.name);
      const covered=posts.filter(p=>p.status==='published'&&
        (norm(p.title).includes(norm(c.name))||[...ct].some(t=>tokens(p.title).has(t)))).length;
      return {...c,n:members.length,covered,examples:members.slice(0,3).map(w=>w.title||w.id),
        priority:members.length/(1+covered*3)};
    }).filter(c=>c.n>0).sort((a,b)=>b.priority-a.priority||a.name.localeCompare(b.name)).slice(0,5);
  }
  function related(p,walls,categories=[],limit=6){
    const names=new Map(categories.map(c=>[c.slug,c.name]));
    const title=tokens(p.title),body=tokens(String(p.body||'').slice(0,600)), scored=[];
    for(const w of walls){
      if(!w.id)continue;
      const wt=tokens([w.title,...(w.tags||[]),...(w.cats||[w.cat]).map(c=>names.get(c)||'')].join(' '));
      let score=0;for(const t of wt){if(title.has(t))score+=3;else if(body.has(t))score++}
      if(score>=3)scored.push({id:w.id,title:w.title||w.id,score});
    }
    return scored.sort((a,b)=>b.score-a.score||String(a.id).localeCompare(String(b.id))).slice(0,limit);
  }
  function audit(p,all=[]){
    const title=String(p.seo_title||p.title||'').trim(),desc=String(p.seo_description||'').trim(),body=String(p.body||'').trim();
    const checks=[
      [!!p.seo_title,15,'عنوان سئو را وارد کنید'],
      [title.length>=15&&title.length<=60,10,'طول عنوان سئو را بازبینی کنید'],
      [!!desc&&desc.length>=70&&desc.length<=160,15,'توضیح سئو را بازبینی کنید'],
      [body.length>=200,15,'متن را با اطلاعات مفید تکمیل کنید'],
      [!all.some(q=>q.id!==p.id&&norm(q.seo_title||q.title)===norm(title)),15,'عنوان تکراری را بررسی کنید'],
      [!!desc&&!all.some(q=>q.id!==p.id&&norm(q.seo_description)===norm(desc)),10,'توضیح تکراری یا خالی را بررسی کنید'],
      [/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug||''),10,'آدرس لاتین معتبر انتخاب کنید'],
      [Array.isArray(p.related_wall_ids)&&p.related_wall_ids.length>0,10,'لینک‌های مرتبط را بررسی کنید']
    ];
    return {score:checks.reduce((n,[ok,v])=>n+(ok?v:0),0),issues:checks.filter(x=>!x[0]).map(x=>x[2])};
  }
  const TL={'ا':'a','آ':'a','أ':'a','ب':'b','پ':'p','ت':'t','ث':'s','ج':'j','چ':'ch','ح':'h','خ':'kh','د':'d','ذ':'z','ر':'r','ز':'z','ژ':'zh','س':'s','ش':'sh','ص':'s','ض':'z','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'gh','ک':'k','گ':'g','ل':'l','م':'m','ن':'n','و':'v','ه':'h','ی':'i'};
  const words={'والپیپر':'wallpaper','راهنمای':'guide','راهنما':'guide','انتخاب':'choosing','موبایل':'mobile','طبیعت':'nature'};
  function slug(title){return norm(title).split(/\s+/).map(w=>words[w]||[...w].map(c=>TL[c]??c).join('')).join('-')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70).replace(/-+$/,'')}
  function freeSlug(p,all){const base=slug(p.title)||'post';let s=base,i=2;while(all.some(q=>q.id!==p.id&&q.slug===s))s=base+'-'+i++;return s}
  /* Topic cluster: the site category that the title, text and linked wallpapers point to most. */
  function topic(p,categories=[],walls=[]){
    const t=tokens(p.title),b=tokens(String(p.body||'').slice(0,600)),ids=new Set(p.related_wall_ids||[]);
    let best=null,top=2;
    for(const c of categories){let n=0;for(const w of tokens(c.name))n+=t.has(w)?5:b.has(w)?1:0;
      for(const w of walls)if(ids.has(w.id)&&(w.cats||[w.cat]).includes(c.slug))n+=2;
      if(n>top){best=c;top=n}}
    return best;
  }
  /* A title that shares most of its words with another article competes with it in search. */
  function similar(p,all){const a=tokens(p.title);if(!a.size)return [];
    return all.filter(q=>{if(q.id===p.id)return false;const b=tokens(q.title),n=[...a].filter(x=>b.has(x)).length;return n&&n/(a.size+b.size-n)>=.6})}
  function outline(name,examples){return '## '+name+' برای چه صفحه‌ای مناسب است\n\n## چطور انتخاب کنیم\n- خوانایی ساعت و آیکن‌ها روی تصویر\n- رنگ و روشنایی متناسب با حالت روز و شب\n'+
    (examples.length?'\n## نمونه‌ها\n'+examples.map(x=>'- '+x).join('\n')+'\n':'')}
  function tips(p,all=[]){const body=String(p.body||''),n=(body.match(/[\p{L}\p{N}]+/gu)||[]).length,out=[];
    if(n<300)out.push('متن کوتاه است ('+n+' واژه)');
    if(!/^##+ /m.test(body))out.push('تیتر فرعی ندارد');
    const intro=tokens(body.slice(0,300));if(body&&![...tokens(p.title)].some(x=>intro.has(x)))out.push('موضوع عنوان در ابتدای متن نیست');
    const s=similar(p,all);if(s.length)out.push('عنوان بسیار شبیه «'+s[0].title+'» است');
    return out}
  return {slug,freeSlug,topic,similar,outline,tips,norm,tokens,clip,suggested,titleOptions,topicIdeas,related,audit};
});
