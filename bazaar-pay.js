/* Cafe Bazaar for Wallzz: sign-in and purchases. The app only opens Bazaar and hands the answer to the server:
   - sign-in: the bazaar-login function swaps Bazaar's one-time code for a Supabase session;
   - Wallzz+: turned on only by the bazaar-verify function's answer. */
(function(){'use strict';
const PKG='ir.wallzz.twa', SKU=['1','2','3'] /* same order as PLANS: monthly, yearly, lifetime */, KEY='wz:bz';
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const home=()=>location.origin+'/';
/* only inside the Android app */
let inApp=/[?&]store=bazaar/.test(location.search)||document.referrer.startsWith('android-app://'+PKG);
try{if(inApp)sessionStorage.setItem(KEY,'1');else inApp=sessionStorage.getItem(KEY)==='1'}catch(e){}

async function call(fn,body,auth){
  const h={'Content-Type':'application/json',apikey:self.WALLS_CLOUD.anonKey};
  if(auth){const t=await CL.token();if(!t)throw Object.assign(Error('login'),{status:401});h.Authorization='Bearer '+t}
  const r=await fetch(self.WALLS_CLOUD.url+'/functions/v1/'+fn,body?{method:'POST',body:JSON.stringify(body),headers:h,signal:AbortSignal.timeout(25e3)}:{headers:h,signal:AbortSignal.timeout(25e3)});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.error||r.status),{status:r.status});return j}

/* ----- sign-in ----- */
/* the only sign-in. The public client id comes from the server; it is asked for early, and again on tap if that failed */
let cid=ls.get(KEY+':cid')||'';
const askCid=()=>call('bazaar-login').then(j=>{cid=j.client_id||'';ls.set(KEY+':cid',cid||null)});
if(CL.on()&&!CL.signedIn())askCid().catch(()=>{});
/* Bazaar's bag, drawn as a line icon like the app's own icons */
const BZI='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 9.2C5 8 8.3 7.5 12 7.5s7 .5 9.4 1.7c-.5 4-1 6.600-2.100 8.700-1.400 2.700-4.100 4.300-7.300 4.300s-5.900-1.600-7.300-4.300C3.600 15.800 3.100 13.200 2.600 9.200Z"/><path d="M7.600 7.700C8.600 5.300 9.300 2 12 2s3.400 3.300 4.400 5.700"/></svg>';
const loginHtml=()=>'<button class="lb bz" data-act="bzlogin">'+BZI+'<span>ورود با بازار</span></button>';
let going=0;
async function login(){
  if(going)return;going=1;
  try{if(!cid)await askCid();if(!cid)throw Error('client id')}
  catch(e){return toast(navigator.onLine?'ورود با بازار انجام نشد؛ دوباره تلاش کنید':'ورود انجام نشد؛ اینترنت را چک کنید',null,null,1)}
  finally{going=0}
  const s='bz'+[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
  ls.set(KEY+':state',s+'|'+Date.now());
  location.href='https://cafebazaar.ir/user/oauth?redirect_url='+encodeURIComponent(home())+'&client_id='+encodeURIComponent(cid)+'&state='+s;
}
async function finishLogin(code){
  try{
    const j=await call('bazaar-login',{code});
    if(!j.access_token)throw Error('session');
    await BOOT.np.catch(()=>{}); /* the catalog must be there before the account is synced */
    SB.adopt(j);AUTHR={access_token:j.access_token};await SYNC.start();
  }catch(e){console.warn('bazaar sign-in',e);toast('ورود با بازار انجام نشد؛ دوباره تلاش کنید','ورود','golog',1)}
}

/* ----- purchases ----- */
function buy(b){
  if(b){b.classList.remove('ld');b.disabled=false}
  if(!inApp&&!ls.get(KEY+':app'))return toast('خرید فعلاً فقط در برنامه‌ی اندروید والز انجام می‌شود');
  if(!CL.signedIn()){try{sessionStorage.setItem('walls:buy',String(Date.now()))}catch(e){} /* afterLogin() comes back to the plans */
    return toast('برای خرید، اول وارد حساب خود شوید','ورود','golog')}
  const sku=SKU[ui.plan];if(!sku)return;
  ls.set(KEY+':sku',sku);
  /* bazaar://in_app?..., written as an Android intent: it goes straight to the Bazaar app, and Chrome opens the fallback
     address when Bazaar is missing or does not take the link (a plain bazaar:// link fails silently) */
  const at=Date.now();let left=0;const gone=()=>{left=1};
  addEventListener('blur',gone,{once:true});addEventListener('pagehide',gone,{once:true});
  location.href='intent://in_app?redirectUrl='+encodeURIComponent(home())+'&sku='+sku+'&dealerPackageName='+PKG+'#Intent;scheme=bazaar;package=com.farsitel.bazaar;S.browser_fallback_url='+encodeURIComponent(home()+'?bzpay=none')+';end';
  setTimeout(()=>{removeEventListener('blur',gone);removeEventListener('pagehide',gone);if(!left&&!document.hidden&&Date.now()-at<8e3)noShop()},3500);
}
const noShop=()=>{ls.set(KEY+':sku',null);toast('صفحه‌ی پرداخت بازار باز نشد؛ برنامه‌ی بازار را به‌روز کنید و دوباره تلاش کنید',null,null,1)};
function apply(e,fresh){
  const uid=CL.session()&&CL.session().user&&CL.session().user.id||S.user&&S.user.sbid||'';
  if(e&&e.active!==false){const changed=!prem()||!S.sub||S.sub.plan!==e.plan;
    S.premium=true;S.sub={plan:e.plan,start:e.start,end:e.end,auto:!!e.auto,src:'bz',uid};save();if(ui.d==null)render();
    if(fresh&&changed)celebrate(e.plan)}
  else if(e){S.premium=false;S.sub={plan:e.plan,start:e.start,end:e.end,auto:false,src:'bz',uid};save();if(ui.d==null)render()} /* ended: the card offers renewal */
  else clear()
}
function clear(){if(!S.sub&&!S.premium)return;S.premium=false;S.sub=null;save();if(ui.d==null)render()}
let busy=null,last=0;
function sync(){return busy||(busy=run().finally(()=>{busy=null}))}
/* resolves to the entitlement, or undefined when the server could not be asked */
async function run(){
  if(!CL.on()||!CL.signedIn())return;
  const token=ls.get(KEY+':token'),sku=ls.get(KEY+':sku');
  try{
    const j=await call('bazaar-verify',token&&sku?{sku,token}:{},1);last=Date.now();
    if(token&&sku){ls.set(KEY+':token',null);ls.set(KEY+':sku',null)}
    apply(j.entitlement,!!token);return j.entitlement||null;
  }catch(err){
    if(token){if(err.status===400||err.status===409){ls.set(KEY+':token',null);toast('این خرید تأیید نشد. با پشتیبانی تماس بگیرید.')}
      else toast('خرید شما ثبت شده و به‌زودی فعال می‌شود')}
  }
}
async function restore(){
  if(!CL.signedIn())return toast('برای خرید، اول وارد حساب خود شوید','ورود','golog');
  const e=await sync();
  toast(e===undefined?'بررسی خرید انجام نشد؛ کمی بعد دوباره تلاش کنید':e&&e.active!==false?'خرید شما بازیابی شد':'خرید فعالی برای این حساب پیدا نشد');
}

/* ----- coming back from Bazaar ----- */
const q=new URLSearchParams(location.search);
const strip=(...k)=>{k.forEach(x=>q.delete(x));history.replaceState(history.state,'',location.pathname+(String(q)?'?'+q:'')+location.hash)};
if(inApp)ls.set(KEY+':app','1');
if(/^bz/.test(q.get('state')||'')){
  const [s,t]=(ls.get(KEY+':state')||'').split('|'),code=q.get('code'),mine=s===q.get('state')&&Date.now()-t<9e5;
  ls.set(KEY+':state',null);strip('state','code','error','error_description');
  /* an answer this device did not ask for is ignored */
  if(mine&&code)finishLogin(code);else if(mine)setTimeout(()=>toast('ورود با بازار لغو شد'),800);
}else if(q.get('purchaseToken')){ls.set(KEY+':token',q.get('purchaseToken'));strip('purchaseToken','response');
  if(!CL.signedIn())setTimeout(()=>toast('برای فعال شدن خرید وارد حساب خود شوید','ورود','golog'),800);
}else if(q.get('bzpay')==='none'){strip('bzpay');setTimeout(noShop,1200);
}else if(q.has('response')&&ls.get(KEY+':sku')){strip('response');ls.set(KEY+':sku',null);setTimeout(()=>toast('خرید انجام نشد'),800)}

window.WZBazaar={buy,sync,restore,login,loginHtml,inApp:()=>inApp};
/* ask the server after every sign-in; nobody signed in = no Wallzz+ on this device */
let was='';const tick=()=>{const now=CL.signedIn()&&S.user&&S.user.sbid||'';if(now&&now!==was)sync();else if(!CL.signedIn())clear();was=now};
setTimeout(tick,1200);setInterval(tick,4000);
document.addEventListener('visibilitychange',()=>{if(document.hidden||!CL.signedIn())return;
  if(ls.get(KEY+':token')||Date.now()-last>216e5||(S.sub&&S.sub.end&&S.sub.end<=Date.now()&&Date.now()-last>6e5))sync()});
})();
