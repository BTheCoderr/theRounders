import assert from "node:assert/strict";
import {players,playerRating,positions,eras,franchiseNames} from "../native/app/draft/engine.ts";
import {restrictedOffer,restrictedPick,restrictedResult,type RestrictedRun,type Restriction} from "../native/app/draft/restricted.ts";
import {simulatePossessions} from "../native/app/draft/possessions.ts";
let drafts=0;
for(const restriction of [...eras.map(value=>({kind:"era",value} as Restriction)),{kind:"franchise",value:"Portland Trail Blazers"} as Restriction]){
 for(let seed=0;seed<10;seed++){
  let run:RestrictedRun={seed,restriction,ids:[]};
  if(!restrictedOffer(run).length){assert.notEqual(restriction.value,"Portland Trail Blazers");continue}
  while(run.ids.length<5){
   const offers=restrictedOffer(run);
   assert.ok(offers.length>0,"draft cannot become stuck");
   assert.equal(new Set(offers.map(p=>p.athleteId??p.id)).size,offers.length);
   for(const p of offers){assert.equal(p.position,positions[run.ids.length]);assert.equal(restriction.kind==="era"?p.era:p.team,restriction.value)}
   assert.ok(offers.every((p,i)=>!i||playerRating(offers[i-1])>=playerRating(p)));
   run=restrictedPick(run,offers[seed%offers.length].id);
  }
  assert.equal(new Set(run.ids.map(id=>players.find(p=>p.id===id)?.athleteId??id)).size,5);
  const result=restrictedResult(run);assert.ok(result);assert.equal(result.wins+result.losses,82);drafts++;
 }
}
assert.ok(drafts>=10);
const t={offense:80,defense:80,spacing:80,creation:80};
for(const pace of [NaN,0,-100,Infinity,98])for(let seed=0;seed<120;seed++){
 const result=simulatePossessions(t,t,seed,"balanced",{pace});
 assert.notEqual(result.home.points,result.away.points);
 assert.ok(result.overtime<=20);
}
console.log({drafts,games:600});
