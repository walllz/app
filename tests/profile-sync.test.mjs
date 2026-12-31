// The profile must survive slow, failing and early requests: drives the real SYNC code (cut out of app.js) against a small server.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const a=readFileSync(new URL('../app.js',import.meta.url),'utf8'),i=a.indexOf('const SYNC=(()=>{'),src=a.slice(i,a.indexOf('BOOT.np.then(()=>SYNC.start())',i));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function world(o={}){const sv={prof:{name:'کاربر والز',email:null,birth:null,news:true,avatar:null},...o};let ses={user:{id:'11111111-1111-4111-8111-111111111111',app_metadata:{bazaar:true},user_metadata:{}}};
 const CL={on:()=>true,signedIn:()=>!!ses,session:()=>ses||{},signOut(){ses=null},login(){ses={user:{id:'11111111-1111-4111-8111-111111111111',app_metadata:{bazaar:true},user_metadata:{}}}},
  rest:{rpc:async()=>{const u=ses;await wait(5);if(!u)throw Object.assign(Error('no session'),{status:401});if(sv.nosync>0){sv.nosync--;throw Object.assign(Error('down'),{status:500})}return {profile:{...sv.prof}}},
   upsert:async(t,[r])=>{const u=ses;await wait(sv.slow||5);if(!u)throw Object.assign(Error('no session'),{status:401});if(t==='profiles'){if(sv.nosave)throw Object.assign(Error('denied'),{status:403});sv.prof={name:r.name,email:r.email,birth:r.birth,news:r.news,avatar:r.avatar_url}}},post:async()=>[],del:async()=>null}};
 const S={user:null,favs:[],cols:[],cfav:[],cfavc:[],dl:[],prefs:[],pcustom:[],sh:[],recent:[],auto:{},nr:{read:[],del:[]},psug:[],theme:'system',lang:''},st={};
 const walls=sv.nouid?[{id:'w1'}]:[{id:'w1',uid:'22222222-2222-4222-8222-222222222222'}],ui={},toasts=[];
 const env={CL,S,walls,ui,COLX:[],PREVIEW:false,AUTHR:{access_token:1},DIAG:{},NM0:'کاربر والز',nmShow:x=>x,pfOf:u=>({name:u.name,birth:u.birth||'',email:u.email||'',av:u.avatar||'',o:{name:u.name,birth:u.birth||'',email:u.email||'',av:u.avatar||''}}),ir09:x=>x,BGS:{reg(){}},save(){},render(){},applyTheme(){},afterLogin(){},authMsg:x=>x,toast:m=>toasts.push(m),navigator:{onLine:true},
  window:{},document:{hidden:false,addEventListener(){}},addEventListener(){},localStorage:{getItem:k=>st[k]??null,setItem:(k,v)=>st[k]=v,removeItem:k=>delete st[k]},console:{warn(){}},setTimeout:(f,ms)=>{const t=setTimeout(f,ms/50);t.unref?.();return t},clearTimeout};
 const f=new Function(...Object.keys(env),src+';return {SYNC,re(){AUTHR={access_token:1}}}')(...Object.values(env));return {...f,S,sv,CL,ui,walls,toasts}}
const edit=(w)=>{const u=w.S.user;Object.assign(u,{name:'Sara',birth:'1995-05-20',email:'a@b.co',news:true});if(w.SYNC.touch)w.SYNC.touch({name:1,birth:1,email:1,news:1});return w.SYNC.pull().catch(()=>w.SYNC.run())};
const again=async w=>{w.CL.login();w.re();await w.SYNC.start();await wait(100)};
const out=async w=>{if(w.SYNC.flush)await w.SYNC.flush().catch(()=>{});w.SYNC.logout();w.S.user=null};
const T={
 'normal':async()=>{const w=world();await w.SYNC.start();await edit(w);await wait(60);await out(w);await again(w);return w},
 'slow save, sign out at once':async()=>{const w=world({slow:40});await w.SYNC.start();edit(w);await wait(1);await out(w);await wait(60);await again(w);return w},
 'first read fails, then save':async()=>{const w=world({nosync:1});await w.SYNC.start();await edit(w);await wait(400);await out(w);await again(w);return w},
 'temporary wallpaper list':async()=>{const w=world({nouid:1});await w.SYNC.start();await edit(w);await wait(60);await out(w);await again(w);return w},
 'read fails after signing in again':async()=>{const w=world();await w.SYNC.start();await edit(w);await wait(60);await out(w);w.sv.nosync=2;w.CL.login();w.re();await w.SYNC.start();await wait(900);return w},
};
for(const [n,f] of Object.entries(T))test('profile sync: '+n,async()=>{const w=await f(),u=w.S.user;
 assert.deepEqual([u.name,u.birth,u.email,w.sv.prof.name,w.sv.prof.birth],['Sara','1995-05-20','a@b.co','Sara','1995-05-20']);assert.equal(u.dt,undefined)});
test('profile sync: a save the server refuses stays marked, and other edits from the account still arrive',async()=>{const w=world({nosave:1});await w.SYNC.start();w.S.user.name='Sara';w.SYNC.touch({name:1});w.sv.prof.birth='1990-01-01';
 await assert.rejects(w.SYNC.pull());assert.ok(w.SYNC.dirty());assert.deepEqual([w.S.user.name,w.S.user.birth],['Sara','1990-01-01']);w.SYNC.logout()});
