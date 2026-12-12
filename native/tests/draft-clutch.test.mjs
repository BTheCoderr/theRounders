import test from "node:test";
import assert from "node:assert/strict";
import {createClutch,playPossession,clutchOutcome,coverageFor,shotChance,calls} from "../app/draft/clutch.ts";
import {positions,offer,simulate} from "../app/draft/engine.ts";
test("coaching choices respond to coverage, skill and chemistry",()=>{
 const r={offense:90,spacing:90,creation:90,defense:90,chemistry:90};
 assert.ok(shotChance(r,"paint","closeOut")>shotChance(r,"paint","protectPaint"));
 assert.ok(shotChance(r,"perimeter","protectPaint")>shotChance(r,"perimeter","closeOut"));
 assert.ok(shotChance(r,"pickRoll","closeOut")>shotChance(r,"pickRoll","switch"));
 assert.ok(shotChance({...r,spacing:99},"perimeter","protectPaint")>shotChance(r,"perimeter","protectPaint"));
});
test("three paired possessions are deterministic and cannot change canonical season scores",()=>{
 let different=0;
 for(let seed=0;seed<300;seed++){
  const roster=positions.map((_,i)=>offer(seed,i)[0]),r=simulate(roster,seed);
  let a=createClutch(seed),b=createClutch(seed);
  for(let i=0;i<3;i++){
   const next=playPossession(a,r,"paint");assert.deepEqual(next,playPossession(a,r,"paint"));
   assert.equal(next.history.at(-1).coverage,coverageFor(seed,i));a=next;b=playPossession(b,r,"perimeter");
  }
  assert.notEqual(clutchOutcome(a),"live");assert.equal(playPossession(a,r,"paint"),a);
  assert.equal(a.score,94+a.history.reduce((sum,h)=>sum+h.points,0));assert.equal(a.opponentScore,96+a.history.reduce((sum,h)=>sum+h.opponentPoints,0));
  assert.deepEqual(r,simulate(roster,seed));if(a.score!==b.score)different++;
  for(const c of calls)assert.ok(shotChance(r,c,coverageFor(seed,0))>=.12);
 }
 assert.ok(different>50);
});
