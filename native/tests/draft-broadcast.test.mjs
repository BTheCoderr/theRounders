import test from "node:test";
import assert from "node:assert/strict";
import {quarterSplit,replayFrames} from "../app/draft/broadcast.ts";
test("quarter allocation is deterministic, nonnegative and reconciles",()=>{
 for(let seed=0;seed<100;seed++)for(const total of [0,1,70,99,108,150]){
  const a=quarterSplit(total,seed);
  assert.equal(a.length,4);
  assert.ok(a.every(n=>Number.isInteger(n)&&n>=0));
  assert.equal(a.reduce((x,y)=>x+y,0),total);
  assert.deepEqual(a,quarterSplit(total,seed));
 }
});
test("broadcast starts at zero and ends at original final",()=>{
 const frames=replayFrames(108,102,42);
 assert.equal(frames.length,5);
 assert.equal(frames[0].points,0);
 assert.equal(frames[0].opponentPoints,0);
 assert.equal(frames[2].quarters.length,2);
 assert.equal(frames[4].points,108);
 assert.equal(frames[4].opponentPoints,102);
 for(let i=1;i<5;i++){
  assert.ok(frames[i].points>=frames[i-1].points);
  assert.ok(frames[i].opponentPoints>=frames[i-1].opponentPoints);
 }
});
test("rejects invalid totals",()=>{for(const n of [-1,NaN,1.5,Infinity])assert.throws(()=>quarterSplit(n,1),RangeError)});
