import type {CompletedGame} from "../../powerRatings.ts";
import type {EngineSport} from "../models.ts";
import {V3_SETTINGS,buildSchedule,seasonOf,type Schedule} from "../v3.ts";
import {buildVenueSchedule} from "../powerV4.ts";
import {WALTERS_CONFIG,type FactorMode,type WaltersConfig} from "./config.ts";
import {calibrateAlpha,homeEdge,runRatings,type InjuryLookup,type OffseasonLookup} from "./ratings.ts";
import {buildLastGames,enabledKeys,featureVector,fitAdjustments,type FeatureContext} from "./adjustments.ts";
import {bookSetFor} from "./coefficients/index.ts";
import {buildTeamLogs} from "./factors/context.ts";
import {canonicalNflName} from "./factors/nflTeams.ts";
import {FACTOR_GROUPS,bookPoints,eFactors,groupFeatures,sFactors,wFactors,type FactorHit,type Tier,type GameWeather} from "./factors/index.ts";

export type WaltersFit={
 /** Full Walters margin: rating gap + home edge + factors (book or fitted) + generic fitted terms. */
 predict(home:string,away:string,neutral:boolean,date?:string):number|null;
 /** Rating gap + home edge only (the hybrid blends this, then adds factors once). */
 base(home:string,away:string,neutral:boolean):number|null;
 /** Situational points (factors + generic terms), home minus away. */
 situational(home:string,away:string,neutral:boolean,date?:string):number;
 /** Factor hits for one game, for explanations and reports. */
 explain(home:string,away:string,neutral:boolean,date:string):{hits:FactorHit[];points:number};
 alpha:number;homeEdge:number;factorMode:FactorMode;coefficients:Record<string,number>;ratings:Map<string,number>;trainingGames:number;
 diagnostics:{factorRows:number;sUnitsPerTeamGame:number|null;hitCounts:Record<string,number>};
};
export type WaltersOptions={injury?:InjuryLookup;offseason?:OffseasonLookup;factorMode?:FactorMode;weather?:(home:string,away:string,date:string)=>GameWeather|null};

/** Fit on games strictly before `asOf`: home edge, update weight and fitted terms all from the past. */
export function fitWalters(history:CompletedGame[],sport:EngineSport,asOf:Date,schedule?:Schedule,cfg:WaltersConfig=WALTERS_CONFIG[sport],opts:WaltersOptions={}):WaltersFit{
 const cutoff=asOf.getTime();
 const canonical=sport==="NFL"?canonicalNflName:(n:string)=>n;
 const games=history.filter(g=>Date.parse(g.date)<cutoff);
 const hfa=homeEdge(games,cfg,cutoff);
 const {alpha}=calibrateAlpha(games,sport,cfg,hfa,cutoff,2,canonical);
 const mode:FactorMode=opts.factorMode??cfg.factorMode;
 const set=mode==="off"?null:bookSetFor(sport);
 const factorsOn=Boolean(set);
 const ctx:FeatureContext={schedule:schedule??buildSchedule(games),venues:buildVenueSchedule(games),last:buildLastGames(games),sport,restCap:V3_SETTINGS[sport].restCapDays};
 const logs=factorsOn?buildTeamLogs(games,canonical):new Map();
 // Bye tiers from the ratings in force at the time (pre-game during training, final for forecasts).
 let current:ReadonlyMap<string,number>=new Map();
 const tier=(team:string):Tier|null=>{
  const r=current.get(team);if(r===undefined||current.size<8)return null;
  const sorted=[...current.values()].sort((a,b)=>b-a),rank=sorted.indexOf(r);
  return rank<cfg.tiers.greatTop?"great":rank>=sorted.length*(1-cfg.tiers.belowShare)?"below":"average";
 };
 const hitsFor=(home:string,away:string,t:number,neutral:boolean,date:string):FactorHit[]=>!factorsOn?[]:[
  ...sFactors({logs,tier},home,away,t,neutral),
  ...wFactors(home,away,t,neutral,opts.weather?.(home,away,date)??null),
  ...eFactors(logs,home,away,t)];
 // Fitted terms from out-of-sample residuals (pre-game ratings) of the last three seasons.
 const from=seasonOf(cutoff-1,sport)-2;
 const generic=enabledKeys(cfg),fitGroups=factorsOn&&mode==="fitted";
 const rows:Array<{x:number[];residual:number;w:number}>=[];
 const hitCounts:Record<string,number>={};let sUnits=0,teamGames=0;
 const lastSeason=seasonOf(cutoff-1,sport);
 const bookByKey=new Map((set?.factors||[]).map(f=>[f.key,f]));
 const state=runRatings(games,sport,cfg,alpha,hfa,opts.injury,st=>{
  const t=Date.parse(st.game.date);if(seasonOf(t,sport)<from)return;
  current=st.ratings;
  const hits=hitsFor(st.home,st.away,t,st.game.neutral,st.game.date);
  if(seasonOf(t,sport)===lastSeason&&factorsOn){teamGames+=2;for(const h of hits){hitCounts[h.key]=(hitCounts[h.key]??0)+1;const e=bookByKey.get(h.key);if(e?.family==="S"&&e.units)sUnits+=e.units;}}
  const book=mode==="book"&&set?bookPoints(hits,set).net:0;
  const x=[...(fitGroups&&set?groupFeatures(hits,set):[]),...(generic.length?featureVector(ctx,cfg,st.game.home,st.game.away,t,st.game.neutral):[])];
  if(x.length)rows.push({x,residual:(st.game.homeScore-st.game.awayScore)-st.predicted-book,w:Math.pow(0.5,(cutoff-t)/86400000/365)});
 },opts.offseason,canonical);
 const keys=[...(fitGroups?FACTOR_GROUPS.map(g=>"factor:"+g):[]),...generic];
 const beta=rows.length>=50&&keys.length?fitAdjustments(rows,cfg.adjustmentRidge):keys.map(()=>0);
 const r=state.ratings;current=r;
 const base=(home:string,away:string,neutral:boolean)=>{const h=r.get(canonical(home)),a=r.get(canonical(away));return h===undefined||a===undefined?null:h-a+(neutral?0:hfa);};
 const situational=(home:string,away:string,neutral:boolean,date?:string)=>{
  if(!date)return 0;const t=Date.parse(date);if(!Number.isFinite(t))return 0;
  const H=canonical(home),A=canonical(away);
  const hits=hitsFor(H,A,t,neutral,date);
  let s=mode==="book"&&set?bookPoints(hits,set).net:0;
  const x=[...(fitGroups&&set?groupFeatures(hits,set):[]),...(generic.length?featureVector(ctx,cfg,home,away,t,neutral):[])];
  for(let i=0;i<x.length;i++)s+=x[i]*(beta[i]??0);
  return s;
 };
 return {alpha,homeEdge:Number(hfa.toFixed(3)),factorMode:factorsOn?mode:"off",ratings:r,trainingGames:games.length,
  coefficients:Object.fromEntries(keys.map((k,i)=>[k,Number((beta[i]??0).toFixed(4))])),
  diagnostics:{factorRows:rows.length,sUnitsPerTeamGame:teamGames?Number((sUnits/teamGames).toFixed(3)):null,hitCounts},
  base,situational,
  explain(home,away,neutral,date){const t=Date.parse(date),hits=hitsFor(canonical(home),canonical(away),t,neutral,date);return {hits,points:set?bookPoints(hits,set).net:0};},
  predict(home,away,neutral,date){const b=base(home,away,neutral);return b===null?null:b+situational(home,away,neutral,date);}
 };
}
