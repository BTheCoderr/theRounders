import {uniqueCompletedGames,type CompletedGame} from "../powerRatings.ts";
import type {TeamGame} from "../ratings";
import {ALL_MODELS,ENGINE_REVISION,ENSEMBLE_MEMBERS,fitMarginModel,type EngineSport,type MarginPredictor,type ModelId} from "./models.ts";
import {TOTALS_MODEL,TOTALS_V2_MODEL,fitTotals,fitTotalsV2,leagueAverageTotal} from "./totals.ts";
import {buildSchedule} from "./v3.ts";
import {calibratedSigma,fitPlatt,plattProbability,type Platt} from "./calibration.ts";
import {fitWeights,weightedMargin,type Forecast} from "../research/weightedEnsemble.ts";
import {SPORT_CONFIG,seasonFor} from "../sports.ts";
import {summarizeForecasts,winProbability,type ForecastSummary,type GradedForecast} from "./metrics.ts";
import {learnTotalWeight,learnWeight,type BlendTraining,type TotalTraining} from "./blend.ts";
import {fitWalters,type WaltersFit} from "./walters/model.ts";
import {WALTERS_CONFIG} from "./walters/config.ts";

/**
 * Weekly walk-forward backtest.
 * At each Monday 00:00 UTC origin every model is refit on games that finished
 * before the origin, then predicts that week's games. Results of the week are
 * never visible to its own forecasts. All models are scored on the same games.
 * Win probabilities use σ calibrated from each model's own earlier out-of-sample
 * errors (weeks before the origin only), exactly as live predictions do.
 * These are simulated pregame forecasts on history, not live recorded predictions.
 */
export type ModelBacktest={model:ModelId;summary:ForecastSummary;sigma:number;
 /** Same forecasts mapped through a walk-forward Platt fit (null until enough earlier games). */
 platt:{games:number;brierScore:number|null;logLoss:number|null};
 /** ensemble-w only: latest walk-forward weights. */
 weights?:Record<string,number>};
export type BacktestReport={
 method:"weekly-walk-forward";engineRevision:string;sport:EngineSport;
 asOf:string;from:string|null;through:string|null;
 historicalGames:number;evaluatedGames:number;evaluatedWeeks:number;skippedColdStart:number;
 seasons:number[];
 models:ModelBacktest[];
 totals:{model:string;summary:{games:number;mae:number|null;bias:number|null};baseline:{games:number;mae:number|null;bias:number|null};
  /** totals-v2 on the same games, and whether it beats v1 by more than two standard errors. */
  challenger?:{model:string;summary:{games:number;mae:number|null;bias:number|null};maeDifference:number|null;standardError:number|null;recommend:boolean}};
 /** Per-game absolute margin errors, aligned across models, for paired comparisons. */
 paired:Record<ModelId,number[]>;
 pairedBrier:Record<ModelId,number[]>;
 /** True when the time budget stopped the run before the newest weeks were evaluated. */
 truncated?:boolean;
 /**
  * Against the market, when historical closing lines are stored (college: CFBD/CBBD): each model's
  * record against the closing spread, each totals model against the closing total, and the blend
  * weights learned on these out-of-sample forecasts (shrunk to the prior like the live blend).
  */
 market?:{games:number;ats:Record<string,{wins:number;losses:number;pushes:number;winRate:number|null}>;
  ou:Record<string,{wins:number;losses:number;pushes:number;winRate:number|null}>;
  blendWeights:Record<string,{weight:number;games:number}>;totalWeight:{weight:number;games:number}};
};
type Rec={wins:number;losses:number;pushes:number};
const grade=(r:Rec,lean:number,result:number)=>{if(lean===0)return;if(result===0)r.pushes++;else if((result>0)===(lean>0))r.wins++;else r.losses++;};
const DAY=86400000;
export const weekStart=(t:number)=>{const d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-((d.getUTCDay()+6)%7)*DAY;};
/** Season label: the year the season began (MLB: the calendar year). */
export const seasonOf=(date:string,sport?:EngineSport)=>seasonFor(sport,date);

export function runBacktest(rows:TeamGame[],sport:EngineSport,asOf:Date,opts:{maxWeeks?:number;minTrainGames?:number;models?:readonly ModelId[];budgetMs?:number;
 lines?:Map<string,{spreadHome:number|null;total:number|null}>;
 /** Called for every evaluated game with each model's out-of-sample margin and probability (for ROI/CLV joins). */
 onForecast?:(f:{date:string;home:string;away:string;neutral:boolean;actualMargin:number;margins:Record<string,number>;probabilities:Record<string,number>})=>void}={}):BacktestReport{
 const t0=Date.now();let truncated=false;
 const models=opts.models??ALL_MODELS;
 const maxWeeks=opts.maxWeeks??104,minTrain=opts.minTrainGames??SPORT_CONFIG[sport].minTrainGames;
 if(!(Number.isInteger(maxWeeks)&&maxWeeks>=1&&maxWeeks<=260))throw new Error("Invalid evaluation window");
 const history:CompletedGame[]=uniqueCompletedGames(rows,new Date(asOf.getTime()-1));
 // Schedule (dates only) for rest features: known before games are played, so not leakage.
 const schedule=buildSchedule(history);
 const groups=new Map<number,CompletedGame[]>();
 for(const g of history){const k=weekStart(Date.parse(g.date));groups.set(k,[...(groups.get(k)||[]),g]);}
 const weeks=[...groups.keys()].sort((a,b)=>a-b).slice(-maxWeeks);
 // Running out-of-sample squared margin errors per model, updated after each week.
 const sse=new Map<ModelId,number>(models.map(m=>[m,0])),sseN=new Map<ModelId,number>(models.map(m=>[m,0]));
 const forecasts=new Map<ModelId,GradedForecast[]>(models.map(m=>[m,[]]));
 // Earlier weeks' out-of-sample results: Platt pairs per model and ensemble-member margins.
 const plattPairs=new Map<ModelId,Array<{margin:number;won:0|1}>>(models.map(m=>[m,[]]));
 const plattScore=new Map<ModelId,{n:number;brier:number;ll:number}>(models.map(m=>[m,{n:0,brier:0,ll:0}]));
 const memberRows:Forecast[]=[];
 let lastWeights:Record<string,number>|undefined;
 const paired=Object.fromEntries(models.map(m=>[m,[] as number[]])) as Record<ModelId,number[]>;
 const pairedBrier=Object.fromEntries(models.map(m=>[m,[] as number[]])) as Record<ModelId,number[]>;
 const ats=Object.fromEntries(models.map(m=>[m,{wins:0,losses:0,pushes:0}])) as Record<string,Rec>;
 const ou:Record<string,Rec>={[TOTALS_MODEL]:{wins:0,losses:0,pushes:0},[TOTALS_V2_MODEL]:{wins:0,losses:0,pushes:0}};
 const blendRows=Object.fromEntries(models.map(m=>[m,[] as BlendTraining[]])) as Record<string,BlendTraining[]>;
 const totalRows:TotalTraining[]=[];let marketGames=0;
 const keyOf=(g:CompletedGame)=>`${new Date(g.date).toISOString()}|${g.home}|${g.away}`;
 let totN=0,totAbs=0,totBias=0,baseN=0,baseAbs=0,baseBias=0,v2Abs=0,v2Bias=0;const totDiff:number[]=[];
 let evaluated=0,evaluatedWeeks=0,skipped=0,from:string|null=null,through:string|null=null;
 const seasons=new Set<number>();
 for(const origin of weeks){
  // Scheduled functions have a hard time limit: stop cleanly and report how far we got.
  if(opts.budgetMs&&Date.now()-t0>opts.budgetMs){truncated=true;break;}
  const upcoming=groups.get(origin)||[];
  const originDate=new Date(origin);
  const train=history.filter(g=>Date.parse(g.date)<origin);
  if(train.length<minTrain){skipped+=upcoming.length;continue;}
  // Fit each base model once per week; the ensemble reuses these fits.
  const base=new Map<ModelId,MarginPredictor>();
  const fitOnce=(m:ModelId)=>{let f=base.get(m);if(!f){f=fitMarginModel(m,train,sport,originDate,schedule);base.set(m,f);}return f;};
  // Weighted ensemble: inverse-error weights fit only on games settled before this week (PR #38).
  const weights=fitWeights(memberRows,ENSEMBLE_MEMBERS,originDate,100).weights;
  if(models.includes("ensemble-w"))lastWeights=weights;
  const memberMargins=(h:string,a:string,n:boolean,d?:string)=>Object.fromEntries(ENSEMBLE_MEMBERS.map(x=>[x,fitOnce(x)(h,a,n,d)])) as Record<string,number|null>;
  // Walters fit once per week, shared by the Walters model and the hybrid (which uses its base only).
  let wFit:WaltersFit|null=null;const walters=()=>wFit??=fitWalters(train,sport,originDate,schedule);
  let wFitted:WaltersFit|null=null;const waltersFitted=()=>wFitted??=fitWalters(train,sport,originDate,schedule,WALTERS_CONFIG[sport],{factorMode:"fitted"});
  const hk=WALTERS_CONFIG[sport].hybridWeight;
  const predictors=new Map<ModelId,MarginPredictor>(models.map(m=>[m,m==="walters-v2"?((h:string,a:string,n:boolean,d?:string)=>walters().predict(h,a,n,d))
   :m==="walters-v2-fitted"?((h:string,a:string,n:boolean,d?:string)=>waltersFitted().predict(h,a,n,d))
   :m==="hybrid-mw-v2"?((h:string,a:string,n:boolean,d?:string)=>{const x=fitOnce("power-v2")(h,a,n,d),y=walters().base(h,a,n);return x===null||y===null?null:hk*x+(1-hk)*y+walters().situational(h,a,n,d);})
   :m==="ensemble"
   ?((h:string,a:string,n:boolean,d?:string)=>{const parts=Object.values(memberMargins(h,a,n,d));return parts.some(v=>v===null)?null:(parts as number[]).reduce((s,v)=>s+v,0)/parts.length;})
   :m==="ensemble-w"?((h:string,a:string,n:boolean,d?:string)=>{const mm=memberMargins(h,a,n,d);return Object.values(mm).some(v=>v===null)?null:weightedMargin(mm as Record<string,number>,weights);})
   :fitOnce(m)]));
  const platts=new Map<ModelId,Platt|null>(models.map(m=>[m,fitPlatt(plattPairs.get(m)!,SPORT_CONFIG[sport].calibrationGames)]));
  const weekPairs:Array<[ModelId,number,0|1]>=[];
  const weekMembers:Forecast[]=[];
  const totals=fitTotals(train,sport,originDate);
  const totals2=fitTotalsV2(train,sport,originDate);
  const leagueTotal=leagueAverageTotal(train,sport,originDate);
  const sigmas=new Map<ModelId,number>(models.map(m=>[m,calibratedSigma(sport,sse.get(m)!,sseN.get(m)!)]));
  const weekErr:Array<[ModelId,number]>=[];
  let used=0;
  for(const g of upcoming){
   const margins=models.map(m=>predictors.get(m)!(g.home,g.away,g.neutral,g.date));
   const total=totals.predict(g.home,g.away,g.neutral);
   if(margins.some(x=>x===null||!Number.isFinite(x))||!total){skipped++;continue;}
   used++;evaluated++;seasons.add(seasonOf(g.date,sport));
   from??=g.date;through=g.date;
   const actualTotal=g.homeScore+g.awayScore,actualMargin=g.homeScore-g.awayScore;
   const mm=memberMargins(g.home,g.away,g.neutral,g.date);
   if(Object.values(mm).every(v=>v!==null&&Number.isFinite(v)))
    weekMembers.push({eventId:g.date+"|"+g.home+"|"+g.away,startsAt:g.date,settledAt:new Date(Date.parse(g.date)+4*3600000).toISOString(),actualMargin,margins:mm as Record<string,number>});
   totN++;totAbs+=Math.abs(total.total-actualTotal);totBias+=total.total-actualTotal;
   const t2=totals2.predict(g.home,g.away,g.neutral)?.total??total.total;
   v2Abs+=Math.abs(t2-actualTotal);v2Bias+=t2-actualTotal;totDiff.push(Math.abs(t2-actualTotal)-Math.abs(total.total-actualTotal));
   const line=opts.lines?.get(keyOf(g));
   if(line){
    marketGames++;
    if(line.spreadHome!==null)models.forEach((m,i)=>{const mg=margins[i]!;grade(ats[m],mg+line.spreadHome!,actualMargin+line.spreadHome!);
     blendRows[m].push({modelMargin:mg,modelProb:winProbability(mg,sigmas.get(m)!),marketSpreadHome:line.spreadHome,marketProb:null,finalMargin:actualMargin});});
    if(line.total!==null){grade(ou[TOTALS_MODEL],total.total-line.total,actualTotal-line.total);grade(ou[TOTALS_V2_MODEL],t2-line.total,actualTotal-line.total);
     totalRows.push({modelTotal:total.total,marketTotal:line.total,finalTotal:actualTotal});}
   }
   if(opts.onForecast)opts.onForecast({date:g.date,home:g.home,away:g.away,neutral:g.neutral,actualMargin,
    margins:Object.fromEntries(models.map((m,i)=>[m,margins[i]!])),probabilities:Object.fromEntries(models.map((m,i)=>[m,winProbability(margins[i]!,sigmas.get(m)!)]))});
   if(leagueTotal!==null){baseN++;baseAbs+=Math.abs(leagueTotal-actualTotal);baseBias+=leagueTotal-actualTotal;}
   models.forEach((m,i)=>{
    const margin=margins[i]!,p=winProbability(margin,sigmas.get(m)!);
    weekErr.push([m,(margin-actualMargin)**2]);
    forecasts.get(m)!.push({homeWinProbability:p,projectedMargin:margin,projectedTotal:total.total,homeScore:g.homeScore,awayScore:g.awayScore});
    paired[m].push(Math.abs(margin-actualMargin));
    pairedBrier[m].push(actualMargin===0?NaN:(p-(actualMargin>0?1:0))**2);
    if(actualMargin!==0){
     const y:0|1=actualMargin>0?1:0;weekPairs.push([m,margin,y]);
     const pl=platts.get(m);
     if(pl){const q=plattProbability(pl,margin),s=plattScore.get(m)!;s.n++;s.brier+=(q-y)**2;s.ll-=Math.log(y?q:1-q);}
    }
   });
  }
  for(const [m,e] of weekErr){sse.set(m,sse.get(m)!+e);sseN.set(m,sseN.get(m)!+1);}
  for(const [m,x,y] of weekPairs)plattPairs.get(m)!.push({margin:x,won:y});
  memberRows.push(...weekMembers);
  if(used)evaluatedWeeks++;
 }
 const r=(x:number)=>Number(x.toFixed(4));
 return {
  method:"weekly-walk-forward",engineRevision:ENGINE_REVISION,sport,asOf:asOf.toISOString(),from,through,
  historicalGames:history.length,evaluatedGames:evaluated,evaluatedWeeks,skippedColdStart:skipped,
  seasons:[...seasons].sort((a,b)=>a-b),
  models:models.map(m=>{const s=plattScore.get(m)!;return {model:m,summary:summarizeForecasts(forecasts.get(m)!),sigma:r(calibratedSigma(sport,sse.get(m)!,sseN.get(m)!)),
   platt:{games:s.n,brierScore:s.n?r(s.brier/s.n):null,logLoss:s.n?r(s.ll/s.n):null},
   ...(m==="ensemble-w"&&lastWeights?{weights:Object.fromEntries(Object.entries(lastWeights).map(([k,v])=>[k,r(v)]))}:{})};}),
  totals:{model:TOTALS_MODEL,
   summary:{games:totN,mae:totN?r(totAbs/totN):null,bias:totN?r(totBias/totN):null},
   baseline:{games:baseN,mae:baseN?r(baseAbs/baseN):null,bias:baseN?r(baseBias/baseN):null},
   challenger:(()=>{const n=totDiff.length;const mean=n?totDiff.reduce((a,x)=>a+x,0)/n:null;
    const se=n>1&&mean!==null?Math.sqrt(totDiff.reduce((a,x)=>a+(x-mean)**2,0)/(n-1)/n):null;
    // Same rule as the margin gate: enough games, two seasons, lower error by more than 2 SE.
    const recommend=mean!==null&&se!==null&&n>=SPORT_CONFIG[sport].gateGames&&seasons.size>=2&&mean< -2*se;
    return {model:TOTALS_V2_MODEL,summary:{games:n,mae:n?r(v2Abs/n):null,bias:n?r(v2Bias/n):null},maeDifference:mean===null?null:r(mean),standardError:se===null?null:r(se),recommend};})()},
  paired,pairedBrier,truncated,
  ...(marketGames?{market:{games:marketGames,
   ats:Object.fromEntries(Object.entries(ats).map(([k,v])=>[k,{...v,winRate:v.wins+v.losses?r(v.wins/(v.wins+v.losses)):null}])),
   ou:Object.fromEntries(Object.entries(ou).map(([k,v])=>[k,{...v,winRate:v.wins+v.losses?r(v.wins/(v.wins+v.losses)):null}])),
   // Spread-based weights only (no historical moneylines for NHL/MLB here).
   blendWeights:Object.fromEntries(Object.entries(blendRows).filter(([,v])=>v.length).map(([k,v])=>{const w=learnWeight("NBA",v);return [k,{weight:w.weight,games:w.games}];})),
   totalWeight:(()=>{const t=learnTotalWeight(totalRows);return {weight:t.weight,games:t.games};})()}}:{})
 };
}
