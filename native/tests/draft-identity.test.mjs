import test from "node:test";
import assert from "node:assert/strict";
import {players,franchiseNames,draftRulesVersion} from "../app/draft/engine.ts";
import {historicalLocation,historicalLocations,independentNotice} from "../app/draft/identity.ts";
test("fictional roster and club identities are complete and unique",()=>{
 assert.equal(players.length,2560);assert.equal(new Set(players.map(p=>p.name)).size,2560);
 assert.equal(new Set(Object.values(historicalLocations)).size,Object.keys(historicalLocations).length);
 for(const p of players){assert.match(p.team,/^F\d{2}$/);assert.equal(historicalLocation(p.team),franchiseNames[p.team]);assert.ok(historicalLocations[p.team])}
 assert.equal(historicalLocation("unknown"),"Fictional club");assert.match(independentNotice,/No league, team or athlete endorsement/);assert.equal(draftRulesVersion,6);
});
