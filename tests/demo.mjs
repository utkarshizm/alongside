import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {people,compare,scenarios,seed,summary} from "../lib/demoData.ts"
import {cases} from "../evaluation/cases.mjs"
assert.equal(new Set(people.map(p=>p[0])).size,12)
assert.equal(scenarios.length,9)
let baseline=0
for(const [i,c] of cases.entries()){
 const result=compare(Math.floor(i/2),c.lang==="hi")
 assert.equal(result.task,c.task)
 assert.equal(result.standard[0],c.candidates[0].id)
 assert.equal(result.hybrid[0],c.target)
 baseline+=Number(result.standard[0]===c.target)
}
assert.equal(baseline,6)
const rows=seed()
assert.deepEqual(rows,seed())
for(const days of [7,30,90]){
 const r=summary(rows,days)
 assert.ok(r.total>0&&r.completed>0&&r.cancelled>0)
 assert.equal(r.total,r.daily.reduce((a,b)=>a+b,0))
 assert.equal(r.total,r.areas.reduce((s,g)=>s+g.n,0))
 const req={age:0,status:"Requested",person:0,hours:4,rating:0}
 assert.equal(summary([req,...rows],days).total,r.total+1)
 assert.equal(summary([{...req,status:"Cancelled"},...rows],days).cancelled,r.cancelled+1)
}
for(const file of ["app/GuestDemo.tsx","lib/demoData.ts"]){
 assert.doesNotMatch(readFileSync(file,"utf8"),/fetch\s*\(|\/api\/|\/auth\/|sessionStorage|localStorage|XMLHttpRequest|sendBeacon/)
}
console.log("Demo checks passed: 12 profiles, 18 recorded cases, local simulation and 3 date windows.")
