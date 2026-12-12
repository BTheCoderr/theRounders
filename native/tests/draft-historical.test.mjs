import test from "node:test";import assert from "node:assert/strict";
import data from "../app/draft/historical.generated.ts";
import {players,positions,offer,simulate,draftRulesVersion,franchiseNames} from "../app/draft/engine.ts";
import {encodeChallenge,decodeChallenge} from "../app/draft/challenge.ts";
test("historical data matches archive",()=>{assert.equal(data.players.length,30774);assert.equal(new Set(data.players.map(p=>p.athleteId)).size,5474);assert.equal(new Set(data.players.map(p=>p.teamName)).size,96);assert.equal(draftRulesVersion,8);assert.ok(players.every(p=>p.athleteId&&p.season&&franchiseNames[p.team]&&!p.id.startsWith("rd-")))});
test("100 complete drafts have unique athletes and replay",()=>{for(let seed=0;seed<100;seed++){const roster=[];for(let i=0;i<5;i++){const choices=offer(seed,i,false,roster);assert.equal(choices.length,3);assert.ok(choices.every(p=>p.position===positions[i]&&!roster.some(q=>q.athleteId===p.athleteId)));roster.push(choices[0])}assert.equal(new Set(roster.map(p=>p.athleteId)).size,5);assert.deepEqual(decodeChallenge(encodeChallenge(seed,null,roster))?.roster,roster);assert.equal(simulate(roster,seed).results.length,82)}});
