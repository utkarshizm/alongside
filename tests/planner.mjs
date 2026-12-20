import assert from "node:assert/strict"
import {cleanTurns,draftPlan} from "../lib/planner.ts"
import {categories,areas,durations,tiers} from "../lib/marketplace.ts"
const catalog={categories,areas,durations,tiers}
for(const bad of [[],[" "],null,[false],["a".repeat(501)],Array(7).fill("abc")])assert.throws(()=>cleanTurns(bad))
const turns=cleanTurns(["Compare laptops in Noida, contact me@example.com","दो घंटे +91 98765 43210"])
assert.deepEqual(turns,["Compare laptops in Noida, contact [private]","दो घंटे [private]"])
const plan={area:"Noida",category:categories[5],tier:"expert",hours:"2"}
const expected={area:"Noida",category:categories[5],tier:"expert",duration:2}
for(const response of [plan,JSON.stringify(plan),{...plan,price:0,consent:true}]){
  assert.deepEqual(await draftPlan(async(_,payload)=>{
    assert.equal(payload.messages[1].content,JSON.stringify(turns))
    return {response}
  },turns,catalog),expected)
}
const mock=response=>draftPlan(async()=>({response}),turns,catalog)
assert.deepEqual(await mock({...plan,hours:"unknown",area:"unknown"}),{...expected,duration:0,area:""})
for(const bad of [null,"broken",{}, {...plan,hours:"3"},{...plan,tier:"admin"},{...plan,area:"Outside"}])await assert.rejects(mock(bad))
console.log("Planner validation, masking and mocked model responses passed.")

const service=async (messages,category=categories[5],tier="help")=>
  draftPlan(async()=>({response:{...plan,category,tier}}),messages,catalog)
for(const query of ["Compare washing machines","मुझे कीमतों की तुलना करनी है","TV compare karna hai"])
  assert.equal((await service([query,"Noida","2 hours"])).tier,"expert")
assert.equal((await service(["Coordinate catering vendors"],categories[2])).tier,"pro")
assert.equal((await service(["Compare tablets","Actually just pick up my order"])).tier,"help")
assert.equal((await service(["Don't compare models, just carry it"])).tier,"")
assert.equal((await service(["Pick up groceries"],"Everyday errands")).category,"Household shopping")
assert.equal((await service(["Compare cars"],"unknown")).tier,"")
assert.equal((await service(["Carry my laptop"])).tier,"help")
assert.equal((await service(["Compare lamps","No, four hours"])).tier,"expert")
console.log("Service intent, corrections, ambiguity and category checks passed.")
