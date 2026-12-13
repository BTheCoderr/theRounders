import assert from "node:assert/strict";
import {seasonGrade} from "../native/app/draft/seasonGrade.ts";
assert.equal(seasonGrade(50,true).letter,"S");
assert.equal(seasonGrade(50,true).target,"Won the league championship with 50 regular-season wins.");
assert.equal(seasonGrade(70,true).letter,"S+");
assert.equal(seasonGrade(65,false).label,"Elite regular season");
assert.match(seasonGrade(65,false).target,/without a championship/);
assert.match(seasonGrade(25,false).target,/25–57/);
console.log("Season grade descriptions passed");
