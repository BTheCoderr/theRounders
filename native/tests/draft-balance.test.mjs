import test from "node:test";
import assert from "node:assert/strict";
import {offer,simulate,playerRating,regularSeasonWinChance,rng} from "../app/draft/engine.ts";
test("strength and home advantage improve win probability estimates",()=>{
 for(let opponent=70;opponent<=94;opponent++){let prev=0;for(let overall=65;overall<=100;overall++){const p=regularSeasonWinChance(overall,opponent,true);assert.ok(p>prev&&p<1);assert.ok(p>regularSeasonWinChance(overall,opponent,false));prev=p}}
});
test("paired full-board drafts: informed picks should outperform random legal picks; perfect seasons must remain rare",()=>{
 const count=160;
 const totals={random:{wins:0,perfect:0,high:0,champion:0,qualify:0},strong:{wins:0,perfect:0,high:0,champion:0,qualify:0}};
 for(let seed=0;seed<count;seed++){
  for(const strategy of ["random","strong"]){
   const random=rng(seed^0x1A2B),roster=[];
   for(let round=0;round<5;round++){
    const choices=offer(seed,round,false,roster);assert.ok(choices.length);
    roster.push(strategy==="strong"?[...choices].sort((a,b)=>playerRating(b)-playerRating(a))[0]:choices[Math.floor(random()*choices.length)]);
   }
   const s=simulate(roster,seed),t=totals[strategy];t.wins+=s.wins;t.perfect+=Number(s.wins===82);t.high+=Number(s.wins>=70);t.champion+=Number(s.postseason.champion);t.qualify+=Number(s.postseason.qualified);
  }
 }
 console.log("BALANCE_AUDIT",JSON.stringify({samplePerStrategy:count,totals}));
 assert.ok(totals.strong.wins>totals.random.wins,"knowledgeable drafting must improve average wins");
 assert.ok(totals.strong.perfect<=count*.01,"82–0 must be rare even for optimized picks");
 assert.ok(totals.strong.champion<=count*.35,"optimized drafts should not routinely win championships");
 assert.ok(totals.random.perfect===0,"random drafting should not achieve perfect seasons in this sample");
});
