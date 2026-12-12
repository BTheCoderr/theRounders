import test from "node:test";
import assert from "node:assert/strict";
import {players,franchiseNames} from "../app/draft/engine.ts";
import {historicalLocation,historicalLocations,independentNotice} from "../app/draft/identity.ts";
test("historical roster location labels cover every franchise and do not use full club marks",()=>{
 for(const player of players){assert.ok(historicalLocations[player.team]);assert.notEqual(historicalLocation(player.team),franchiseNames[player.team])}
 assert.notEqual(historicalLocation("LAL"),historicalLocation("LAC"));
 assert.notEqual(historicalLocation("CHH"),historicalLocation("CHA"));
 assert.equal(historicalLocation("unknown"),"Historical club");
 assert.match(independentNotice,/No league, team or athlete endorsement/);
});
