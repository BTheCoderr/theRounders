import type {EngineSport} from "../models.ts";
import {V3_SETTINGS} from "../v3.ts";

/**
 * Walters-inspired engine configuration. Every number here is one of three kinds, and labelled:
 *  - BOOK: a formula stated by the user from Chapter 22 of Billy Walters' "Gambler" (to be checked
 *    against the physical copy). Only the 0.90 / 0.10 update and the True Game Performance form.
 *  - REUSED: an existing, documented Rounders setting (e.g. season carry-over from v3).
 *  - EXPERIMENTAL: our own configurable starting value, NOT Walters' proprietary coefficient.
 *    Where possible these are learned from the training window (walk-forward), shrunk to zero.
 */
export type WaltersConfig={
 /** BOOK: NewRating = (1 - updateWeight) * PreviousRating + updateWeight * TrueGamePerformance. */
 updateWeight:number;
 /** EXPERIMENTAL: if true, updateWeight is chosen per sport by walk-forward grid search on training games only. */
 calibrateUpdateWeight:boolean;
 updateWeightGrid:number[];
 /** REUSED (v3 retention): share of a team's rating carried into a new season. */
 seasonCarry:number;
 /** EXPERIMENTAL: home edge is re-measured from recent non-neutral games (Walters: "constantly update it"). */
 homeEdgeHalfLifeDays:number;homeEdgePriorGames:number;homeEdgePrior:number;
 /** EXPERIMENTAL: margins are capped before entering the rating (blowouts beyond this add nothing). */
 marginCap:number;
 /** EXPERIMENTAL: injury deductions per status-weighted player value; zero until verified values exist. */
 injury:{enabled:boolean;positionValue:Record<string,number>};
 /** Which situational adjustments are learned from training residuals (ridge, shrunk to 0). */
 adjustments:{rest:boolean;backToBack:boolean;roadTrip:boolean;bounceback:boolean;shortWeek:boolean;weather:boolean;travel:boolean};
 /** EXPERIMENTAL: ridge strength (weighted games) for the situational coefficients. */
 adjustmentRidge:number;
 /** EXPERIMENTAL: hybrid margin = hybridWeight * Massey (power-v2) + (1 - hybridWeight) * Walters base. */
 hybridWeight:number;
};
const base=(sport:EngineSport):WaltersConfig=>({
 updateWeight:0.10,calibrateUpdateWeight:true,updateWeightGrid:[0.02,0.03,0.04,0.05,0.06,0.08,0.10,0.12,0.15,0.20],
 seasonCarry:V3_SETTINGS[sport].retention,
 homeEdgeHalfLifeDays:730,homeEdgePriorGames:200,homeEdgePrior:0,
 marginCap:sport==="NFL"||sport==="NCAAF"?35:sport==="NHL"||sport==="MLB"?6:35,
 injury:{enabled:false,positionValue:{}},
 adjustments:{rest:true,backToBack:sport==="NBA"||sport==="NHL"||sport==="NCAAM",roadTrip:sport!=="NFL"&&sport!=="NCAAF",
  bounceback:true,shortWeek:sport==="NFL",weather:false,travel:false},
 adjustmentRidge:30,hybridWeight:0.5
});
/** Per-sport defaults. NFL keeps the stated 0.10 as its starting point; every sport is calibrated on its own data. */
export const WALTERS_CONFIG:Record<EngineSport,WaltersConfig>={NBA:base("NBA"),NFL:base("NFL"),NCAAM:base("NCAAM"),NCAAF:base("NCAAF"),NHL:base("NHL"),MLB:base("MLB")};
export const WALTERS_MODEL="walters-v1";
export const HYBRID_MODEL="hybrid-mw-v1";
export const WALTERS_VERSION="walters-v1.0 (Chapter 22 preliminary formulas; coefficients experimental)";
