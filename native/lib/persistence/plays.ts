import {rest} from "./history";
import {PROVIDER_RANK} from "./odds";
import {championFor} from "../engine/promotion";
import {ASSUMED_PRICE,PLAYS_RULE,PLAYS_RULES,decidePlay,gradePlay,isClosingCapture} from "../engine/plays";
import {ENGINE_SPORTS,type EngineSport} from "../engine/models";

const MIN=60000,HOUR=60*MIN;
type Snap={provider:string|null;espn_event_id:string|null;starts_at:string;captured_at:string;books:number;spread_home:number|string|null};
/**
 * Freshest stored spread per game captured before `before(game)` (any provider; ties go to the
 * better-ranked source). Stored snapshots only: no provider call.
 */
async function freshestLines(sport:EngineSport,ids:string[],before:(startsAt:string)=>number){
 const out=new Map<string,{spreadHome:number;capturedAt:string;source:string}>();
 for(let i=0;i<ids.length;i+=60){
  const r=await rest(`rounders_odds_snapshots?select=provider,espn_event_id,starts_at,captured_at,books,spread_home&sport=eq.${sport}&espn_event_id=in.(${ids.slice(i,i+60).join(",")})&spread_home=not.is.null&order=captured_at.desc&limit=3000`);
  for(const s of await r.json() as Snap[]){
   if(!s.espn_event_id||Date.parse(s.captured_at)>=before(s.starts_at)||s.spread_home===null)continue;
   const v=Number(s.spread_home);if(!Number.isFinite(v))continue;
   const have=out.get(s.espn_event_id);
   const rank=PROVIDER_RANK[s.provider||""]??9;
   if(have){const t=Date.parse(have.capturedAt),u=Date.parse(s.captured_at);if(u<t||(u===t&&rank>=(PROVIDER_RANK[have.source.split(" ")[0]]??9)))continue;}
   out.set(s.espn_event_id,{spreadHome:v,capturedAt:s.captured_at,source:`${s.provider||"unknown"} (${s.books} book${s.books===1?"":"s"})`});
  }
 }
 return out;
}
/**
 * Decision time: official picks starting in 10-75 minutes get one decision each against the
 * freshest line. Runs inside the hourly prediction job, so every game is decided once, shortly
 * before it starts, from the projection that was locked earlier (never recomputed).
 */
export async function decidePlays(sport:EngineSport,now=new Date()){
 const champ=championFor(sport);
 const from=new Date(now.getTime()+10*MIN).toISOString(),to=new Date(now.getTime()+75*MIN).toISOString();
 const r=await rest(`rounders_predictions?select=id,provider_event_id,starts_at,home,away,home_team_id,away_team_id,model_id,projected_margin&sport=eq.${sport}&model_id=eq.${champ}&starts_at=gt.${encodeURIComponent(from)}&starts_at=lt.${encodeURIComponent(to)}&order=starts_at.asc&limit=200`);
 const picks=await r.json() as Array<{id:number;provider_event_id:string;starts_at:string;home:string;away:string;home_team_id:string|null;away_team_id:string|null;model_id:string;projected_margin:number|string}>;
 if(!picks.length)return {due:0,decided:0};
 const ids=[...new Set(picks.map(p=>p.provider_event_id))].filter(x=>/^\d+$/.test(x));
 const done=new Set((await (await rest(`rounders_plays?select=event_id&sport=eq.${sport}&rule_version=in.(${PLAYS_RULES.join(",")})&event_id=in.(${ids.join(",")})`)).json() as Array<{event_id:string}>).map(x=>x.event_id));
 const lines=await freshestLines(sport,ids,()=>now.getTime());
 // NBA: players listed out right now, valued from box scores; used only once the model has beaten the unadjusted number.
 let inj=new Map<string,{net:number;players:unknown[];model:string}>();
 if(sport==="NBA"){try{const {liveNbaAdjustments}=await import("./injuryModel");
  inj=(await liveNbaAdjustments(picks.filter(p=>p.home_team_id&&p.away_team_id).map(p=>({eventId:p.provider_event_id,homeTeamId:p.home_team_id!,awayTeamId:p.away_team_id!})),now)).adjustments;}catch{/* decide without */}}
 const rows:Record<string,unknown>[]=[];let noLine=0;
 for(const p of picks){
  if(done.has(p.provider_event_id))continue;
  const l=lines.get(p.provider_event_id);if(!l){noLine++;continue;}
  const a=inj.get(p.provider_event_id),base=Number(p.projected_margin),margin=base+(a?.net??0);
  const d=decidePlay(sport,margin,l.spreadHome);if(!d)continue;
  rows.push({sport,event_id:p.provider_event_id,starts_at:p.starts_at,home:p.home,away:p.away,prediction_id:p.id,model_id:p.model_id,
   rule_version:PLAYS_RULE,method:d.method,decided_at:now.toISOString(),projected_margin:Number(margin.toFixed(2)),
   base_margin:base,injury_adjustment:a?a.net:null,injury_detail:a?{model:a.model,players:a.players}:null,
   line_spread_home:l.spreadHome,line_source:l.source,line_captured_at:l.capturedAt,price:ASSUMED_PRICE,
   side:d.side,edge:d.edge,differential_percent:d.differentialPercent,stars:d.stars,units:d.units,is_play:d.isPlay});
 }
 if(rows.length)await rest("rounders_plays?on_conflict=sport,event_id,rule_version",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(rows)});
 return {due:picks.length,decided:rows.length,plays:rows.filter(x=>x.is_play).length,noLine};
}
/** Grade decisions whose pick is graded: result against the decision line, CLV against the last line before start. */
export async function gradePlays(now=new Date(),limit=300){
 const r=await rest(`rounders_plays?select=id,sport,event_id,starts_at,prediction_id,side,units,line_spread_home&graded_at=is.null&starts_at=lt.${encodeURIComponent(new Date(now.getTime()-2*HOUR).toISOString())}&order=starts_at.asc&limit=${limit}`);
 const pending=await r.json() as Array<{id:number;sport:EngineSport;event_id:string;starts_at:string;prediction_id:number;side:"home"|"away";units:number|string;line_spread_home:number|string}>;
 if(!pending.length)return {graded:0};
 const preds=new Map<number,{final_home:number;final_away:number}>();
 const pids=pending.map(p=>p.prediction_id);
 for(let i=0;i<pids.length;i+=100){
  const x=await (await rest(`rounders_predictions?select=id,final_home,final_away&grade_status=eq.graded&id=in.(${pids.slice(i,i+100).join(",")})`)).json() as Array<{id:number;final_home:number;final_away:number}>;
  for(const p of x)preds.set(p.id,p);
 }
 const closes=new Map<string,Map<string,{spreadHome:number;capturedAt:string}>>();
 for(const s of new Set(pending.map(p=>p.sport)))closes.set(s,await freshestLines(s,pending.filter(p=>p.sport===s).map(p=>p.event_id),st=>Date.parse(st)));
 const startOf=new Map(pending.map(p=>[p.sport+"|"+p.event_id,p.starts_at]));
 let graded=0;
 for(const p of pending){
  const f=preds.get(p.prediction_id);if(!f)continue;
  // A "close" captured long before the start is not a closing line: leave CLV empty rather than report a false 0.
  const c=closes.get(p.sport)?.get(p.event_id);
  const close=c&&isClosingCapture(c.capturedAt,startOf.get(p.sport+"|"+p.event_id)!)?c.spreadHome:null;
  const g=gradePlay({side:p.side,units:Number(p.units),spreadHome:Number(p.line_spread_home)},f.final_home,f.final_away,close);
  await rest(`rounders_plays?id=eq.${p.id}&graded_at=is.null`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({
   final_home:f.final_home,final_away:f.final_away,close_spread_home:close,clv_points:g.clvPoints,ats_result:g.atsResult,units_won:g.unitsWon,graded_at:now.toISOString()})});
  graded++;
 }
 return {graded,waiting:pending.length-graded};
}
type Row={sport:EngineSport;is_play:boolean;units:number|string;ats_result:string|null;units_won:number|string|null;clv_points:number|string|null;stars:number|string|null};
const summarize=(rows:Row[],plays:boolean)=>{
 const xs=rows.filter(r=>r.ats_result&&(!plays||r.is_play));
 const w=xs.filter(r=>r.ats_result==="win").length,l=xs.filter(r=>r.ats_result==="loss").length,p=xs.filter(r=>r.ats_result==="push").length;
 const staked=plays?xs.reduce((a,r)=>a+Number(r.units),0):0,won=plays?xs.reduce((a,r)=>a+Number(r.units_won??0),0):0;
 const clv=xs.filter(r=>r.clv_points!==null).map(r=>Number(r.clv_points));
 return {graded:xs.length,wins:w,losses:l,pushes:p,winRate:w+l?Number((w/(w+l)).toFixed(3)):null,
  ...(plays?{unitsStaked:Number(staked.toFixed(2)),unitsWon:Number(won.toFixed(2)),roi:staked?Number((won/staked).toFixed(3)):null}:{}),
  clvGames:clv.length,avgClv:clv.length?Number((clv.reduce((a,b)=>a+b,0)/clv.length).toFixed(2)):null,beatClose:clv.length?Number((clv.filter(x=>x>0).length/clv.length).toFixed(3)):null};
};
/** Public record: every official pick against the spread, and the plays only (units, ROI, CLV). */
export async function playsRecord(){
 const rows:Row[]=[];
 for(let o=0;o<50000;o+=1000){
  const b=await (await rest(`rounders_plays?select=sport,is_play,units,ats_result,units_won,clv_points,stars&rule_version=in.(${PLAYS_RULES.join(",")})&order=id.asc&limit=1000&offset=${o}`)).json() as Row[];
  rows.push(...b);if(b.length<1000)break;
 }
 return {rule:PLAYS_RULE,price:`assumed ${ASSUMED_PRICE}`,
  overall:{allPicks:summarize(rows,false),plays:summarize(rows,true)},
  bySport:Object.fromEntries(ENGINE_SPORTS.map(s=>{const x=rows.filter(r=>r.sport===s);return [s,{allPicks:summarize(x,false),plays:summarize(x,true)}];}).filter(([,v])=>(v as {allPicks:{graded:number}}).allPicks.graded>0))};
}
export async function recentPlays(limit=60){
 const r=await rest(`rounders_plays?select=sport,event_id,starts_at,home,away,method,projected_margin,line_spread_home,line_source,side,edge,differential_percent,stars,units,is_play,close_spread_home,clv_points,final_home,final_away,ats_result,units_won&rule_version=in.(${PLAYS_RULES.join(",")})&is_play=eq.true&order=starts_at.desc&limit=${limit}`);
 return await r.json();
}
