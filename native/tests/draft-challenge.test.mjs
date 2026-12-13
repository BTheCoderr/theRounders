import test from "node:test";
import assert from "node:assert/strict";
import {positions,offer,simulate,draftRulesVersion} from "../app/draft/engine.ts";
import {encodeChallenge,decodeChallenge,compareScores} from "../app/draft/challenge.ts";
test("challenge links reconstruct eligible rosters and reproducible scores",()=>{
 for(let seed=0;seed<200;seed++){
  const reroll=seed%6===5?null:seed%5;
  const roster=[];for(let i=0;i<5;i++)roster.push(offer(seed,i,reroll===i,roster)[0]);
  const code=encodeChallenge(seed,reroll,roster);
  assert.deepEqual(decodeChallenge(code),{seed,reroll,roster,pool:"alltime"});
  const result=simulate(roster,seed,reroll);
  assert.equal(compareScores(result,result),"tie");
  const parts=code.split(".");parts[3]="not-a-player";
  assert.equal(decodeChallenge(parts.join(".")),null);
  parts[0]="0";assert.equal(decodeChallenge(parts.join(".")),null);
  assert.equal(decodeChallenge(code.replace(/^\d+\./,"3.")),null);
 }
 for(const bad of ["","abc","x".repeat(513),draftRulesVersion+".4294967296.-1.a.b.c.d.e",draftRulesVersion+".1.5.a.b.c.d.e"])assert.equal(decodeChallenge(bad),null);
});
test("challenge scoring prioritizes titles, wins, then overall",()=>{
 const score=(champion,wins,overall)=>({postseason:{champion},wins,overall});
 assert.equal(compareScores(score(true,45,80),score(false,70,95)),"win");
 assert.equal(compareScores(score(false,45,80),score(false,46,70)),"loss");
 assert.equal(compareScores(score(false,45,81),score(false,45,80)),"win");
});
