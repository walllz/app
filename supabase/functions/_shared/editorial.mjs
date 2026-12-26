// Shared validation for the public page and worker authentication.
export async function sameSecret(expected, supplied) {
  if (!expected || !supplied) return false;
  const enc = new TextEncoder();
  const [a,b] = await Promise.all([expected,supplied].map(s=>crypto.subtle.digest('SHA-256',enc.encode(s))));
  const x=new Uint8Array(a), y=new Uint8Array(b);
  let d=0; for(let i=0;i<x.length;i++) d|=x[i]^y[i];
  return d===0;
}
function attrs(tag) {
  const out={};
  for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))
    out[m[1].toLowerCase()]=(m[2]??m[3]??m[4]).replace(/&amp;/gi,'&');
  return out;
}
export function canonicalMatches(html, expected, robotsHeader='') {
  if (/\bnoindex\b/i.test(robotsHeader)) return false;
  const head=String(html).split(/<\/head\s*>/i)[0];
  const links=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0]))
    .filter(a=>(a.rel||'').toLowerCase().split(/\s+/).includes('canonical'));
  if(links.length!==1 || links[0].href!==expected) return false;
  const meta=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0]));
  return !meta.some(a=>['robots','googlebot'].includes((a.name||'').toLowerCase()) && /\bnoindex\b/i.test(a.content||''));
}

// Only an explicitly unready public page is safe to retry automatically.
export function jobOutcome(ok,result,attempts) {
  if(ok && result?.state==='sent')return {state:'sent',reason:''};
  if(result?.code==='page_not_ready' && attempts<24)return {state:'pending',reason:'Waiting for site rebuild'};
  return {state:'review',reason:String(result?.code||'Social action needs review').slice(0,200)};
}
