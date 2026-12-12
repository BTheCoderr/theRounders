import test from "node:test";
import assert from "node:assert/strict";
import {mergeRecord,parseRecords,career,streaks,achievements} from "../app/draft/records.ts";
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

test("daily streaks deduplicate days, handle gaps and UTC date boundaries",()=>{
 const days=["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"];
 const rows=days.map(day=>({...base,id:day,day}));
 assert.deepEqual(streaks([...rows,rows[0]],"2027-01-04"),{current:7,best:7});
 assert.deepEqual(streaks(rows,"2027-01-05"),{current:0,best:7});
 assert.ok(achievements(rows,"2027-01-05").find(a=>a.id==="streak").earned);
 assert.equal(streaks([{...base,day:"2027-02-30"}],"2027-03-02").best,0);
});
test("achievements use recorded results and tolerate older records",()=>{
 const row={...base,defense:92,wins:82,overall:91};
 const parsed=parseRecords(JSON.stringify([row]));
 assert.equal(parsed[0].defense,92);
 for(const id of ["first","title","hot","perfect","defense","team"])assert.ok(achievements(parsed,base.day).find(a=>a.id===id).earned);
 assert.equal(achievements([base],base.day).find(a=>a.id==="defense").earned,false);
});
