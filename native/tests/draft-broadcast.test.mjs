import test from "node:test";
import assert from "node:assert/strict";
import {quarterSplit,replayFrames,coachFrames,tactics} from "../app/draft/broadcast.ts";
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

test("coaching only changes second half and is deterministic",()=>{
 const ratings={offense:90,defense:95,spacing:95,creation:95};
 for(let seed=0;seed<100;seed++){
  const base=replayFrames(108,102,seed);
  for(const tactic of tactics){
   const frames=coachFrames(108,102,seed,ratings,tactic);
   assert.deepEqual(frames.slice(0,3),base.slice(0,3));
   assert.deepEqual(frames,coachFrames(108,102,seed,ratings,tactic));
   assert.notEqual(frames[4].points,frames[4].opponentPoints);
   assert.ok(frames[4].quarters.every(n=>n>=0));
   assert.ok(frames[4].opponentQuarters.every(n=>n>=0));
  }
  assert.deepEqual(coachFrames(108,102,seed,ratings,"balanced"),base);
 }
});
test("tactics can change a close game's winner",()=>{
 const ratings={offense:90,defense:99,spacing:99,creation:99};
 assert.ok(Array.from({length:100},(_,seed)=>coachFrames(100,101,seed,ratings,"defense")[4]).some(f=>f.points>f.opponentPoints));
});
