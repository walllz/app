// Explicit, admin-approved Mastodon actions. No background engagement.
import { createClient } from "npm:@supabase/supabase-js@2";
import { sameSecret, canonicalMatches } from "../_shared/editorial.mjs";
const env = (k: string) => Deno.env.get(k) || "";
const allowed = (env("WALLZZ_API_ALLOWED_ORIGINS") || "https://wallzz.ir").split(",").map(x => x.trim());
function response(req: Request, data: unknown, status = 200) {
  const origin = req.headers.get("origin") || "";
  const headers: Record<string,string> = {"Content-Type":"application/json","Vary":"Origin",
    "Access-Control-Allow-Headers":"authorization, apikey, content-type",
    "Access-Control-Allow-Methods":"POST, OPTIONS"};
  if (allowed.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(data), {status, headers});
}
function httpsOrigin(value: string) {
  const u = new URL(value);
  if (u.protocol !== "https:" || u.username || u.password || u.pathname !== "/" || u.search || u.hash) throw Error("configuration");
  return u.origin;
}
async function digest(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2,"0")).join("");
}
Deno.serve(async req => {
  const out = (x: unknown, s = 200) => response(req,x,s);
  const origin = req.headers.get("origin");
  if (origin && !allowed.includes(origin)) return out({error:"Origin not allowed"},403);
  if (req.method === "OPTIONS") return out({});
  if (req.method !== "POST") return out({error:"POST only"},405);
  const workerHeader=req.headers.get("x-editorial-worker") || "";
  const worker=await sameSecret(env("EDITORIAL_WORKER_SECRET"),workerHeader);
  if(workerHeader && !worker) return out({error:"Invalid worker"},401);
  const token = (req.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!worker && !token) return out({error:"Sign in required"},401);
  try {
    if(!worker){
      const user = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
        global:{headers:{Authorization:"Bearer " + token}}, auth:{persistSession:false}
      });
      const auth = await user.auth.getUser(token);
      if (auth.error || !auth.data.user) return out({error:"Invalid session"},401);
      const admin = await user.rpc("is_admin");
      if (admin.error || admin.data !== true) return out({error:"Admin required"},403);
    }
    if (!env("MASTODON_ORIGIN") || !env("MASTODON_ACCESS_TOKEN"))
      return out({error:"Mastodon is not configured"},503);
    const instance = httpsOrigin(env("MASTODON_ORIGIN"));
    const site = httpsOrigin(env("WALLZZ_SITE_ORIGIN") || "https://wallzz.ir");
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 4096) return out({error:"Request too large"},413);
    const raw = await req.text();
    if (raw.length > 4096) return out({error:"Request too large"},413);
    let input: Record<string,unknown>;
    try { input = JSON.parse(raw); } catch { return out({error:"Invalid JSON"},400); }
    if (!input || typeof input !== "object") return out({error:"Invalid request"},400);
    let jobSlug="";
    if(worker){
      const jobId=String(input.job_id||"");
      if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jobId))
        return out({error:"Invalid job"},400);
      const service=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
      const {data:job,error}=await service.from("editorial_social_queue")
        .select("post_id,post_slug,caption,state,locked_at").eq("id",jobId).maybeSingle();
      if(error || !job || job.state!=="running" || !job.locked_at ||
         Date.now()-Date.parse(job.locked_at)>15*60000) return out({error:"Inactive job",code:"inactive_job"},409);
      input={action:"publish",post_id:job.post_id,text:job.caption}; jobSlug=job.post_slug;
    }
    const action = String(input.action || "");
    if (!["publish","reply","favourite","mentions"].includes(action)) return out({error:"Invalid action"},400);
    if (action === "mentions") {
      const r = await fetch(instance + "/api/v1/notifications?types%5B%5D=mention&limit=20",{
        headers:{Authorization:"Bearer " + env("MASTODON_ACCESS_TOKEN")},redirect:"error",signal:AbortSignal.timeout(15000)});
      if (!r.ok) return out({error:"Mastodon returned HTTP " + r.status},502);
      const items = await r.json();
      return out({mentions:Array.isArray(items) ? items.filter(n=>n.status).map(n=>({
        id:String(n.status.id),account:String(n.account?.acct || ""),content:String(n.status.content || "").slice(0,10000),
        created_at:n.created_at
      })) : []});
    }
    const db = createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
    let endpoint = "", payload: Record<string,string> = {}, identity = "";
    if (action === "publish") {
      const id = String(input.post_id || "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return out({error:"Invalid post ID"},400);
      const {data:post,error} = await db.from("blog_posts").select("slug,title,status").eq("id",id).maybeSingle();
      if (error || !post || post.status !== "published") return out({error:"Published post required"},400);
      if(worker && post.slug!==jobSlug) return out({error:"Article URL changed",code:"slug_changed"},409);
      const url = site + "/blog/" + post.slug + "/";
      const check = await fetch(url,{redirect:"error",signal:AbortSignal.timeout(8000)}).catch(()=>null);
      if(!check?.ok || !check.headers.get("content-type")?.toLowerCase().includes("text/html") ||
         Number(check.headers.get("content-length")||0)>2000000 ||
         !canonicalMatches((await check.text()).slice(0,2000000),url,check.headers.get("x-robots-tag")||""))
        return out({error:"Wait for the site rebuild and canonical page before sharing",code:"page_not_ready"},409);
      const caption = String(input.text || post.title).trim();
      if (!caption || caption.length > 350) return out({error:"Caption must be 1–350 characters"},400);
      endpoint = "/api/v1/statuses"; payload = {status:caption + "\n" + url,visibility:"public"};
      identity = id;
    } else {
      const target = String(input.status_id || "");
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(target)) return out({error:"Invalid status ID"},400);
      if (action === "reply") {
        const message = String(input.text || "").trim();
        if (!message || message.length > 350) return out({error:"Reply must be 1–350 characters"},400);
        const original = await fetch(instance + "/api/v1/statuses/" + target,{
          headers:{Authorization:"Bearer " + env("MASTODON_ACCESS_TOKEN")},redirect:"error",signal:AbortSignal.timeout(15000)});
        if (!original.ok) return out({error:"Could not read the target status"},400);
        const status = await original.json();
        if (!["public","unlisted","private","direct"].includes(status.visibility)) return out({error:"Unknown visibility"},400);
        endpoint = "/api/v1/statuses"; payload = {status:message,in_reply_to_id:target,visibility:status.visibility}; identity = target + ":" + message;
      } else {
        endpoint = "/api/v1/statuses/" + target + "/favourite"; identity = target;
      }
    }
    const key = await digest(instance + ":" + action + ":" + identity);
    const details={post_id:action==="publish"?String(input.post_id):null,
      target_id:action==="publish"?null:String(input.status_id),instance_origin:instance};
    // Claim before calling the remote API. An uncertain outcome stays pending for manual review.
    let claim = await db.from("social_actions").insert({action_key:key,action,state:"pending",...details}).select("id").single();
    if (claim.error?.code === "23505") {
      const old = await db.from("social_actions").select("id,state,remote_id").eq("action_key",key).single();
      if (old.data?.state === "sent") return out({state:"sent",remote_id:old.data.remote_id,already_sent:true});
      if (old.data?.state !== "failed") return out({error:"Previous action needs review before retry",code:"needs_review"},409);
      claim = await db.from("social_actions").update({state:"pending",error_code:null,...details,updated_at:new Date().toISOString()})
        .eq("id",old.data.id).eq("state","failed").select("id").single();
    }
    if (claim.error || !claim.data) return out({error:"Could not reserve action"},409);
    const job = claim.data.id;
    let remote: Response;
    try {
      remote = await fetch(instance + endpoint,{method:"POST",redirect:"error",
        headers:{Authorization:"Bearer " + env("MASTODON_ACCESS_TOKEN"),"Content-Type":"application/json","Idempotency-Key":key},
        body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
    } catch { await db.from("social_actions").update({error_code:"remote_unknown",updated_at:new Date().toISOString()}).eq("id",job);
      return out({error:"Remote outcome unknown. Review pending action before retry",code:"remote_unknown"},502); }
    if (!remote.ok) {
      if (remote.status >= 400 && remote.status < 500 && remote.status !== 429)
        await db.from("social_actions").update({state:"failed",error_code:"remote_"+remote.status,updated_at:new Date().toISOString()}).eq("id",job);
      return out({error:"Mastodon returned HTTP " + remote.status + ". Check action history.",code:"remote_"+remote.status},502);
    }
    const result = await remote.json().catch(()=>({}));
    const remoteId = String(result.id || "");
    const saved = await db.from("social_actions").update({state:"sent",remote_id:remoteId,error_code:null,updated_at:new Date().toISOString()}).eq("id",job);
    if (saved.error) return out({error:"Published remotely; action history needs review"},502);
    return out({state:"sent",remote_id:remoteId});
  } catch { return out({error:"Configuration or service error"},500); }
});
