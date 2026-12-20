import {rank} from "../lib/matching.ts";
import {cases} from "./cases.mjs";
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(path==="/ready")return new Response("alongside-eval-v1");
 if(req.method!=="POST"||req.headers.get("x-eval")!=="v1"||!/^\/case\/\d+$/.test(path))return new Response(null,{status:404});
 const c=cases[Number(path.split("/").pop())];
 if(!c)return new Response(null,{status:404});
 try{
 const hybrid=await rank(env.AI,c.task,c.candidates);
 return Response.json({hybrid});
 }catch(e){console.error("Evaluation failed",e.name,e.message);return Response.json({error:"Inference failed. Check Wrangler output."},{status:502})}
}};
