import type {CompletedGame} from "../../powerRatings.ts";
import type {EngineSport} from "../models.ts";
import {V3_SETTINGS,buildSchedule,seasonOf,type Schedule} from "../v3.ts";
import {buildVenueSchedule} from "../powerV4.ts";
import {WALTERS_CONFIG,type WaltersConfig} from "./config.ts";
import {calibrateAlpha,homeEdge,runRatings} from "./ratings.ts";
import {buildLastGames,enabledKeys,featureVector,fitAdjustments,type FeatureContext} from "./adjustments.ts";

export type WaltersFit={
 /** Full Walters-inspired margin: rating gap + home edge + learned situational adjustments. */
 predict(home:string,away:string,neutral:boolean,date?:string):number|null;
 /** Rating gap + home edge only (used by the hybrid, so situational factors are not counted twice). */
 base(home:string,away:string,neutral:boolean):number|null;
 alpha:number;homeEdge:number;coefficients:Record<string,number>;ratings:Map<string,number>;trainingGames:number;
};
/** Fit on games strictly before `asOf`: home edge, update weight and adjustments all from the past. */
export function fitWalters(history:CompletedGame[],sport:EngineSport,asOf:Date,schedule?:Schedule,cfg:WaltersConfig=WALTERS_CONFIG[sport]):WaltersFit{
 const cutoff=asOf.getTime();
 const games=history.filter(g=>Date.parse(g.date)<cutoff);
 const hfa=homeEdge(games,cfg,cutoff);
 const {alpha}=calibrateAlpha(games,sport,cfg,hfa,cutoff);
 const ctx:FeatureContext={schedule:schedule??buildSchedule(games),venues:buildVenueSchedule(games),last:buildLastGames(games),sport,restCap:V3_SETTINGS[sport].restCapDays};
 // Situational coefficients from out-of-sample residuals (pre-game ratings) of the last three seasons.
 const from=seasonOf(cutoff-1,sport)-2,rows:Array<{x:number[];residual:number;w:number}>=[];
 const keys=enabledKeys(cfg);
 const state=runRatings(games,sport,cfg,alpha,hfa,undefined,st=>{
  const t=Date.parse(st.game.date);if(!keys.length||seasonOf(t,sport)<from)return;
  rows.push({x:featureVector(ctx,cfg,st.game.home,st.game.away,t,st.game.neutral),residual:(st.game.homeScore-st.game.awayScore)-st.predicted,w:Math.pow(0.5,(cutoff-t)/86400000/365)});
 });
 const beta=rows.length>=50?fitAdjustments(rows,cfg.adjustmentRidge):keys.map(()=>0);
 const r=state.ratings;
 const base=(home:string,away:string,neutral:boolean)=>{const h=r.get(home),a=r.get(away);return h===undefined||a===undefined?null:h-a+(neutral?0:hfa);};
 return {alpha,homeEdge:Number(hfa.toFixed(3)),ratings:r,trainingGames:games.length,
  coefficients:Object.fromEntries(keys.map((k,i)=>[k,Number((beta[i]??0).toFixed(4))])),
  base,
  predict(home,away,neutral,date){
   const b=base(home,away,neutral);if(b===null)return null;
   if(!date||!keys.length)return b;
   const t=Date.parse(date);if(!Number.isFinite(t))return b;
   const x=featureVector(ctx,cfg,home,away,t,neutral);
   return b+x.reduce((s,xi,i)=>s+xi*(beta[i]??0),0);
  }};
}
