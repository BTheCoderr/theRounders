import {uniqueCompletedGames} from "../powerRatings";
import {archiveConfigured,getVerifiedResearchGames,readTeamRegistry,rest} from "./history";
import {fetchFinals,fetchUpcomingWithLines} from "../results/espnSchedule";
import {predictUpcoming,gradePrediction,modelVersion,snapshotWindow,type PredictionRecord,type UpcomingGame} from "../engine/predict";
import {runBacktest} from "../engine/backtest";
import {evaluatePromotion,championFor} from "../engine/promotion";
import {BACKTEST_CHALLENGERS,CANDIDATE_MODELS,ENGINE_REVISION,ENGINE_SPORTS,SPORT_SETTINGS,type EngineSport,type ModelId} from "../engine/models";
import {SPORT_CONFIG} from "../sports";
import {summarizeForecasts,type ForecastSummary} from "../engine/metrics";
import {sigmaFromSummary} from "../engine/calibration";
import {latestLines,saveEspnLines,saveMultiBook} from "./odds";
import {fetchMultiBook} from "../results/espnMultiBook";
import {blendGame,learnTotalWeight,learnWeight,type BlendTraining,type TotalTraining} from "../engine/blend";
import {currentOuts,saveEspnInjuries} from "./espnInjuries";
import {chooseTotalsModel} from "../engine/totals";
import {historicalLines} from "./marketHistory";

const HOUR=3600000,DAY=24*HOUR;

/** Create first (immutable) pregame predictions for upcoming games. Existing rows are left untouched. */
export async function snapshotPredictions(sport:EngineSport,now=new Date()){
 if(!archiveConfigured())throw new Error("Prediction storage is not configured");
 const {from,to}=snapshotWindow(sport,now);
 const [archive,registry,feed,backtest]=await Promise.all([
  getVerifiedResearchGames(sport),readTeamRegistry(sport),fetchUpcomingWithLines(sport,from,to),latestBacktest(sport).catch(()=>null)
 ]);
 const schedule=feed.games;
 // Free ESPN lines (internal): stored before locking so the pick records the line it was made against.
 let espnLines=0;
 try{espnLines=await saveEspnLines(sport,feed.lines,now);}catch{/* lines are optional */}
 // Every book ESPN lists (consensus + best number per side), for games in the next 30 hours.
 let multiBook:{games:number;books:number}|null=null;
 try{multiBook=await saveMultiBook(sport,await fetchMultiBook(sport,feed.events,new Date(now.getTime()+30*3600000)),now);}catch{/* optional */}
 // ESPN injury report (internal), logged hourly so game-time picks see the latest statuses.
 let injuries:number|null=null;
 try{injuries=await saveEspnInjuries(sport,now);}catch{/* not every league has a report */}
 // Per-model σ from the latest out-of-sample backtest (stored σ, else its margin RMSE).
 const sigmas:Partial<Record<ModelId,number>>={};
 for(const m of backtest?.models||[])sigmas[m.model]=typeof m.sigma==="number"&&m.sigma>0?m.sigma:sigmaFromSummary(sport,m.summary);
 // Use the archive's canonical names (by provider team ID) so models recognize every club.
 const upcoming:UpcomingGame[]=schedule.map(g=>({...g,home:registry.get(g.homeId)||g.home,away:registry.get(g.awayId)||g.away}));
 const history=uniqueCompletedGames(archive.games,now);
 // Totals model: v2 only once the latest backtest shows it beats v1 on the same games (see chooseTotalsModel).
 const totalsModel=chooseTotalsModel(backtest?.totals);
 const rows=predictUpcoming(history,upcoming,sport,now,{dataSource:archive.provider,sigmas,totalsModel});
 // One first prediction per game and model, even across engine revisions.
 const ids=[...new Set(rows.map(r=>r.provider_event_id))].filter(x=>/^\d+$/.test(x));
 const taken=new Set<string>();
 for(let i=0;i<ids.length;i+=100){
  const r=await rest("rounders_predictions?select=provider_event_id,model_id&sport=eq."+sport+"&provider_event_id=in.("+ids.slice(i,i+100).join(",")+")");
  for(const x of await r.json() as Array<{provider_event_id:string;model_id:string}>)taken.add(x.provider_event_id+"|"+x.model_id);
 }
 // Latest captured line per game (stored odds snapshots; no extra provider call).
 let lines:Awaited<ReturnType<typeof latestLines>>=new Map();
 try{lines=await latestLines(sport,ids);}catch{/* no stored odds yet: no market line */}
 // Market Blend v1: power-v2 combined with the line, weight learned from our graded games.
 let blend:{weight:number;games:number;rows:number}|null=null;
 try{
  const w=await blendWeight(sport);
  const sigma=sigmas["power-v2"]??SPORT_SETTINGS[sport].marginSigma;
  const extra=rows.filter(r=>r.model_id==="power-v2").flatMap(r=>{
   const l=lines.get(r.provider_event_id);if(!l)return [];
   const b=blendGame(sport,{margin:r.projected_margin,total:r.projected_total,prob:r.home_win_probability},
    {spreadHome:num(l.spread_home),total:num(l.total),homeProb:num(l.home_win_prob)},w.weight,sigma,w.totalWeight);
   if(!b||!Number.isFinite(b.margin))return [];
   const r2=(x:number)=>Number(x.toFixed(2));
   return [{...r,model_id:"blend-v1" as ModelId,model_version:modelVersion("blend-v1"),
    projected_margin:r2(b.margin),projected_total:r2(b.total),projected_home:r2((b.total+b.margin)/2),projected_away:r2((b.total-b.margin)/2),
    home_win_probability:Number(b.prob.toFixed(4)),projected_winner:b.margin>=0?r.home:r.away,
    data_source:`${r.data_source}; blend w=${w.weight}/tot ${w.totalWeight} (learned on ${w.games} graded games) with ${l.provider==="espn"?"ESPN single-book":"consensus"} line ${l.captured_at}`.slice(0,200)}];
  });
  rows.push(...extra);blend={weight:w.weight,games:w.games,rows:extra.length};
 }catch{/* blend is optional */}
 // Game-Time Pick: the live champion blended with the line captured this hour, made 10-75 minutes
 // before start, after injury reports and lineup news. Stored separately; the early pick never changes.
 let gametime:{rows:number;outs:number}|null=null;
 try{
  const champ=championFor(sport),soon=now.getTime()+75*60000;
  const due=rows.filter(r=>r.model_id===champ&&Date.parse(r.starts_at)<=soon&&!taken.has(r.provider_event_id+"|gametime-v1"));
  if(due.length){
   const w=await blendWeight(sport,champ);
   const sigma=sigmas[champ]??SPORT_SETTINGS[sport].marginSigma;
   const outs=await currentOuts(sport,now).catch(()=>new Map<string,string[]>());
   const r2=(x:number)=>Number(x.toFixed(2));
   const extra=due.flatMap(r=>{
    const l=lines.get(r.provider_event_id);if(!l)return [];
    const b=blendGame(sport,{margin:r.projected_margin,total:r.projected_total,prob:r.home_win_probability},
     {spreadHome:num(l.spread_home),total:num(l.total),homeProb:num(l.home_win_prob)},w.weight,sigma,w.totalWeight);
    if(!b||!Number.isFinite(b.margin))return [];
    const ho=outs.get(r.home)||[],ao=outs.get(r.away)||[];
    const note=ho.length||ao.length?`; out/doubtful ${r.home}: ${ho.join(", ")||"none"} | ${r.away}: ${ao.join(", ")||"none"}`:"";
    return [{...r,model_id:"gametime-v1" as ModelId,model_version:modelVersion("gametime-v1"),
     projected_margin:r2(b.margin),projected_total:r2(b.total),projected_home:r2((b.total+b.margin)/2),projected_away:r2((b.total-b.margin)/2),
     home_win_probability:Number(b.prob.toFixed(4)),projected_winner:b.margin>=0?r.home:r.away,
     data_source:`${champ} + line ${l.captured_at} (w=${w.weight}, tot ${w.totalWeight})${note}`.slice(0,400)}];
   });
   rows.push(...extra);gametime={rows:extra.length,outs:outs.size};
  }
 }catch{/* game-time pick is optional */}
 const fresh=rows.filter(r=>!taken.has(r.provider_event_id+"|"+r.model_id));
 const withMarket=fresh.map(r=>{
  const line=lines.get(r.provider_event_id);
  const ok=Boolean(line&&line.books>0&&(line.spread_home!==null||line.total!==null));
  return {...r,market_spread_home:ok?line!.spread_home:null,market_total:ok?line!.total:null,
   market_source:ok?(line!.provider==="espn"?`espn single-book line (${line!.captured_at})`:line!.provider==="espn-multi"?`espn multi-book consensus (${line!.books} books, ${line!.captured_at})`:`the-odds-api consensus (${line!.books} books, ${line!.captured_at})`):null};
 });
 for(let i=0;i<withMarket.length;i+=200){
  await rest("rounders_predictions?on_conflict=sport,provider,provider_event_id,model_version",{
   method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(withMarket.slice(i,i+200))
  });
 }
 // Plays ledger: official picks starting soon are decided once against the freshest line.
 let plays:unknown=null;
 try{const {decidePlays}=await import("./plays");plays=await decidePlays(sport,now);}catch(e){plays={error:e instanceof Error?e.message:"failed"};}
 return {games:upcoming.length,totalsModel,predictions:withMarket.length,withMarket:withMarket.filter(r=>r.market_source).length,espnLines,multiBook,injuries,blend,gametime,plays};
}

type PendingRow={id:number;sport:EngineSport;provider_event_id:string;starts_at:string;home_team_id:string;away_team_id:string;
 projected_margin:number;projected_total:number;home_win_probability:number};
/** Grade finished games from the verified archive, then directly from the scoreboard. Bounded per run. */
export async function gradePendingPredictions(now=new Date(),limit=300){
 if(!archiveConfigured())throw new Error("Prediction storage is not configured");
 const cutoff=new Date(now.getTime()-90*60000).toISOString();   // games that started 90+ min ago; unfinished ones stay pending
 const res=await rest("rounders_predictions?select=id,sport,provider_event_id,starts_at,home_team_id,away_team_id,projected_margin,projected_total,home_win_probability"+
  "&grade_status=eq.pending&starts_at=lt."+encodeURIComponent(cutoff)+"&order=starts_at.asc&limit="+limit);
 const pending=await res.json() as PendingRow[];
 if(!Array.isArray(pending)||!pending.length)return {graded:0,voided:0,pending:0};
 const finals=new Map<string,{homeId:string;awayId:string;homeScore:number;awayScore:number}>();
 const ids=[...new Set(pending.map(p=>p.provider_event_id))].filter(x=>/^\d+$/.test(x));
 for(let i=0;i<ids.length;i+=100){
  const r=await rest("rounders_games?select=provider_event_id,home_team_id,away_team_id,home_score,away_score&season_phase=eq.regular&provider_event_id=in.("+ids.slice(i,i+100).join(",")+")");
  for(const g of await r.json() as Array<{provider_event_id:string;home_team_id:string;away_team_id:string;home_score:number;away_score:number}>)
   finals.set(g.provider_event_id,{homeId:g.home_team_id,awayId:g.away_team_id,homeScore:g.home_score,awayScore:g.away_score});
 }
 for(const sport of ENGINE_SPORTS){
  const missing=pending.filter(p=>p.sport===sport&&!finals.has(p.provider_event_id));
  if(!missing.length)continue;
  const times=missing.map(p=>Date.parse(p.starts_at));
  const start=new Date(Math.max(Math.min(...times),now.getTime()-14*DAY)-DAY),end=new Date(Math.max(...times)+DAY);
  try{for(const [id,f] of await fetchFinals(sport,start,end))if(!finals.has(id))finals.set(id,f);}catch{/* retry next run */}
 }
 let graded=0,voided=0;
 for(const p of pending){
  const f=finals.get(p.provider_event_id);
  let patch:Record<string,unknown>|null=null;
  // The archive stores neutral-site games in a canonical team order, which can be the reverse of
  // the scoreboard's home/away. Same two teams in swapped slots = same game, scores swapped.
  const same=f&&f.homeId===p.home_team_id&&f.awayId===p.away_team_id;
  const swapped=f&&f.homeId===p.away_team_id&&f.awayId===p.home_team_id;
  if(f&&(same||swapped)){
   const hs=same?f.homeScore:f.awayScore,as=same?f.awayScore:f.homeScore;
   patch={...gradePrediction(p,hs,as),grade_status:"graded",graded_at:now.toISOString()};graded++;
  }else if(Date.parse(p.starts_at)<now.getTime()-7*DAY){
   patch={grade_status:"void",graded_at:now.toISOString()};voided++;   // postponed, cancelled or never reported
  }
  if(patch)await rest("rounders_predictions?id=eq."+p.id+"&grade_status=eq.pending",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(patch)});
 }
 return {graded,voided,pending:pending.length-graded-voided};
}

export type StoredPrediction=PredictionRecord&{
 id:number;market_spread_home:number|null;market_total:number|null;market_source:string|null;
 grade_status:"pending"|"graded"|"void";final_home:number|null;final_away:number|null;
 winner_correct:boolean|null;brier:number|null;margin_error:number|null;total_error:number|null;graded_at:string|null;
};
const COLUMNS="id,sport,provider,provider_event_id,season,starts_at,home,away,home_team_id,away_team_id,neutral,model_id,model_version,totals_model,predicted_at,"+
 "projected_home,projected_away,projected_margin,projected_total,home_win_probability,projected_winner,training_games,training_through,data_source,"+
 "market_spread_home,market_total,market_source,grade_status,final_home,final_away,winner_correct,brier,margin_error,total_error,graded_at";
/** Upcoming (not yet started) predictions plus games that started within the last 12 hours. */
export async function listUpcomingPredictions(sport:EngineSport,model:ModelId,now=new Date()):Promise<StoredPrediction[]>{
 const since=new Date(now.getTime()-12*HOUR).toISOString(),until=new Date(now.getTime()+8*DAY).toISOString();
 const r=await rest("rounders_predictions?select="+COLUMNS+"&sport=eq."+sport+"&model_id=eq."+encodeURIComponent(model)+
  "&starts_at=gte."+encodeURIComponent(since)+"&starts_at=lt."+encodeURIComponent(until)+"&order=starts_at.asc&limit=200");
 return await r.json() as StoredPrediction[];
}
export async function listGradedPredictions(sport:EngineSport,model:ModelId|null,limit=2000):Promise<StoredPrediction[]>{
 const r=await rest("rounders_predictions?select="+COLUMNS+"&sport=eq."+sport+(model?"&model_id=eq."+encodeURIComponent(model):"")+
  "&grade_status=eq.graded&order=starts_at.desc&limit="+Math.min(Math.max(limit,1),5000));
 return await r.json() as StoredPrediction[];
}
export function summarizeStored(rows:StoredPrediction[]):ForecastSummary{
 return summarizeForecasts(rows.filter(r=>r.final_home!==null&&r.final_away!==null).map(r=>({
  homeWinProbability:r.home_win_probability,projectedMargin:r.projected_margin,projectedTotal:r.projected_total,
  homeScore:r.final_home!,awayScore:r.final_away!,marketSpreadHome:r.market_spread_home,marketTotal:r.market_total
 })));
}

/** Daily: walk-forward backtest of every model on verified history, plus the promotion gate. */
export async function recordBacktest(sport:EngineSport,now=new Date()){
 const started=Date.now();
 const archive=await getVerifiedResearchGames(sport);
 // Train on the evaluation window plus two seasons of warm-up. Older games carry ~0 weight in the
 // recency-weighted models, and the full deep archive would not fit the scheduled function's time limit.
 const weeks=SPORT_CONFIG[sport].backtestWeeks;
 const since=now.getTime()-(weeks*7+730)*86400000;
 const recent=archive.games.filter(g=>Date.parse(g.date)>=since);
 // Stored historical closing lines (college), so models are also judged against the market.
 const lines=await historicalLines(sport).catch(()=>new Map());
 const report=runBacktest(recent,sport,now,{maxWeeks:weeks,budgetMs:Math.max(5000,22000-(Date.now()-started)),lines});
 const champion=championFor(sport);
 const promotion=[...CANDIDATE_MODELS,...BACKTEST_CHALLENGERS].filter(m=>m!==champion).map(m=>evaluatePromotion(report,champion,m));
 await rest("rounders_backtests?on_conflict=sport,engine_revision,run_day",{
  method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
  body:JSON.stringify({sport,engine_revision:ENGINE_REVISION,run_day:now.toISOString().slice(0,10),data_source:archive.provider,champion,
   historical_games:report.historicalGames,evaluated_games:report.evaluatedGames,evaluated_weeks:report.evaluatedWeeks,
   seasons:report.seasons,from_game:report.from,through_game:report.through,
   models:report.models,totals:{...report.totals,market:report.market??null},promotion})
 });
 return {ms:Date.now()-started,trainingGames:recent.length,evaluated:report.evaluatedGames,weeks:report.evaluatedWeeks,truncated:report.truncated===true,recommended:promotion.filter(p=>p.recommend).map(p=>p.challenger)};
}
export type StoredBacktest={sport:EngineSport;engine_revision:string;run_day:string;data_source:string;champion:string;
 historical_games:number;evaluated_games:number;evaluated_weeks:number;seasons:number[];from_game:string|null;through_game:string|null;
 models:Array<{model:ModelId;summary:ForecastSummary;sigma?:number}>;totals:unknown;promotion:unknown[]};
/** Latest backtest for the current engine revision; falls back to the newest earlier revision until one runs. */
export async function latestBacktest(sport:EngineSport):Promise<StoredBacktest|null>{
 const base="rounders_backtests?select=sport,engine_revision,run_day,data_source,champion,historical_games,evaluated_games,evaluated_weeks,seasons,from_game,through_game,models,totals,promotion&sport=eq."+sport;
 const current=await (await rest(base+"&engine_revision=eq."+encodeURIComponent(ENGINE_REVISION)+"&order=run_day.desc&limit=1")).json() as StoredBacktest[];
 if(current[0])return current[0];
 const any=await (await rest(base+"&order=run_day.desc,created_at.desc&limit=1")).json() as StoredBacktest[];
 return any[0]||null;
}

export async function findStoredPrediction(sport:EngineSport,eventId:string,model:ModelId):Promise<StoredPrediction|null>{
 if(!/^\d{1,20}$/.test(eventId))return null;
 const r=await rest("rounders_predictions?select="+COLUMNS+"&sport=eq."+sport+"&provider_event_id=eq."+eventId+"&model_id=eq."+encodeURIComponent(model)+"&order=predicted_at.asc&limit=1");
 const rows=await r.json() as StoredPrediction[];
 return rows[0]||null;
}

/** Every stored prediction of one model that involves a team, oldest first. */
export async function listTeamPredictions(sport:EngineSport,model:ModelId,team:string):Promise<StoredPrediction[]>{
 const q=`"${team.replace(/["\\]/g,"")}"`;
 const r=await rest("rounders_predictions?select="+COLUMNS+"&sport=eq."+sport+"&model_id=eq."+encodeURIComponent(model)+
  "&or="+encodeURIComponent(`(home.eq.${q},away.eq.${q})`)+"&grade_status=neq.void&order=starts_at.asc&limit=300");
 return await r.json() as StoredPrediction[];
}

const num=(v:unknown)=>v===null||v===undefined||v===""?null:Number.isFinite(Number(v))?Number(v):null;
/** Model weight for the market blend, learned on graded power-v2 picks vs the last pre-start line. */
export async function blendWeight(sport:EngineSport,base:ModelId="power-v2"){
 const graded=await listGradedPredictions(sport,base,2000);
 const lines=await latestLines(sport,graded.map(g=>g.provider_event_id));
 const training:BlendTraining[]=[],totals:TotalTraining[]=[];
 for(const g of graded){const l=lines.get(g.provider_event_id);
  if(!l||g.final_home===null||g.final_away===null)continue;
  training.push({modelMargin:g.projected_margin,modelProb:g.home_win_probability,marketSpreadHome:num(l.spread_home),marketProb:num(l.home_win_prob),finalMargin:g.final_home-g.final_away});
  totals.push({modelTotal:g.projected_total,marketTotal:num(l.total),finalTotal:g.final_home+g.final_away});}
 const m=learnWeight(sport,training),t=learnTotalWeight(totals);
 // Historical closing lines (college) give thousands of out-of-sample games; use them when they outnumber live ones.
 let out={...m,totalWeight:t.weight,totalGames:t.games,source:"live" as "live"|"backtest"};
 try{
  const bt=await latestBacktest(sport);
  const mk=(bt?.totals as {market?:{blendWeights?:Record<string,{weight:number;games:number}>;totalWeight?:{weight:number;games:number}}|null}|null)?.market;
  const bw=mk?.blendWeights?.[base];
  if(bw&&bw.games>m.games&&bw.games>=300)out={...out,weight:bw.weight,games:bw.games,source:"backtest"};
  if(mk?.totalWeight&&mk.totalWeight.games>t.games&&mk.totalWeight.games>=300)out={...out,totalWeight:mk.totalWeight.weight,totalGames:mk.totalWeight.games};
 }catch{/* live weights */}
 return out;
}
