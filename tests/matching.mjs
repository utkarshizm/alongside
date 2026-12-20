import assert from "node:assert/strict";
import {rank} from "../lib/matching.ts";
const profiles=[{id:"a",score:100,bio:"Fabric 9999999999",categories:["shopping"]},{id:"b",score:90,bio:"Laptop",categories:["shopping"]}];
const ai={async run(model,{text}){assert.equal(text.length,3);assert.ok(!text.join("").includes("9999999999"));return {data:[[1,0],[0,1],[1,0]]}}};
assert.deepEqual(await rank(ai,"compare computers",profiles),["b","a"]);
assert.deepEqual(await rank(ai,"task",profiles.slice(0,1)),[]);
await assert.rejects(rank({async run(){return {data:[[1],[1],[0]]}}},"task",profiles));
console.log("Synthetic ranking, contact masking, short list and malformed vector checks passed");
