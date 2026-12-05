import {refreshHistoricalArchive,recordIngestion,recordModelEvaluation,saveComparison,type Sport} from "./history";

/** Strictly bounded import job. No statistical model computation consumes this 30s budget. */
export async function runScheduledSport(sport:Sport):Promise<Response>{
 let imported=0,months:string[]=[],status:"ok"|"error"="ok",detail="";
 try{
  const result=await refreshHistoricalArchive(sport);
  imported=result.games;months=result.months;
  detail="Imported months: "+(months.join(",")||"already up to date");
 }catch(error){
  status="error";detail=error instanceof Error?error.message:"Import failed";
 }
 let receipt=true;
 try{await recordIngestion(sport,imported,status,detail)}
 catch{receipt=false;console.error("Rounders failed to record import receipt",sport)}
 const ok=status==="ok"&&receipt;
 const summary={sport,ok,imported,months,receipt,status,detail};
 console.log("rounders history scheduled",JSON.stringify(summary));
 return Response.json(summary,{status:ok?200:503});
}

/** Independent daily evaluation, only after the import jobs have had time to finish. */
export async function runScheduledEvaluation(sport:Sport):Promise<Response>{
 const results:Record<string,"ok"|"error">={};
 for(const [stage,task] of [
  ["scorecard",()=>recordModelEvaluation(sport)],
  ["comparison",()=>saveComparison(sport)]
 ] as Array<[string,()=>Promise<unknown>]>){
  try{await task();results[stage]="ok"}
  catch(error){
   results[stage]="error";
   console.error("Rounders daily model evaluation failed",sport,stage,
    error instanceof Error?error.message:"unknown error");
  }
 }
 const ok=Object.values(results).every(x=>x==="ok");
 console.log("rounders model evaluation",JSON.stringify({sport,ok,results}));
 return Response.json({sport,ok,results},{status:ok?200:503});
}

/** Shared wrapper: one bounded task per invocation, JSON receipt, 503 on failure. */
async function receipt(name:string,detail:Record<string,unknown>,task:()=>Promise<Record<string,unknown>>):Promise<Response>{
 try{
  const result=await task();
  console.log(name,JSON.stringify({...detail,ok:true,...result}));
  return Response.json({...detail,ok:true,...result});
 }catch(error){
  const message=error instanceof Error?error.message:"failed";
  console.error(name,JSON.stringify({...detail,ok:false,error:message}));
  return Response.json({...detail,ok:false,error:message},{status:503});
 }
}
/** Daily slate (basketball, hockey, baseball) or weekly slate (football): first immutable pregame snapshot per game and model. */
export async function runScheduledPredictions(sport:Sport):Promise<Response>{
 const {snapshotPredictions}=await import("./predictions");
 return receipt("rounders predictions",{sport},()=>snapshotPredictions(sport));
}
export async function runScheduledGrading():Promise<Response>{
 const {gradePendingPredictions}=await import("./predictions");
 const {gradeAdjustedForecasts}=await import("./injuries");
 return receipt("rounders grading",{},async()=>{
  const picks=await gradePendingPredictions();
  // v4 tables may not exist before migration 012; the locked picks still grade.
  const adjusted=await gradeAdjustedForecasts().catch(e=>({error:e instanceof Error?e.message:"failed"}));
  const {gradePlays}=await import("./plays");
  const plays=await gradePlays().catch(e=>({error:e instanceof Error?e.message:"failed"}));
  return {...picks,adjusted,plays};
 });
}
/** Odds capture for every sport, within the polling policy and spend budget. */
export async function runScheduledOdds():Promise<Response>{
 const {captureOdds}=await import("./odds");
 const {ALL_SPORTS}=await import("../sports");
 return receipt("rounders odds",{},async()=>{
  const started=Date.now(),out:Record<string,unknown>={};
  for(const s of ALL_SPORTS){
   if(Date.now()-started>20000){out[s]="deferred";continue;}
   try{out[s]=await captureOdds(s);}catch(e){out[s]={error:e instanceof Error?e.message:"failed"};}
  }
  // Closing lines (free ESPN) for games about to start, so plays get a real close for CLV.
  try{const {captureAllClosingLines}=await import("./closingLines");out.closing=await captureAllClosingLines(new Date(),Math.max(3000,24000-(Date.now()-started)));}
  catch(e){out.closing={error:e instanceof Error?e.message:"failed"};}
  return out;
 });
}
/** Hourly: injury reports for NBA and NFL, then injury-adjusted v4 forecasts. */
export async function runScheduledInjuries():Promise<Response>{
 const {refreshInjuries,createAdjustedForecasts}=await import("./injuries");
 return receipt("rounders injuries",{},async()=>{
  const out:Record<string,unknown>={};
  for(const s of ["NBA","NFL"] as const){
   try{out[s]={report:await refreshInjuries(s),forecasts:await createAdjustedForecasts(s)};}
   catch(e){out[s]={error:e instanceof Error?e.message:"failed"};}
  }
  return out;
 });
}
/** Daily: player game logs and impact ratings. */
export async function runScheduledImpacts():Promise<Response>{
 const {refreshImpacts}=await import("./injuries");
 return receipt("rounders impacts",{},async()=>{
  const out:Record<string,unknown>={};
  for(const s of ["NBA","NFL"] as const){try{out[s]=await refreshImpacts(s,new Date(),s==="NBA"?18000:8000);}catch(e){out[s]={error:e instanceof Error?e.message:"failed"};}}
  // Free ESPN-based NBA injury model (walk-forward fit), used by the plays decisions.
  try{const {refreshInjuryModel}=await import("./injuryModel");out.injuryModel=await refreshInjuryModel();}catch(e){out.injuryModel={error:e instanceof Error?e.message:"failed"};}
  try{const {refreshHandicapModels}=await import("./handicap");out.handicapModels=await refreshHandicapModels();}catch(e){out.handicapModels={error:e instanceof Error?e.message:"failed"};}
  return out;
 });
}
export async function runScheduledBacktest(sport:Sport):Promise<Response>{
 const {recordBacktest}=await import("./predictions");
 return receipt("rounders backtest",{sport},()=>recordBacktest(sport));
}

/** Daily: college closing lines (CFBD/CBBD) for backtests and the blend, and OddsPapi discovery. */
export async function runScheduledLines():Promise<Response>{
 const {refreshCollegeLines}=await import("./marketHistory");
 return receipt("rounders lines",{},async()=>{
  try{return {college:await refreshCollegeLines()};}catch(e){return {college:{error:e instanceof Error?e.message:"failed"}};}
 });
}
/** Every 30 minutes: OddsPapi (Pinnacle) discovery and one daily capture; a no-op most runs. */
export async function runScheduledSharp():Promise<Response>{
 const {runOddsPapi}=await import("./oddspapi");
 return receipt("rounders sharp",{},async()=>{
  try{return await runOddsPapi();}catch(e){return {error:e instanceof Error?e.message:"failed"};}
 });
}

/** Hourly: NBA player box scores, lock props for the next day's games, grade finished props. */
export async function runScheduledProps():Promise<Response>{
 const {backfillBox,lockProps,gradeProps}=await import("./props");
 return receipt("rounders props",{},async()=>{
  const out:Record<string,unknown>={};
  for(const [k,f] of [["box",()=>backfillBox()],["lock",()=>lockProps()],["grade",()=>gradeProps()]] as Array<[string,()=>Promise<unknown>]>){
   try{out[k]=await f();}catch(e){out[k]={error:e instanceof Error?e.message:"failed"};}
  }
  return out;
 });
}

/** Weekly shadow comparison (NFL, NBA): champion vs Walters-inspired vs hybrid. Internal only. */
export async function runScheduledWaltersShadow(sport:"NFL"|"NBA"):Promise<Response>{
 const {runWaltersShadow}=await import("./waltersShadow");
 const {waltersEnabled}=await import("../engine/walters/flag");
 return receipt("rounders walters shadow "+sport,{},async()=>{
  if(!waltersEnabled())return {skipped:"experimental flag ROUNDERS_EXPERIMENTAL_WALTERS is off"};
  try{return await runWaltersShadow(sport);}catch(e){return {error:e instanceof Error?e.message:"failed"};}
 });
}
/** Hourly: score by period for finished games, plus a bounded backfill of past seasons. */
export async function runScheduledPeriodScores():Promise<Response>{
 const {refreshPeriodScores}=await import("./periodScores");
 return receipt("rounders period scores",{},async()=>await refreshPeriodScores());
}
/**
 * Handicapping engine (shadow), in its own job so it can never slow the prediction runs:
 * live decisions for games starting in 10-75 minutes, then grading, then a bounded backfill.
 */
export async function runScheduledHandicap():Promise<Response>{
 const {decideHandicap,gradeHandicap,backfillHandicap}=await import("./handicap");
 const {ENGINE_SPORTS}=await import("../engine/models");
 return receipt("rounders handicap",{},async()=>{
  const started=Date.now(),live:Record<string,unknown>={};
  for(const s of ENGINE_SPORTS){if(Date.now()-started>9000){live[s]="deferred";continue;}try{live[s]=await decideHandicap(s);}catch(e){live[s]={error:e instanceof Error?e.message:"failed"};}}
  const graded=Date.now()-started<11000?await gradeHandicap().catch(e=>({error:e instanceof Error?e.message:"failed"})):"deferred";
  const left=13000-(Date.now()-started);
  const backfill=left>3000?await backfillHandicap(new Date(),"2026-11-24T00:00:00Z",60,left).catch(e=>({error:e instanceof Error?e.message:"failed"})):"deferred";
  return {live,graded,backfill};
 });
}
