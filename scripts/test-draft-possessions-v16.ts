import assert from "node:assert/strict";
import {simulatePossessionsV16,type TeamSkills} from "../native/app/draft/possessionsV16.ts";
const base:TeamSkills={offense:80,defense:80,spacing:80,creation:80,scoring:80,finishing:80,perimeterDefense:80,interiorDefense:80,rebounding:80};
const result=simulatePossessionsV16(base,base,123);
assert.deepEqual(result,simulatePossessionsV16(base,base,123));
assert.throws(()=>simulatePossessionsV16({...base,spacing:NaN},base,1));
for(let seed=0;seed<100;seed++){
 const game=simulatePossessionsV16(base,base,seed,"balanced",{threeRate:0});
 for(const t of [game.home,game.away]){
  assert.equal(t.threeA,0);
  assert.equal(t.points,2*t.fgm+t.threeM+t.ftm);
  assert.ok(t.fgm<=t.fga && t.ftm<=t.fta && t.threeM<=t.threeA);
 }
}
function aggregate(team:TeamSkills){
 let wins=0,oreb=0,turnovers=0,threeM=0;
 for(let seed=0;seed<1000;seed++){
  const g=simulatePossessionsV16(team,base,seed);
  wins+=Number(g.winner==="home");oreb+=g.home.oreb;turnovers+=g.home.turnovers;threeM+=g.home.threeM;
 }
 return {wins,oreb,turnovers,threeM};
}
const normal=aggregate(base),shooter=aggregate({...base,spacing:99}),rebounder=aggregate({...base,rebounding:99}),creator=aggregate({...base,creation:99});
assert.ok(shooter.threeM>normal.threeM);
assert.ok(rebounder.oreb>normal.oreb);
assert.ok(creator.turnovers<normal.turnovers);
console.log({normal,shooter,rebounder,creator});
