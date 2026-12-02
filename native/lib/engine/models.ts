import type {TeamGame} from "../ratings";
import {buildRatings,projectMatchup} from "../ratings.ts";
import {computePowerBoard,type CompletedGame} from "../powerRatings.ts";
import {fitResearchRpi} from "../researchRpi.ts";
import {fitElo,fitMasseyRidge} from "../walkForward.ts";
import {fitV3,type Schedule} from "./v3.ts";
import {fitPowerV3} from "./powerV3.ts";
import {fitPowerV4} from "./powerV4.ts";
import {fitWalters} from "./walters/model.ts";
import {WALTERS_CONFIG} from "./walters/config.ts";
import {waltersEnabled} from "./walters/flag.ts";

/** NBA, NFL, college basketball and football, NHL and MLB (settings in lib/sports.ts). */
import {ALL_SPORTS,SPORT_CONFIG,isSport,type Sport} from "../sports.ts";
export type EngineSport=Sport;
export const ENGINE_SPORTS:readonly EngineSport[]=ALL_SPORTS;
export const isEngineSport=isSport;

/** Bump when the shared engine pipeline (totals, probability mapping, inputs) changes. */
export const ENGINE_REVISION="engine-2";   // engine-2: win probability σ calibrated from out-of-sample errors

export type ModelId="home-baseline"|"elo-margin"|"massey-ridge"|"rounders-v1"|"power-v2"|"rpi-v2.1"|"rounders-v3"|"ensemble"|"ensemble-w"|"power-v3"|"blend-v1"|"gametime-v1"|"power-v4"|"walters-v2"|"hybrid-mw-v2"|"walters-v2-fitted";
/** Candidates that can be champion. Baselines are benchmarks only. */
export const CANDIDATE_MODELS:readonly ModelId[]=["rounders-v1","power-v2","rpi-v2.1","rounders-v3","ensemble","power-v3","power-v4"];
export const BENCHMARK_MODELS:readonly ModelId[]=["home-baseline","elo-margin","massey-ridge"];
/**
 * Backtest-only challengers: evaluated walk-forward and through the promotion gate, but not
 * snapshotted live until wired in (their weights come from earlier out-of-sample errors).
 */
export const BACKTEST_CHALLENGERS:readonly ModelId[]=["ensemble-w"];
/**
 * Shadow models (experimental, Walters-inspired): evaluated in backtests and the internal
 * comparison only. Not champion candidates and never shown on public pages until approved.
 */
export const SHADOW_MODELS:readonly ModelId[]=["walters-v2","hybrid-mw-v2","walters-v2-fitted"];
/** Models in the production weekly backtest. Shadow models run in their own job, so they never slow or truncate it. */
export const ALL_MODELS:readonly ModelId[]=[...BENCHMARK_MODELS,...CANDIDATE_MODELS,...BACKTEST_CHALLENGERS];
/**
 * Market models need a sportsbook line, so they cannot be fitted on history alone and are not
 * part of the historical backtest (no historical lines are stored). They lock live picks and are
 * judged forward, on the same games as the champion.
 */
export const MARKET_MODELS:readonly ModelId[]=["blend-v1","gametime-v1"];
/** Every model that stores locked live picks. */
export const LIVE_MODELS:readonly ModelId[]=[...CANDIDATE_MODELS,...MARKET_MODELS];
/** Members of both ensembles. */
export const ENSEMBLE_MEMBERS:readonly ModelId[]=["power-v2","rpi-v2.1","elo-margin","rounders-v3"];
export const MODEL_LABELS:Record<ModelId,string>={
 "home-baseline":"Home-advantage baseline",
 "elo-margin":"Elo (benchmark)",
 "massey-ridge":"Least-squares ridge (benchmark)",
 "rounders-v1":"Rounders v1",
 "power-v2":"Rounders Power Index v2",
 "rpi-v2.1":"Research RPI v2.1",
 "rounders-v3":"Rounders v3",
 "ensemble":"Rounders Ensemble",
 "ensemble-w":"Weighted Ensemble (challenger)",
 "power-v3":"Rounders Power Index v3",
 "power-v4":"Rounders Power Index v4 (challenger)",
 "walters-v2":"Walters-inspired engine (experimental)",
 "hybrid-mw-v2":"Hybrid Rounders + Walters (experimental)",
 "walters-v2-fitted":"Walters engine, Rounders-fitted factors (diagnostic)",
 "blend-v1":"Rounders Market Blend v1 (challenger)",
 "gametime-v1":"Rounders Game-Time Pick (challenger)"
};
/** Shadow models are recognised only while the experimental flag is on (see walters/flag.ts). */
export const isModelId=(s:string):s is ModelId=>(ALL_MODELS as readonly string[]).includes(s)||((SHADOW_MODELS as readonly string[]).includes(s)&&waltersEnabled());

/** Fixed, documented sport settings. Not tuned on the evaluation window. */
export const SPORT_SETTINGS=Object.fromEntries(Object.entries(SPORT_CONFIG).map(([s,c])=>[s,{homeAdvantage:c.homeAdvantage,eloPointScale:c.eloPointScale,v1Baseline:c.v1Baseline,marginSigma:c.marginSigma}])) as Record<EngineSport,{homeAdvantage:number;eloPointScale:number;v1Baseline:number;marginSigma:number}>;

/** Returns the projected home-minus-away margin, or null when a team has no history. */
/** `date` (scheduled start) lets schedule-aware models use rest days; results are never needed. */
export type MarginPredictor=(home:string,away:string,neutral:boolean,date?:string)=>number|null;

const bothSides=(games:CompletedGame[]):TeamGame[]=>games.flatMap(g=>[
 {date:g.date,team:g.home,opponent:g.away,teamScore:g.homeScore,opponentScore:g.awayScore,location:g.neutral?"neutral" as const:"home" as const},
 {date:g.date,team:g.away,opponent:g.home,teamScore:g.awayScore,opponentScore:g.homeScore,location:g.neutral?"neutral" as const:"away" as const}
]);
const homeRows=(games:CompletedGame[]):TeamGame[]=>games.map(g=>({
 date:g.date,team:g.home,opponent:g.away,teamScore:g.homeScore,opponentScore:g.awayScore,
 location:g.neutral?"neutral" as const:"home" as const
}));

/**
 * Fit one model on games that finished strictly before `asOf`.
 * Callers must pass only past games; this function also refuses later ones.
 */
export function fitMarginModel(model:ModelId,history:CompletedGame[],sport:EngineSport,asOf:Date,schedule?:Schedule):MarginPredictor{
 const cutoff=asOf.getTime();
 const games=history.filter(g=>Date.parse(g.date)<cutoff);
 const s=SPORT_SETTINGS[sport];
 const known=new Set(games.flatMap(g=>[g.home,g.away]));
 const hfa=(neutral:boolean)=>neutral?0:s.homeAdvantage;
 switch(model){
  case "home-baseline":
   return (home,away,neutral)=>known.has(home)&&known.has(away)?hfa(neutral):null;
  case "elo-margin":{
   const elo=fitElo(games,s.eloPointScale,s.homeAdvantage);
   return (home,away,neutral)=>{
    const h=elo.get(home),a=elo.get(away);
    return h===undefined||a===undefined?null:(h-a)*s.eloPointScale+hfa(neutral);
   };
  }
  case "massey-ridge":{
   const r=fitMasseyRidge(games,s.homeAdvantage);
   return (home,away,neutral)=>{
    const h=r.get(home),a=r.get(away);
    return h===undefined||a===undefined?null:h-a+hfa(neutral);
   };
  }
  case "rounders-v1":{
   // Exactly what the market board has shown customers: projected home minus away score.
   const ratings=buildRatings(bothSides(games));
   return (home,away,neutral)=>{
    const p=projectMatchup(ratings,away,home,s.v1Baseline,hfa(neutral));
    return p?p.projectedHome-p.projectedAway:null;
   };
  }
  case "power-v2":{
   const board=computePowerBoard(homeRows(games),sport,new Date(cutoff-1));
   const r=new Map(board.rankings.map(x=>[x.team,x.rating]));
   return (home,away,neutral)=>{
    const h=r.get(home),a=r.get(away);
    return h===undefined||a===undefined?null:h-a+(neutral?0:board.parameters.homeAdvantage);
   };
  }
  case "blend-v1":
  case "gametime-v1":
   return ()=>null;   // needs a market line; built in the prediction job, not from history
  case "power-v3":{
   const f=fitPowerV3(games,sport,asOf,schedule);
   return (home,away,neutral,date)=>f.predict(home,away,neutral,date);
  }
  case "walters-v2":
  case "walters-v2-fitted":{
   const f=fitWalters(games,sport,asOf,schedule,WALTERS_CONFIG[sport],model==="walters-v2-fitted"?{factorMode:"fitted"}:{});
   return (home,away,neutral,date)=>f.predict(home,away,neutral,date);
  }
  case "hybrid-mw-v2":{
   // Massey-style power index blended with the Walters BASE, then the Walters situational points
   // added once (power-v2 has no situational terms, so nothing is counted twice).
   const m=fitMarginModel("power-v2",games,sport,asOf,schedule),w=fitWalters(games,sport,asOf,schedule),k=WALTERS_CONFIG[sport].hybridWeight;
   return (home,away,neutral,date)=>{const a=m(home,away,neutral,date),b=w.base(home,away,neutral);return a===null||b===null?null:k*a+(1-k)*b+w.situational(home,away,neutral,date);};
  }
  case "power-v4":{
   const f=fitPowerV4(games,sport,asOf,schedule);
   return (home,away,neutral,date)=>f.predict(home,away,neutral,date);
  }
  case "rounders-v3":{
   const v3=fitV3(games,sport,asOf,schedule);
   return (home,away,neutral,date)=>v3.predict(home,away,neutral,date);
  }
  // Outside the walk-forward loop there are no out-of-sample weights yet: equal weights.
  case "ensemble-w":
  case "ensemble":{
   // Equal-weight average of the strongest independent fits; null unless every member covers the game.
   const members=(["power-v2","rpi-v2.1","elo-margin","rounders-v3"] as const).map(m=>fitMarginModel(m,games,sport,asOf,schedule));
   return (home,away,neutral,date)=>{
    let sum=0;
    for(const f of members){const v=f(home,away,neutral,date);if(v===null||!Number.isFinite(v))return null;sum+=v;}
    return sum/members.length;
   };
  }
  case "rpi-v2.1":{
   const fit=fitResearchRpi(homeRows(games),sport,asOf);
   return (home,away,neutral)=>{
    const h=fit.ratings.get(home),a=fit.ratings.get(away);
    return h===undefined||a===undefined?null:h-a+(neutral?0:fit.homeAdvantage);
   };
  }
 }
}
