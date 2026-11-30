import test from "node:test";
import assert from "node:assert/strict";
import {buildVenueSchedule,situation,features,ridgeSolve,fitPowerV4} from "../lib/engine/powerV4.ts";
import {fitTotals,fitTotalsV2,chooseTotalsModel} from "../lib/engine/totals.ts";
import {coverProbability,overProbability,keyFactor,marketPicks} from "../lib/engine/marketPicks.ts";
import {runBacktest} from "../lib/engine/backtest.ts";
import {CANDIDATE_MODELS,fitMarginModel} from "../lib/engine/models.ts";

const DAY=86400000;
const iso=t=>new Date(t).toISOString();

test("schedule situation: back-to-back, 3 in 4, road trip",()=>{
 const t0=Date.UTC(2026,10,1,0);
 const v=buildVenueSchedule([
  {date:iso(t0),home:"A",away:"B"},{date:iso(t0+DAY),home:"C",away:"A"},{date:iso(t0+2*DAY),home:"D",away:"A"}]);
 const s=situation(v,"A",t0+3*DAY,false);
 assert.equal(s.b2b,1);assert.equal(s.threeInFour,1);assert.equal(s.trip,3);
 const h=situation(v,"D",t0+3*DAY,true);
 assert.equal(h.b2b,1);assert.equal(h.trip,2);
 const fresh=situation(v,"B",t0+5*DAY,true);
 assert.equal(fresh.b2b,0);assert.equal(fresh.threeInFour,0);
 assert.deepEqual(features(v,"D","A",t0+3*DAY,true),[0,-1,0]);
});
test("ridge solve recovers coefficients and shrinks to zero without data",()=>{
 const b=ridgeSolve([[4,0],[0,9]],[8,-9],0);assert.ok(Math.abs(b[0]-2)<1e-9&&Math.abs(b[1]+1)<1e-9);
 assert.deepEqual(ridgeSolve([[0,0],[0,0]],[0,0],5),[0,0]);
});

// Synthetic league: true ratings, a big back-to-back penalty and one team with a huge home edge.
function league(seasons=2){
 let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const teams=Array.from({length:12},(_,i)=>"T"+i);const r=Object.fromEntries(teams.map(t=>[t,(rnd()-0.5)*10]));
 const games=[];let t=Date.UTC(2023,9,20);const last=new Map();
 for(let d=0;d<seasons*170;d++){
  const day=t+d*DAY;const sh=[...teams].sort(()=>rnd()-0.5);
  for(let i=0;i<sh.length;i+=2){
   if(rnd()<0.45)continue;
   const home=sh[i],away=sh[i+1];
   const b2b=x=>last.get(x)===d-1?1:0;
   let m=r[home]-r[away]+3+(home==="T0"?6:0)-4*b2b(home)+4*b2b(away)+(rnd()-0.5)*16;
   const tot=210+(r[home]+r[away])*0.5+(rnd()-0.5)*20;
   const hs=Math.max(60,Math.round((tot+m)/2)),as=Math.max(60,Math.round((tot-m)/2));
   games.push({date:iso(day+20*3600000),home,away,homeScore:hs,awayScore:as===hs?as+1:as,neutral:false});
   last.set(home,d);last.set(away,d);
  }
 }
 return games;
}
test("power-v4 learns the back-to-back penalty and a team home edge",()=>{
 const games=league();
 const f=fitPowerV4(games,"NBA",new Date(Date.parse(games.at(-1).date)+DAY));
 // v3 already prices rest days; the b2b term is the extra penalty on top of that.
 assert.ok(f.coefficients.b2b<-0.5,"b2b "+f.coefficients.b2b);
 assert.ok((f.teamHome.get("T0")??0)>1.5,"T0 home "+f.teamHome.get("T0"));
 assert.ok(CANDIDATE_MODELS.includes("power-v4"));
 const p=fitMarginModel("power-v4",games,"NBA",new Date(Date.parse(games.at(-1).date)+DAY));
 assert.equal(typeof p("T1","T2",false,iso(Date.parse(games.at(-1).date)+DAY)),"number");
});
test("totals-v2 is unbiased on its training data and close to v1",()=>{
 const games=league(1);const at=new Date(Date.parse(games.at(-1).date)+DAY);
 const v1=fitTotals(games,"NBA",at),v2=fitTotalsV2(games,"NBA",at);
 const a=v1.predict("T1","T2",false).total,b=v2.predict("T1","T2",false).total;
 assert.ok(Math.abs(a-b)<12,a+" vs "+b);
 const mean=games.reduce((s,g)=>s+g.homeScore+g.awayScore,0)/games.length;
 const avg2=games.reduce((s,g)=>s+v2.predict(g.home,g.away,g.neutral).total,0)/games.length;
 assert.ok(Math.abs(avg2-mean)<3,avg2+" vs "+mean);
 assert.equal(chooseTotalsModel(null),"totals-v1");
 assert.equal(chooseTotalsModel({challenger:{model:"totals-v2",recommend:false}}),"totals-v1");
 assert.equal(chooseTotalsModel({challenger:{model:"totals-v2",recommend:true}}),"totals-v2");
});
test("backtest reports the totals challenger on the same games",()=>{
 const games=league(2).map(g=>({date:g.date,team:g.home,opponent:g.away,teamScore:g.homeScore,opponentScore:g.awayScore,location:"home"}));
 const r=runBacktest(games,"NBA",new Date(Date.parse(games.at(-1).date)+DAY),{maxWeeks:20,models:["power-v2","power-v4"]});
 assert.equal(r.totals.challenger.model,"totals-v2");
 assert.equal(r.totals.challenger.summary.games,r.totals.summary.games);
 assert.ok(r.models.find(m=>m.model==="power-v4").summary.games>0);
});
test("key numbers: 3 and 7 are heavy in the NFL, ties impossible in the NBA",()=>{
 assert.ok(keyFactor("NFL",3)>1.8&&keyFactor("NFL",7)>1.2&&keyFactor("NFL",9)<0.7);
 assert.equal(keyFactor("NBA",0),0);assert.equal(keyFactor("NBA",5),1);
 // Moving from -2.5 to -3.5 costs far more in the NFL than in basketball.
 const nfl=coverProbability("NFL",3,-2.5,13.5).home-coverProbability("NFL",3,-3.5,13.5).home;
 const nba=coverProbability("NBA",3,-2.5,13.5).home-coverProbability("NBA",3,-3.5,13.5).home;
 assert.ok(nfl>nba*1.5,nfl+" vs "+nba);
 const push=coverProbability("NFL",3,-3,13.5);assert.ok(push.push>0.05,"push "+push.push);
 const c=coverProbability("NBA",0,0,12);assert.ok(Math.abs(c.home-0.5)<0.01);
 const o=overProbability("NBA",230,220.5);assert.ok(o.over>0.65&&o.over<0.75);
});
test("market picks: ML from the best-informed pick, spread and total sides, plays",()=>{
 const champion={model:"power-v3",margin:9,total:232,homeProb:0.78,spreadHome:-4.5,marketTotal:224};
 const blend={model:"blend-v1",margin:5.9,total:226.8,homeProb:0.69,spreadHome:-4.5,marketTotal:224};
 const m=marketPicks("NBA",12,{champion,blend});
 assert.deepEqual(m.moneyline,{side:"home",prob:0.69,model:"blend-v1"});
 assert.equal(m.spread.side,"home");assert.equal(m.spread.ourLine,-9);assert.equal(m.spread.edge,4.5);assert.equal(m.spread.play,true);
 assert.ok(m.spread.prob>0.5&&m.spread.prob<0.6,"cover "+m.spread.prob);
 assert.equal(m.total.side,"over");assert.equal(m.total.edge,8);assert.equal(m.total.play,true);
 assert.ok(m.total.prob>0.5&&m.total.prob<0.6);
 assert.equal(m.strong,false);assert.equal(m.play,true);
 const g=marketPicks("NBA",12,{champion,blend,gametime:{...blend,model:"gametime-v1",homeProb:0.72}});
 assert.equal(g.moneyline.model,"gametime-v1");assert.equal(g.strong,true);
 const nhl=marketPicks("NHL",2.4,{champion:{model:"power-v3",margin:0.4,total:6.1,homeProb:0.6,spreadHome:-1.5,marketTotal:6.5},marketHomeProb:0.52});
 assert.equal(nhl.play,true);assert.equal(nhl.spread.play,false);
 assert.equal(marketPicks("NBA",12,{}).moneyline,null);
});
