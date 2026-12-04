import type {EngineSport} from "./models.ts";
import {differentialPercent,pointValues,stars} from "./walters/keyNumbers.ts";

/**
 * Plays ledger, Walters style: our locked number against the market line shortly before the game.
 * Every official pick gets a decision row (so every sport is graded against the spread); a row is a
 * PLAY only when the gap clears the sport's rule, staked by that rule. Graded against the line we
 * decided on, with closing line value measured against the last line before the start.
 *
 * Rules ("plays-v1"):
 *  - NFL: Chapter 22 star system (value of the points between our margin and the line; book point
 *    values where the book states them, our 2015-2026 favorite-margin shares elsewhere). Stake = stars.
 *  - NBA, NCAAM, NCAAF: ASSUMPTION, a gap of at least 3 points = a 1-unit play. No book rule exists for
 *    these sports and the backtests have not shown that bigger gaps win more; the threshold is a
 *    tracking rule to be tested, not a claim.
 *  - NHL, MLB: lines are puck/run lines (+-1.5), not point spreads; recorded, never a play.
 * Price: an assumed -110 on every play (the snapshots used here carry no spread price); labelled.
 */
/** v2: NBA decisions use the locked number adjusted for players listed out (when the injury model has proven itself). */
export const PLAYS_RULE="plays-v2";
/** Every rule whose decisions count in the public record. */
export const PLAYS_RULES=["plays-v1","plays-v2"] as const;
export const ASSUMED_PRICE=-110;
/** Modern NFL favorite-margin shares (%) for numbers missing from the recorded book table (research run, 2015-2026). */
export const NFL_POINT_FALLBACK:Readonly<Record<number,number>>={1:2.26,2:2.45,3:8.14,4:2.78,5:2.48,6:3.79,7:5,8:2.91,9:1.04,10:3.17,11:1.37,12:1.11,13:1.11,
 14:3.33,15:1.14,16:1.8,17:2.55,18:1.73,19:0.75,20:1.6,21:1.73,22:0.91,23:1.05,24:1.34};
export const EDGE_THRESHOLD:Partial<Record<EngineSport,number>>={NBA:3,NCAAM:3,NCAAF:3};
const SPREAD_SPORTS=new Set<EngineSport>(["NFL","NBA","NCAAM","NCAAF"]);
const values=pointValues(NFL_POINT_FALLBACK);

export type PlayDecision={side:"home"|"away";edge:number;differentialPercent:number|null;stars:number|null;units:number;isPlay:boolean;method:string};
/**
 * Decide from our projected home margin and the market's home spread (home -3.5 = home favored by 3.5).
 * Returns null when there is no usable spread.
 */
export function decidePlay(sport:EngineSport,projectedMargin:number,spreadHome:number|null):PlayDecision|null{
 if(spreadHome===null||!Number.isFinite(spreadHome)||!Number.isFinite(projectedMargin))return null;
 const marketMargin=-spreadHome,edge=Number((projectedMargin-marketMargin).toFixed(2));
 const side=edge>=0?"home":"away";
 if(!SPREAD_SPORTS.has(sport))return {side,edge,differentialPercent:null,stars:null,units:0,isPlay:false,method:"recorded only (puck/run line)"};
 if(edge===0)return {side,edge,differentialPercent:0,stars:0,units:0,isPlay:false,method:"no gap"};
 if(sport==="NFL"){
  const pct=differentialPercent(projectedMargin,marketMargin,values),s=stars(pct);
  return {side,edge,differentialPercent:pct,stars:s,units:s,isPlay:s>0,method:"walters-stars (Chapter 22)"};
 }
 const t=EDGE_THRESHOLD[sport]!;const play=Math.abs(edge)>=t;
 return {side,edge,differentialPercent:null,stars:null,units:play?1:0,isPlay:play,method:`edge >= ${t} pts (assumption)`};
}
export type PlayResult={atsResult:"win"|"loss"|"push";unitsWon:number;clvPoints:number|null};
/** Grade one decision against the line it was made on; CLV = points gained versus the closing line. */
export function gradePlay(d:{side:"home"|"away";units:number;spreadHome:number},finalHome:number,finalAway:number,closeSpreadHome:number|null):PlayResult{
 const cover=finalHome-finalAway+d.spreadHome;          // > 0: home covered
 const atsResult=cover===0?"push":(cover>0)===(d.side==="home")?"win":"loss";
 const win=100/Math.abs(ASSUMED_PRICE);
 const unitsWon=atsResult==="push"?0:atsResult==="win"?d.units*win:-d.units;
 // Home side: getting a better (higher) home spread than the close is value; away side the reverse.
 const clv=closeSpreadHome===null?null:d.side==="home"?d.spreadHome-closeSpreadHome:closeSpreadHome-d.spreadHome;
 return {atsResult,unitsWon:Number(unitsWon.toFixed(3)),clvPoints:clv===null?null:Number(clv.toFixed(2))};
}
/** A line counts as the close only if it was captured within `windowMin` minutes before the start. */
export function isClosingCapture(capturedAt:string,startsAt:string,windowMin=30):boolean{
 const c=Date.parse(capturedAt),s=Date.parse(startsAt);
 return Number.isFinite(c)&&Number.isFinite(s)&&c<s&&s-c<=windowMin*60000;
}
