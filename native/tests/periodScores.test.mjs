import test from "node:test";
import assert from "node:assert/strict";
import {parsePeriodScores} from "../lib/results/espnSchedule.ts";

const ev=(id,hl,al,hs,as,state="post")=>({id,date:"2026-12-03T00:00:00Z",season:{type:2},status:{type:{state,completed:state==="post"}},
 competitions:[{competitors:[
  {homeAway:"home",score:String(hs),team:{id:"1",displayName:"Home"},linescores:hl.map((v,i)=>({value:v,period:i+1}))},
  {homeAway:"away",score:String(as),team:{id:"2",displayName:"Away"},linescores:al.map((v,i)=>({displayValue:String(v),period:i+1}))}]}]});

test("period scores: quarters and overtime kept in order, only when they add up to the final",()=>{
 const [g]=parsePeriodScores([ev("1",[30,25,28,22,10],[27,31,20,27,8],115,113)]);
 assert.deepEqual(g.homePeriods,[30,25,28,22,10]);assert.deepEqual(g.awayPeriods,[27,31,20,27,8]);assert.equal(g.homeScore,115);
 // Periods that don't sum to the final (partial feed) are dropped; so are games not yet final.
 assert.equal(parsePeriodScores([ev("2",[30,25],[20,20],100,90)]).length,0);
 assert.equal(parsePeriodScores([ev("3",[30],[20],30,20,"in")]).length,0);
 assert.equal(parsePeriodScores([ev("4",[],[],0,0)]).length,0);
});
