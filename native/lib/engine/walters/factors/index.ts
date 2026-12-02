import {entryPoints,type CoefficientSet} from "../coefficients/types.ts";
import type {FactorHit} from "./sFactors.ts";

/**
 * Turning factor hits into points, two ways:
 *  - book: each hit's book value (S and W table units / 5; E-factors and QB W in points), added to
 *    the receiver. Hits whose receiver the book does not state score 0.
 *  - fitted: hits are grouped and each group's net book points (home minus away) becomes one
 *    feature; the Rounders fit a scale per group on training residuals (1.0 = the book is right,
 *    0 = no effect in our data). E-factors without a book direction enter as +1/-1 by situation.
 */
export const FACTOR_GROUPS=["schedule","bye","travel","alignment","bounce","superbowl","weather","e_lost_two"] as const;
export type FactorGroup=(typeof FACTOR_GROUPS)[number];
export function groupOf(key:string):FactorGroup|null{
 if(key.startsWith("bye_"))return "bye";
 if(key.startsWith("sb_"))return "superbowl";
 if(key.startsWith("bounce_"))return "bounce";
 if(key==="division_same"||key==="conference_different")return "alignment";
 if(key.startsWith("travel_")||key.startsWith("local_")||key.startsWith("tz_")||key==="second_road_2tz")return "travel";
 if(key.includes("night")||key.includes("_off_mnf_")||key==="third_away_in_four")return "schedule";
 if(key.startsWith("warm_")||key.startsWith("dome_")||key==="rain"||key==="hard_rain")return "weather";
 if(key==="e_lost_two_in_row")return "e_lost_two";
 return null;
}
export type FactorPoints={net:number;home:number;away:number;breakdown:Array<{key:string;receiver:"home"|"away";points:number}>;unscored:string[]};
/** Book points for a set of hits (home minus away). */
export function bookPoints(hits:readonly FactorHit[],set:CoefficientSet):FactorPoints{
 const byKey=new Map(set.factors.map(f=>[f.key,f]));
 let home=0,away=0;const breakdown:FactorPoints["breakdown"]=[],unscored:string[]=[];
 for(const h of hits){
  const e=byKey.get(h.key);const pts=e?entryPoints(set,e):null;
  if(!e||pts===null||h.receiver===null){unscored.push(h.key);continue;}
  if(pts===0)continue;
  if(h.receiver==="home")home+=pts;else away+=pts;
  breakdown.push({key:h.key,receiver:h.receiver,points:Number(pts.toFixed(3))});
 }
 return {net:home-away,home,away,breakdown,unscored};
}
/** Feature vector (one value per FACTOR_GROUPS entry) for the fitted mode. */
export function groupFeatures(hits:readonly FactorHit[],set:CoefficientSet):number[]{
 const byKey=new Map(set.factors.map(f=>[f.key,f]));
 const x=FACTOR_GROUPS.map(()=>0);
 for(const h of hits){
  const g=groupOf(h.key);if(!g)continue;const i=FACTOR_GROUPS.indexOf(g);
  if(g==="e_lost_two"){x[i]+=h.situation==="home"?1:-1;continue;}
  const e=byKey.get(h.key);const pts=e?entryPoints(set,e):null;
  if(pts===null||h.receiver===null)continue;
  x[i]+=h.receiver==="home"?pts:-pts;
 }
 return x;
}
export * from "./sFactors.ts";
export * from "./wFactors.ts";
export * from "./eFactors.ts";
