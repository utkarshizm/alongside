import {cases} from "./cases.mjs"
import worker from "./worker.mjs"
import {quote} from "../lib/marketplace.ts"
import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
import {spawn} from "node:child_process"
import {setTimeout as wait} from "node:timers/promises"
const live=process.argv.includes("--live")
const url="http://127.0.0.1:8795"
const rows=[]
let child
try{
 if(live){
 const running=await fetch(url+"/ready").catch(()=>null);
 if(running)throw Error("Port 8795 is occupied. Stop the existing server first.");
 child=spawn("./node_modules/.bin/wrangler",["dev","--config","planner-eval/wrangler.jsonc","--ip","127.0.0.1","--port","8795","--inspector-port","0"],{stdio:"inherit"});
 child.on("error",()=>console.error("Run npm ci and launch from the project root."));
 let ready=false;
 for(let i=0;i<120;i++){
 if(child.exitCode!==null)break;
 await wait(500);
 const r=await fetch(url+"/ready",{signal:AbortSignal.timeout(1200)}).catch(()=>null);
 if(r&&await r.text()==="planner-eval-v1"){ready=true;break}
 }
 if(!ready)throw Error("Worker unavailable. Check Wrangler login and logs.")
 }
 for(const [i,[label,turns,expected]] of cases.entries()){
  const req=new Request(url+"/case/"+i,{method:"POST",headers:{"x-eval":"v1"},signal:AbortSignal.timeout(45000)})
  const start=performance.now()
  let actual,issues=[]
  try{
   const res=live?await fetch(req):await worker.fetch(req,{AI:{run:async(_,input)=>{
    assert.deepEqual(JSON.parse(input.messages[1].content),turns)
    return {response:{tier:expected.tier||"unknown",category:expected.category||"unknown",area:expected.area||"unknown",hours:String(expected.duration||"unknown")}}
   }}})
   actual=await res.json()
   if(!res.ok)issues.push(actual.error||"HTTP "+res.status)
   else for(const key of Object.keys(expected))if(expected[key]!==actual[key])issues.push(key)
  }catch(e){if(!live)throw e;issues.push(e.name)}
  const ms=Math.round(performance.now()-start)
  rows.push({label,expected,actual,issues,ms})
  console.log(label,issues.length?"FAIL "+issues.join(", "):"PASS",live?ms+"ms":"")
  if(issues.length)console.log({expected,actual})
  if(live && i===1 && rows.every(r=>!r.actual?.tier && r.issues.length))throw Error("Both initial calls failed. Stopping to avoid extra usage.")
 }
 assert.equal(quote("expert",2),799)
 assert.equal(quote("expert",4),1499)
 const passed=rows.filter(r=>!r.issues.length).length
 if(live){
  const report={created:new Date().toISOString(),source:"Synthetic prompts, live Workers AI, local harness",passed,total:cases.length,rows}
  const path="planner-eval/results-"+Date.now()+".json"
  writeFileSync(path,JSON.stringify(report,null,2)+"\n",{flag:"wx"})
  console.log("Live exact matches:",passed,"/",cases.length,path)
 }else console.log("Offline harness only, mocked outputs:",passed,"/",cases.length)
 if(passed!==cases.length)process.exitCode=1
}finally{if(child&&child.exitCode===null)child.kill("SIGTERM")}
