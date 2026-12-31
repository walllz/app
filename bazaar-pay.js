/* Cafe Bazaar for Wallzz: sign-in and purchases (BazaarPay). The app only opens Bazaar and hands the answer to the server:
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
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.error||r.status),{status:r.status,reason:String(j.reason||j.error||r.status).slice(0,40)});return j}

/* ----- sign-in ----- */
/* the only sign-in. The public client id comes from the server; it is asked for early, and again on tap if that failed */
let cid=ls.get(KEY+':cid')||'';
const askCid=()=>call('bazaar-login').then(j=>{cid=j.client_id||'';ls.set(KEY+':cid',cid||null)});
if(CL.on()&&!CL.signedIn())askCid().catch(()=>{});
const loginHtml=()=>'<button class="lb bz" data-act="bzlogin">'+ic('bazaar')+'<span>ورود با بازار</span></button>';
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
  toast('در حال ورود…');
  try{
    const j=await call('bazaar-login',{code});
    if(!j.access_token)throw Error('session');
    await BOOT.np.catch(()=>{}); /* the catalog must be there before the account is synced */
    SB.adopt(j);AUTHR={access_token:j.access_token};await SYNC.start();
  }catch(e){console.warn('bazaar sign-in',e);toast('ورود با بازار انجام نشد (کد: '+(e.reason||e.name||'app')+')','ورود','golog',1)}
  finally{BOOT.held&&BOOT.held()}
}

/* ----- purchases ----- */
/* BazaarPay is Bazaar's payment service for web apps (TWA): the server opens a checkout, the person pays on Bazaar's page and
   comes back to /?bp=1; the server then asks BazaarPay whether it was paid. Nothing that is in the address is trusted */
let buying=0;
async function buy(b){
  const off=()=>{if(b){b.classList.remove('ld');b.disabled=false}};
  if(buying)return;
  if(!inApp&&!ls.get(KEY+':app')){off();return toast('خرید فعلاً فقط در برنامه‌ی اندروید والز انجام می‌شود')}
  if(!CL.signedIn()){off();try{sessionStorage.setItem('walls:buy',String(Date.now()))}catch(e){} /* afterLogin() comes back to the plans */
    return toast('برای خرید، اول وارد حساب خود شوید','ورود','golog')}
  const sku=SKU[ui.plan];if(!sku)return off();
  buying=1;
  try{const j=await call('bazaar-verify',{buy:sku},1),u=new URL(j.url);
    u.searchParams.set('redirect_url',home()+'?bp=1');location.href=u.href;
  }catch(e){console.warn('buy',e);
    toast(!navigator.onLine?'اینترنت را چک کنید و دوباره تلاش کنید':e.status===503?'خرید والز+ هنوز فعال نشده است؛ به‌زودی فعال می‌شود':'صفحه‌ی پرداخت باز نشد؛ کمی بعد دوباره تلاش کنید',null,null,1)}
  finally{buying=0;off()}
}
/* back from the payment page */
async function paid(){
  toast('در حال بررسی پرداخت…');
  try{let e=await sync();
    if(!got.paid&&(got.open||e===undefined)){await new Promise(r=>setTimeout(r,3000));e=await sync()}
    if(!got.paid&&!(e&&e.active!==false))toast(e===undefined?'بررسی پرداخت انجام نشد؛ کمی بعد برنامه را دوباره باز کنید':'پرداخت انجام نشد',null,null,1);
  }finally{BOOT.held&&BOOT.held()}
}
function apply(e,fresh){
  const uid=CL.session()&&CL.session().user&&CL.session().user.id||S.user&&S.user.sbid||'';
  if(e&&e.active!==false){const changed=!prem()||!S.sub||S.sub.plan!==e.plan;
    S.premium=true;S.sub={plan:e.plan,start:e.start,end:e.end,auto:!!e.auto,src:'bz',uid};save();if(ui.d==null)render();
    if(fresh){if(changed)celebrate(e.plan);else toast('اشتراک شما تمدید شد')}}
  else if(e){S.premium=false;S.sub={plan:e.plan,start:e.start,end:e.end,auto:false,src:'bz',uid};save();if(ui.d==null)render()} /* ended: the card offers renewal */
  else clear()
}
function clear(){if(!S.sub&&!S.premium)return;S.premium=false;S.sub=null;save();if(ui.d==null)render()}
let busy=null,last=0;
function sync(){return busy||(busy=run().finally(()=>{busy=null}))}
/* resolves to the entitlement, or undefined when the server could not be asked */
let got={};
async function run(){
  got={};
  if(!CL.on()||!CL.signedIn())return;
  try{const j=await call('bazaar-verify',{},1);last=Date.now();got=j;apply(j.entitlement,!!j.paid);return j.entitlement||null}
  catch(e){console.warn('entitlement',e)}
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
  if(mine&&code)finishLogin(code);else{BOOT.held&&BOOT.held();if(mine)setTimeout(()=>toast('ورود با بازار لغو شد'),800)}
}else if(q.get('bp')){strip('bp');BOOT.np.catch(()=>{}).then(paid)}

window.WZBazaar={buy,sync,restore,login,loginHtml,inApp:()=>inApp};
/* ask the server after every sign-in; nobody signed in = no Wallzz+ on this device */
let was='';const tick=()=>{const now=CL.signedIn()&&S.user&&S.user.sbid||'';if(now&&now!==was)sync();else if(!CL.signedIn())clear();was=now};
setTimeout(tick,1200);setInterval(tick,4000);
document.addEventListener('visibilitychange',()=>{if(document.hidden||!CL.signedIn())return;
  if(got.open||Date.now()-last>216e5||(S.sub&&S.sub.end&&S.sub.end<=Date.now()&&Date.now()-last>6e5))sync()});
})();
