import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {areas,tiers,languages,genderPreferences,categories,statuses,quote} from "../lib/marketplace.ts"
import {locale,tr,setLocale,subscribe} from "../lib/locale.ts"
import {resolveTheme,visitSteps} from "../lib/progress.ts"
const before=quote("expert",2)
let changes=0
const stop=subscribe(()=>changes++)
setLocale("hi")
assert.equal(locale(),"hi")
for(const key of [...areas,...tiers.map(t=>t.name),...languages,...genderPreferences,...categories,...statuses,"Visit progress","My requests","Find help","Contact support","Choose a valid date and time."]){
 assert.match(tr(key),/[ऀ-ॿ]/,key)
}
assert.equal(tr("Noida"),"नोएडा")
assert.equal(tr("Declined"),"अस्वीकृत")
assert.equal(tr("2 hours"),"2 घंटे")
assert.equal(tr("unknown"),"unknown")
assert.equal(quote("expert",2),before)
stop()
setLocale("en")
assert.equal(changes,1)
assert.equal(tr("Noida"),"Noida")
for(const s of statuses){
 const path=visitSteps(s)
 assert.equal(path.filter(x=>x===s).length,1)
 if(["Cancelled","Declined"].includes(s))assert.deepEqual(path,["Requested",s])
 else assert.deepEqual(path,statuses.slice(0,6))
}
for(const dark of [true,false]){
 assert.equal(resolveTheme("system",dark),dark?"dark":"light")
 for(const fixed of ["light","dark"])assert.equal(resolveTheme(fixed,dark),fixed)
}
for(const file of ["marketplace-home","page","VisitPlanner"]){
 const source=readFileSync("app/"+file+".tsx","utf8")
 assert.doesNotMatch(source,/value=\{tr\(/)
 for(const [tag] of source.matchAll(/<option\b[^>]*>/g))assert.match(tag,/value=/)
}
console.log("UI checks passed for translations, form values, booking paths and themes.")
