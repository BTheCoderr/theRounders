import test from "node:test";
import assert from "node:assert/strict";
import {parsePlayerBox} from "../lib/results/espnBox.ts";
import {leagueRates,opponentFactors,projectTeam,overProbability} from "../lib/engine/props.ts";

const summary={boxscore:{players:[
 {team:{id:"2",displayName:"Boston Celtics"},statistics:[{keys:["minutes","points","fieldGoalsMade-fieldGoalsAttempted","threePointFieldGoalsMade-threePointFieldGoalsAttempted","rebounds","assists","steals","blocks","turnovers"],
  labels:["MIN","PTS","FG","3PT","REB","AST","STL","BLK","TO"],
  athletes:[{athlete:{id:"10",displayName:"A Star",position:{abbreviation:"F"}},starter:true,stats:["36","31","11-20","4-9","8","5","1","0","3"]},
   {athlete:{id:"11",displayName:"Bench Guy"},didNotPlay:true,stats:[]},
   {athlete:{id:"12",displayName:"Zero Min"},stats:["0","0","0-0","0-0","0","0","0","0","0"]}]}]},
 {team:{id:"18",displayName:"New York Knicks"},statistics:[{labels:["MIN","FG","3PT","FT","OREB","DREB","REB","AST","STL","BLK","TO","PF","+/-","PTS"],
  athletes:[{athlete:{id:"20",displayName:"K Guard"},starter:true,stats:["34","9-18","3-7","4-4","1","3","4","7","2","0","2","3","+5","25"]}]}]}]}};
test("ESPN player box: values by column key or label, DNP and zero-minute rows skipped",()=>{
 const r=parsePlayerBox(summary);
 assert.equal(r.length,2);
 assert.deepEqual({pts:r[0].pts,reb:r[0].reb,ast:r[0].ast,fg3m:r[0].fg3m,min:r[0].minutes,team:r[0].teamId},{pts:31,reb:8,ast:5,fg3m:4,min:36,team:"2"});
 assert.deepEqual({pts:r[1].pts,reb:r[1].reb,ast:r[1].ast,fg3m:r[1].fg3m},{pts:25,reb:4,ast:7,fg3m:3});
 assert.deepEqual(parsePlayerBox({}),[]);
});
function season(){
 const rows=[];const t0=Date.UTC(2026,9,22);
 for(let g=0;g<20;g++){const at=new Date(t0+g*2*86400000).toISOString(),ev="e"+g,opp=g%2?"B":"C";
  rows.push({playerId:"star",name:"Star",teamId:"A",gameAt:at,minutes:35,pts:28+(g%5),reb:7,ast:6,fg3m:3,opponentId:opp,eventId:ev});
  rows.push({playerId:"wing",name:"Wing",teamId:"A",gameAt:at,minutes:30,pts:14,reb:5,ast:2,fg3m:2,opponentId:opp,eventId:ev});
  rows.push({playerId:"bench",name:"Bench",teamId:"A",gameAt:at,minutes:18,pts:6,reb:3,ast:1,fg3m:1,opponentId:opp,eventId:ev});
  rows.push({playerId:"opp",name:"Opp",teamId:opp,gameAt:at,minutes:34,pts:20,reb:6,ast:4,fg3m:2,opponentId:"A",eventId:ev});}
 return rows;
}
test("props projection: minutes x rate, shrunk to league; outs redistribute minutes",()=>{
 const rows=season(),league=leagueRates(rows),opp=opponentFactors(rows);
 const at=new Date(Date.UTC(2026,11,1));
 const p=projectTeam(rows,"A",opp.get("B"),league,[],at);
 const star=p.find(x=>x.playerId==="star"&&x.stat==="pts");
 assert.ok(star.minutes>34&&star.minutes<36,"minutes "+star.minutes);
 assert.ok(star.projection>24&&star.projection<32,"pts "+star.projection);
 assert.ok(star.sd>=Math.sqrt(star.projection),"sd floor");
 const pra=p.find(x=>x.playerId==="star"&&x.stat==="pra");assert.ok(pra.projection>35);
 const out=projectTeam(rows,"A",opp.get("B"),league,["Star"],at);
 assert.equal(out.some(x=>x.playerId==="star"),false);
 const wing=out.find(x=>x.playerId==="wing"&&x.stat==="pts"),wing0=p.find(x=>x.playerId==="wing"&&x.stat==="pts");
 assert.ok(wing.minutes>=wing0.minutes+9&&wing.minutes<=40,"wing absorbs minutes, capped at 40");
 assert.ok(projectTeam(rows,"A",undefined,league,[],new Date(Date.UTC(2026,9,23))).length===0,"needs 5 games of history");
});
test("over/under probability with whole-number counts",()=>{
 assert.ok(Math.abs(overProbability(25,6,24.5)-0.533)<0.01);
 assert.ok(Math.abs(overProbability(25,6,25)-0.5)<0.01,"whole line excludes push, symmetric at the mean");
 assert.ok(overProbability(30,5,24.5)>0.85&&overProbability(20,5,24.5)<0.2);
});
