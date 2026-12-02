import test from "node:test";
import assert from "node:assert/strict";
import {runRatings,calibrateAlpha,homeEdge} from "../lib/engine/walters/ratings.ts";
import {WALTERS_CONFIG} from "../lib/engine/walters/config.ts";
import {fitWalters} from "../lib/engine/walters/model.ts";
import {fairMoneyline,impliedProbability,noVig,expectedValue,fairSpread,clvPoints,clvProbability,winProbability,marginFromProbability,modelVsMarket,settleMoneyline} from "../lib/engine/walters/market.ts";
import {bouncebackDifference,buildLastGames,shortWeekRoadSpot,injuryDeduction,weatherFeature,strengthOfSchedule} from "../lib/engine/walters/adjustments.ts";
import {compareModels} from "../lib/engine/walters/compare.ts";
import {fitMarginModel,SHADOW_MODELS,CANDIDATE_MODELS} from "../lib/engine/models.ts";

const cfg={...WALTERS_CONFIG.NFL,calibrateUpdateWeight:false};
const g=(date,home,away,hs,as,neutral=false)=>({date,home,away,homeScore:hs,awayScore:as,neutral});

test("rating update: New = 0.9 x Previous + 0.1 x TGP, TGP = margin + opponent rating (+ own - opponent injury)",()=>{
 const games=[g("2025-09-07T17:00:00Z","A","B",27,17),g("2025-09-14T17:00:00Z","A","C",20,20)];
 const seen=[];
 const s=runRatings(games,"NFL",cfg,0.10,0,undefined,st=>seen.push(st));
 // Game 1: A margin +10 vs B (0): TGP_A = 10 -> 0.9*0 + 0.1*10 = 1; B: TGP = -10 -> -1.
 assert.equal(seen[0].predicted,0);
 assert.ok(Math.abs(seen[1].preHome-1)<1e-12);
 // Game 2: tie vs C (0): TGP_A = 0 + 0 = 0 -> 0.9*1 = 0.9; C: TGP = 0 + 1 = 1 -> 0.1.
 assert.ok(Math.abs(s.ratings.get("A")-0.9)<1e-12);assert.ok(Math.abs(s.ratings.get("C")-0.1)<1e-12);
 // Injury deductions are positive magnitudes: own added, opponent's subtracted.
 const inj=(team)=>team==="A"?3:0;
 const s2=runRatings([games[0]],"NFL",cfg,0.10,0,inj);
 assert.ok(Math.abs(s2.ratings.get("A")-1.3)<1e-12);assert.ok(Math.abs(s2.ratings.get("B")+1.3)<1e-12);
 // Home edge is removed from the margin before updating.
 const s3=runRatings([games[0]],"NFL",cfg,0.10,2);assert.ok(Math.abs(s3.ratings.get("A")-0.8)<1e-12);
});
test("ratings regress between seasons and margins are capped",()=>{
 const s=runRatings([g("2024-10-01T17:00:00Z","A","B",70,0),g("2025-10-01T17:00:00Z","C","D",10,10)],"NFL",cfg,0.1,0);
 assert.ok(Math.abs(s.ratings.get("A")-0.1*35*cfg.seasonCarry)<1e-9);
});
function league(sport,seasons=3,perDay=0.5){
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const teams=Array.from({length:12},(_,i)=>"T"+i);const r=Object.fromEntries(teams.map(t=>[t,(rnd()-0.5)*12]));
 const out=[];const t0=Date.UTC(2023,9,1);
 for(let d=0;d<seasons*200;d+=1){if(rnd()>perDay)continue;const sh=[...teams].sort(()=>rnd()-0.5);
  for(let i=0;i<6;i+=2){const m=r[sh[i]]-r[sh[i+1]]+2.5+(rnd()-0.5)*20;const hs=Math.max(0,Math.round(100+m/2)),as=Math.max(0,Math.round(100-m/2));
   out.push(g(new Date(t0+d*86400000+i*3600000).toISOString(),sh[i],sh[i+1],hs,as===hs?as+1:as));}}
 return {games:out,r};
}
test("calibration picks an update weight on training games only and the fit predicts",()=>{
 const {games,r}=league("NBA");const at=new Date(Date.parse(games.at(-1).date)+86400000);
 const hfa=homeEdge(games,WALTERS_CONFIG.NBA,at.getTime());assert.ok(hfa>1&&hfa<4,"home edge "+hfa);
 const c=calibrateAlpha(games,"NBA",WALTERS_CONFIG.NBA,hfa,at.getTime());
 assert.ok(WALTERS_CONFIG.NBA.updateWeightGrid.includes(c.alpha)&&c.games>100);
 const f=fitWalters(games,"NBA",at);
 const best=Object.entries(r).sort((a,b)=>b[1]-a[1])[0][0],worst=Object.entries(r).sort((a,b)=>a[1]-b[1])[0][0];
 assert.ok(f.predict(best,worst,true)>5);
 assert.ok(Math.abs(f.base(best,worst,false)-f.base(best,worst,true)-f.homeEdge)<1e-3);
 // Future games are never used: refitting with later games appended does not change an earlier fit.
 const f2=fitWalters([...games,g(new Date(at.getTime()+3*86400000).toISOString(),worst,best,150,60)],"NBA",at);
 assert.equal(f2.predict(best,worst,true),f.predict(best,worst,true));
});
test("market math: fair lines, implied and no-vig probability, EV, CLV",()=>{
 assert.equal(fairSpread(3.24),-3.2);
 assert.equal(fairMoneyline(0.6),-150);assert.equal(fairMoneyline(0.4),150);
 assert.ok(Math.abs(impliedProbability(-110)-0.5238)<1e-4);assert.equal(impliedProbability(100),0.5);
 const nv=noVig(-110,-110);assert.ok(Math.abs(nv.home-0.5)<1e-12&&nv.overround>0.04);
 assert.ok(Math.abs(expectedValue(0.55,-110)-(0.55*(100/110)-0.45))<1e-12);
 assert.ok(expectedValue(0.5,-110)<0);
 assert.equal(clvPoints("home",-3,-4),1);assert.equal(clvPoints("away",-3,-4),-1);
 assert.ok(clvProbability(-110,0.56)>0);
 const p=winProbability(3,13.5);assert.ok(Math.abs(marginFromProbability(p,13.5)-3)<1e-4);
 assert.deepEqual(modelVsMarket(0.6,0.55,4,-3),{probability:0.05,points:1});
 assert.equal(settleMoneyline(150,true),1.5);assert.equal(settleMoneyline(-150,false),-1);
 assert.throws(()=>impliedProbability(50));
});
test("adjustments: bounceback, Monday short week, injuries off by default, weather and SOS hooks",()=>{
 const games=[g("2025-10-06T00:20:00Z","X","Y",3,30),g("2025-10-14T00:15:00Z","Z","W",10,7)];   // Sun night; Mon night (ET)
 const m=buildLastGames(games);
 assert.equal(bouncebackDifference(m,"Y","X",Date.parse("2025-10-12T17:00:00Z")),-1);
 assert.equal(bouncebackDifference(m,"X","Y",Date.parse("2025-10-12T17:00:00Z")),1);
 assert.equal(shortWeekRoadSpot(m,"W",Date.parse("2025-10-19T17:00:00Z"),false),-1);
 assert.equal(shortWeekRoadSpot(m,"X",Date.parse("2025-10-12T17:00:00Z"),false),0);
 assert.equal(injuryDeduction([{position:"QB",status:"Out"}],WALTERS_CONFIG.NFL),0);
 assert.equal(injuryDeduction([{position:"QB",status:"Doubtful"}],{...WALTERS_CONFIG.NFL,injury:{enabled:true,positionValue:{QB:5}}}),4);
 assert.equal(weatherFeature({windMph:25,precipitationMm:0,temperatureF:40,indoor:false}),1.5);
 assert.equal(weatherFeature({windMph:25,precipitationMm:5,temperatureF:40,indoor:true}),0);
 assert.equal(strengthOfSchedule(new Map([["Y",2],["X",-1]]),games,"X"),2);
});
test("registered as shadow models, never champion candidates",()=>{
 assert.deepEqual([...SHADOW_MODELS],["walters-v1","hybrid-mw-v1"]);
 assert.ok(!CANDIDATE_MODELS.includes("walters-v1"));
 const {games}=league("NBA",2);const at=new Date(Date.parse(games.at(-1).date)+86400000);
 assert.equal(typeof fitMarginModel("hybrid-mw-v1",games,"NBA",at)("T1","T2",false),"number");
});
test("three-way comparison on the same games, odds metrics only where odds exist",()=>{
 const {games}=league("NBA",3,0.7);
 const rows=games.map(x=>({date:x.date,team:x.home,opponent:x.away,teamScore:x.homeScore,opponentScore:x.awayScore,location:"home"}));
 const odds=games.slice(-60).map(x=>({date:x.date,home:x.home,away:x.away,openSpreadHome:-2,closeSpreadHome:-2.5,closeHomeMoneyline:-130,closeAwayMoneyline:110}));
 const rep=compareModels(rows,"NBA",new Date(Date.parse(games.at(-1).date)+86400000),"power-v3",{maxWeeks:12,odds});
 assert.equal(rep.models.length,3);
 const n=new Set(rep.models.map(m=>m.games));assert.equal(n.size,1,"same games for every model");
 assert.ok(rep.oddsGames.spreads>0&&rep.oddsGames.spreads<=60);
 for(const m of rep.models){assert.ok(m.ats.games<=rep.oddsGames.spreads);assert.ok(m.mae>0&&m.rmse>=m.mae);}
 assert.ok("walters-v1" in rep.pairedVsChampion&&"hybrid-mw-v1" in rep.pairedVsChampion);
});
