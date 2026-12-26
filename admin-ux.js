/* HAPIX shell and content rules: announced feedback, readable duration, one primary action in the header. */
(function(){
const t=document.getElementById('toast');t.setAttribute('role','status');t.setAttribute('aria-live','polite');
window.toast=function(m){const s=typeof TR==='function'?TR(m):String(m);t.textContent=s;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',Math.min(9000,Math.max(2400,s.length*75)))};
const main=document.getElementById('main');
function header(){const b=main.querySelector('.bars [data-act="new"]'),h=main.querySelector(':scope>h2');
  if(!b||!h)return;const d=document.createElement('div');d.className='phead';h.before(d);d.append(h,b)}
new MutationObserver(header).observe(main,{childList:true});header();
})();
/* UX Writing OS: a destructive confirm names its action on the button. Cancel has the focus. */
window.ask=function(msg){
  const text=typeof TR==='function'?TR(msg):msg, fa=/[\u0600-\u06FF]/.test(text), s=String(msg);
  const verbs=[[/^(Delete|Erase)|حذف/,'Delete','حذف'],[/^Remove/,'Remove','برداشتن'],[/^Reset/,'Reset','بازنشانی'],[/^(Replace)/,'Replace','جایگزینی'],[/^Restore/,'Restore','بازیابی']];
  const v=verbs.find(x=>x[0].test(s))||[0,'Continue','ادامه'];
  const d=document.createElement('dialog');d.className='ask';d.dir=fa?'rtl':'ltr';
  d.innerHTML='<p></p><form method="dialog"><button class="btn" value="no" autofocus>'+(fa?'انصراف':'Cancel')+'</button><button class="btn danger" value="yes">'+v[fa?2:1]+'</button></form>';
  d.querySelector('p').textContent=text;document.body.append(d);d.showModal();
  return new Promise(res=>d.addEventListener('close',()=>{res(d.returnValue==='yes');d.remove()},{once:true}));
};
