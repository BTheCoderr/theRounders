import assert from "node:assert/strict";
import {upgradeCost,costs,difficulties,gmLevel,earnedAchievements} from "../native/app/draft/franchiseProgressionV2.ts";
for(const kind of Object.keys(costs) as (keyof typeof costs)[]){
 assert.equal(upgradeCost(kind,0),costs[kind]);
 for(let level=1;level<5;level++)assert.ok(upgradeCost(kind,level)>upgradeCost(kind,level-1));
 assert.throws(()=>upgradeCost(kind,5));
}
assert.ok(difficulties.legend.salaryCap<difficulties.rookie.salaryCap);
assert.ok(difficulties.legend.maxMoves<difficulties.rookie.maxMoves);
assert.equal(gmLevel(0).level,1);
assert.equal(gmLevel(100).level,2);
assert.equal(gmLevel(300).level,3);
const win={wins:60,losses:22,champion:true},loss={wins:50,losses:32,champion:false};
assert.deepEqual(earnedAchievements([win,loss,win],0),["firstRing"]);
assert.deepEqual(earnedAchievements([win,win,win],100),["firstRing","backToBack","threePeat","basketballGenius"]);
assert.ok(earnedAchievements([{wins:82,losses:0,champion:false}],0).includes("untouchables"));
assert.throws(()=>earnedAchievements([{wins:83,losses:0,champion:true}],0));
console.log("Franchise progression assertions passed");
