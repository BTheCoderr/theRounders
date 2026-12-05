import {rest} from "./history";
import {championFor} from "../engine/promotion";
import {ENGINE_SPORTS,type EngineSport} from "../engine/models";
import {HANDICAP_ENGINE,MARKETS,evaluate,lean,payout,predictLogistic,priorPlay,settle,clv as clvOf,vectorize,walkForward,
 type Features,type Graded,type HSport,type Logistic,type Market,type MarketInputs} from "../engine/handicap/core";
import {buildTeamLogs} from "../engine/walters/factors/context";
import {canonicalNflName,miles,nflTeam,venueOf} from "../engine/walters/factors/nflTeams";
import {nflSeason} from "../engine/walters/factors/context";
import {sFactors,bookPoints} from "../engine/walters/factors/index";
import {NFL_BOOK_2022} from "../engine/walters/coefficients/nflBook2022";
import {matchPinnacle,pinnacleLines,type Pin} from "../engine/handicap/pinnacle";

const MIN=60000,HOUR=60*MIN,DAY=24*HOUR;
const TOURNAMENT:Partial<Record<EngineSport,number>>={NBA:132,NCAAM:648,NFL:31,NCAAF:850,NHL:234};
type Pred={id:number;provider_event_id:string;starts_at:string;home:string;away:string;projected_margin:number|string;projected_total:number|string|null;home_win_probability:number|string;final_home?:number;final_away?:number};
type Snap={provider:string|null;espn_event_id:string;captured_at:string;spread_home:number|string|null;total:number|string|null;home_win_prob:number|string|null;quotes:unknown};
type Game={t:number;home:string;away:string;hs:number;as:number};
const num=(v:unknown)=>v===null||v===undefined||v===""?null:Number.isFinite(Number(v))?Number(v):null;

// ---------- data ----------
async function seasonGames(sport:EngineSport,from:Date,to:Date):Promise<Game[]>{
 const out:Game[]=[];
 for(let o=0;o<60000;o+=1000){
  const b=await (await rest(`rounders_games?select=occurred_at,home,away,home_score,away_score&sport=eq.${sport}&occurred_at=gte.${encodeURIComponent(from.toISOString())}&occurred_at=lt.${encodeURIComponent(to.toISOString())}&home_score=not.is.null&order=occurred_at.asc&limit=1000&offset=${o}`)).json() as Array<{occurred_at:string;home:string;away:string;home_score:number;away_score:number}>;
  for(const g of b)out.push({t:Date.parse(g.occurred_at),home:g.home,away:g.away,hs:g.home_score,as:g.away_score});
  if(b.length<1000)break;
 }
 return out;
}
async function snapshots(sport:EngineSport,ids:string[]):Promise<Map<string,Snap[]>>{
 const m=new Map<string,Snap[]>();
 for(let i=0;i<ids.length;i+=40){
  const b=await (await rest(`rounders_odds_snapshots?select=provider,espn_event_id,captured_at,spread_home,total,home_win_prob,quotes&sport=eq.${sport}&espn_event_id=in.(${ids.slice(i,i+40).join(",")})&order=captured_at.asc&limit=10000`)).json() as Snap[];
  for(const s of b){const l=m.get(s.espn_event_id)||[];l.push(s);m.set(s.espn_event_id,l);}
 }
 return m;
}
/** Moneylines from ESPN's single-book quote (most frequent free source). */
function moneylines(s:Snap):{home:number|null;away:number|null}{
 const q=Array.isArray(s.quotes)?s.quotes[0] as {homeMoneyline?:unknown;awayMoneyline?:unknown}|undefined:undefined;
 return {home:num(q?.homeMoneyline),away:num(q?.awayMoneyline)};
}
/** Market state from snapshots captured strictly before `t`: latest values, and the first ever seen (open). */
function marketAt(snaps:readonly Snap[],t:number){
 const before=snaps.filter(s=>Date.parse(s.captured_at)<t);
 const last=<K extends "spread_home"|"total"|"home_win_prob">(k:K)=>{for(let i=before.length-1;i>=0;i--){const v=num(before[i][k]);if(v!==null)return {v,at:before[i].captured_at};}return null;};
 const first=<K extends "spread_home"|"total"|"home_win_prob">(k:K)=>{for(const s of before){const v=num(s[k]);if(v!==null)return v;}return null;};
 let ml:{home:number|null;away:number|null}={home:null,away:null};
 for(let i=before.length-1;i>=0;i--){if(before[i].provider==="espn"){const x=moneylines(before[i]);if(x.home!==null&&x.away!==null){ml=x;break;}}}
 return {spread:last("spread_home"),total:last("total"),prob:last("home_win_prob"),openSpread:first("spread_home"),openTotal:first("total"),openProb:first("home_win_prob"),ml};
}
async function pinnacleAt(sport:EngineSport,t:number):Promise<Pin[]>{
 const tour=TOURNAMENT[sport];if(!tour)return [];
 const r=await rest(`rounders_provider_raw?select=body&provider=eq.oddspapi&kind=eq.odds&status=eq.200&fetched_at=lt.${encodeURIComponent(new Date(t).toISOString())}&fetched_at=gte.${encodeURIComponent(new Date(t-30*HOUR).toISOString())}&order=fetched_at.desc&limit=1`);
 const x=(await r.json() as Array<{body:unknown}>)[0];
 return x?pinnacleLines(x.body,tour):[];
}

// ---------- features ----------
let stateCache=new Map<string,ReturnType<typeof teamStateRaw>>();
function teamState(games:readonly Game[],team:string,t:number){const k=team+"|"+t;let v=stateCache.get(k);if(!v){v=teamStateRaw(games,team,t);stateCache.set(k,v);}return v;}
function teamStateRaw(games:readonly Game[],team:string,t:number){
 const xs=games.filter(g=>g.t<t&&(g.home===team||g.away===team));
 const last=xs[xs.length-1];
 const margin=(g:Game)=>g.home===team?g.hs-g.as:g.as-g.hs;
 const rest=last?(t-last.t)/DAY:7;
 const recent=xs.slice(-10);
 return {rest:Math.min(7,rest),games7:xs.filter(g=>t-g.t<=7*DAY).length,form:recent.length?recent.reduce((a,g)=>a+margin(g),0)/recent.length:0,
  avg:xs.length?xs.reduce((a,g)=>a+margin(g),0)/(xs.length+5):0,opponents:xs.map(g=>g.home===team?g.away:g.home)};
}
function features(sport:EngineSport,games:readonly Game[],p:Pred,t:number,market:Market,side:string,mkt:ReturnType<typeof marketAt>,pin:Pin|null,injuryHome:number|null,nflLogs:ReturnType<typeof buildTeamLogs>|null):Features{
 const H=teamState(games,p.home,t),A=teamState(games,p.away,t);
 const avgOf=new Map<string,number>();const avg=(team:string)=>{if(!avgOf.has(team))avgOf.set(team,teamState(games,team,t).avg);return avgOf.get(team)!;};
 const sos=(s:typeof H)=>s.opponents.length?s.opponents.slice(-15).reduce((a,o)=>a+avg(o),0)/Math.min(15,s.opponents.length):0;
 const sideSign=market==="total"?0:(side==="home"?1:-1);
 const L=sideSign>=0?H:A,O=sideSign>=0?A:H;
 const spread=mkt.spread?.v??null;
 let travel=0,situational=0;
 if(sport==="NFL"){
  const ht=nflTeam(p.home),at=nflTeam(p.away);
  if(ht&&at){const season=nflSeason(t);travel=miles(venueOf(at,season),venueOf(ht,season));}
  if(nflLogs){const hits=sFactors({logs:nflLogs,tier:()=>null},canonicalNflName(p.home),canonicalNflName(p.away),Date.parse(p.starts_at),false);situational=bookPoints(hits,NFL_BOOK_2022).net*sideSign;}
 }
 let move=0,pinDiff=0;
 if(market==="spread"&&spread!==null&&mkt.openSpread!==null)move=(mkt.openSpread-spread)*(side==="home"?1:-1);
 if(market==="total"&&mkt.total&&mkt.openTotal!==null)move=(mkt.total.v-mkt.openTotal)*(side==="over"?1:-1);
 if(market==="moneyline"&&mkt.prob&&mkt.openProb!==null)move=(mkt.prob.v-mkt.openProb)*10*(side==="home"?1:-1);
 if(pin){
  if(market==="spread"&&spread!==null&&pin.spreadHome!==null)pinDiff=(spread-pin.spreadHome)*(side==="home"?1:-1);
  if(market==="total"&&mkt.total&&pin.total!==null)pinDiff=(pin.total-mkt.total.v)*(side==="over"?1:-1);
  if(market==="moneyline"&&mkt.prob&&pin.homeProb!==null)pinDiff=(pin.homeProb-mkt.prob.v)*10*(side==="home"?1:-1);
 }
 const gap=market==="spread"&&spread!==null?Math.abs(Number(p.projected_margin)+spread):market==="total"&&mkt.total&&p.projected_total!==null?Math.abs(Number(p.projected_total)-mkt.total.v):Math.abs(Number(p.home_win_probability)-(mkt.prob?.v??0.5))*20;
 return {gap:Number(gap.toFixed(2)),spreadSize:spread===null?0:Math.abs(spread),leanIsFavorite:spread===null||market==="total"?0:((spread<0)===(side==="home")?1:-1),leanIsHome:market==="total"?0:(side==="home"?1:-1),
  restDiff:market==="total"?(H.rest+A.rest)/2-2:L.rest-O.rest,leanBackToBack:L.rest<=1.5?1:0,oppBackToBack:O.rest<=1.5?1:0,gamesLast7Diff:market==="total"?0:L.games7-O.games7,
  sosDiff:market==="total"?0:sos(L)-sos(O),formDiff:market==="total"?(H.form+A.form)/2:L.form-O.form,travelMiles:market==="total"?0:travel*(side==="home"?1:-1),situational,
  injury:injuryHome===null||market==="total"?0:injuryHome*(side==="home"?1:-1),move:Number(move.toFixed(3)),pinnacleDiff:Number(pinDiff.toFixed(3)),hasPinnacle:pin?1:0};
}

// ---------- models ----------
type ModelRow={sport:string;market:Market;eligible:boolean;model:Logistic|null;fitted_at:string};
async function activeModels():Promise<Map<string,ModelRow>>{
 const r=await rest(`rounders_handicap_models?select=sport,market,eligible,model,fitted_at&engine_version=eq.${HANDICAP_ENGINE}&order=fitted_at.desc&limit=200`);
 const m=new Map<string,ModelRow>();
 for(const x of await r.json() as ModelRow[])if(!m.has(x.sport+"|"+x.market))m.set(x.sport+"|"+x.market,x);
 return m;
}

// ---------- decisions ----------
async function decideGames(sport:EngineSport,preds:readonly Pred[],decisionTime:(p:Pred)=>number,source:"live"|"backfill",now:Date,injuries?:Map<string,number>){
 if(!preds.length)return 0;
 const ids=preds.map(p=>p.provider_event_id).filter(x=>/^\d+$/.test(x));
 const minT=Math.min(...preds.map(decisionTime));
 const [snaps,games,models]=await Promise.all([snapshots(sport,ids),seasonGames(sport,new Date(minT-200*DAY),new Date(Math.max(...preds.map(decisionTime)))),activeModels()]);
 stateCache=new Map();
 // Pinnacle captured strictly before each decision: live uses the decision moment, backfill the start of its UTC day.
 const pinCache=new Map<number,Pin[]>();
 const pinsFor=async(t:number)=>{const k=source==="live"?t:Math.floor(t/DAY)*DAY;if(!pinCache.has(k))pinCache.set(k,await pinnacleAt(sport,k).catch(()=>[]));return pinCache.get(k)!;};
 const nflLogs=sport==="NFL"?buildTeamLogs(games.map(g=>({date:new Date(g.t).toISOString(),home:g.home,away:g.away,homeScore:g.hs,awayScore:g.as,neutral:false})),canonicalNflName):null;
 const rows:Record<string,unknown>[]=[];
 for(const p of preds){
  const t=decisionTime(p);const mkt=marketAt(snaps.get(p.provider_event_id)||[],t);
  const inputs:MarketInputs={projectedMargin:Number(p.projected_margin),projectedTotal:num(p.projected_total),homeWinProb:Number(p.home_win_probability),
   spreadHome:mkt.spread?.v??null,total:mkt.total?.v??null,homeMoneyline:mkt.ml.home,awayMoneyline:mkt.ml.away,marketHomeProb:mkt.prob?.v??null};
  const pin=matchPinnacle(await pinsFor(t),Date.parse(p.starts_at),inputs.spreadHome,inputs.total);
  for(const market of MARKETS){
   const l=lean(sport as HSport,market,inputs);if(!l)continue;
   const f=features(sport,games,p,t,market,l.side,mkt,pin,injuries?.get(p.provider_event_id)??null,nflLogs);
   const m=models.get(sport+"|"+market);
   const useLearned=Boolean(m?.eligible&&m.model);
   const prob=useLearned?predictLogistic(m!.model!,vectorize(l.prior,f)):l.prior;
   const played=priorPlay(l,prob);
   rows.push({engine_version:HANDICAP_ENGINE,scorer:useLearned?"learned-v1":"prior-v1",sport,event_id:p.provider_event_id,market,starts_at:p.starts_at,
    decided_at:new Date(t).toISOString(),source,prediction_id:p.id,home:p.home,away:p.away,side:l.side,line:l.line,price:Math.round(l.price),
    prior:Number(l.prior.toFixed(4)),p:Number(prob.toFixed(4)),edge:l.edge,played,units:played?1:0,features:f,
    inputs:{spreadAt:mkt.spread?.at??null,totalAt:mkt.total?.at??null,probAt:mkt.prob?.at??null,marketHomeProb:inputs.marketHomeProb,pinnacle:pin}});
  }
 }
 for(let i=0;i<rows.length;i+=300)
  await rest("rounders_handicap_decisions?on_conflict=engine_version,sport,event_id,market",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(rows.slice(i,i+300))});
 void now;
 return rows.length;
}
async function undecided(sport:EngineSport,preds:Pred[]):Promise<Pred[]>{
 if(!preds.length)return preds;
 const done=new Set<string>();
 for(let i=0;i<preds.length;i+=150){
  const b=await (await rest(`rounders_handicap_decisions?select=event_id&engine_version=eq.${HANDICAP_ENGINE}&sport=eq.${sport}&event_id=in.(${preds.slice(i,i+150).map(p=>p.provider_event_id).join(",")})`)).json() as Array<{event_id:string}>;
  for(const x of b)done.add(x.event_id);
 }
 return preds.filter(p=>!done.has(p.provider_event_id));
}
const PRED_COLS="id,provider_event_id,starts_at,home,away,projected_margin,projected_total,home_win_probability";
/** Live (shadow): official picks starting in 10-75 minutes, decided once against the market of that moment. */
export async function decideHandicap(sport:EngineSport,now=new Date()){
 const from=new Date(now.getTime()+10*MIN).toISOString(),to=new Date(now.getTime()+75*MIN).toISOString();
 const r=await rest(`rounders_predictions?select=${PRED_COLS},home_team_id,away_team_id&sport=eq.${sport}&model_id=eq.${championFor(sport)}&starts_at=gt.${encodeURIComponent(from)}&starts_at=lt.${encodeURIComponent(to)}&limit=300`);
 const preds=await undecided(sport,await r.json() as Array<Pred&{home_team_id:string|null;away_team_id:string|null}>);
 if(!preds.length)return {due:0,decided:0};
 let injuries:Map<string,number>|undefined;
 if(sport==="NBA"){try{const {liveNbaAdjustments}=await import("./injuryModel");
  const a=await liveNbaAdjustments((preds as Array<Pred&{home_team_id:string|null;away_team_id:string|null}>).filter(p=>p.home_team_id&&p.away_team_id).map(p=>({eventId:p.provider_event_id,homeTeamId:p.home_team_id!,awayTeamId:p.away_team_id!})),now);
  injuries=new Map([...a.adjustments].map(([k,v])=>[k,v.net]));}catch{/* without */}}
 return {due:preds.length,decided:await decideGames(sport,preds,()=>now.getTime(),"live",now,injuries)};
}
/**
 * Backfill (shadow, honest): past official picks, decided as if 30 minutes before the start using only
 * snapshots captured before that moment and results of earlier games. Injuries are not reconstructed.
 */
export async function backfillHandicap(now=new Date(),since="2026-11-24T00:00:00Z",perSport=120,budgetMs=18000){
 const started=Date.now(),out:Record<string,unknown>={};
 for(const sport of ENGINE_SPORTS){
  if(Date.now()-started>budgetMs){out[sport]="deferred";continue;}
  try{
   const r=await rest(`rounders_predictions?select=${PRED_COLS}&sport=eq.${sport}&model_id=eq.${championFor(sport)}&grade_status=eq.graded&starts_at=gte.${encodeURIComponent(since)}&starts_at=lt.${encodeURIComponent(new Date(now.getTime()-3*HOUR).toISOString())}&order=starts_at.asc&limit=1500`);
   const todo=(await undecided(sport,await r.json() as Pred[])).slice(0,perSport);
   out[sport]={decided:await decideGames(sport,todo,p=>Date.parse(p.starts_at)-30*MIN,"backfill",now),games:todo.length};
  }catch(e){out[sport]={error:e instanceof Error?e.message:"failed"};}
 }
 return out;
}

// ---------- grading ----------
export async function gradeHandicap(now=new Date(),limit=1500){
 const r=await rest(`rounders_handicap_decisions?select=id,sport,event_id,market,starts_at,prediction_id,side,line,price,played,inputs&graded_at=is.null&starts_at=lt.${encodeURIComponent(new Date(now.getTime()-2*HOUR).toISOString())}&order=starts_at.asc&limit=${limit}`);
 const pending=await r.json() as Array<{id:number;sport:EngineSport;event_id:string;market:Market;starts_at:string;prediction_id:number;side:"home"|"away"|"over"|"under";line:number|null;price:number;played:boolean;inputs:{marketHomeProb?:number|null}}>;
 if(!pending.length)return {graded:0};
 const finals=new Map<number,{h:number;a:number}>();const pids=[...new Set(pending.map(p=>p.prediction_id))];
 for(let i=0;i<pids.length;i+=150){
  const b=await (await rest(`rounders_predictions?select=id,final_home,final_away&grade_status=eq.graded&id=in.(${pids.slice(i,i+150).join(",")})`)).json() as Array<{id:number;final_home:number;final_away:number}>;
  for(const x of b)finals.set(x.id,{h:x.final_home,a:x.final_away});
 }
 const closes=new Map<string,ReturnType<typeof marketAt>>();
 for(const s of new Set(pending.map(p=>p.sport))){
  const ev=[...new Set(pending.filter(p=>p.sport===s).map(p=>p.event_id))];const sn=await snapshots(s,ev);
  for(const p of pending.filter(x=>x.sport===s)){const k=s+"|"+p.event_id;if(!closes.has(k))closes.set(k,marketAt(sn.get(p.event_id)||[],Date.parse(p.starts_at)));}
 }
 let graded=0;
 for(const d of pending){
  const f=finals.get(d.prediction_id);if(!f)continue;
  const won=settle(d.market,d.side,d.line===null?null:Number(d.line),f.h,f.a);
  const c=closes.get(d.sport+"|"+d.event_id)!;const start=Date.parse(d.starts_at);
  const fresh=(x:{v:number;at:string}|null)=>x&&start-Date.parse(x.at)<=30*MIN?x:null;
  const close=d.market==="spread"?fresh(c.spread)?.v??null:d.market==="total"?fresh(c.total)?.v??null:fresh(c.prob)?.v??null;
  const decided=d.market==="moneyline"?(d.inputs?.marketHomeProb??null):(d.line===null?null:Number(d.line));
  const result=won===null?"push":won?"win":"loss";
  await rest(`rounders_handicap_decisions?id=eq.${d.id}&graded_at=is.null`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({
   final_home:f.h,final_away:f.a,result,close_line:close,clv:clvOf(d.market,d.side,decided,close),
   units_won:d.played?(result==="push"?0:result==="win"?Number(payout(d.price).toFixed(3)):-1):null,graded_at:now.toISOString()})});
  graded++;
 }
 return {graded,waiting:pending.length-graded};
}

// ---------- learning ----------
type DecRow={sport:EngineSport;market:Market;decided_at:string;prior:number|string;p:number|string;features:Features;result:string|null;price:number;played:boolean;clv:number|string|null;source:string};
async function gradedRows():Promise<DecRow[]>{
 const out:DecRow[]=[];
 for(let o=0;o<300000;o+=1000){
  const b=await (await rest(`rounders_handicap_decisions?select=sport,market,decided_at,prior,p,features,result,price,played,clv,source&engine_version=eq.${HANDICAP_ENGINE}&graded_at=not.is.null&order=decided_at.asc&limit=1000&offset=${o}`)).json() as DecRow[];
  out.push(...b);if(b.length<1000)break;
 }
 return out;
}
/** Daily: walk-forward fit of the learned scorer per sport and market, with the promotion gate. */
export async function refreshHandicapModels(now=new Date()){
 const rows=await gradedRows(),out:Record<string,unknown>={};
 for(const sport of ENGINE_SPORTS)for(const market of MARKETS){
  const xs:Graded[]=rows.filter(r=>r.sport===sport&&r.market===market).map(r=>({decidedAt:r.decided_at,market,prior:Number(r.prior),features:r.features,
   won:r.result==="push"?null:r.result==="win",price:r.price,played:r.played,clv:num(r.clv)}));
  if(!xs.length)continue;
  const g=walkForward(xs);
  await rest("rounders_handicap_models",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({engine_version:HANDICAP_ENGINE,sport,market,fitted_at:now.toISOString(),
   eligible:g.eligible,reason:g.reason,graded:xs.length,test_games:g.testGames,days:g.days,prior_log_loss:g.priorLogLoss,learned_log_loss:g.learnedLogLoss,block_wins:g.blockWins,model:g.model})});
  out[sport+" "+market]={graded:xs.length,eligible:g.eligible,reason:g.reason};
 }
 return out;
}
/** Report per sport and market: every opportunity (calibration) and the plays (accuracy, CLV, ROI, drawdown). */
export async function handicapReport(source?:"live"|"backfill"){
 const rows=(await gradedRows()).filter(r=>!source||r.source===source);
 const out:Record<string,Record<string,ReturnType<typeof evaluate>>>={};
 for(const sport of ENGINE_SPORTS)for(const market of MARKETS){
  const xs=rows.filter(r=>r.sport===sport&&r.market===market);if(!xs.length)continue;
  (out[sport]??={})[market]=evaluate(xs.map(r=>({prior:Number(r.prior),p:Number(r.p),won:r.result==="push"?null:r.result==="win",push:r.result==="push",played:r.played,price:r.price,clv:num(r.clv),decidedAt:r.decided_at})));
 }
 return {engine:HANDICAP_ENGINE,source:source??"all",bySport:out};
}
