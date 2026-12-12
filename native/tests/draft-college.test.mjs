import test from "node:test";
import assert from "node:assert/strict";
import {positions,legacyEras as eras} from "../app/draft/engine.ts";
import {collegePlayers,newCollege,collegeDraw,collegePick,collegeReroll,collegeTournament,validCollege,finishCollege,parseCollege,collegeVersion} from "../app/draft/college/engine.ts";
test("60 distinct college legends and balanced slots",()=>{assert.equal(collegePlayers.length,60);assert.equal(new Set(collegePlayers.map(p=>p.id)).size,60);for(const era of eras)for(const pos of positions)assert.equal(collegePlayers.filter(p=>p.era===era&&p.position===pos).length,4)});
test("seeded legal picks and complete 63-game tournament",()=>{
 for(let seed=0;seed<250;seed++){
  let r=newCollege(seed,"classic","2026-12-12");
  for(let i=0;i<5;i++){
   if(i===seed%5){r=collegeReroll(r);assert.equal(collegeReroll(r),r)}
   const d=collegeDraw(seed,i,r.reroll===i);assert.equal(d.choices.length,3);assert.equal(new Set(d.choices.map(p=>p.id)).size,3);assert.ok(d.choices.some(p=>p.team===d.school));assert.equal(collegePick(r,"fake"),r);r=collegePick(r,d.choices[0].id);assert.ok(validCollege(r));
  }
  const s=collegeTournament(r);assert.deepEqual(s,collegeTournament(r));assert.deepEqual(s.bracket.map(g=>g.length),[32,16,8,4,2,1]);assert.equal(new Set(s.bracket[0].flatMap(g=>[g.a.id,g.b.id])).size,64);
  for(let i=0;i<6;i++){const games=s.bracket[i];assert.ok(games.every(g=>g.aScore!==g.bScore&&g.winner.id===(g.aScore>g.bScore?g.a.id:g.b.id)));if(i<5)assert.deepEqual(games.map(g=>g.winner.id),s.bracket[i+1].flatMap(g=>[g.a.id,g.b.id]));}
  assert.ok(s.path.length>=1&&s.path.length<=6);assert.ok(s.path.slice(0,-1).every(g=>g.won));assert.equal(s.champion,s.path.length===6&&s.path.every(g=>g.won));assert.ok(s.path.every(g=>g.upset===(g.won&&s.yourSeed>g.opponentSeed)));
  const h=finishCollege([],r);assert.equal(finishCollege(h,r),h);assert.deepEqual(parseCollege(JSON.stringify({version:collegeVersion,run:r,history:h})),{run:r,history:h});
 }
});
test("invalid or unfinished drafts rejected",()=>{const r=newCollege(1,"daily","2026-12-12");assert.throws(()=>collegeTournament(r));assert.equal(validCollege({...r,ids:["fake"]}),false);assert.deepEqual(parseCollege("{"),{run:null,history:[]})});
