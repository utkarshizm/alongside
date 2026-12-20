import {cases,summarize,metrics} from "./cases.mjs";
import {rank} from "../lib/matching.ts";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {spawn} from "node:child_process";
import {setTimeout as wait} from "node:timers/promises";
const live=process.argv.includes("--live");
const url="http://127.0.0.1:8794";
const rows=[];
let child;
try{
 assert.equal(cases.length,18);
 assert.equal(metrics(["x","y","z"],"y").ndcg3,1/Math.log2(3));
 if(live){
 const running=await fetch(url+"/ready").catch(()=>null);
 if(running)throw Error("Port 8794 is occupied. Stop the existing server first.");
 child=spawn("./node_modules/.bin/wrangler",["dev","--config","evaluation/wrangler.jsonc","--ip","127.0.0.1","--port","8794","--inspector-port","0"],{stdio:"inherit"});
 child.on("error",()=>console.error("Run npm ci and launch from the project root."));
 let ready=false;
 for(let i=0;i<120;i++){
 if(child.exitCode!==null)break;
 await wait(500);
 const r=await fetch(url+"/ready",{signal:AbortSignal.timeout(1200)}).catch(()=>null);
 if(r&&await r.text()==="alongside-eval-v1"){ready=true;break}
 }
 if(!ready)throw Error("Local Worker unavailable. Check npx wrangler whoami and the output above.");
 }
 for(const [i,c] of cases.entries()){
 const rules=c.candidates.map(p=>p.id);
 let hybrid;
 const start=performance.now();
 if(live){
 const response=await fetch(url+"/case/"+i,{method:"POST",headers:{"x-eval":"v1"},signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error("Live case "+i+" failed: HTTP "+response.status+". No fallback scores recorded.");
 hybrid=(await response.json()).hybrid;
 }else{
 // A deliberately fixed vector ordering exercises the pipeline without reading labels.
 hybrid=await rank({run:async(_,input)=>({data:input.text.map((_,j)=>[1,j%4])})},c.task,c.candidates);
 }
 const ms=Math.round(performance.now()-start);
 assert.deepEqual([...hybrid].sort(),[...rules].sort());
 rows.push({lang:c.lang,task:c.task,target:c.target,rules,hybrid,ms});
 if(live)console.log(i+1,c.lang,c.target,"→",hybrid[0],ms+"ms");
 }
 const summary=summarize(rows);
 if(!live){
 assert.equal(summary[0].top1,0.3333);assert.equal(summary[0].recall3,1);
 console.log("PASS: 18 synthetic cases, eligibility scores, ranking output and metrics. Offline only.");
 }else{
 const times=rows.map(r=>r.ms).sort((a,b)=>a-b);
 const latency={p50:times[Math.ceil(times.length*.5)-1],p95:times[Math.ceil(times.length*.95)-1]};
 const report={source:"Cloudflare Workers AI, synthetic cases",created:new Date().toISOString(),latency,summary,rows};
 writeFileSync("evaluation/results.json",JSON.stringify(report,null,2)+"\n");
 console.table(summary);console.log("Local request latency (ms)",latency);
 }
}finally{if(child&&child.exitCode===null)child.kill("SIGTERM")}
