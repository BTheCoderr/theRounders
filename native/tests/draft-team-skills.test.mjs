import test from "node:test";
import assert from "node:assert/strict";
import {draftBoard,teamSkillScore,boardValue,boardSorts} from "../app/draft/draftBoard.ts";
const p={id:"a",athleteId:"a",name:"Example A",team:"Example",era:"2020–2026",position:"PG",overall:99,offense:70,defense:70,spacing:70,creation:70};
const q={...p,id:"b",athleteId:"b",name:"Example B",position:"C",overall:85,offense:95,defense:95,spacing:95,creation:95};
test("team skills sort reflects weighted attributes without changing OVR or canonical offers",()=>{
 const input=[p,q];assert.ok(boardSorts.includes("fit"));assert.equal(draftBoard(input,"","all","rating")[0].id,"a");assert.equal(draftBoard(input,"","all","fit")[0].id,"b");assert.ok(Math.abs(teamSkillScore(q)-95)<1e-9);assert.equal(boardValue(p,"rating"),99);assert.deepEqual(input,[p,q]);assert.equal(draftBoard(input,"","PG","fit")[0].id,"a");
});
