import type {CompletedGame} from "../powerRatings";
import type {EngineSport} from "./models";
import {SPORT_CONFIG} from "../sports.ts";

/**
 * Rounders Totals v1: recency-weighted, ridge-regularized offense/defense scoring model.
 *   home points = mu + homeEdge/2 + off[home] + def[away]
 *   away points = mu - homeEdge/2 + off[away] + def[home]
 * `def` is points allowed above average (positive = weaker defense).
 * Fitted by Gauss-Seidel on weighted least squares; only games before `asOf` are used.
 */
export const TOTALS_MODEL="totals-v1";
const settings=Object.fromEntries(Object.entries(SPORT_CONFIG).map(([s,c])=>[s,{...c.totals,homeEdge:c.homeAdvantage}])) as Record<EngineSport,{halfLifeDays:number;ridge:number;homeEdge:number}>;
const DAY=86400000;
export type TotalsFit={
 mu:number;games:number;
 offense:Map<string,number>;defense:Map<string,number>;
 predict(home:string,away:string,neutral:boolean):{home:number;away:number;total:number}|null;
};
export function fitTotals(history:CompletedGame[],sport:EngineSport,asOf:Date):TotalsFit{
 const cfg=settings[sport],cutoff=asOf.getTime();
 const games=history.filter(g=>Date.parse(g.date)<cutoff);
 const teams=[...new Set(games.flatMap(g=>[g.home,g.away]))].sort();
 const idx=new Map(teams.map((t,i)=>[t,i]));
 const n=teams.length;
 type Obs={atk:number;dfn:number;side:number;pts:number;w:number};
 const obs:Obs[]=[];
 for(const g of games){
  const w=Math.pow(0.5,Math.max(0,(cutoff-Date.parse(g.date))/DAY)/cfg.halfLifeDays);
  const side=g.neutral?0:cfg.homeEdge/2;
  obs.push({atk:idx.get(g.home)!,dfn:idx.get(g.away)!,side,pts:g.homeScore,w});
  obs.push({atk:idx.get(g.away)!,dfn:idx.get(g.home)!,side:-side,pts:g.awayScore,w});
 }
 const off=new Array<number>(n).fill(0),def=new Array<number>(n).fill(0);
 let wsum=0,psum=0;
 for(const o of obs){wsum+=o.w;psum+=o.w*o.pts;}
 let mu=wsum?psum/wsum:0;
 for(let iter=0;iter<60&&obs.length;iter++){
  let mNum=0;
  for(const o of obs)mNum+=o.w*(o.pts-o.side-off[o.atk]-def[o.dfn]);
  mu=mNum/wsum;
  const offNum=new Array<number>(n).fill(0),offDen=new Array<number>(n).fill(cfg.ridge);
  for(const o of obs){offNum[o.atk]+=o.w*(o.pts-mu-o.side-def[o.dfn]);offDen[o.atk]+=o.w;}
  let delta=0;
  for(let i=0;i<n;i++){const v=offNum[i]/offDen[i];delta=Math.max(delta,Math.abs(v-off[i]));off[i]=v;}
  const defNum=new Array<number>(n).fill(0),defDen=new Array<number>(n).fill(cfg.ridge);
  for(const o of obs){defNum[o.dfn]+=o.w*(o.pts-mu-o.side-off[o.atk]);defDen[o.dfn]+=o.w;}
  for(let i=0;i<n;i++){const v=defNum[i]/defDen[i];delta=Math.max(delta,Math.abs(v-def[i]));def[i]=v;}
  if(delta<1e-6)break;
 }
 const offense=new Map(teams.map((t,i)=>[t,off[i]])),defense=new Map(teams.map((t,i)=>[t,def[i]]));
 return {mu,games:games.length,offense,defense,
  predict(home,away,neutral){
   const oh=offense.get(home),oa=offense.get(away),dh=defense.get(home),da=defense.get(away);
   if(oh===undefined||oa===undefined||dh===undefined||da===undefined)return null;
   const side=neutral?0:cfg.homeEdge/2;
   const h=mu+side+oh+da,a=mu-side+oa+dh;
   return {home:h,away:a,total:h+a};
  }};
}
/** Benchmark: recency-weighted league average total before `asOf`. */
export function leagueAverageTotal(history:CompletedGame[],sport:EngineSport,asOf:Date):number|null{
 const cfg=settings[sport],cutoff=asOf.getTime();
 let w=0,s=0;
 for(const g of history){
  const t=Date.parse(g.date);if(!(t<cutoff))continue;
  const weight=Math.pow(0.5,(cutoff-t)/DAY/cfg.halfLifeDays);
  w+=weight;s+=weight*(g.homeScore+g.awayScore);
 }
 return w>0?s/w:null;
}

/**
 * Rounders Totals v2 (challenger): the same offense/defense idea on a multiplicative scale,
 *   log(points + c) = mu + side + off[attack] + def[defense]
 * so a fast, high-scoring team against another one compounds (a pace interaction the additive
 * v1 misses), and low-scoring sports are not pulled toward negative scores. Predictions are
 * bias-corrected with Duan's smearing factor from the training residuals. Fit on games before
 * `asOf` only. Whether it replaces v1 is decided by the backtest (paired absolute error).
 */
export const TOTALS_V2_MODEL="totals-v2";
const LOG_OFFSET:Record<EngineSport,number>={NBA:0,NFL:1,NCAAM:0,NCAAF:1,NHL:0.5,MLB:0.5};
export function fitTotalsV2(history:CompletedGame[],sport:EngineSport,asOf:Date):TotalsFit{
 const cfg=settings[sport],cutoff=asOf.getTime(),c=LOG_OFFSET[sport];
 const games=history.filter(g=>Date.parse(g.date)<cutoff);
 const teams=[...new Set(games.flatMap(g=>[g.home,g.away]))].sort();
 const idx=new Map(teams.map((t,i)=>[t,i]));
 const n=teams.length;
 // Home edge on the log scale: half the log ratio of home to away scoring, from the data.
 let hs=0,as=0,hw=0;
 for(const g of games){if(g.neutral)continue;const w=Math.pow(0.5,Math.max(0,(cutoff-Date.parse(g.date))/DAY)/cfg.halfLifeDays);hs+=w*Math.log(g.homeScore+c+0.5);as+=w*Math.log(g.awayScore+c+0.5);hw+=w;}
 const side0=hw?(hs-as)/hw/2:0;
 type Obs={atk:number;dfn:number;side:number;y:number;w:number};
 const obs:Obs[]=[];
 for(const g of games){
  const w=Math.pow(0.5,Math.max(0,(cutoff-Date.parse(g.date))/DAY)/cfg.halfLifeDays);
  const side=g.neutral?0:side0;
  obs.push({atk:idx.get(g.home)!,dfn:idx.get(g.away)!,side,y:Math.log(g.homeScore+c+0.5),w});
  obs.push({atk:idx.get(g.away)!,dfn:idx.get(g.home)!,side:-side,y:Math.log(g.awayScore+c+0.5),w});
 }
 const off=new Array<number>(n).fill(0),def=new Array<number>(n).fill(0);
 let wsum=0,ysum=0;for(const o of obs){wsum+=o.w;ysum+=o.w*o.y;}
 let mu=wsum?ysum/wsum:0;
 // Ridge in "games" units, scaled to the log scale's smaller variance.
 const ridge=cfg.ridge;
 for(let iter=0;iter<60&&obs.length;iter++){
  let mNum=0;for(const o of obs)mNum+=o.w*(o.y-o.side-off[o.atk]-def[o.dfn]);mu=mNum/wsum;
  const on=new Array<number>(n).fill(0),od=new Array<number>(n).fill(ridge);
  for(const o of obs){on[o.atk]+=o.w*(o.y-mu-o.side-def[o.dfn]);od[o.atk]+=o.w;}
  let delta=0;for(let i=0;i<n;i++){const v=on[i]/od[i];delta=Math.max(delta,Math.abs(v-off[i]));off[i]=v;}
  const dn=new Array<number>(n).fill(0),dd=new Array<number>(n).fill(ridge);
  for(const o of obs){dn[o.dfn]+=o.w*(o.y-mu-o.side-off[o.atk]);dd[o.dfn]+=o.w;}
  for(let i=0;i<n;i++){const v=dn[i]/dd[i];delta=Math.max(delta,Math.abs(v-def[i]));def[i]=v;}
  if(delta<1e-7)break;
 }
 // Smearing: E[exp(error)] from weighted training residuals, so the back-transform is unbiased.
 let sm=0;for(const o of obs)sm+=o.w*Math.exp(o.y-(mu+o.side+off[o.atk]+def[o.dfn]));
 const smear=wsum?sm/wsum:1;
 const offense=new Map(teams.map((t,i)=>[t,off[i]])),defense=new Map(teams.map((t,i)=>[t,def[i]]));
 const pts=(x:number)=>Math.max(0,Math.exp(x)*smear-c-0.5);
 return {mu,games:games.length,offense,defense,
  predict(home,away,neutral){
   const oh=offense.get(home),oa=offense.get(away),dh=defense.get(home),da=defense.get(away);
   if(oh===undefined||oa===undefined||dh===undefined||da===undefined)return null;
   const side=neutral?0:side0;
   const h=pts(mu+side+oh+da),a=pts(mu-side+oa+dh);
   return {home:h,away:a,total:h+a};
  }};
}
export type TotalsModelId=typeof TOTALS_MODEL|typeof TOTALS_V2_MODEL;
export function fitTotalsModel(id:TotalsModelId,history:CompletedGame[],sport:EngineSport,asOf:Date):TotalsFit{
 return id===TOTALS_V2_MODEL?fitTotalsV2(history,sport,asOf):fitTotals(history,sport,asOf);
}
/**
 * Which totals model locks live picks: v2 only once the latest backtest shows it with a lower
 * absolute total error than v1 on the same games by more than two standard errors. Otherwise v1.
 */
export function chooseTotalsModel(backtestTotals:unknown):TotalsModelId{
 const t=backtestTotals as {challenger?:{model?:string;recommend?:boolean}}|null|undefined;
 return t?.challenger?.model===TOTALS_V2_MODEL&&t.challenger.recommend===true?TOTALS_V2_MODEL:TOTALS_MODEL;
}
