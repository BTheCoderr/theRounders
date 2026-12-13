import test from "node:test";import assert from "node:assert/strict";
import {dynastySetups,createHistoricalDynasty,dynastyCap,market,payroll,salary,sign,playYear,activePlayer,parseDynasty,serializeDynasty} from "../app/draft/dynasty.ts";
import {positions,playerRating} from "../app/draft/engine.ts";
test("historical franchise setup and era-limited free agency replay",()=>{
 const options=dynastySetups();assert.ok(options.length>500);
 const setup=options.find(s=>s.team==="Chicago Bulls"&&s.season===1996);assert.ok(setup);
 let d=createHistoricalDynasty(42,setup);
 assert.ok(d.roster.map(activePlayer).every(p=>p.team===setup.team&&p.season===setup.season));assert.deepEqual(d.roster.map(c=>activePlayer(c).position),positions);
 assert.ok(payroll(d)<=dynastyCap(d));assert.deepEqual(parseDynasty(serializeDynasty(d)),d);
 for(let i=0;i<10;i++){const offers=market(d,"PG");assert.ok(offers.length>=3);assert.ok(offers.every(p=>p.era===setup.era&&p.position==="PG"&&!d.roster.some(c=>activePlayer(c).athleteId===p.athleteId)));assert.deepEqual(offers,market(d,"PG"));const affordable=offers.find(p=>payroll(d)-d.roster[0].salary+salary(p)<=dynastyCap(d));if(affordable)d=sign(d,"PG",affordable.id);d=playYear(d);assert.ok(payroll(d)<=dynastyCap(d));assert.deepEqual(parseDynasty(serializeDynasty(d)),d)}
 assert.equal(d.history.length,10);
});
