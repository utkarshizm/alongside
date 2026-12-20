// Diagnostic replay of stored structured outputs. No inference or database calls.
import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
import {cases} from "./cases.mjs"
import {cleanTurns,draftPlan} from "../lib/planner.ts"
import {tiers,areas,categories,durations} from "../lib/marketplace.ts"
const report=JSON.parse(readFileSync(process.argv[2],"utf8"))
assert.equal(report.rows.length,cases.length)
let passes=0
for(const [i,[label,turns,expected]] of cases.entries()){
 const row=report.rows[i]
 assert.equal(row.label,label)
 assert.deepEqual(row.expected,expected)
 const a=row.actual
 assert.ok(a && !a.error)
 const response={area:a.area||"unknown",category:a.category||"unknown",tier:a.tier||"unknown",hours:String(a.duration||"unknown")}
 const plan=await draftPlan(async()=>({response}),cleanTurns(turns),{tiers,areas,categories,durations})
 const ok=Object.keys(expected).every(k=>expected[k]===plan[k])
 if(ok)passes++
 else console.log(label,plan)
}
console.log("Offline replay only:",passes,"/",cases.length)
if(passes!==cases.length)process.exitCode=1
