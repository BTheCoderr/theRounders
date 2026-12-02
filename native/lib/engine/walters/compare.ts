import type {TeamGame} from "../../ratings";
import type {EngineSport,ModelId} from "../models.ts";
import {runBacktest,type BacktestReport} from "../backtest.ts";
import {clvPoints,noVig,settleMoneyline} from "./market.ts";
import {differentialPercent,pointValues,stars} from "./keyNumbers.ts";
import {fitWalters} from "./model.ts";
import {uniqueCompletedGames} from "../../powerRatings.ts";
import {WALTERS_CONFIG,WALTERS_FITTED_MODEL,WALTERS_MODEL,HYBRID_MODEL} from "./config.ts";

/**
 * Three-way walk-forward comparison: the current Rounders champion, the Walters-inspired engine
 * and the Massey + Walters hybrid, on exactly the same games (the backtest skips a game unless
 * every model can forecast it). Weekly origins; each week every model is fit only on games before
 * it. Odds-based metrics use only odds that were actually captured, joined by date and teams;
 * games without them are counted as such, never imputed.
 */
export type OddsRow={date:string;home:string;away:string;
 openSpreadHome:number|null;closeSpreadHome:number|null;closeHomeMoneyline:number|null;closeAwayMoneyline:number|null};
export type ModelComparison={model:string;games:number;straightUp:number|null;mae:number|null;rmse:number|null;brier:number|null;logLoss:number|null;
 calibration:BacktestReport["models"][number]["summary"]["calibration"];
 ats:{games:number;wins:number;losses:number;pushes:number;winRate:number|null};
 roi:{bets:number;units:number;roi:number|null;note:string};
 clv:{games:number;avgPoints:number|null;beatClose:number|null};
 stars:{plays:number;stake:number;wins:number;losses:number;pushes:number;units:number;roi:number|null;note:string}|null};
export type ComparisonReport={sport:EngineSport;asOf:string;from:string|null;through:string|null;evaluatedGames:number;evaluatedWeeks:number;truncated:boolean;
 oddsGames:{spreads:number;moneylines:number;openAndClose:number};models:ModelComparison[];
 pairedVsChampion:Record<string,{games:number;maeDifference:number|null;brierDifference:number|null;maeStdError:number|null;brierStdError:number|null}>;
 waltersSettings:string;
 waltersFit:{alpha:number;homeEdge:number;factorMode:string;coefficients:Record<string,number>;diagnostics:unknown;fittedCoefficients:Record<string,number>|null}};
const key=(d:string,h:string,a:string)=>`${new Date(d).toISOString().slice(0,10)}|${h}|${a}`;
const r=(x:number,d=4)=>Number(x.toFixed(d));

export function compareModels(rows:TeamGame[],sport:EngineSport,asOf:Date,champion:ModelId,
 opts:{maxWeeks?:number;odds?:readonly OddsRow[];edge?:number;budgetMs?:number;diagnostic?:boolean;pointFallback?:Readonly<Record<number,number>>}={}):ComparisonReport{
 const models:ModelId[]=[champion,WALTERS_MODEL,HYBRID_MODEL,...(opts.diagnostic&&WALTERS_CONFIG[sport].factorMode!=="off"?[WALTERS_FITTED_MODEL]:[])] as ModelId[];
 const values=pointValues(opts.pointFallback);
 const odds=new Map((opts.odds||[]).map(o=>[key(o.date,o.home,o.away),o]));
 const lines=new Map<string,{spreadHome:number|null;total:number|null}>();
 const per=Object.fromEntries(models.map(m=>[m,{ats:{games:0,wins:0,losses:0,pushes:0},bets:0,units:0,clvN:0,clvSum:0,clvPos:0,
  st:{plays:0,stake:0,wins:0,losses:0,pushes:0,units:0}}]));
 const edge=opts.edge??0.03;let spreads=0,mls=0,oc=0;
 const report=runBacktest(rows,sport,asOf,{maxWeeks:opts.maxWeeks,models,budgetMs:opts.budgetMs,lines,
  onForecast:f=>{
   const o=odds.get(key(f.date,f.home,f.away));if(!o)return;
   if(o.closeSpreadHome!==null)spreads++;
   const ml=o.closeHomeMoneyline!==null&&o.closeAwayMoneyline!==null;if(ml)mls++;
   if(o.openSpreadHome!==null&&o.closeSpreadHome!==null)oc++;
   for(const m of models){
    const margin=f.margins[m],p=f.probabilities[m],s=per[m];
    // Against the closing spread.
    if(o.closeSpreadHome!==null){const lean=margin+o.closeSpreadHome,res=f.actualMargin+o.closeSpreadHome;
     if(lean!==0){s.ats.games++;if(res===0)s.ats.pushes++;else if((res>0)===(lean>0))s.ats.wins++;else s.ats.losses++;}
     // Chapter 22 star system (NFL): value of the points between our margin and the market's.
     if(sport==="NFL"){const st=stars(differentialPercent(margin,-o.closeSpreadHome,values));
      if(st>0&&lean!==0){s.st.plays++;s.st.stake+=st;
       if(res===0)s.st.pushes++;else if((res>0)===(lean>0)){s.st.wins++;s.st.units+=st*100/110;}else{s.st.losses++;s.st.units-=st;}}}}
    // Moneyline ROI: 1 unit on the side whose model probability beats the no-vig close by `edge`, at the closing price.
    if(ml&&f.actualMargin!==0){const nv=noVig(o.closeHomeMoneyline!,o.closeAwayMoneyline!);
     const home=p-nv.home>=edge,away=(1-p)-nv.away>=edge;
     if(home||away){s.bets++;s.units+=settleMoneyline(home?o.closeHomeMoneyline!:o.closeAwayMoneyline!,home?f.actualMargin>0:f.actualMargin<0);}}
    // CLV: the side the model takes against the OPENING spread, and how far the close moved its way.
    if(o.openSpreadHome!==null&&o.closeSpreadHome!==null&&-margin!==o.openSpreadHome){
     const side=-margin<o.openSpreadHome?"home":"away";const c=clvPoints(side,o.openSpreadHome,o.closeSpreadHome);
     s.clvN++;s.clvSum+=c;if(c>0)s.clvPos++;}
   }
  }});
 const champ=report.paired[champion]||[],champB=report.pairedBrier[champion]||[];
 const mean=(xs:number[])=>{const v=xs.filter(Number.isFinite);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
 // Standard error of a paired mean difference (games treated as independent; a guide, not a test).
 const se=(xs:number[])=>{const v=xs.filter(Number.isFinite);if(v.length<2)return null;const m=v.reduce((a,b)=>a+b,0)/v.length;
  return Math.sqrt(v.reduce((a,x)=>a+(x-m)**2,0)/(v.length-1)/v.length);};
 return {sport,asOf:asOf.toISOString(),from:report.from,through:report.through,evaluatedGames:report.evaluatedGames,evaluatedWeeks:report.evaluatedWeeks,
  truncated:Boolean(report.truncated),oddsGames:{spreads,moneylines:mls,openAndClose:oc},
  models:report.models.map(mb=>{const s=per[mb.model],sm=mb.summary;return {model:mb.model,games:sm.games,straightUp:sm.winnerAccuracy,mae:sm.marginMAE,rmse:sm.marginRMSE,
   brier:sm.brierScore,logLoss:sm.logLoss,calibration:sm.calibration,
   ats:{...s.ats,winRate:s.ats.wins+s.ats.losses?r(s.ats.wins/(s.ats.wins+s.ats.losses)):null},
   roi:{bets:s.bets,units:r(s.units,2),roi:s.bets?r(s.units/s.bets):null,note:`1 unit when model beats no-vig close by ${edge*100}%, priced at the captured close`},
   clv:{games:s.clvN,avgPoints:s.clvN?r(s.clvSum/s.clvN,3):null,beatClose:s.clvN?r(s.clvPos/s.clvN,3):null},
   stars:sport==="NFL"?{...s.st,units:r(s.st.units,2),roi:s.st.stake?r(s.st.units/s.st.stake):null,
    note:"Stake = stars (book table) vs the captured closing spread; pushes refund; priced at an assumed -110 because spread prices are not in the export"}:null};}),
  pairedVsChampion:Object.fromEntries(models.filter(m=>m!==champion).map(m=>{
   const a=report.paired[m]||[],b=report.pairedBrier[m]||[];
   const d=a.map((x,i)=>x-champ[i]),db=b.map((x,i)=>x-champB[i]);
   const sm=se(d),sb=se(db);
   return [m,{games:a.length,maeDifference:mean(d)===null?null:r(mean(d)!),brierDifference:mean(db)===null?null:r(mean(db)!),
    maeStdError:sm===null?null:r(sm),brierStdError:sb===null?null:r(sb)}];})),
  waltersSettings:WALTERS_CONFIG[sport].calibrateUpdateWeight?"update weight fitted on training games (no book value for this sport); situational terms fitted":"book update weight 0.10; Chapter 22 S/W/E factors at book values",
  waltersFit:(()=>{const hist=uniqueCompletedGames(rows,asOf);
   const f=fitWalters(hist,sport,asOf);const ff=WALTERS_CONFIG[sport].factorMode!=="off"?fitWalters(hist,sport,asOf,undefined,WALTERS_CONFIG[sport],{factorMode:"fitted"}):null;
   return {alpha:f.alpha,homeEdge:f.homeEdge,factorMode:f.factorMode,coefficients:f.coefficients,diagnostics:f.diagnostics,fittedCoefficients:ff?ff.coefficients:null};})()};
}
