// Explicit opt-in adapter for V2 ratings and V16 simulations.
// Never silently reinterpret a V15 player or save.
import {lineupV16,type RatedPlayer} from "./lineupV16.ts";
import {seasonV16,type SeasonRules} from "./seasonV16.ts";
export type VersionedPlayer=RatedPlayer & {ratingVersion:2;ratingConfidence:number;season:number};
export type V16SeasonInput={ratingsVersion:2;simulationVersion:16;roster:readonly VersionedPlayer[];rules:SeasonRules};
export function runDraftV16(input:V16SeasonInput){
 if(input.ratingsVersion!==2||input.simulationVersion!==16)throw new Error("Explicit V2/V16 versions required");
 for(const p of input.roster){
  if(p.ratingVersion!==2||!Number.isFinite(p.ratingConfidence)||p.ratingConfidence<0||p.ratingConfidence>1||!Number.isInteger(p.season))throw new Error("Unverified player-season version: "+p.id);
 }
 const lineup=lineupV16(input.roster);
 const season=seasonV16(lineup,input.rules);
 return {...season,ratingsVersion:2 as const,playerSeasonIds:input.roster.map(p=>p.id),lineup};
}
