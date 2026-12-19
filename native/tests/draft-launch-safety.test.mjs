import test from "node:test";
import assert from "node:assert/strict";
import {utcDay,validDay} from "../app/draft/clock.ts";
import {parseRecords} from "../app/draft/records.ts";
import {freshProgress,quizReward} from "../app/draft/progression.ts";
test("daily challenges use calendar-valid UTC days",()=>{
 assert.equal(utcDay(new Date("2026-12-12T23:59:59Z")),"2026-12-12");
 assert.equal(utcDay(new Date("2026-12-13T00:00:00Z")),"2026-12-13");
 for(const d of ["2026-02-29","2026-13-01","2026-04-31","",null,20261212])assert.equal(validDay(d),false);
 assert.equal(validDay("2028-02-29"),true);
 assert.deepEqual(quizReward(freshProgress(),"2026-02-30","rookie",8,12),freshProgress());
});
test("malformed local records are filtered while valid records survive",()=>{
 const r={id:"valid",mode:"classic",day:"2026-12-12",wins:62,overall:88,champion:false,players:["A","B","C","D","E"]};
 const invalid=[{...r,id:""},{...r,id:"x".repeat(501)},{...r,id:"bad-date",day:"2026-02-30"},{...r,id:"bad-player",players:["A","B","C","D",""]}];
 assert.deepEqual(parseRecords(JSON.stringify([...invalid,r,r])),[r]);
});
