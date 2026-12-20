import {draftPlan,cleanTurns} from "../lib/planner.ts"
import {areas,tiers,durations,categories} from "../lib/marketplace.ts"
import {cases} from "./cases.mjs"
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==="/ready")return new Response("planner-eval-v1")
 const match=path.match(/^\/case\/(\d+)$/)
 if(req.method!=="POST"||req.headers.get("x-eval")!=="v1"||!match||!cases[+match[1]])return new Response(null,{status:404})
 try{
  const turns=cleanTurns(cases[+match[1]][1])
  const plan=await draftPlan((model,input)=>env.AI.run(model,input),turns,{areas,tiers,durations,categories})
  return Response.json(plan)
 }catch(e){return Response.json({error:e.message==="Invalid plan"?"Invalid model output":"Inference or parsing failed"},{status:502})}
}}
