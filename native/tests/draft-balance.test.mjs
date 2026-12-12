import test from "node:test";
import assert from "node:assert/strict";
import {positions,offer,simulate,playerRating,regularSeasonWinChance} from "../app/draft/engine.ts";
test("regular-season win probabilities reward strength without guaranteeing wins",()=>{
 for(let opponent=70;opponent<=94;opponent++){
  let prev=0;
  for(let overall=65;overall<=100;overall++){
   const p=regularSeasonWinChance(overall,opponent,true);
   assert.ok(p>prev&&p<1);assert.ok(p>regularSeasonWinChance(overall,opponent,false));prev=p;
  }
 }
});
test("30,000 deterministic drafts: stronger picks help, perfect seasons stay rare",()=>{
 const count=15000;
 const totals={first:{wins:0,perfect:0,high:0,champion:0,qualify:0},strong:{wins:0,perfect:0,high:0,champion:0,qualify:0}};
 for(let seed=0;seed<count;seed++){
  const draws=positions.map((_,i)=>offer(seed,i));
  for(const strategy of ["first","strong"]){
   const roster=draws.map(choices=>strategy==="first"?choices[0]:[...choices].sort((a,b)=>playerRating(b)-playerRating(a))[0]);
   const s=simulate(roster,seed);
   const t=totals[strategy];t.wins+=s.wins;t.perfect+=Number(s.wins===82);t.high+=Number(s.wins>=70);t.champion+=Number(s.postseason.champion);t.qualify+=Number(s.postseason.qualified);
  }
 }
 console.log("BALANCE_AUDIT",JSON.stringify({samplePerStrategy:count,totals}));
 assert.ok(totals.first.wins/count>=40&&totals.first.wins/count<=52);
 assert.ok(totals.strong.wins/count>=58&&totals.strong.wins/count<=70);
 assert.ok(totals.strong.wins>totals.first.wins);
 assert.ok(totals.strong.perfect>=1&&totals.strong.perfect<count*.01);
 assert.ok(totals.first.perfect<count*.001);
 assert.ok(totals.strong.champion>totals.first.champion);
 assert.ok(totals.strong.champion<count*.35);
});
