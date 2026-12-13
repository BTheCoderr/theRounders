import test from "node:test";
import assert from "node:assert/strict";
import {positions,offer,simulate} from "../app/draft/engine.ts";
import {scoutReport,expectedSeasonWins} from "../app/draft/scout.ts";
import {lineupPoster,posterWidth,posterHeight} from "../app/draft/poster.ts";
test("scout reports use the model weights, exact schedule and deterministic estimates",()=>{
 for(let seed=0;seed<100;seed++){
  const roster=positions.map((_,i)=>offer(seed,i)[0]);const result=simulate(roster,seed);const r=scoutReport(result,seed);
  assert.equal(r.attributes.length,5);assert.ok(Math.abs(r.attributes.reduce((a,m)=>a+m.weight,0)-1)<1e-9);
  assert.equal(Math.round(r.attributes.reduce((a,m)=>a+m.weight*m.value,0)),result.overall);
  assert.equal(r.expected,expectedSeasonWins(result.overall,seed));assert.ok(r.expected>=0&&r.expected<=82);
  assert.equal(r.delta,result.wins-r.expected);assert.ok(r.improve.extraWins>=-1e-9);assert.ok(r.improve.grade<=100);
  assert.equal(r.strongest.value,Math.max(...r.attributes.map(a=>a.value)));assert.equal(r.weakest.value,Math.min(...r.attributes.map(a=>a.value)));
  assert.deepEqual(r,scoutReport(result,seed));
 }
});
test("poster includes the real result, all five positions and no external artwork",()=>{
 const roster=positions.map((_,i)=>offer(42,i)[0]);const result=simulate(roster,42);
 const svg=lineupPoster(roster,result,"daily");
 assert.equal(posterWidth,1080);assert.equal(posterHeight,1350);
 assert.ok(svg.includes(result.wins+"–"+result.losses));assert.ok(svg.includes("DAILY DRAFT"));
 for(const p of roster)assert.ok(svg.includes(p.name.replace(/&/g,"&amp;").replace(/'/g,"&apos;")));
 assert.ok(svg.includes("No league, team or athlete endorsement"));assert.doesNotMatch(svg,/<image|<script|href=/i);
 assert.throws(()=>lineupPoster(roster.slice(0,4),result,"classic"));
 const hostile=[{...roster[0],name:"A < B & \"C\""},...roster.slice(1)];
 assert.ok(lineupPoster(hostile,result,"classic").includes("A &lt; B &amp; &quot;C&quot;"));
});
