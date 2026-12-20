import assert from "node:assert/strict";
import {rank} from "../lib/matching.ts";
const profiles=[{id:"a",score:100,bio:"Fabric 9999999999",categories:["shopping"]},{id:"b",score:90,bio:"Laptop",categories:["shopping"]}];
const ai={async run(model,{text}){assert.equal(text.length,3);assert.ok(!text.join("").includes("9999999999"));return {data:[[1,0],[0,1],[1,0]]}}};
assert.deepEqual(await rank(ai,"compare computers",profiles),["b","a"]);
assert.deepEqual(await rank(ai,"task",profiles.slice(0,1)),[]);
await assert.rejects(rank({async run(){return {data:[[1],[1],[0]]}}},"task",profiles));
console.log("Synthetic ranking, contact masking, short list and malformed vector checks passed");

const {rankDetails}=await import("../lib/matching.ts");
const reasons=await rankDetails(ai,"compare computers",profiles);
assert.deepEqual(reasons,[{id:"b",rules:36,task:60},{id:"a",rules:40,task:0}]);
const many=Array.from({length:15},(_,i)=>({...profiles[0],id:String(i),score:100-i}));
const limited=await rankDetails({async run(_,input){
  assert.equal(input.text.length,13);
  return {data:input.text.map((_,i)=>i===0?[1,0]:[-1,0])}
}},"test",many);
assert.equal(limited.length,12);
assert.ok(limited.every(r=>r.task===0));
assert.equal(limited.at(-1).id,"11");
assert.deepEqual(await rankDetails(ai,"alone",profiles.slice(0,1)),[]);
console.log("Ranking explanations passed: score components, order, negative cosine and shortlist limit.");
