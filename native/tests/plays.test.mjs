import test from "node:test";
import assert from "node:assert/strict";
import {decidePlay,gradePlay,PLAYS_RULE,EDGE_THRESHOLD} from "../lib/engine/plays.ts";

test("NFL decisions use the Chapter 22 star system",()=>{
 // We make the home team a 7.5-point favorite; the market has it -4.5: 5+6+7 = 14% -> 2.5 stars on the home side.
 const d=decidePlay("NFL",7.5,-4.5);
 assert.equal(d.side,"home");assert.equal(d.edge,3);assert.equal(d.differentialPercent,14);assert.equal(d.stars,2.5);assert.equal(d.units,2.5);assert.ok(d.isPlay);
 // A small gap that only touches low-value numbers is no play.
 const n=decidePlay("NFL",4.4,-4.1);assert.equal(n.isPlay,false);assert.equal(n.units,0);
 // We like the visitor: market home -6, we have home by 2.
 const a=decidePlay("NFL",2,-6);assert.equal(a.side,"away");assert.ok(a.isPlay);
});
test("other spread sports use the documented gap threshold; NHL/MLB are recorded only",()=>{
 assert.equal(EDGE_THRESHOLD.NBA,3);
 assert.equal(decidePlay("NBA",-1,-4.5).isPlay,true);                  // gap 3.5 toward the visitor
 assert.equal(decidePlay("NBA",-1,-4.5).side,"away");
 assert.equal(decidePlay("NCAAM",6,-4).isPlay,false);                   // gap 2
 const h=decidePlay("NHL",1.2,-1.5);assert.equal(h.isPlay,false);assert.match(h.method,/recorded only/);
 assert.equal(decidePlay("NBA",3,null),null);
 assert.equal(PLAYS_RULE,"plays-v2");
});
test("grading against the decision line, pushes and closing line value",()=>{
 // Home -3 taken; home wins by 7: win at -110 (+0.909 per unit); close moved to -4 (+1 CLV).
 assert.deepEqual(gradePlay({side:"home",units:2,spreadHome:-3},27,20,-4),{atsResult:"win",unitsWon:1.818,clvPoints:1});
 // Away +3 taken (home -3); home wins by 3: push, no units; close -2.5 means away got the better number? No: away +3 vs close +2.5 -> +0.5.
 assert.deepEqual(gradePlay({side:"away",units:1,spreadHome:-3},20,17,-2.5),{atsResult:"push",unitsWon:0,clvPoints:0.5});
 // Away +3, home wins by 10: loss of the full stake; no close captured.
 assert.deepEqual(gradePlay({side:"away",units:1.5,spreadHome:-3},30,20,null),{atsResult:"loss",unitsWon:-1.5,clvPoints:null});
});
test("only a line captured within 30 minutes of the start counts as the close",async()=>{
 const {isClosingCapture}=await import("../lib/engine/plays.ts");
 const start="2026-12-05T00:00:00Z";
 assert.equal(isClosingCapture("2026-12-04T23:50:00Z",start),true);
 assert.equal(isClosingCapture("2026-12-04T23:00:00Z",start),false,"an hour early is not a close");
 assert.equal(isClosingCapture("2026-12-05T00:05:00Z",start),false,"after the start is not a pregame line");
});
