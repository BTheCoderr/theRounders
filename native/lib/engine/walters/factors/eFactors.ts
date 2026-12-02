import {before,nflSeason,type TeamLogs} from "./context.ts";
import type {FactorHit,Side} from "./sFactors.ts";

/**
 * E-factors (emotional) from Chapter 22: 0.2 points each. The book lists the situations (two
 * straight losses, playoff possibilities, coaching movements, player movements, importance of the
 * game, results history) but not which side gains, so every hit has receiver = null: book mode
 * scores them 0 and fitted mode learns a signed weight from our data.
 * Only "lost two in a row" can be computed from scores; the others are hooks for data we lack.
 */
export type EInputs={playoffAlive?:{home:boolean;away:boolean};coachingChange?:Partial<Record<Side,boolean>>;playerMovement?:Partial<Record<Side,boolean>>};

export function eFactors(logs:TeamLogs,home:string,away:string,t:number,inputs:EInputs={}):FactorHit[]{
 const hits:FactorHit[]=[],season=nflSeason(t);
 const lostTwo=(team:string)=>{const l=before(logs,team,t).filter(g=>g.season===season).slice(-2);return l.length===2&&l.every(g=>g.margin<0);};
 const h=lostTwo(home),a=lostTwo(away);
 // "One team has lost two games in a row": only when exactly one of them has.
 if(h!==a)hits.push({key:"e_lost_two_in_row",situation:h?"home":"away",receiver:null});
 const p=inputs.playoffAlive;
 if(p&&p.home!==p.away)hits.push({key:"e_playoff_possibilities",situation:p.home?"home":"away",receiver:null});
 for(const s of ["home","away"] as Side[]){
  if(inputs.coachingChange?.[s])hits.push({key:"e_coaching_movement",situation:s,receiver:null});
  if(inputs.playerMovement?.[s])hits.push({key:"e_player_movement",situation:s,receiver:null});
 }
 return hits;
}
