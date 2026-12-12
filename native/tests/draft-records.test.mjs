import test from "node:test";
import assert from "node:assert/strict";
import {mergeRecord,parseRecords,career} from "../app/draft/records.ts";
const base={id:"one",mode:"daily",day:"2026-12-12",wins:55,overall:88,champion:true,players:["A","B","C","D","E"]};
test("records roundtrip, deduplicate, and track daily best",()=>{
 const history=mergeRecord([],base);
 assert.deepEqual(mergeRecord(history,base),history);
 const next=mergeRecord(history,{...base,id:"two",mode:"classic",wins:70,champion:false});
 assert.deepEqual(parseRecords(JSON.stringify(next)),next);
 assert.deepEqual(career(next,base.day),{played:2,championships:1,best:70,dailyBest:55});
 assert.equal(career(next,"2026-12-13").dailyBest,null);
});
test("bad storage is safe, malformed rows and duplicates rejected, history capped",()=>{
 assert.deepEqual(parseRecords("{"),[]);
 assert.deepEqual(parseRecords(JSON.stringify([null,{...base,wins:83},base,base])),[base]);
 let records=[];for(let i=0;i<250;i++)records=mergeRecord(records,{...base,id:String(i)});
 assert.equal(records.length,200);assert.equal(records[0].id,"249");
});
