/* Cafe Bazaar purchases for the TWA. The app only opens Bazaar and hands the purchase token to the server:
   Wallzz+ is turned on only by the bazaar-verify function's answer. */
(function(){'use strict';
const PKG='ir.wallzz.twa', SKU=['1','2','3'] /* same order as PLANS: monthly, yearly, lifetime */, KEY='wz:bz';
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
/* only inside the Android app */
let inApp=/[?&]store=bazaar/.test(location.search)||document.referrer.startsWith('android-app://'+PKG);
try{if(inApp)sessionStorage.setItem(KEY,'1');else inApp=sessionStorage.getItem(KEY)==='1'}catch(e){}

function buy(b){
  if(b){b.classList.remove('ld');b.disabled=false}
  if(!inApp&&!ls.get(KEY+':app'))return toast('خرید فعلاً فقط در برنامه‌ی اندروید والز انجام می‌شود');
  if(!CL.signedIn())return toast('برای خرید، اول وارد حساب خود شوید','ورود','golog');
  const sku=SKU[ui.plan];if(!sku)return;
  ls.set(KEY+':sku',sku);
  location.href='bazaar://in_app?redirectUrl='+encodeURIComponent(location.origin+'/')+'&sku='+sku+'&dealerPackageName='+PKG;
}
async function call(body){
  await CL.user().catch(()=>{}); /* refreshes an old session */
  const r=await fetch(self.WALLS_CLOUD.url+'/functions/v1/bazaar-verify',{method:'POST',body:JSON.stringify(body),
    headers:{'Content-Type':'application/json',apikey:self.WALLS_CLOUD.anonKey,Authorization:'Bearer '+CL.session().access_token}});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.error||r.status),{status:r.status});return j}
function apply(e,fresh){
  if(e){const changed=!prem()||!S.sub||S.sub.plan!==e.plan;
    S.premium=true;S.sub={plan:e.plan,start:e.start,end:e.end,auto:e.plan<2,src:'bz'};save();render();
    if(fresh&&changed)celebrate(e.plan)}
  else if(S.sub&&S.sub.src==='bz'&&S.premium){S.premium=false;save();render()}
}
let busy=false;
async function sync(){
  if(busy||!CL.on()||!CL.signedIn())return;busy=true;
  const token=ls.get(KEY+':token'),sku=ls.get(KEY+':sku');
  try{
    if(token&&sku){const j=await call({sku,token});ls.set(KEY+':token',null);ls.set(KEY+':sku',null);apply(j.entitlement,true)}
    else apply((await call({})).entitlement)
  }catch(err){
    if(token){if(err.status===400||err.status===409){ls.set(KEY+':token',null);toast('این خرید تأیید نشد. با پشتیبانی تماس بگیرید.')}
      else toast('خرید شما ثبت شده و به‌زودی فعال می‌شود')}
  }finally{busy=false}
}
/* coming back from Bazaar */
const q=new URLSearchParams(location.search);
if(inApp)ls.set(KEY+':app','1');
if(q.get('purchaseToken')){ls.set(KEY+':token',q.get('purchaseToken'));
  q.delete('purchaseToken');q.delete('response');history.replaceState(history.state,'',location.pathname+(String(q)?'?'+q:'')+location.hash);
  if(!CL.signedIn())setTimeout(()=>toast('برای فعال شدن خرید وارد حساب خود شوید','ورود','golog'),800)}
window.WZBazaar={buy,sync,inApp:()=>inApp};
let was=false;const tick=()=>{const now=CL.signedIn();if(now&&!was)sync();was=now};
setTimeout(tick,1200);setInterval(tick,4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ls.get(KEY+':token'))sync()});
})();
