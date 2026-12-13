import test from "node:test";import assert from "node:assert/strict";
import {draftGrade,grade,positions,players,playerRating,draftRulesVersion,simulate,offer} from "../app/draft/engine.ts";
test("peak Garnett is rated above peak Conley in historical season cards",()=>{
 const peak=name=>Math.max(...players.filter(p=>p.name===name&&(p.season??0)<=2026).map(playerRating));
 assert.equal(peak("Kevin Garnett"),99);assert.equal(peak("Mike Conley"),90);assert.ok(peak("Kevin Garnett")>peak("Mike Conley"));
});
test("draft team strength accounts for selected season impact while preserving Dynasty grade",()=>{
 const roster=positions.map((position,i)=>({id:"fixture-"+i,athleteId:"fixture-"+i,name:"Fixture",team:"Fixture",era:"2020–2026",position,offense:80,defense:80,spacing:80,creation:80,overall:70}));
 const stars=roster.map(p=>({...p,overall:95}));
 assert.deepEqual(grade(roster),grade(stars));
 assert.ok(draftGrade(stars).offense>draftGrade(roster).offense);
 assert.ok(draftGrade(stars).defense>draftGrade(roster).defense);
 assert.ok(draftGrade(stars).overall>draftGrade(roster).overall);
 assert.equal(draftRulesVersion,15);
});
test("version 15 draft results use the calibrated team grade and remain deterministic",()=>{
 const roster=[];for(let i=0;i<5;i++)roster.push(offer(42,i,false,roster,"classic")[0]);
 const expected=draftGrade(roster),out=simulate(roster,42,null,"classic");
 for(const key of ["offense","defense","spacing","creation","chemistry","overall"])assert.equal(out[key],expected[key]);
 assert.equal(out.wins+out.losses,82);assert.deepEqual(simulate(roster,42,null,"classic"),out);
});
