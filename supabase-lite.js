/* Wallzz - tiny Supabase REST client (no dependencies). Reads window.WALLS_CLOUD from cloud-config.js.
   Used by index.html (catalog, Google sign-in, user data) and admin.html (admin sign-in, publish, storage). */
(function(){
var cfg=window.WALLS_CLOUD||{},base=String(cfg.url||'').replace(/\/+$/,''),KEY='walls:sb',ses=null;
if(base&&!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)([:\/]|$))/i.test(base)){try{console.warn('[Wallzz] cloud url must start with https:// - cloud is switched off')}catch(e){}base=''}
function on(){return !!(base&&cfg.anonKey)}
try{ses=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
function store(s){ses=s;try{s?localStorage.setItem(KEY,JSON.stringify(s)):localStorage.removeItem(KEY)}catch(e){}}
function now(){return Math.floor(Date.now()/1000)}
function hdr(tok,x){var h={apikey:cfg.anonKey};/* sb_publishable_ keys are not JWTs: send them only in apikey, never as Bearer */if(tok||/^eyJ/.test(cfg.anonKey))h.Authorization='Bearer '+(tok||cfg.anonKey);for(var k in x)h[k]=x[k];return h}
function pack(j,old){return {access_token:j.access_token,refresh_token:j.refresh_token||(old&&old.refresh_token)||'',expires_at:j.expires_at||now()+(+j.expires_in||3600),user:j.user||(old&&old.user)||null}}
var rp=null;
function refresh(){
  if(!ses||!ses.refresh_token)return Promise.resolve(null);
  if(rp)return rp;
  rp=fetch(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:hdr(null,{'Content-Type':'application/json'}),body:JSON.stringify({refresh_token:ses.refresh_token})})
   .then(function(r){
     if(!r.ok){if(r.status>=400&&r.status<500)store(null);return null}   /* refresh token rejected -> signed out; 5xx keeps the session */
     return r.json().then(function(j){store(pack(j,ses));return ses})})
   .catch(function(){return null})                                       /* offline: keep the session */
   .then(function(v){rp=null;return v});
  return rp}
function token(){
  if(!ses)return Promise.resolve(null);
  if(ses.expires_at-60>now())return Promise.resolve(ses.access_token);
  return refresh().then(function(s){return s?s.access_token:(ses&&ses.expires_at>now()?ses.access_token:null)})}
function api(path,o){
  o=o||{};
  function go(tok){return fetch(base+path,{method:o.method||'GET',headers:hdr(tok,o.headers),body:o.body})}
  return token().then(function(t){
    return go(t).then(function(r){
      if(r.status===401&&ses)return refresh().then(function(s){return s?go(s.access_token):r});
      return r})})}
function fail(r,t){var m='';try{var j=JSON.parse(t);m=j.message||j.msg||j.error_description||j.error||''}catch(e){}var e=new Error(m||('HTTP '+r.status));e.status=r.status;try{e.code=JSON.parse(t).error_code||''}catch(x){}return e}
function json(path,o){return api(path,o).then(function(r){return r.text().then(function(t){if(!r.ok){if(r.status>=500&&window.WZERR)window.WZERR.report('api','HTTP '+r.status+' '+String(path).split('?')[0].slice(0,100),{fpExtra:String(path).split('?')[0].slice(0,60)});throw fail(r,t)}return t?JSON.parse(t):null})})}
var JH={'Content-Type':'application/json'};
function mix(a,b){var o={};for(var k in a)o[k]=a[k];for(var j in b)o[j]=b[j];return o}
var rest={
  get:function(t,qs){return json('/rest/v1/'+t+(qs?'?'+qs:''),{headers:{Accept:'application/json'}})},
  post:function(t,rows,o){o=o||{};return json('/rest/v1/'+t+(o.qs?'?'+o.qs:''),{method:'POST',headers:mix(JH,{Prefer:o.prefer||'return=minimal'}),body:JSON.stringify(rows)})},
  upsert:function(t,rows,conflict,ret){return rest.post(t,rows,{qs:'on_conflict='+conflict,prefer:'resolution=merge-duplicates,'+(ret?'return=representation':'return=minimal')})},
  del:function(t,qs){return json('/rest/v1/'+t+'?'+qs,{method:'DELETE',headers:{Prefer:'return=minimal'}})},
  patch:function(t,qs,body){return json('/rest/v1/'+t+'?'+qs,{method:'PATCH',headers:mix(JH,{Prefer:'return=minimal'}),body:JSON.stringify(body)})},
  rpc:function(fn,args){return json('/rest/v1/rpc/'+fn,{method:'POST',headers:JH,body:JSON.stringify(args||{})})}
};
/* ----- auth ----- */
function googleLogin(redirect){
  var to=redirect||(location.origin+location.pathname),
      url=base+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(to);
  /* Google refuses to open inside a frame: leave the frame (top window), or a new tab when the frame is sandboxed */
  try{if(window.top!==window.self){window.top.location.href=url;return}}catch(e){if(window.open(url,'_blank'))return}
  location.assign(url)}
/* call once at start: picks the tokens Supabase puts in the URL after Google sign-in, stores them and cleans the address */
function consume(){
  var h=location.hash||'',q=location.search||'',ER=/(^|[#?&])error(_description|_code)?=/;
  if(!/access_token=/.test(h)&&!ER.test(h)&&!ER.test(q))return null;
  var p=new URLSearchParams(h.replace(/^#\/?/,'')),qp=new URLSearchParams(q);
  if(/^bz/.test(qp.get('state')||''))return null; /* the answer of Bazaar sign-in: bazaar-pay.js reads it */
  /* clean the address: drop the hash and only the error parameters (keep ?preview=1, ?diag=1 ...) */
  try{['error','error_code','error_description'].forEach(function(k){qp.delete(k)});
    var qs=qp.toString();history.replaceState(null,'',location.pathname+(qs?'?'+qs:''))}catch(e){}
  /* Supabase reports a failed sign-in in the hash or in the query string, depending on its version */
  var er=p.get('error_description')||qp0('error_description')||p.get('error')||qp0('error');
  function qp0(k){return new URLSearchParams(q).get(k)}
  if(er)return {error:er,code:p.get('error_code')||qp0('error_code')||''};
  var at=p.get('access_token');if(!at)return null;
  var s={access_token:at,refresh_token:p.get('refresh_token')||'',expires_at:+p.get('expires_at')||now()+(+p.get('expires_in')||3600),user:null};
  store(s);return s}
function user(){return json('/auth/v1/user').then(function(u){if(ses){ses.user=u;store(ses)}return u})}
function post(path,body){return fetch(base+path,{method:'POST',headers:hdr(null,JH),body:JSON.stringify(body)}).then(function(r){return r.text().then(function(t){if(!r.ok)throw fail(r,t);return t?JSON.parse(t):{}})})}
function sendCode(phone){return post('/auth/v1/otp',{phone:phone,create_user:true})}
function verifyCode(phone,code){return post('/auth/v1/verify',{type:'sms',phone:phone,token:code}).then(function(j){store(pack(j,null));return ses})}
function passwordLogin(email,pw){
  return fetch(base+'/auth/v1/token?grant_type=password',{method:'POST',headers:hdr(null,JH),body:JSON.stringify({email:email,password:pw})})
   .then(function(r){return r.text().then(function(t){if(!r.ok)throw fail(r,t);var j=JSON.parse(t);store(pack(j,null));return ses})})}
function signOut(){
  var t=ses&&ses.access_token;store(null);
  if(t&&on())fetch(base+'/auth/v1/logout',{method:'POST',headers:hdr(t)}).catch(function(){});
  return Promise.resolve()}
/* ----- storage ----- */
function enc(p){return p.split('/').map(encodeURIComponent).join('/')}
function pub(bucket,path){return base+'/storage/v1/object/public/'+bucket+'/'+enc(path)}
function pathOf(bucket,url){var p=base+'/storage/v1/object/public/'+bucket+'/';return url&&url.indexOf(p)===0?decodeURIComponent(url.slice(p.length).split('?')[0]):null}
function upload(bucket,path,blob,age){
  return api('/storage/v1/object/'+bucket+'/'+enc(path),{method:'POST',headers:{'Content-Type':blob.type||'application/octet-stream','x-upsert':'true','cache-control':'max-age='+(age||31536000)},body:blob})
   .then(function(r){return r.text().then(function(t){if(!r.ok)throw fail(r,t);return pub(bucket,path)})})}
function list(bucket,prefix){return json('/storage/v1/object/list/'+bucket,{method:'POST',headers:JH,body:JSON.stringify({prefix:prefix,limit:1000,offset:0})})}
function remove(bucket,paths){if(!paths.length)return Promise.resolve();return json('/storage/v1/object/'+bucket,{method:'DELETE',headers:JH,body:JSON.stringify({prefixes:paths})})}
window.SB={on:on,session:function(){return ses},signedIn:function(){return !!ses},googleLogin:googleLogin,sendCode:sendCode,verifyCode:verifyCode,consume:consume,adopt:function(j){store(pack(j,null));return ses},user:user,
  passwordLogin:passwordLogin,signOut:signOut,rest:rest,api:api,json:json,token:token,upload:upload,pub:pub,pathOf:pathOf,list:list,remove:remove,url:function(){return base}};
})();
