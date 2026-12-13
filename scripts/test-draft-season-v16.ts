import assert from "node:assert/strict";
import {seasonV16} from "../native/app/draft/seasonV16.ts";
import type {TeamSkills} from "../native/app/draft/possessionsV16.ts";
const team=(n:number):TeamSkills=>({offense:n,defense:n,spacing:n,creation:n,scoring:n,finishing:n,perimeterDefense:n,interiorDefense:n,rebounding:n});
const opponents=Array.from({length:7},(_,i)=>({id:"fixture-"+i,skills:team(74+i*2)}));
const rules={seed:123,games:12,opponents,playoffSlots:4};
const result=seasonV16(team(85),rules);
assert.deepEqual(result,seasonV16(team(85),rules));
assert.deepEqual(result,seasonV16(team(85),{...rules,opponents:[...opponents].reverse()}));
assert.equal(result.wins+result.losses,12);
assert.equal(result.games.length,12);
assert.equal(result.games.filter(g=>g.won).length,result.wins);
assert.equal(new Set(result.series.map(s=>s.opponent)).size,result.series.length);
for(const s of result.series){
 assert.equal(s.wins+s.losses,s.games.length);
 assert.ok(s.wins===4||s.losses===4);
 assert.ok(s.games.length>=4&&s.games.length<=7);
}
assert.throws(()=>seasonV16(team(85),{...rules,opponents:[]}));
assert.throws(()=>seasonV16(team(85),{...rules,games:83}));
console.log("V16 season regression assertions passed",result.wins,result.rank,result.champion);
