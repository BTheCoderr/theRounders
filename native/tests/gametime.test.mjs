import test from "node:test";
import assert from "node:assert/strict";
import {learnTotalWeight,blendGame,BLEND_PRIOR_WEIGHT} from "../lib/engine/blend.ts";
import {parseEspnInjuries} from "../lib/results/espnInjuries.ts";
import {championFor} from "../lib/engine/promotion.ts";

test("totals weight learns toward the market when our totals miss more",()=>{
 assert.equal(learnTotalWeight([]).weight,BLEND_PRIOR_WEIGHT);
 let seed=4;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const rows=Array.from({length:2000},()=>{const truth=200+(rnd()-0.5)*40;return {modelTotal:truth+8+(rnd()-0.5)*20,marketTotal:truth+(rnd()-0.5)*6,finalTotal:truth+(rnd()-0.5)*20};});
 assert.ok(learnTotalWeight(rows).weight<0.2);
 const g=blendGame("NBA",{margin:6,total:230,prob:0.7},{spreadHome:-4,total:220,homeProb:0.62},0.5,12,0.1);
 assert.equal(g.total,221);assert.equal(g.margin,5);
});
test("ESPN injuries: rows need a player id and a status",()=>{
 const r=parseEspnInjuries({injuries:[{displayName:"Boston Celtics",injuries:[
  {status:"Out",shortComment:"Knee",athlete:{id:"123",displayName:"A Player",position:{abbreviation:"F"}},date:"2026-11-29T18:00Z",details:{returnDate:"2026-12-05"}},
  {status:"",athlete:{id:"9"}},{status:"Out"}]}]});
 assert.equal(r.length,1);assert.equal(r[0].team,"Boston Celtics");assert.equal(r[0].status,"Out");assert.equal(r[0].returnDate,"2026-12-05");assert.equal(r[0].hash.length,32);
 assert.deepEqual(parseEspnInjuries({}),[]);
});
test("champions follow the 2026-11-30 backtest",()=>{
 assert.equal(championFor("NBA",{}),"power-v3");assert.equal(championFor("NFL",{}),"ensemble");
 assert.equal(championFor("NCAAM",{}),"power-v2");assert.equal(championFor("NHL",{ROUNDERS_CHAMPION_NHL:"gametime-v1"}),"gametime-v1");
});
