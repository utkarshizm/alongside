import assert from "node:assert/strict"
import {blank,mergeBasic,replyFor,syncDescription} from "../lib/visitChat.ts"
import {quote,areas,suggest} from "../lib/marketplace.ts"
const next=(before,text)=>{
 const guessed=suggest(text)
 return mergeBasic(before,{...guessed,area:guessed.area||""},text,areas)
}
const original="Compare gaming laptops in Noida for two hours."
const a=next(blank,original)
assert.equal(quote(a.tier,a.duration),799)
const b=next(a,"Actually make it four hours in South Delhi.")
assert.equal(b.tier,"expert")
assert.equal(b.area,"South Delhi")
assert.equal(quote(b.tier,b.duration),1499)
assert.equal(syncDescription(original,a,b),"Compare gaming laptops in South Delhi for 4 hours.")
assert.equal(syncDescription("Compare two tablets in Noida for 2 hrs",a,b),"Compare two tablets in South Delhi for 4 hours")
assert.equal(syncDescription("Meet me at 2 pm",a,b),"Meet me at 2 pm")
assert.equal(next(a,"three hours").duration,0)
assert.equal(next(blank,"Compare phones").duration,0)
assert.equal(next(a,"Noida").tier,"expert")
assert.equal(next(a,"one hour").duration,1)
assert.match(replyFor({...a,area:""},true),/इलाके/)
assert.match(replyFor({...a,duration:0},false),/hours/)
assert.match(replyFor(blank,false),/buying/)
assert.equal(syncDescription("नोएडा में दो घंटे",a,b),"दक्षिण दिल्ली में चार घंटे")
console.log("Visit chat tests passed: corrections, fees, basic mode and prompts.")
