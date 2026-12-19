import assert from "node:assert/strict";
import {draftRound,type Player,type DraftPool} from "../native/app/draft/engine.ts";
import {rotateFranchise,type RotationCandidate} from "../native/app/draft/franchiseRotation.ts";
import {encodeChallenge,decodeChallenge} from "../native/app/draft/challenge.ts";
import {serializeDraft,parseDraft} from "../native/app/draft/savedDraft.ts";
const fixture=Array.from({length:8},(_,e)=>Array.from({length:12},(_,f)=>({era:"era"+e,franchise:"team"+f}))).flat();
for(let seed=0;seed<10000;seed++){
 const previous:RotationCandidate[]=[];
 for(let round=0;round<5;round++){
  const a=rotateFranchise(fixture,previous,seed,round)!;
  const b=rotateFranchise(fixture,previous,seed,round,true)!;
  assert.notEqual(a.franchise,b.franchise);
  assert.deepEqual(a,rotateFranchise([...fixture].reverse(),previous,seed,round));
  const pick=seed%2===0?a:b;
  assert.ok(!previous.some(p=>p.franchise===pick.franchise));
  previous.push(pick);
 }
}
let completed=0;
for(const version of [15,17])for(const pool of ["classic","alltime","oldschool"] as DraftPool[])for(const seed of [42,173,20261213,987654321]){
 const roster:Player[]=[];
 for(let round=0;round<5;round++){
  const draw=draftRound(seed,round,round===2,roster,pool,version);
  if(!draw&&version===15)break; // legacy sparse-era behavior is retained
  assert.ok(draw,"new draft must offer a player");
  const pick=draw.choices[0];assert.ok(pick);
  assert.ok(!roster.some(p=>p.position===pick.position||(p.athleteId??p.id)===(pick.athleteId??pick.id)));
  roster.push(pick);
  const save={rulesVersion:version,seed,roster,rerollRound:round>=2?2:null,day:"2026-12-13",mode:pool,opponent:null};
  const restored=parseDraft(serializeDraft(save));assert.ok(restored);assert.equal(restored.rulesVersion,version);assert.deepEqual(restored.roster.map(p=>p.id),roster.map(p=>p.id));
 }
 if(roster.length!==5)continue;
 const code=encodeChallenge(seed,2,roster,pool,version);
 const decoded=decodeChallenge(code);assert.ok(decoded);assert.equal(decoded.rulesVersion,version);assert.deepEqual(decoded.roster.map(p=>p.id),roster.map(p=>p.id));
 const restored=parseDraft(serializeDraft({rulesVersion:version,seed,roster:[],rerollRound:null,day:"2026-12-13",mode:"challenge",opponent:decoded}));assert.ok(restored);assert.equal(restored.opponent?.rulesVersion,version);
 if(version===17)completed++;
}
assert.equal(completed,12);
console.log("Rotation fixtures and historical save/challenge compatibility passed");
