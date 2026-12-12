/* chunks/share.js - v1.9.159 (step 2 of the split). Share helpers: loaded by app.js (lzShare) the first time a wallpaper is opened.
   Reads app globals (PLAT, toast, $, ic, tl, fullUrl, copyText, ...) like chunks/me.js does. */
const SHF={};
async function prepShare(w){if(SHF[w.id]!==undefined)return;SHF[w.id]=null;try{const im=new Image();im.crossOrigin='anonymous';im.src=fullUrl(w);await im.decode();const c=document.createElement('canvas');c.width=720;c.height=1280;c.getContext('2d').drawImage(im,0,0,720,1280);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(b)SHF[w.id]=new File([b],'wallzz-'+w.id+'.jpg',{type:'image/jpeg'})}catch(e){}}
const canNative=()=>{try{if(typeof navigator.share!=='function')return false;if(window.isSecureContext===false)return false;return true}catch(e){return false}};
async function shareAny(o){const text=(o.text||o.title)+'\n'+o.url,http=/^https?:/i.test(o.url),mobile=PLAT.ios||PLAT.android;
if(canNative()){const d={title:o.title,text:http?(o.text||o.title):text};if(http)d.url=o.url;
try{if(mobile&&o.file&&navigator.canShare&&navigator.canShare({files:[o.file]})){await navigator.share({files:[o.file],title:o.title,text});return}
if(!navigator.canShare||navigator.canShare(d)){await navigator.share(d);return}}catch(e){if(e&&e.name==='AbortError')return}}
shareSheet(o,text)}
function shareSheet(o,text){const q=encodeURIComponent,u=q(o.url),t=q(text),old=$('#shs');old&&old.remove();
const L=[['t','تلگرام','#2aa3df','https://t.me/share/url?url='+u+'&text='+q(o.text||o.title)],['w','واتس‌اپ','#25b866','https://wa.me/?text='+t],['x','X','#111','https://x.com/intent/post?text='+q(o.text||o.title)+'&url='+u],['@','ایمیل','#6b7280','mailto:?subject='+q(o.title)+'&body='+t],[PLAT.mac||PLAT.ios?'💬':'✉',PLAT.mac||PLAT.ios?'پیام‌ها (iMessage)':'پیامک','#16a34a','sms:'+(PLAT.ios||PLAT.mac?'&':'?')+'body='+t]];
const el=document.createElement('div');el.id='shs';el.className='sheet';el.style.cssText='position:fixed;inset:0;z-index:200';
el.innerHTML='<div><i class="gb"></i><b>اشتراک‌گذاری'+(PLAT.win?' (ویندوز)':PLAT.mac?' (مک)':'')+'</b><button data-c="1">'+ic('share')+'کپی پیوند</button>'+L.map(x=>'<a class="shl" '+(/^https/.test(x[3])?'target="_blank" rel="noopener noreferrer" ':'')+'href="'+x[3]+'"><span class="dot" style="background:'+x[2]+'">'+x[0]+'</span>'+x[1]+'</a>').join('')+(canNative()||PLAT.ios||PLAT.android?'':'<p class="sub" style="padding:6px 16px 0">'+(PLAT.mac&&PLAT.chrome?'برای اشتراک‌گذاری مستقیم با AirDrop و برنامه‌های مک، والز را در Safari باز کنید؛ در Chrome از منوی ⋮ ← «Save and share» هم می‌توانید پیوند را بفرستید.':PLAT.mac?'برای AirDrop از دکمه‌ی اشتراک‌گذاری Safari استفاده کنید.':'مرورگر شما اشتراک‌گذاری سیستم را ندارد؛ پیوند را کپی کنید یا از یکی از برنامه‌های بالا بفرستید.')+'</p>')+'</div>';
el.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(b){const ok=await copyText(o.url);el.remove();toast(ok?'پیوند کپی شد':'کپی ممکن نشد',null,null,!ok);return}if(e.target===el||e.target.closest('a.shl'))el.remove()});document.body.append(el)}

export {prepShare,shareAny,shareSheet,canNative,SHF};
