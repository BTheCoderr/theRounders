import test from "node:test";
import assert from "node:assert/strict";
import {playerValuesAt,missingRegulars,fitInjuryModel,liveInjuryAdjustment,missChance} from "../lib/engine/playerValues.ts";

// A league of 6 equal teams; team T0's star (worth a lot) misses some games, and T0 loses those by more.
function league(){
 let seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const teams=["T0","T1","T2","T3","T4","T5"],lines=[],results=[];let ev=1;
 const t0=Date.UTC(2026,9,20);
 for(let d=0;d<160;d++){
  const sh=[...teams].sort(()=>rnd()-0.5);
  for(let i=0;i<6;i+=2){
   const h=sh[i],a=sh[i+1],id=String(ev++),at=new Date(t0+d*86400000+i*3600000).toISOString();
   const starOut=(x)=>x==="T0"&&d>20&&d%4===0;
   for(const team of [h,a])for(let p=0;p<8;p++){
    if(p===0&&starOut(team))continue;
    const star=p===0;
    lines.push({eventId:id,gameAt:at,teamId:team,team,playerId:team+"-p"+p,name:team+" Player "+p,minutes:star?36:24,
     pts:star?30:10,reb:star?8:4,ast:star?7:2,stl:1,blk:0,tov:star?3:1});
   }
   let m=3+(rnd()-0.5)*16;if(starOut(h))m-=8;if(starOut(a))m+=8;
   results.push({eventId:id,gameAt:at,homeTeamId:h,awayTeamId:a,homeScore:110+Math.round(m/2),awayScore:110-Math.round(m/2)});
  }
 }
 return {lines,results};
}
test("values: stars are worth more; only regulars count; nothing from the future",()=>{
 const {lines}=league();const t=Date.parse(lines.at(-1).gameAt);
 const v=playerValuesAt(lines,t);
 assert.ok(v.get("T1-p0").value>v.get("T1-p3").value*3);
 assert.equal(v.get("T1-p0").regular,true);
 const early=playerValuesAt(lines,Date.parse(lines[0].gameAt));
 assert.equal(early.size,0,"no games before the first one");
 const miss=missingRegulars(v,"T1",new Set(["T1-p1","T1-p2"]));
 assert.ok(miss.players.some(p=>p.playerId==="T1-p0"));
});
test("walk-forward fit finds a positive conversion and beats the unadjusted number",()=>{
 const {lines,results}=league();
 const m=fitInjuryModel(lines,results,new Date("2027-04-01"),60);
 assert.ok(m.k>0,"k "+m.k);assert.ok(m.testGames>=100);
 assert.ok(m.maeAdjusted<m.maeBase,`adjusted ${m.maeAdjusted} vs base ${m.maeBase}`);
 assert.equal(m.improves,true);
});
test("live adjustment: listed regulars only, scaled by miss chance; sign favours the healthier team",()=>{
 const {lines}=league();const v=playerValuesAt(lines,Date.parse(lines.at(-1).gameAt)+1);
 const a=liveInjuryAdjustment(v,"T1","T2",[{name:"T1 Player 0",team:"T1",status:"Out"},{name:"Nobody",team:"T1",status:"Out"}],0.5);
 assert.ok(a.net<0,"home star out hurts the home side");assert.equal(a.players.length,1);
 const dtd=liveInjuryAdjustment(v,"T1","T2",[{name:"T1 Player 0",team:"T1",status:"Day-To-Day"}],0.5);
 assert.ok(Math.abs(dtd.net-a.net*0.35)<0.02);
 assert.equal(missChance("Out"),1);assert.equal(missChance("Questionable"),0.5);assert.equal(missChance("Active"),0);
});
