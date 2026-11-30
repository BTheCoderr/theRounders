import test from "node:test";
import assert from "node:assert/strict";
import {parseCollegeLines,bookSpread,matchArchive} from "../lib/providers/collegeLines.ts";
import {spendPolicy,decideSpend} from "../lib/providers/spend.ts";
import {runBacktest} from "../lib/engine/backtest.ts";

const cfbd=[{id:401,season:2025,seasonType:"regular",week:10,startDate:"2025-11-08T17:00:00.000Z",homeTeam:"Ohio State",awayTeam:"Purdue",homeScore:41,awayScore:10,
 lines:[{provider:"DraftKings",spread:-28.5,formattedSpread:"Ohio State -28.5",spreadOpen:-27.5,overUnder:52.5,overUnderOpen:51.5,homeMoneyline:-5000,awayMoneyline:1800},
  {provider:"Bovada",spread:-29.5,formattedSpread:"Ohio State -29.5",overUnder:53.5},
  {provider:"bad sign",spread:28.5,formattedSpread:"Ohio State -28.5",overUnder:null}]},
 {id:402,startDate:"2025-11-08T20:00:00.000Z",homeTeam:"Miami (OH)",awayTeam:"Ohio",lines:[{provider:"X",spread:3,formattedSpread:"Ohio -3",overUnder:44}]},
 {id:403,startDate:"bad",homeTeam:"A",awayTeam:"B",lines:[{spread:-1}]}];

test("college lines: sign-checked median across books",()=>{
 const l=parseCollegeLines(cfbd,"NCAAF");
 assert.equal(l.length,2);
 assert.equal(l[0].spreadHome,-29);assert.equal(l[0].total,53);assert.equal(l[0].books,2);assert.equal(l[0].homeMoneyline,-5000);assert.equal(l[0].spreadOpen,-27.5);
 assert.equal(l[1].spreadHome,3);
 assert.equal(bookSpread({spread:-3,homeMoneyline:150,awayMoneyline:-170},"A","B","NCAAM"),null);
 assert.equal(bookSpread({spread:-3,homeMoneyline:-150,awayMoneyline:130},"A","B","NCAAM"),-3);
 assert.deepEqual(parseCollegeLines({error:1},"NCAAF"),[]);
});
test("college lines: matched to archive games by day and both names, swaps detected",()=>{
 const games=[{occurredAt:"2025-11-08T17:00:00+00:00",eventId:"9",home:"Ohio State Buckeyes",away:"Purdue Boilermakers",espnHome:"Ohio State Buckeyes",espnAway:"Purdue Boilermakers"},
  {occurredAt:"2025-11-08T20:00:00+00:00",eventId:"10",home:"Ohio Bobcats",away:"Miami (OH) RedHawks",espnHome:"Ohio Bobcats",espnAway:"Miami (OH) RedHawks"},
  {occurredAt:"2025-11-08T20:00:00+00:00",eventId:"11",home:"Miami Hurricanes",away:"Ohio State Buckeyes",espnHome:"Miami Hurricanes",espnAway:"Ohio State Buckeyes"}];
 const l=parseCollegeLines(cfbd,"NCAAF");
 assert.deepEqual(matchArchive(l[0],games),{game:games[0],swapped:false});
 const m=matchArchive(l[1],games);assert.equal(m.game.eventId,"10");assert.equal(m.swapped,true);
 assert.equal(matchArchive({...l[0],startsAt:"2025-11-20T17:00:00Z"},games),null);
});
test("spend policies for the new feeds stay inside the free quotas",()=>{
 const c=spendPolicy("cfbd",{CFBD_API_KEY:"x"});assert.equal(c.enabled,true);
 assert.equal(decideSpend(c,{monthUsed:800,dayUsed:0,lastRemaining:null},1).allow,false);
 const o=spendPolicy("oddspapi",{ODDSPAPI_API_KEY:"x"});
 assert.equal(decideSpend(o,{monthUsed:199,dayUsed:0,lastRemaining:null},1).allow,true);
 assert.equal(decideSpend(o,{monthUsed:200,dayUsed:0,lastRemaining:null},1).allow,false);
 assert.equal(decideSpend(o,{monthUsed:0,dayUsed:10,lastRemaining:null},1).allow,false);
 assert.equal(spendPolicy("oddspapi",{}).enabled,false);
});
test("backtest grades models against stored closing lines and learns blend weights",()=>{
 let seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const teams=Array.from({length:10},(_,i)=>"T"+i);const r=Object.fromEntries(teams.map(t=>[t,(rnd()-0.5)*14]));
 const rows=[],lines=new Map();const t0=Date.UTC(2023,8,1);
 for(let d=0;d<700;d+=2){const sh=[...teams].sort(()=>rnd()-0.5);
  for(let i=0;i<sh.length;i+=2){const home=sh[i],away=sh[i+1];const m=r[home]-r[away]+2.5+(rnd()-0.5)*24;
   const date=new Date(t0+d*86400000).toISOString();const hs=Math.max(0,Math.round(30+m/2)),as=Math.max(0,Math.round(30-m/2));
   rows.push({date,team:home,opponent:away,teamScore:hs,opponentScore:as===hs?as+1:as,location:"home"});
   lines.set(`${date}|${home}|${away}`,{spreadHome:-(r[home]-r[away]+2.5),total:60});}}
 const rep=runBacktest(rows,"NCAAF",new Date(t0+701*86400000),{maxWeeks:60,models:["power-v2"],lines});
 assert.ok(rep.market.games>100);
 const a=rep.market.ats["power-v2"];assert.ok(a.wins+a.losses>100);
 assert.ok(rep.market.blendWeights["power-v2"].games>100);
 assert.ok(rep.market.blendWeights["power-v2"].weight<0.35,"a perfect market should pull the weight down");
 assert.equal(runBacktest(rows,"NCAAF",new Date(t0+701*86400000),{maxWeeks:5,models:["power-v2"]}).market,undefined);
});
