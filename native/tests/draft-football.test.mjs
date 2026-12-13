import test from "node:test";
import assert from "node:assert/strict";
import {slots,eras,footballPlayers,footballDraw,newRun,pick,reroll,lineup,footballSim,validateRun,finishFootball,parseFootball,footballVersion,teamNames,footballQuiz} from "../app/draft/football/engine.ts";
test("72 players, all slots and eras, valid teams",()=>{
 assert.equal(footballPlayers.length,72);assert.equal(new Set(footballPlayers.map(p=>p.id)).size,72);
 for(const p of footballPlayers)assert.ok(teamNames[p.team]);
 for(const era of eras)for(const slot of slots)assert.equal(footballPlayers.filter(p=>p.era===era&&p.slot===slot).length,3);
});
test("deterministic legal draws, rerolls and seventeen-game seasons",()=>{
 for(let seed=0;seed<200;seed++){
  let r=newRun(seed,"classic","2026-12-12");
  for(let i=0;i<slots.length;i++){
   const a=footballDraw(seed,i);
   assert.equal(a.choices.length,3);assert.ok(a.choices.some(p=>p.team===a.franchise));
   if(i===seed%8){r=reroll(r);assert.notEqual(footballDraw(seed,i,true).era,a.era);assert.equal(reroll(r),r)}
   const d=footballDraw(seed,i,r.reroll===i);assert.equal(pick(r,"fake"),r);
   r=pick(r,d.choices[0].id);assert.ok(validateRun(r));
  }
  assert.deepEqual(lineup(r).map(p=>p.slot),slots);
  const s=footballSim(r);assert.deepEqual(s,footballSim(r));assert.equal(s.games.length,17);assert.equal(s.wins+s.losses,17);assert.equal(s.games.filter(g=>g.won).length,s.wins);assert.ok(s.games.every(g=>g.won===(g.for>g.against)));
  assert.equal(s.postseason.length===0,s.wins<10);assert.equal(s.bye,s.wins>=13);
  assert.equal(s.champion,s.postseason.some(g=>g.round==="Championship"&&g.won));
  assert.ok(s.postseason.slice(0,-1).every(g=>g.won));
  const h=finishFootball([],r);assert.equal(finishFootball(h,r),h);
  assert.deepEqual(parseFootball(JSON.stringify({version:footballVersion,run:r,history:h})),{run:r,history:h});
 }
});
test("invalid saved picks, unfinished seasons and quiz answer indices",()=>{
 const r=newRun(1,"daily","2026-12-12");
 assert.throws(()=>footballSim(r));assert.equal(validateRun({...r,ids:["fake"]}),false);
 assert.deepEqual(parseFootball("{"),{run:null,history:[]});
 assert.ok(footballQuiz.every(q=>q.correct>=0&&q.correct<q.a.length&&new Set(q.a).size===4));
});
