/* chunks/share.js - v1.9.159 (step 2 of the split). Share helpers: loaded by app.js (lzShare) the first time a wallpaper is opened.
   Reads app globals (PLAT, toast, $, ic, tl, fullUrl, copyText, ...) like chunks/me.js does. */
/* v1.9.228: a share is the link only (never the picture file), so the person who receives it opens Wallzz to see the wallpaper. */
const canNative=()=>{try{if(typeof navigator.share!=='function')return false;if(window.isSecureContext===false)return false;return true}catch(e){return false}};
async function shareAny(o){const http=/^https?:/i.test(o.url),body=(o.text||o.title)+(http?'\n'+(o.pre?o.pre+' ':'')+o.url:'');
if(canNative()){const d={title:o.title,text:body};
try{if(!navigator.canShare||navigator.canShare(d)){await navigator.share(d);return}}catch(e){if(e&&e.name==='AbortError')return}}
shareSheet(o,body)}
function shareSheet(o,text){const q=encodeURIComponent,u=q(o.url),t=q(text),old=$('#shs');old&&old.remove();
const L=[['t','تلگرام','#2aa3df','https://t.me/share/url?url='+u+'&text='+q(o.text||o.title)],['w','واتس‌اپ','#25b866','https://wa.me/?text='+t],['x','X','#111','https://x.com/intent/post?text='+q(o.text||o.title)+'&url='+u],['@','ایمیل','#6b7280','mailto:?subject='+q(o.title)+'&body='+t],[PLAT.mac||PLAT.ios?'💬':'✉',PLAT.mac||PLAT.ios?'پیام‌ها (iMessage)':'پیامک','#16a34a','sms:'+(PLAT.ios||PLAT.mac?'&':'?')+'body='+t]];
const el=document.createElement('div');el.id='shs';el.className='sheet';el.style.cssText='position:fixed;inset:0;z-index:200';
el.innerHTML='<div><i class="gb"></i><b>اشتراک‌گذاری'+(PLAT.win?' (ویندوز)':PLAT.mac?' (مک)':'')+'</b><button data-c="1">'+ic('share')+'کپی پیوند</button>'+L.map(x=>'<a class="shl" '+(/^https/.test(x[3])?'target="_blank" rel="noopener noreferrer" ':'')+'href="'+x[3]+'"><span class="dot" style="background:'+x[2]+'">'+x[0]+'</span>'+x[1]+'</a>').join('')+(canNative()||PLAT.ios||PLAT.android?'':'<p class="sub" style="padding:6px 16px 0">'+(PLAT.mac&&PLAT.chrome?'برای اشتراک‌گذاری مستقیم با AirDrop و برنامه‌های مک، والز را در Safari باز کنید؛ در Chrome از منوی ⋮ ← «Save and share» هم می‌توانید پیوند را بفرستید.':PLAT.mac?'برای AirDrop از دکمه‌ی اشتراک‌گذاری Safari استفاده کنید.':'مرورگر شما اشتراک‌گذاری سیستم را ندارد؛ پیوند را کپی کنید یا از یکی از برنامه‌های بالا بفرستید.')+'</p>')+'</div>';
el.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(b){const ok=await copyText(o.url);el.remove();toast(ok?'پیوند کپی شد':'کپی ممکن نشد',null,null,!ok);return}if(e.target===el||e.target.closest('a.shl'))el.remove()});document.body.append(el)}

export {shareAny,shareSheet,canNative};
