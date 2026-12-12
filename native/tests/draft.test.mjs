import test from "node:test";
import assert from "node:assert/strict";
import {positions,players,offer,simulate,grade,draftRound,franchiseNames,franchiseMatches,playoffs,playerRating,playerArchetype,reelSequence} from "../app/draft/engine.ts";
test("2560 unique players and complete position coverage",()=>{
 assert.equal(players.length,2560);assert.equal(new Set(players.map(p=>p.id)).size,2560);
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

test("expanded roster has balanced slots, valid teams and bounded game ratings",()=>{
 for(const p of players){
  assert.ok(franchiseNames[p.team],p.team);assert.ok(playerRating(p)>=0&&playerRating(p)<=100);assert.ok(playerArchetype(p));
  for(const k of ["offense","defense","spacing","creation"])assert.ok(p[k]>=0&&p[k]<=100);
 }
 const eras=[...new Set(players.map(p=>p.era))];
 for(const era of eras)for(const pos of positions)assert.equal(players.filter(p=>p.era===era&&p.position===pos).length,64);
});
test("roulette animation always ends at the actual deterministic draw",()=>{
 const values=["A","B","C"];
 for(let seed=0;seed<100;seed++){
  const frames=reelSequence("B",values,seed);
  assert.equal(frames.length,7);assert.equal(frames.at(-1),"B");
  assert.ok(frames.slice(0,-1).every(x=>x!=="B"&&values.includes(x)));
  assert.deepEqual(frames,reelSequence("B",values,seed));
 }
});

test("live scoreboard preserves seeded outcomes and tracks scores and streaks",()=>{
 for(let seed=0;seed<200;seed++){
  const roster=positions.map((_,i)=>offer(seed,i)[0]);
  const r=simulate(roster,seed);let streak=0;
  assert.equal(r.games.length,82);
  for(const [i,g] of r.games.entries()){
   assert.equal(g.number,i+1);assert.equal(g.home,i%2===0);assert.equal(g.won,r.results[i]);
   assert.equal(g.points>g.opponentPoints,g.won);assert.equal(Math.abs(g.points-g.opponentPoints),g.margin);
   assert.equal(g.close,g.margin<=3);streak=g.won?Math.max(0,streak)+1:Math.min(0,streak)-1;assert.equal(g.streak,streak);
  }
 }
});

test("broadcast events reflect actual matchup probability and game result",()=>{
 for(let seed=0;seed<100;seed++){
  const r=simulate(positions.map((_,i)=>offer(seed,i)[0]),seed);
  for(const g of r.games){assert.ok(g.opponentRating>=70&&g.opponentRating<=94);assert.ok(g.event.length>0);if(g.upset)assert.equal(g.event,g.won?"UPSET WIN":"UPSET LOSS");else if(g.close)assert.equal(g.event,"CLOSE FINISH");}
 }
});

test("box scores reconcile with team scoring and season MVP totals",()=>{for(let seed=0;seed<100;seed++){const r=simulate(positions.map((_,i)=>offer(seed,i)[0]),seed);assert.equal(r.boxScores.length,82);for(const [i,b] of r.boxScores.entries()){assert.equal(b.lines.length,5);assert.equal(b.lines.reduce((n,p)=>n+p.points,0),r.games[i].points);assert.ok(b.lines.some(p=>p.id===b.mvp.id));for(const p of b.lines)for(const k of ["points","rebounds","assists","steals","blocks"])assert.ok(Number.isInteger(p[k])&&p[k]>=0)}assert.equal(r.seasonStats.reduce((n,p)=>n+p.mvpGames,0),82)}});

test("every era and franchise has two athletes in every position",()=>{assert.equal(Object.keys(franchiseNames).length,32);assert.equal(new Set(players.map(p=>p.era)).size,8);for(const era of new Set(players.map(p=>p.era)))for(const team of Object.keys(franchiseNames))for(const position of positions)assert.equal(players.filter(p=>p.era===era&&p.team===team&&p.position===position).length,2)});
