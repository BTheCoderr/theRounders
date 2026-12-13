import test from "node:test";
import assert from "node:assert/strict";
import {historicalMatch,players,playerRating,positions} from "../app/draft/engine.ts";
import {createHistoricalDynasty,dynastySetups,dynastyCap,payroll,scoutMarket,sign,playYear,serializeDynasty,parseDynasty,maxMoves} from "../app/draft/dynasty.ts";
const environment={season:2020,pace:98,threeRate:.32,pool:[{team:"Calibration opponent",season:2020,league:"NBA",offense:80,defense:80,spacing:80,creation:80,pace:98,threeRate:.32}]};
test("stronger synthetic lineups consistently outperform weaker ones in the real possession engine",()=>{
 const results=[65,75,80,85,90,95].map(value=>{
  const skills={offense:value,defense:value,spacing:value,creation:value,overall:value};
  let wins=0;
  for(let i=0;i<656;i++){const seed=(Math.imul(i+1,0x9E3779B1))>>>0;if(historicalMatch(skills,environment,seed,i%2===0).game.winner==="home")wins++}
  return wins/656;
 });
 for(let i=1;i<results.length;i++)assert.ok(results[i]>results[i-1],JSON.stringify(results));
 assert.ok(results[0]<.35);assert.ok(results.at(-1)>.6&&results.at(-1)<.95);
 console.log("Calibration win rates:",JSON.stringify(results));
});
test("historical peak ratings distinguish Wilt Chamberlain from Kyle Lowry",()=>{
 const peak=name=>Math.max(...players.filter(p=>p.name===name&&(p.season??0)<=2026).map(playerRating));
 assert.ok(peak("Wilt Chamberlain")>peak("Kyle Lowry"));
 assert.ok(peak("Michael Jordan")>=97);
 assert.ok(peak("LeBron James")>=97);
 assert.ok(players.every(p=>Number.isFinite(playerRating(p))&&playerRating(p)>=55&&playerRating(p)<=99));
});
test("historical Dynasty market enforces cap, slot, athlete uniqueness and move limits",()=>{
 const setups=dynastySetups();assert.ok(setups.length>0);
 for(const index of [0,Math.floor(setups.length/2),setups.length-1]){
  let d=createHistoricalDynasty(42,setups[index]);
  assert.ok(payroll(d)<=dynastyCap(d));
  for(let j=0;j<maxMoves;j++){
   const options=positions.flatMap(pos=>scoutMarket(d,pos).offers.map(o=>({...o,pos})));
   const blocked=options.find(o=>o.reason);
   if(blocked)assert.equal(sign(d,blocked.pos,blocked.player.id),d);
   const affordable=options.find(o=>!o.reason);
   if(!affordable)break;
   const next=sign(d,affordable.pos,affordable.player.id);
   assert.notEqual(next,d);assert.equal(next.moves,d.moves+1);assert.ok(payroll(next)<=dynastyCap(next));d=next;
  }
  if(d.moves===maxMoves)for(const pos of positions)assert.ok(scoutMarket(d,pos).offers.every(o=>o.reason==="Move limit reached"));
  const next=playYear(d,"balanced");assert.equal(next.moves,0);assert.equal(next.history[0].wins+next.history[0].losses,82);assert.deepEqual(parseDynasty(serializeDynasty(next)),next);
 }
});
