// Invoke with the server-only EDITORIAL_WORKER_SECRET from a scheduler.
import { createClient } from "npm:@supabase/supabase-js@2";
import { sameSecret, jobOutcome } from "../_shared/editorial.mjs";
const env=(k:string)=>Deno.env.get(k)||"";
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});
Deno.serve(async req=>{
  if(req.method!=="POST") return json({error:"POST only"},405);
  if(!await sameSecret(env("EDITORIAL_WORKER_SECRET"),req.headers.get("x-editorial-worker")||""))
    return json({error:"Unauthorized"},401);
  const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
  const {data:jobs,error}=await db.rpc("editorial_tick");
  if(error) return json({error:"Could not claim jobs"},500);
  let sent=0,waiting=0,review=0;
  for(const job of jobs||[]){
    let state="review", reason="Remote outcome unknown";
    try{
      const r=await fetch(env("SUPABASE_URL")+"/functions/v1/social-publish",{
        method:"POST",headers:{"Content-Type":"application/json","apikey":env("SUPABASE_ANON_KEY"),"x-editorial-worker":env("EDITORIAL_WORKER_SECRET")},
        body:JSON.stringify({job_id:job.id}),signal:AbortSignal.timeout(35000)});
      const result=await r.json().catch(()=>({}));
      const outcome=jobOutcome(r.ok,result,job.attempts);
      state=outcome.state;reason=outcome.reason;
      if(state==="sent")sent++;
      if(state==="pending")waiting++;
    }catch{ /* Unknown outcomes are never retried automatically. */ }
    if(state==="review")review++;
    const patch:Record<string,unknown>={state,last_error:reason||null};
    if(state==="pending")patch.next_run_at=new Date(Date.now()+5*60000).toISOString();
    const saved=await db.from("editorial_social_queue").update(patch).eq("id",job.id).eq("state","running");
    if(saved.error) return json({error:"Could not record job outcome"},500);
  }
  return json({claimed:(jobs||[]).length,sent,waiting,review});
});
