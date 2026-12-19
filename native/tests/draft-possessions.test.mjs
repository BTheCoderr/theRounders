import test from "node:test";
import assert from "node:assert/strict";
import {simulatePossessions} from "../app/draft/possessions.ts";
const a={offense:91,defense:88,spacing:94,creation:90},b={offense:84,defense:86,spacing:82,creation:85};
test("possession scores reconcile and cumulative frames are monotone",()=>{
 for(let seed=0;seed<100;seed++){
  const g=simulatePossessions(a,b,seed);
  assert.deepEqual(g,simulatePossessions(a,b,seed));
  for(const side of ["home","away"]){
   const s=g[side];
   assert.equal(s.points,2*s.fgm+s.threeM+s.ftm);
   assert.ok(s.threeM<=s.threeA&&s.threeM<=s.fgm&&s.fgm<=s.fga&&s.ftm<=s.fta);
   for(let i=1;i<g.frames.length;i++)for(const key of Object.keys(s))assert.ok(g.frames[i][side][key]>=g.frames[i-1][side][key]);
  }
  assert.equal(g.home.possessions,g.away.possessions);
 }
});
test("halftime plans preserve first half and change later possessions",()=>{
 let changed=0;
 for(let seed=0;seed<100;seed++){
  const base=simulatePossessions(a,b,seed);
  for(const plan of ["defense","tempo","threes"]){
   const g=simulatePossessions(a,b,seed,plan);
   assert.deepEqual(g.frames.slice(0,3),base.frames.slice(0,3));
   if(g.home.points!==base.home.points||g.away.points!==base.away.points)changed++;
  }
 }
 assert.ok(changed>100);
});
