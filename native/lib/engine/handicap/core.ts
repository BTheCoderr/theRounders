import {normalCdf} from "../metrics.ts";

/**
 * Rounders Handicapping Engine (shadow). Separate from the prediction engine and from the plays ledger:
 * it reads a locked prediction plus the market at decision time and makes its own call, per market
 * (spread, moneyline, total), recording every eligible opportunity, plays and passes alike.
 *
 *  - Prior scorer ("prior-v1"): the probability our lean side wins, from the locked projection and the
 *    line (normal approximation with per-sport spreads, an assumption the learned scorer recalibrates).
 *  - Learned scorer ("learned-v1"): logistic regression on the prior plus situational and market features,
 *    trained walk-forward on graded opportunities only (never the future). It makes decisions only after
 *    the promotion gate: enough out-of-sample games across enough days, beating the prior consistently.
 *  - Fixed hypothetical units (1 per play) so selection quality is judged apart from sizing.
 */
export const HANDICAP_ENGINE="handicap-v1";
export type Market="spread"|"moneyline"|"total";
export const MARKETS:readonly Market[]=["spread","moneyline","total"];
export type HSport="NBA"|"NFL"|"NCAAM"|"NCAAF"|"NHL"|"MLB";

/** Per-sport spread of outcomes around the projection (assumption; the learned scorer recalibrates). */
export const SIGMA:Record<HSport,{margin:number;total:number}>={
 NBA:{margin:12.5,total:18},NCAAM:{margin:11,total:16},NFL:{margin:13.5,total:13},NCAAF:{margin:16,total:16},NHL:{margin:2.3,total:2.2},MLB:{margin:4.5,total:4.4}};
/** Puck/run lines are not point spreads: spread opportunities are not offered for these. */
export const NO_SPREAD=new Set<HSport>(["NHL","MLB"]);
export const PLAY_PROB=0.545;          // spread/total at -110 (break-even 52.4%) plus a margin
export const ML_EDGE=0.03;             // moneyline: our probability over the no-vig market probability
export const ML_MIN_EV=0.02;

export type MarketInputs={
 projectedMargin:number;projectedTotal:number|null;homeWinProb:number;
 spreadHome:number|null;total:number|null;homeMoneyline:number|null;awayMoneyline:number|null;marketHomeProb:number|null;
};
export const impliedProb=(american:number)=>american<0?-american/(-american+100):100/(american+100);
export const payout=(american:number)=>american<0?100/-american:american/100;
/** No-vig home probability from the two moneylines, falling back to a supplied market probability. */
export function noVigHome(i:MarketInputs):number|null{
 if(i.homeMoneyline!==null&&i.awayMoneyline!==null){const h=impliedProb(i.homeMoneyline),a=impliedProb(i.awayMoneyline);return h/(h+a);}
 return i.marketHomeProb;
}
export type Lean={market:Market;side:"home"|"away"|"over"|"under";line:number|null;price:number;prior:number;edge:number};
/** The side our projection prefers in one market, with the prior probability it wins. Null = not offered. */
export function lean(sport:HSport,market:Market,i:MarketInputs):Lean|null{
 const s=SIGMA[sport];
 if(market==="spread"){
  if(NO_SPREAD.has(sport)||i.spreadHome===null)return null;
  const gap=i.projectedMargin+i.spreadHome;               // > 0: home covers in our projection
  const p=normalCdf(Math.abs(gap)/s.margin);
  return {market,side:gap>=0?"home":"away",line:i.spreadHome,price:-110,prior:p,edge:Number(Math.abs(gap).toFixed(2))};
 }
 if(market==="total"){
  if(i.total===null||i.projectedTotal===null)return null;
  const gap=i.projectedTotal-i.total;
  return {market,side:gap>=0?"over":"under",line:i.total,price:-110,prior:normalCdf(Math.abs(gap)/s.total),edge:Number(Math.abs(gap).toFixed(2))};
 }
 const mkt=noVigHome(i);if(mkt===null)return null;
 const home=i.homeWinProb>=mkt;
 const price=home?i.homeMoneyline:i.awayMoneyline;
 const p=home?i.homeWinProb:1-i.homeWinProb,m=home?mkt:1-mkt;
 return {market,side:home?"home":"away",line:null,price:price??(m>=0.5?-Math.round(100*m/(1-m)):Math.round(100*(1-m)/m)),prior:p,edge:Number((p-m).toFixed(4))};
}
/** Prior decision rule. */
export function priorPlay(l:Lean,p=l.prior):boolean{
 if(l.market==="moneyline"){const ev=p*payout(l.price)-(1-p);return l.edge>=ML_EDGE&&ev>=ML_MIN_EV;}
 return p>=PLAY_PROB;
}

/** Situational and market features, oriented to the lean side (positive = favours our lean). */
export type Features={
 gap:number;spreadSize:number;leanIsFavorite:number;leanIsHome:number;
 restDiff:number;leanBackToBack:number;oppBackToBack:number;gamesLast7Diff:number;
 sosDiff:number;formDiff:number;travelMiles:number;situational:number;
 injury:number;move:number;pinnacleDiff:number;hasPinnacle:number;
};
export const FEATURE_KEYS=["gap","spreadSize","leanIsFavorite","leanIsHome","restDiff","leanBackToBack","oppBackToBack","gamesLast7Diff",
 "sosDiff","formDiff","travelMiles","situational","injury","move","pinnacleDiff","hasPinnacle"] as const;
const logit=(p:number)=>{const q=Math.min(0.999,Math.max(0.001,p));return Math.log(q/(1-q));};
const sig=(z:number)=>1/(1+Math.exp(-z));
/** Model inputs: logit(prior) first, then features scaled to comparable ranges. */
export function vectorize(prior:number,f:Features):number[]{
 return [logit(prior),f.gap/10,f.spreadSize/10,f.leanIsFavorite,f.leanIsHome,Math.max(-3,Math.min(3,f.restDiff))/3,f.leanBackToBack,f.oppBackToBack,
  f.gamesLast7Diff/3,f.sosDiff/5,f.formDiff/10,f.travelMiles/2000,f.situational,f.injury/5,f.move/3,f.pinnacleDiff/3,f.hasPinnacle];
}
export type Logistic={weights:number[];bias:number};
/** L2-regularised logistic regression by gradient descent (small, dependency-free). */
export function fitLogistic(X:number[][],y:number[],l2=1,iters=400,lr=0.1):Logistic{
 const d=X[0]?.length??0;const w=new Array(d).fill(0);let b=0;
 if(d)w[0]=1;                                            // start from "trust the prior"
 for(let it=0;it<iters;it++){
  const g=new Array(d).fill(0);let gb=0;
  for(let i=0;i<X.length;i++){let z=b;for(let j=0;j<d;j++)z+=w[j]*X[i][j];const e=sig(z)-y[i];for(let j=0;j<d;j++)g[j]+=e*X[i][j];gb+=e;}
  const n=Math.max(1,X.length);
  for(let j=0;j<d;j++)w[j]-=lr*(g[j]/n+l2*(j===0?w[j]-1:w[j])/n);
  b-=lr*gb/n;
 }
 return {weights:w.map(v=>Number(v.toFixed(5))),bias:Number(b.toFixed(5))};
}
export const predictLogistic=(m:Logistic,x:number[])=>{let z=m.bias;for(let j=0;j<x.length;j++)z+=(m.weights[j]??0)*x[j];return sig(z);};

/** A graded opportunity (plays and passes) for learning and evaluation. */
export type Graded={decidedAt:string;market:Market;prior:number;features:Features;won:boolean|null;price:number;played:boolean;clv:number|null};
export const GATE={minTrain:300,minTest:400,minDays:21,blocks:4,blocksToWin:3};
export type GateResult={eligible:boolean;reason:string;testGames:number;days:number;priorLogLoss:number|null;learnedLogLoss:number|null;blockWins:number;model:Logistic|null};
const ll=(p:number,y:boolean)=>-(y?Math.log(Math.max(1e-6,p)):Math.log(Math.max(1e-6,1-p)));
/**
 * Walk-forward test of the learned scorer against the prior on one sport and market. The model for each
 * test opportunity is fitted only on opportunities decided strictly earlier (refit every 50). Promotion
 * needs enough test games over enough days and a lower log loss than the prior in most later blocks.
 */
export function walkForward(rows:readonly Graded[]):GateResult{
 const xs=rows.filter(r=>r.won!==null).sort((a,b)=>Date.parse(a.decidedAt)-Date.parse(b.decidedAt));
 const empty={testGames:0,days:0,priorLogLoss:null,learnedLogLoss:null,blockWins:0,model:null};
 if(xs.length<GATE.minTrain+50)return {eligible:false,reason:`needs ${GATE.minTrain+50} graded opportunities (has ${xs.length})`,...empty};
 const test:Array<{t:number;lp:number;ll:number}>=[];let model:Logistic|null=null;
 for(let i=GATE.minTrain;i<xs.length;i++){
  const cut=Date.parse(xs[i].decidedAt);
  if(!model||(i-GATE.minTrain)%50===0){
   const train=xs.slice(0,i).filter(r=>Date.parse(r.decidedAt)<cut);
   model=fitLogistic(train.map(r=>vectorize(r.prior,r.features)),train.map(r=>r.won?1:0));
  }
  const p=predictLogistic(model,vectorize(xs[i].prior,xs[i].features));
  test.push({t:cut,lp:ll(xs[i].prior,xs[i].won!),ll:ll(p,xs[i].won!)});
 }
 const days=test.length?(test[test.length-1].t-test[0].t)/86400000:0;
 const size=Math.floor(test.length/GATE.blocks);let wins=0;
 for(let b=0;b<GATE.blocks&&size>0;b++){const s=test.slice(b*size,(b+1)*size);if(s.reduce((a,x)=>a+x.ll,0)<s.reduce((a,x)=>a+x.lp,0))wins++;}
 const pl=test.reduce((a,x)=>a+x.lp,0)/Math.max(1,test.length),lm=test.reduce((a,x)=>a+x.ll,0)/Math.max(1,test.length);
 const finalModel=fitLogistic(xs.map(r=>vectorize(r.prior,r.features)),xs.map(r=>r.won?1:0));
 const enough=test.length>=GATE.minTest&&days>=GATE.minDays;
 const eligible=enough&&lm<pl&&wins>=GATE.blocksToWin;
 return {eligible,reason:eligible?"beat the prior out of sample":!enough?`needs ${GATE.minTest} test games over ${GATE.minDays} days (has ${test.length} over ${days.toFixed(0)})`:"did not beat the prior consistently",
  testGames:test.length,days:Number(days.toFixed(1)),priorLogLoss:Number(pl.toFixed(4)),learnedLogLoss:Number(lm.toFixed(4)),blockWins:wins,model:finalModel};
}

export type Evaluation={opportunities:number;plays:number;wins:number;losses:number;pushes:number;accuracy:number|null;
 brier:number|null;calibration:Array<{bucket:string;n:number;predicted:number;actual:number}>;
 clvGames:number;avgClv:number|null;beatClose:number|null;units:number;roi:number|null;maxDrawdown:number};
/** Accuracy, calibration (all opportunities), CLV, hypothetical ROI and drawdown (plays, 1 unit each). */
export function evaluate(rows:ReadonlyArray<{prior:number;p:number;won:boolean|null;push:boolean;played:boolean;price:number;clv:number|null;decidedAt:string}>):Evaluation{
 const graded=rows.filter(r=>r.won!==null||r.push);
 const plays=graded.filter(r=>r.played).sort((a,b)=>Date.parse(a.decidedAt)-Date.parse(b.decidedAt));
 let units=0,peak=0,dd=0,w=0,l=0,pu=0;
 for(const r of plays){if(r.push){pu++;continue;}if(r.won){w++;units+=payout(r.price);}else{l++;units-=1;}peak=Math.max(peak,units);dd=Math.max(dd,peak-units);}
 const dec=graded.filter(r=>r.won!==null);
 const brier=dec.length?dec.reduce((a,r)=>a+(r.p-(r.won?1:0))**2,0)/dec.length:null;
 const buckets=[[0.5,0.53],[0.53,0.56],[0.56,0.6],[0.6,0.7],[0.7,1.01]];
 const calibration=buckets.map(([a,b])=>{const xs=dec.filter(r=>r.p>=a&&r.p<b);return {bucket:`${(a*100).toFixed(0)}-${Math.min(100,b*100).toFixed(0)}%`,n:xs.length,
  predicted:xs.length?Number((xs.reduce((s,r)=>s+r.p,0)/xs.length).toFixed(3)):0,actual:xs.length?Number((xs.filter(r=>r.won).length/xs.length).toFixed(3)):0};}).filter(b=>b.n>0);
 const clv=plays.filter(r=>r.clv!==null).map(r=>r.clv!);
 return {opportunities:graded.length,plays:plays.length,wins:w,losses:l,pushes:pu,accuracy:w+l?Number((w/(w+l)).toFixed(3)):null,
  brier:brier===null?null:Number(brier.toFixed(4)),calibration,clvGames:clv.length,avgClv:clv.length?Number((clv.reduce((a,b)=>a+b,0)/clv.length).toFixed(3)):null,
  beatClose:clv.length?Number((clv.filter(x=>x>0).length/clv.length).toFixed(3)):null,units:Number(units.toFixed(2)),roi:plays.length-pu?Number((units/(plays.length-pu)).toFixed(3)):null,maxDrawdown:Number(dd.toFixed(2))};
}
/** Result of the lean side: true = won, false = lost, null = push. */
export function settle(market:Market,side:Lean["side"],line:number|null,homeScore:number,awayScore:number):boolean|null{
 if(market==="moneyline"){if(homeScore===awayScore)return null;return (homeScore>awayScore)===(side==="home");}
 if(market==="spread"){const c=homeScore-awayScore+(line??0);if(c===0)return null;return (c>0)===(side==="home");}
 const t=homeScore+awayScore;if(line===null||t===line)return null;return (t>line)===(side==="over");
}
/** Closing line value in points (spread/total) or probability (moneyline), positive = we beat the close. */
export function clv(market:Market,side:Lean["side"],decided:number|null,close:number|null):number|null{
 if(decided===null||close===null)return null;
 if(market==="spread")return Number((side==="home"?decided-close:close-decided).toFixed(2));
 if(market==="total")return Number((side==="over"?close-decided:decided-close).toFixed(2));
 return Number((side==="home"?close-decided:decided-close).toFixed(4));   // moneyline: no-vig home probability moved toward our side
}
