import test from "node:test";
import assert from "node:assert/strict";
import {positions,players,offer,simulate,grade} from "../app/draft/engine.ts";
test("45 unique players and complete position coverage",()=>{
 assert.equal(players.length,45);assert.equal(new Set(players.map(p=>p.id)).size,45);
 for(let seed=0;seed<100;seed++)for(let i=0;i<5;i++){
  const normal=offer(seed,i),rerolled=offer(seed,i,true);
  assert.equal(normal.length,3);assert.equal(rerolled.length,3);
  assert.ok(normal.every(p=>p.position===positions[i]));
  assert.notEqual(normal[0].era,rerolled[0].era);
  assert.deepEqual(offer(seed,i),normal);
 }
});
test("season is deterministic, balanced and exactly 82 games",()=>{
 for(let seed=0;seed<200;seed++){
  const roster=positions.map((_,i)=>offer(seed,i)[0]);
  const r=simulate(roster,seed);
  assert.equal(r.results.length,82);assert.equal(r.wins+r.losses,82);
  assert.equal(r.results.filter(Boolean).length,r.wins);
  assert.deepEqual(r,simulate(roster,seed));
  for(const k of ["offense","defense","spacing","creation","chemistry","overall"])assert.ok(r[k]>=0&&r[k]<=100);
 }
});
test("reject incomplete and duplicate-position teams",()=>{
 assert.throws(()=>grade([]));assert.throws(()=>grade(Array(5).fill(players[0])));
 assert.deepEqual(offer(1,5),[]);
});
