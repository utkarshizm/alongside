// Run with Node 22+ from project root. Uses an isolated in-memory SQLite database and signed QA session identities.
import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import assert from "node:assert/strict";
import {build} from "esbuild";
const sqlite=new DatabaseSync(":memory:");
for(const f of readdirSync("drizzle").filter(n=>n.endsWith(".sql")).sort())sqlite.exec(readFileSync("drizzle/"+f,"utf8").replaceAll("--> statement-breakpoint"," "));
const DB={prepare(sql){let params=[];const statement=sqlite.prepare(sql);return {bind(...p){params=p;return this},async all(){return {results:statement.all(...params)}},async first(){return statement.get(...params)||null},async run(){return {meta:{changes:Number(statement.run(...params).changes)}}}}}};
globalThis.__alongsideTestEnv={DB,ALONGSIDE_ADMIN_EMAIL:"operator@example.test",SESSION_SECRET:"qa-only-test-secret-not-for-deployment-123456789"};
const result=await build({stdin:{contents:'export { GET, POST } from "./app/api/marketplace/route"; export { signToken } from "./lib/session";',resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,format:"esm",platform:"node",plugins:[{name:"test-adapters",setup(b){b.onResolve({filter:/^(cloudflare:workers|next\/server)$/},a=>({path:a.path,namespace:"test-adapter"}));b.onLoad({filter:/.*/,namespace:"test-adapter"},a=>({contents:a.path==="cloudflare:workers"?"export const env=globalThis.__alongsideTestEnv;":"export const NextResponse={json:(data,init)=>new Response(JSON.stringify(data),{...init,headers:{'Content-Type':'application/json',...init.headers}})};"}))}}]});
const {GET,POST,signToken}=await import("data:text/javascript;base64,"+Buffer.from(result.outputFiles[0].text).toString("base64"));
const identities=new Map();
function idFor(who){if(!identities.has(who))identities.set(who,"github:"+(identities.size+100));return identities.get(who)}
async function call(who,payload,expected){
 const headers={"Content-Type":"application/json"};if(who){const token=await signToken("session",{id:idFor(who),email:who+"@example.test",name:who},globalThis.__alongsideTestEnv.SESSION_SECRET,3600);headers.cookie="alongside_session="+token}
 const r=new Request("https://local.test/api/marketplace",{method:payload?"POST":"GET",headers,...(payload?{body:JSON.stringify(payload)}:{})});const res=await (payload?POST(r):GET(r)),data=await res.json();assert.equal(res.status,expected,JSON.stringify(data));console.log(payload?.action||"GET",res.status);return data
}
const planning={action:"planVisit",turns:["Compare laptops in Noida for two hours"]};
await call(null,planning,401);
await call("planner",{...planning,turns:[]},400);
await call("planner",planning,503);
globalThis.__alongsideTestEnv.AI={run:async()=>({response:{tier:"expert",category:"Electronics & appliances",area:"Noida",hours:"2",consent:true}})};
const proposal=await call("planner",planning,200);
assert.deepEqual(proposal,{tier:"expert",category:"Electronics & appliances",area:"Noida",duration:2});
sqlite.prepare("UPDATE alongside_ai_usage SET uses=12 WHERE owner=?").run("planner:"+idFor("planner"));
await call("planner",planning,429);
delete globalThis.__alongsideTestEnv.AI;
await call(null,null,200);
await call(null,{action:"request"},401);
// Public clients cannot forge the old hosted identity headers or submit cross-origin.
const forged=await POST(new Request("https://local.test/api/marketplace",{method:"POST",headers:{"Content-Type":"application/json","oai-authenticated-user-id":"github:123","oai-authenticated-user-email":"operator@example.test"},body:JSON.stringify({action:"providerReview"})}));
assert.equal(forged.status,401);
const cross=await POST(new Request("https://local.test/api/marketplace",{method:"POST",headers:{"Content-Type":"application/json","Origin":"https://untrusted.example"},body:JSON.stringify({action:"request"})}));
assert.equal(cross.status,403);
const application={name:"QA Companion",gender:"Male",areas:["Central Delhi"],categories:["Wedding shopping"],languages:["Hindi"],tiers:["expert"],experience:3,bio:"Local QA-only textile shopping specialist. No real contact details.",consent:true};
await call("provider",{action:"apply",application},200);
await call("provider",{action:"providerReview",id:idFor("provider"),status:"Approved",screened:true},403);
assert.equal((await call("operator",null,200)).user.admin,true);
await call("operator",{action:"providerReview",id:idFor("provider"),status:"Approved",screened:true},200);
const pub=await call(null,null,200);assert.equal(pub.partners[0].name,"QA Companion");assert.equal("email" in pub.partners[0],false);assert.equal(pub.partners[0].gender,"Male");
const date=new Date(Date.now()+86400000).toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});
const request={tier:"expert",category:"Wedding shopping",area:"Central Delhi",language:"Hindi",duration:4,date,time:"10:00",tasks:"Compare fabric prices in a market.",meeting:"Metro entrance",budget:2000,preferred:idFor("provider"),consent:true};
// Compatibility: old requests omit gender preference and old applications omit gender.
await call("legacy",{action:"apply",application:{...application,name:"Legacy Companion",gender:undefined}},200);
assert.equal((await call("legacy",null,200)).profile.gender,"Prefer not to say");
await call("female-provider",{action:"apply",application:{...application,name:"QA Female Companion",gender:"Female"}},200);
await call("operator",{action:"providerReview",id:idFor("female-provider"),status:"Approved",screened:true},200);
const comparePayload={action:"semanticMatch",request:{...request,gender_preference:"No preference"}};
await call(null,comparePayload,401);
globalThis.__alongsideTestEnv.AI={run:async(_,input)=>({data:input.text.map(()=>[1,0])})};
const compared=await call("qa-ranking",comparePayload,200);
assert.equal(compared.mode,"semantic");
assert.equal(compared.details.length,2);
assert.deepEqual(compared.ids,compared.details.map(r=>r.id));
for(const r of compared.details){
 assert.deepEqual(Object.keys(r).sort(),["id","rules","task"]);
 assert.equal(r.task,60);
 assert.equal(r.rules,0.4*96);
}
const singleMatch=await call("qa-ranking",{...comparePayload,request:{...request,gender_preference:"Female"}},200);
assert.equal(singleMatch.mode,"standard");
assert.equal(singleMatch.ids.length,1);
assert.equal(singleMatch.details,undefined);
delete globalThis.__alongsideTestEnv.AI;
await call("invalid-provider",{action:"apply",application:{...application,gender:"invalid"}},400);
await call("other",{action:"profileGender",gender:"Female"},403);
await call("provider",{action:"profileGender",gender:"invalid"},400);
await call("provider",{action:"profileGender",gender:"Male"},200);
await call("gender-customer",{action:"request",name:"QA Gender Customer",request:{...request,gender_preference:"invalid"}},400);
await call("gender-customer",{action:"request",name:"QA Gender Customer",request:{...request,gender_preference:"Female"}},409);
const {id:genderID}=await call("gender-customer",{action:"request",name:"QA Gender Customer",request:{...request,preferred:"",gender_preference:"Female"}},201);
assert.equal((await call("gender-customer",null,200)).bookings[0].gender_preference,"Female");
await call("operator",{action:"offer",id:genderID,partner:idFor("provider")},409);
await call("operator",{action:"offer",id:genderID,partner:idFor("female-provider")},200);
await call("gender-customer",{action:"transition",id:genderID,next:"Cancelled"},200);
await call("male-customer",{action:"request",name:"QA Male Customer",request:{...request,preferred:idFor("female-provider"),gender_preference:"Male"}},409);
// No preference may select a companion of either gender.
const {id:anyID}=await call("any-customer",{action:"request",name:"QA Any Customer",request:{...request,preferred:idFor("female-provider"),gender_preference:"No preference"}},201);
await call("operator",{action:"offer",id:anyID,partner:idFor("female-provider")},200);
await call("any-customer",{action:"transition",id:anyID,next:"Cancelled"},200);
const {id}=await call("customer",{action:"request",name:"QA Customer",request},201);
assert.equal((await call("customer",null,200)).bookings[0].gender_preference,"No preference");
await call("customer",{action:"request",name:"QA Customer",request},409);
await call("other",{action:"transition",id,next:"Cancelled"},404);
await call("operator",{action:"offer",id,partner:idFor("provider")},200);
const {id:second}=await call("other",{action:"request",name:"Another QA Customer",request},201);
await call("operator",{action:"offer",id:second,partner:idFor("provider")},409);
await call("provider",{action:"transition",id,next:"Awaiting confirmation"},200);
await call("customer",{action:"transition",id,next:"Confirmed"},200);
await call("customer",{action:"message",id,body:"QA test message only."},200);
assert.equal((await call("provider",{action:"messages",id},200)).messages[0].body,"QA test message only.");
await call("other",{action:"messages",id},404);
await call("provider",{action:"transition",id,next:"In progress"},409);
// Advance the booking's window in the isolated test DB to validate the scheduled lifecycle.
sqlite.prepare("UPDATE alongside_requests SET start=?,end=? WHERE id=?").run(new Date(Date.now()-60000).toISOString(),new Date(Date.now()+3600000).toISOString(),id);
await call("provider",{action:"transition",id,next:"In progress"},200);
await call("provider",{action:"transition",id,next:"Completed"},200);
await call("customer",{action:"review",id,rating:5,review:"QA review."},200);
await call("customer",{action:"review",id,rating:5,review:"Second review."},409);
await call("other",{action:"transition",id:second,next:"Cancelled"},200);
await call("customer",{action:"support",topic:"Privacy or data request",body:"Test a private support request."},201);
const admin=await call("operator",null,200);
const ticket=admin.admin.support[0].id;
await call("provider",{action:"supportReply",id:ticket,response:"Not allowed.",resolved:true},403);
await call("operator",{action:"supportReply",id:ticket,response:"QA response.",resolved:true},200);
assert.equal((await call("customer",null,200)).support[0].response,"QA response.");
assert.equal((await call("other",null,200)).support.length,0);
const reportRequest={action:"operationsReport",days:30};
await call(null,reportRequest,401);
await call("customer",reportRequest,403);
await call("operator",{...reportRequest,days:999},400);
const metrics=await call("operator",reportRequest,200);
assert.equal(metrics.daily.length,30);
assert.equal(metrics.groups.find(g=>g.kind==="status"&&g.label==="Completed").n,1);
assert.ok(metrics.groups.some(g=>g.kind==="companion"&&g.stars===5));
assert.doesNotMatch(JSON.stringify(metrics),/@example\.test|QA review|Metro entrance/);
assert.equal(metrics.usageAvailable,true);
sqlite.exec("DROP TABLE alongside_ai_usage"); // In-memory test database only
const partial=await call("operator",reportRequest,200);
assert.equal(partial.usageAvailable,false);
assert.equal(partial.groups.find(g=>g.kind==="status"&&g.label==="Completed").n,1);
console.log("All isolated marketplace API smoke checks passed.");
