import type {Sport} from "../sports.ts";
import {EDGE_POINTS,EDGE_PROB} from "./edge.ts";
import {BLEND_PRIOR_WEIGHT} from "./blend.ts";

/**
 * Picks for all three markets from locked predictions, each with a probability:
 *  - Moneyline: the side the best-informed locked pick favors (game-time pick, else the market
 *    blend, else the champion), with that pick's win probability.
 *  - Spread: the side the locked pick favors against the line it was locked with. The cover
 *    probability uses our number pulled toward the line (the blend's prior weight, 0.35),
 *    because raw model margins overstate how often they beat a sharp line.
 *  - Total: over or under the locked line, from the blended total.
 * Football spreads use the real distribution of final margins, which piles up on 3, 7, 10 and 14
 * ("key numbers"), so half a point through a key number is priced correctly.
 * Thresholds are fixed in advance, not tuned on results.
 */

/** Final-margin counts (|home - away| = 0..30), regular season since 2012, from our archive. */
const MARGIN_COUNTS:Partial<Record<Sport,number[]>>={
 NFL:[14,171,176,555,189,155,255,329,165,60,195,81,69,81,191,63,89,136,85,42,81,96,46,51,77,47,36,31,61,22,18],
 NCAAF:[0,389,311,1124,402,291,364,978,315,131,527,271,157,200,526,179,185,433,307,197,204,482,158,160,375,215,113,205,364,128,88]
};
/** How much more (or less) often a margin occurs than its neighbors: count / local average (±2). */
export function keyFactor(sport:Sport,k:number):number{
 const a=Math.abs(k);const c=MARGIN_COUNTS[sport];
 if(!c)return a===0?0:1;                 // no ties in basketball, hockey (shootouts) or baseball
 if(a>=c.length-2)return 1;
 let s=0,n=0;for(let j=Math.max(0,a-2);j<=a+2;j++){s+=c[j];n++;}
 const f=c[a]/(s/n);
 return Math.min(3,Math.max(0.02,f));
}
const phi=(x:number)=>Math.exp(-x*x/2);
/** Discrete distribution of the home margin: normal around `mean`, reweighted by key numbers. */
function marginWeights(sport:Sport,mean:number,sigma:number){
 const lo=Math.floor(mean-6*sigma),hi=Math.ceil(mean+6*sigma);
 const out:Array<[number,number]>=[];let z=0;
 for(let k=lo;k<=hi;k++){const w=phi((k-mean)/sigma)*keyFactor(sport,k);out.push([k,w]);z+=w;}
 return out.map(([k,w])=>[k,w/z] as [number,number]);
}
/** Probability the home side covers `spreadHome` (e.g. -3.5), and the push probability. */
export function coverProbability(sport:Sport,margin:number,spreadHome:number,sigma:number){
 let home=0,push=0;
 for(const [k,p] of marginWeights(sport,margin,sigma)){const c=k+spreadHome;if(Math.abs(c)<1e-9)push+=p;else if(c>0)home+=p;}
 return {home,away:Math.max(0,1-home-push),push};
}
/** Typical spread of final totals around a good projection (points/goals/runs). */
export const TOTAL_SIGMA:Record<Sport,number>={NBA:18,NFL:13.5,NCAAM:16,NCAAF:15.5,NHL:2.4,MLB:4.4};
/** Points (goals/runs) of disagreement with the market total that make a total play. Fixed in advance. */
export const TOTAL_EDGE:Record<Sport,number>={NBA:6,NFL:3,NCAAM:6,NCAAF:5,NHL:0.75,MLB:1};
export const STRONG_PROB=0.7;
export function overProbability(sport:Sport,total:number,line:number){
 const s=TOTAL_SIGMA[sport];let over=0,push=0,z=0;
 const lo=Math.floor(total-6*s),hi=Math.ceil(total+6*s);
 for(let k=Math.max(0,lo);k<=hi;k++){const w=phi((k-total)/s);z+=w;if(Math.abs(k-line)<1e-9)push+=w;else if(k>line)over+=w;}
 return {over:over/z,under:Math.max(0,1-(over+push)/z),push:push/z};
}

export type LockedPick={model:string;margin:number;total:number;homeProb:number;spreadHome:number|null;marketTotal:number|null};
export type MarketPick={
 moneyline:{side:"home"|"away";prob:number;model:string}|null;
 spread:{side:"home"|"away";line:number;prob:number;ourLine:number;edge:number;play:boolean}|null;
 total:{side:"over"|"under";line:number;prob:number;ourTotal:number;edge:number;play:boolean}|null;
 strong:boolean;play:boolean;
};
const r1=(x:number)=>Number(x.toFixed(1)),r3=(x:number)=>Number(x.toFixed(3));
/**
 * `champion` is the live model's locked pick; `blend` the market blend's (our number pulled toward
 * the line); `gametime` the pick made just before start, when one exists. Any may be missing.
 */
export function marketPicks(sport:Sport,sigma:number,p:{champion?:LockedPick|null;blend?:LockedPick|null;gametime?:LockedPick|null;marketHomeProb?:number|null}):MarketPick{
 const ml=p.gametime??p.blend??p.champion??null;
 const moneyline=ml?{side:(ml.homeProb>=0.5?"home":"away") as "home"|"away",prob:r3(Math.max(ml.homeProb,1-ml.homeProb)),model:ml.model}:null;
 // Spread: side from our number vs the locked line; probability from the blended margin.
 const champ=p.champion??null;
 let spread:MarketPick["spread"]=null;
 const line=champ?.spreadHome??p.blend?.spreadHome??null;
 const pts=EDGE_POINTS[sport];
 if(champ&&line!==null){
  const edge=champ.margin+line;   // > 0: our number likes the home side against the line
  if(edge!==0){
   // Our number pulled toward the line with the blend's documented prior weight; same side as our number by construction.
   const blended=BLEND_PRIOR_WEIGHT*champ.margin+(1-BLEND_PRIOR_WEIGHT)*(-line);
   const c=coverProbability(sport,blended,line,sigma);
   const home=edge>0;const decided=c.home+c.away||1;
   spread={side:home?"home":"away",line,prob:r3((home?c.home:c.away)/decided),ourLine:r1(-champ.margin),edge:r1(Math.abs(edge)),play:pts!==undefined&&Math.abs(edge)>=pts};
  }
 }
 // Total: blended total vs the locked market total.
 let total:MarketPick["total"]=null;
 const src=p.blend??champ;
 const mt=src?.marketTotal??champ?.marketTotal??null;
 if(src&&champ&&mt!==null&&Number.isFinite(mt)){
  const rawEdge=champ.total-mt;
  if(rawEdge!==0){
   // Blended total (learned totals weight) when the blend locked one; otherwise the prior weight.
   const est=p.blend&&p.blend.marketTotal===mt?p.blend.total:BLEND_PRIOR_WEIGHT*champ.total+(1-BLEND_PRIOR_WEIGHT)*mt;
   const o=overProbability(sport,est,mt);const over=rawEdge>0;const decided=o.over+o.under||1;
   total={side:over?"over":"under",line:mt,prob:r3((over?o.over:o.under)/decided),ourTotal:r1(champ.total),edge:r1(Math.abs(rawEdge)),play:Math.abs(rawEdge)>=TOTAL_EDGE[sport]};
  }
 }
 // Hockey/baseball: a moneyline play when our probability beats the market's by the edge threshold.
 const probEdge=EDGE_PROB[sport];
 const mk=p.marketHomeProb;
 const mlPlay=probEdge!==undefined&&champ!==null&&mk!==null&&mk!==undefined&&Number.isFinite(mk)&&Math.abs(champ.homeProb-mk)>=probEdge
  &&(champ.homeProb>=0.5)===(moneyline?.side==="home");
 const strong=(moneyline?.prob??0)>=STRONG_PROB;
 return {moneyline,spread,total,strong,play:Boolean(strong||spread?.play||total?.play||mlPlay)};
}
