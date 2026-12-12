import test from "node:test";
import assert from "node:assert/strict";
import {positions,players,offer,simulate,grade,draftRound,franchiseNames,franchiseMatches,playoffs} from "../app/draft/engine.ts";
test("90 unique players and complete position coverage",()=>{
 assert.equal(players.length,90);assert.equal(new Set(players.map(p=>p.id)).size,90);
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

test("franchise draws are seeded, valid, distinct, and have a featured player",()=>{
 for(let seed=0;seed<200;seed++)for(let i=0;i<5;i++)for(const rerolled of [false,true]){
  const d=draftRound(seed,i,rerolled);
  assert.ok(franchiseNames[d.franchise]);
  assert.ok(d.choices.some(p=>p.team===d.franchise));
  assert.equal(new Set(d.choices.map(p=>p.id)).size,3);
  assert.ok(d.choices.every(p=>p.era===d.era&&p.position===positions[i]));
  assert.deepEqual(d,draftRound(seed,i,rerolled));
 }
});
test("featured picks reward chemistry and respect rerolls and cap",()=>{
 for(let seed=0;seed<100;seed++){
  const reroll=seed%5;
  const roster=positions.map((_,i)=>{const d=draftRound(seed,i,i===reroll);return d.choices.find(p=>p.team===d.franchise)});
  assert.equal(franchiseMatches(roster,seed,reroll),5);
  const r=simulate(roster,seed,reroll);
  assert.equal(r.matches,5);
  assert.equal(r.chemistry,Math.min(100,grade(roster).chemistry+15));
  assert.equal(r.wins+r.losses,82);
 }
});

test("playoffs qualify at 42 wins and stop at elimination",()=>{
 assert.deepEqual(playoffs(41,99,1),{qualified:false,champion:false,series:[]});
 for(let seed=0;seed<300;seed++){
  const p=playoffs(55,87,seed);
  assert.deepEqual(p,playoffs(55,87,seed));assert.equal(p.qualified,true);
  assert.ok(p.series.length>=1&&p.series.length<=4);
  for(let i=0;i<p.series.length;i++){
   const s=p.series[i];assert.ok(s.games.length>=4&&s.games.length<=7);
   assert.equal(s.games.filter(Boolean).length,s.wins);
   assert.equal(s.games.length,s.wins+s.losses);
   assert.equal(Math.max(s.wins,s.losses),4);
   assert.ok(Math.min(s.wins,s.losses)<4);
   if(i<p.series.length-1)assert.equal(s.wins,4);
  }
  assert.equal(p.champion,p.series.length===4&&p.series[3].wins===4);
 }
});
