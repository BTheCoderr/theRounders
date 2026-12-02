import type {EngineSport} from "../models.ts";
import {V3_SETTINGS} from "../v3.ts";

/**
 * Walters-inspired engine configuration. Every number is labelled:
 *  - BOOK: verified against Chapter 22 of Billy Walters' "Gambler" (user's copy, Dec 2026).
 *  - REUSED: an existing, documented Rounders setting (e.g. season carry-over from v3).
 *  - ASSUMPTION: our own configurable choice, not from the book.
 *  - FITTED: learned from our archive, walk-forward, on training games only.
 * NFL book values are never applied to other sports; those sports fit their own.
 */
export type FactorMode="book"|"fitted"|"off";
export type WaltersConfig={
 /** BOOK (NFL): NewRating = (1 - updateWeight) * PreviousRating + updateWeight * TrueGamePerformance, weight 0.10. */
 updateWeight:number;
 /** FITTED where true: weight chosen per sport on training games only (used outside the NFL). */
 calibrateUpdateWeight:boolean;
 updateWeightGrid:number[];
 /** REUSED (v3 retention): carry-over between seasons when no off-season adjustments are supplied. */
 seasonCarry:number;
 /** BOOK uses a home field advantage (2.0 in its example). null = FITTED from recent games (recency weighted). */
 fixedHomeEdge:number|null;
 homeEdgeHalfLifeDays:number;homeEdgePriorGames:number;homeEdgePrior:number;
 /** ASSUMPTION: cap on margins entering ratings. null = none (NFL, as in the book). */
 marginCap:number|null;
 /** How S/W/E factors enter predictions: book values, Rounders-fitted scales, or not at all. */
 factorMode:FactorMode;
 /** ASSUMPTION: bye-week tiers from pre-game rating rank: top `greatTop` are "great", bottom share "below average". */
 tiers:{greatTop:number;belowShare:number};
 /** Generic situational terms (rest etc.), FITTED by ridge; used where there are no book factors. */
 adjustments:{rest:boolean;backToBack:boolean;roadTrip:boolean;bounceback:boolean;shortWeek:boolean;weather:boolean;travel:boolean};
 adjustmentRidge:number;
 /** ASSUMPTION: hybrid margin = hybridWeight * Massey (power-v2) + (1 - hybridWeight) * Walters base, plus factors once. */
 hybridWeight:number;
};
const base=(sport:EngineSport):WaltersConfig=>{
 const nfl=sport==="NFL";
 return {
  updateWeight:0.10,calibrateUpdateWeight:!nfl,updateWeightGrid:[0.02,0.03,0.04,0.05,0.06,0.08,0.10,0.12,0.15,0.20],
  seasonCarry:V3_SETTINGS[sport].retention,
  fixedHomeEdge:null,homeEdgeHalfLifeDays:730,homeEdgePriorGames:200,homeEdgePrior:0,
  marginCap:nfl?null:sport==="NHL"||sport==="MLB"?6:35,
  factorMode:nfl?"book":"off",
  tiers:{greatTop:6,belowShare:1/3},
  // NFL: the book's S-factors already cover byes/rest, Monday-night short weeks and bounce-backs,
  // so the generic versions are off there to avoid counting the same thing twice.
  adjustments:nfl?{rest:false,backToBack:false,roadTrip:false,bounceback:false,shortWeek:false,weather:false,travel:false}
   :{rest:true,backToBack:sport==="NBA"||sport==="NHL"||sport==="NCAAM",roadTrip:sport!=="NCAAF",bounceback:true,shortWeek:false,weather:false,travel:false},
  adjustmentRidge:30,hybridWeight:0.5
 };
};
export const WALTERS_CONFIG:Record<EngineSport,WaltersConfig>={NBA:base("NBA"),NFL:base("NFL"),NCAAM:base("NCAAM"),NCAAF:base("NCAAF"),NHL:base("NHL"),MLB:base("MLB")};
export const WALTERS_MODEL="walters-v2";
export const HYBRID_MODEL="hybrid-mw-v2";
/** Diagnostic only: the Walters engine with Rounders-fitted factor scales instead of book values. */
export const WALTERS_FITTED_MODEL="walters-v2-fitted";
export const WALTERS_VERSION="walters-v2.0.0 (Chapter 22 verified rating formula; NFL book S/W/E factors 2022; other sports fitted)";

/** Problems with a configuration (empty = valid). */
export function validateConfig(cfg:WaltersConfig):string[]{
 const e:string[]=[];
 if(!(cfg.updateWeight>0&&cfg.updateWeight<1))e.push("updateWeight must be in (0,1)");
 if(cfg.updateWeightGrid.some(x=>!(x>0&&x<1)))e.push("updateWeightGrid values must be in (0,1)");
 if(!(cfg.seasonCarry>=0&&cfg.seasonCarry<=1))e.push("seasonCarry must be in [0,1]");
 if(cfg.fixedHomeEdge!==null&&Math.abs(cfg.fixedHomeEdge)>10)e.push("fixedHomeEdge out of range");
 if(cfg.marginCap!==null&&!(cfg.marginCap>0))e.push("marginCap must be positive or null");
 if(!["book","fitted","off"].includes(cfg.factorMode))e.push("unknown factorMode");
 if(!(cfg.hybridWeight>=0&&cfg.hybridWeight<=1))e.push("hybridWeight must be in [0,1]");
 if(!(cfg.tiers.greatTop>=1&&cfg.tiers.belowShare>0&&cfg.tiers.belowShare<1))e.push("invalid tiers");
 if(cfg.adjustmentRidge<0)e.push("adjustmentRidge must be >= 0");
 return e;
}
