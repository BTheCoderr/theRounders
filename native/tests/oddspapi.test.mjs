import test from "node:test";
import assert from "node:assert/strict";
import {marketIdsIn,compactMarkets} from "../lib/providers/oddspapiMarkets.ts";

test("market ids come from every bookmaker and fixture in stored odds",()=>{
 const odds=[{bookmakerOdds:{pinnacle:{markets:{"111680":{},"101":{}}}}},{bookmakerOdds:{pinnacle:{markets:{"111692":{}}}}},{}];
 assert.deepEqual([...marketIdsIn(odds)].sort(),["101","111680","111692"]);
});
test("the market list keeps only markets we have odds for; an unknown shape is flagged with a sample",()=>{
 const list=[{marketId:111680,marketName:"Player Points"},{marketId:5,marketName:"Soccer thing"},{id:"101",name:"Moneyline"}];
 const c=compactMarkets(list,new Set(["111680","101"]));
 assert.equal(c.total,3);assert.equal(c.kept,2);assert.deepEqual(c.markets.map(m=>m.marketId??m.id),[111680,"101"]);assert.equal(c.sample,undefined);
 const odd=compactMarkets({"111680":{name:"x"}},new Set(["111680"]));
 assert.equal(odd.kept,0);assert.ok(odd.sample);
});
