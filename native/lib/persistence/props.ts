import {rest} from "./history";
import {currentOuts} from "./espnInjuries";
import {fetchPlayerBox} from "../results/espnBox";
import {PROPS_MODEL,PROP_STATS,leagueRates,opponentFactors,projectTeam,type BoxRow,type PropStat} from "../engine/props";
import {championFor} from "../engine/promotion";
import {seasonStart} from "../engine/v3";
import {seasonFor} from "../sports";

const HOUR=3600000;
type BoxDb={event_id:string;game_at:string;team_id:string;team:string;opponent_id:string;player_id:string;player_name:string;minutes:number;pts:number;reb:number;ast:number;fg3m:number};

/** NBA box scores for finished games this season that do not have them yet (bounded per run). */
export async function backfillBox(now=new Date(),limit=40){
 const since=new Date(seasonStart(seasonFor("NBA",now.getTime()),"NBA")).toISOString();
 const until=new Date(now.getTime()-3*HOUR).toISOString();
 const games:Array<{provider_event_id:string;occurred_at:string;home_team_id:string;away_team_id:string}>=[];
 for(let o=0;o<5000;o+=1000){
  const r=await rest(`rounders_games?select=provider_event_id,occurred_at,home_team_id,away_team_id&sport=eq.NBA&season_phase=eq.regular&provider_event_id=not.is.null&occurred_at=gte.${encodeURIComponent(since)}&occurred_at=lt.${encodeURIComponent(until)}&order=occurred_at.desc&limit=1000&offset=${o}`);
  const b=await r.json() as typeof games;games.push(...b);if(b.length<1000)break;
 }
 const have=new Set<string>();
 for(let o=0;o<200000;o+=1000){
  const r=await rest(`rounders_player_box?select=event_id&sport=eq.NBA&game_at=gte.${encodeURIComponent(since)}&order=event_id.asc&limit=1000&offset=${o}`);
  const b=await r.json() as Array<{event_id:string}>;for(const x of b)have.add(x.event_id);if(b.length<1000)break;
 }
 const todo=games.filter(g=>!have.has(g.provider_event_id)).slice(0,limit);
 let saved=0,failed=0;
 for(let i=0;i<todo.length;i+=4){
  await Promise.all(todo.slice(i,i+4).map(async g=>{
   try{
    const lines=await fetchPlayerBox(g.provider_event_id);
    const teams=[...new Set(lines.map(l=>l.teamId))];if(teams.length!==2)return;
    const rows=lines.map(l=>({sport:"NBA",event_id:g.provider_event_id,game_at:g.occurred_at,team_id:l.teamId,team:l.team,opponent_id:teams.find(t=>t!==l.teamId)!,
     player_id:l.playerId,player_name:l.name,position:l.position,starter:l.starter,minutes:l.minutes,pts:l.pts,reb:l.reb,ast:l.ast,fg3m:l.fg3m,stl:l.stl,blk:l.blk,tov:l.tov}));
    await rest("rounders_player_box?on_conflict=sport,event_id,player_id",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(rows)});
    saved++;
   }catch{failed++;}
  }));
 }
 return {missing:games.length-have.size,saved,failed};
}
async function seasonBox(now:Date):Promise<BoxDb[]>{
 const since=new Date(seasonStart(seasonFor("NBA",now.getTime()),"NBA")).toISOString();
 const out:BoxDb[]=[];
 for(let o=0;o<200000;o+=1000){
  const r=await rest(`rounders_player_box?select=event_id,game_at,team_id,team,opponent_id,player_id,player_name,minutes,pts,reb,ast,fg3m&sport=eq.NBA&game_at=gte.${encodeURIComponent(since)}&game_at=lt.${encodeURIComponent(now.toISOString())}&order=game_at.asc,event_id.asc,player_id.asc&limit=1000&offset=${o}`);
  const b=await r.json() as BoxDb[];out.push(...b);if(b.length<1000)break;
 }
 return out;
}
/** Lock props for NBA games starting in the next 26 hours that have none yet. */
export async function lockProps(now=new Date()){
 const champ=championFor("NBA");
 const from=new Date(now.getTime()+10*60000).toISOString(),to=new Date(now.getTime()+26*HOUR).toISOString();
 const r=await rest(`rounders_predictions?select=provider_event_id,starts_at,home,away,home_team_id,away_team_id&sport=eq.NBA&model_id=eq.${champ}&starts_at=gt.${encodeURIComponent(from)}&starts_at=lt.${encodeURIComponent(to)}&order=starts_at.asc&limit=40`);
 const upcoming=await r.json() as Array<{provider_event_id:string;starts_at:string;home:string;away:string;home_team_id:string;away_team_id:string}>;
 if(!upcoming.length)return {games:0,locked:0};
 const ids=upcoming.map(g=>g.provider_event_id).join(",");
 const done=new Set((await (await rest(`rounders_prop_predictions?select=event_id&sport=eq.NBA&model_version=eq.${PROPS_MODEL}&event_id=in.(${ids})`)).json() as Array<{event_id:string}>).map(x=>x.event_id));
 const todo=upcoming.filter(g=>!done.has(g.provider_event_id));
 if(!todo.length)return {games:upcoming.length,locked:0};
 const box=await seasonBox(now);
 if(box.length<500)return {games:upcoming.length,locked:0,reason:"not enough box scores yet ("+box.length+" rows)"};
 const rows:BoxRow[]=box.map(b=>({playerId:b.player_id,name:b.player_name,teamId:b.team_id,gameAt:b.game_at,minutes:Number(b.minutes),pts:b.pts,reb:b.reb,ast:b.ast,fg3m:b.fg3m}));
 const league=leagueRates(rows);
 const opp=opponentFactors(box.map(b=>({playerId:b.player_id,name:b.player_name,teamId:b.team_id,gameAt:b.game_at,minutes:Number(b.minutes),pts:b.pts,reb:b.reb,ast:b.ast,fg3m:b.fg3m,opponentId:b.opponent_id,eventId:b.event_id})));
 const teamName=new Map(box.map(b=>[b.team_id,b.team]));
 const outs=await currentOuts("NBA",now).catch(()=>new Map<string,string[]>());
 const inserts:Record<string,unknown>[]=[];
 for(const g of todo){
  for(const [teamId,oppId] of [[g.home_team_id,g.away_team_id],[g.away_team_id,g.home_team_id]] as const){
   const name=teamName.get(teamId)??(teamId===g.home_team_id?g.home:g.away);
   const proj=projectTeam(rows,teamId,opp.get(oppId),league,outs.get(name)||[],new Date(g.starts_at));
   for(const p of proj)inserts.push({sport:"NBA",event_id:g.provider_event_id,starts_at:g.starts_at,home:g.home,away:g.away,team_id:teamId,team:name,
    player_id:p.playerId,player_name:p.name,stat:p.stat,model_version:PROPS_MODEL,predicted_at:now.toISOString(),
    projected_minutes:p.minutes,projection:p.projection,sd:p.sd,line:null,line_source:null,over_probability:null});
  }
 }
 for(let i=0;i<inserts.length;i+=500)
  await rest("rounders_prop_predictions?on_conflict=sport,event_id,player_id,stat,model_version",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(inserts.slice(i,i+500))});
 return {games:upcoming.length,locked:todo.length,props:inserts.length};
}
const statOf=(b:{pts:number;reb:number;ast:number;fg3m:number},s:PropStat)=>s==="pra"?b.pts+b.reb+b.ast:b[s];
/** Grade props for games that finished (box score stored). A player missing from the box = did not play. */
export async function gradeProps(now=new Date()){
 const before=new Date(now.getTime()-3*HOUR).toISOString();
 const r=await rest(`rounders_prop_predictions?select=id,event_id,player_id,stat,line&sport=eq.NBA&graded_at=is.null&starts_at=lt.${encodeURIComponent(before)}&order=starts_at.asc&limit=1500`);
 const pending=await r.json() as Array<{id:number;event_id:string;player_id:string;stat:PropStat;line:number|null}>;
 if(!pending.length)return {graded:0};
 const events=[...new Set(pending.map(p=>p.event_id))];
 const box=new Map<string,Map<string,{pts:number;reb:number;ast:number;fg3m:number}>>();
 for(let i=0;i<events.length;i+=50){
  const b=await (await rest(`rounders_player_box?select=event_id,player_id,pts,reb,ast,fg3m&sport=eq.NBA&event_id=in.(${events.slice(i,i+50).join(",")})`)).json() as Array<{event_id:string;player_id:string;pts:number;reb:number;ast:number;fg3m:number}>;
  for(const x of b){let m=box.get(x.event_id);if(!m){m=new Map();box.set(x.event_id,m);}m.set(x.player_id,x);}
 }
 let graded=0;
 for(const p of pending){
  const game=box.get(p.event_id);if(!game)continue;   // box score not stored yet: try next run
  const b=game.get(p.player_id);
  const actual=b?statOf(b,p.stat):null;
  const line=p.line===null?null:Number(p.line);
  const result=actual===null?"dnp":line===null?null:actual>line?"over":actual<line?"under":"push";
  await rest(`rounders_prop_predictions?id=eq.${p.id}&graded_at=is.null`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({actual,result,graded_at:now.toISOString()})});
  graded++;
 }
 return {graded,pending:pending.length-graded};
}
export type PropRow={event_id:string;starts_at:string;home:string;away:string;team:string;player_id:string;player_name:string;stat:PropStat;
 projected_minutes:number;projection:number;sd:number;line:number|null;over_probability:number|null;actual:number|null;result:string|null;predicted_at:string};
export async function listProps(eventId?:string,now=new Date()):Promise<PropRow[]>{
 const cols="event_id,starts_at,home,away,team,player_id,player_name,stat,projected_minutes,projection,sd,line,over_probability,actual,result,predicted_at";
 const q=eventId&&/^\d{1,20}$/.test(eventId)?`&event_id=eq.${eventId}`:`&starts_at=gte.${encodeURIComponent(new Date(now.getTime()-12*HOUR).toISOString())}`;
 const r=await rest(`rounders_prop_predictions?select=${cols}&sport=eq.NBA&model_version=eq.${PROPS_MODEL}${q}&order=starts_at.asc,player_name.asc&limit=3000`);
 return await r.json() as PropRow[];
}
/** Graded record per stat: average miss, and over/under results where a line was captured. */
export async function propsRecord(){
 const r=await rest(`rounders_prop_predictions?select=stat,projection,actual,line,over_probability,result&sport=eq.NBA&graded_at=not.is.null&actual=not.is.null&order=starts_at.desc&limit=20000`);
 const rows=await r.json() as Array<{stat:PropStat;projection:number;actual:number;line:number|null;over_probability:number|null;result:string|null}>;
 return Object.fromEntries(PROP_STATS.map(s=>{
  const xs=rows.filter(x=>x.stat===s);
  const withLine=xs.filter(x=>x.line!==null&&x.over_probability!==null&&x.result&&x.result!=="push");
  const wins=withLine.filter(x=>(Number(x.over_probability)>=0.5)===(x.result==="over")).length;
  return [s,{graded:xs.length,mae:xs.length?Number((xs.reduce((a,x)=>a+Math.abs(Number(x.projection)-Number(x.actual)),0)/xs.length).toFixed(2)):null,
   withLine:withLine.length,wins,losses:withLine.length-wins,winRate:withLine.length?Number((wins/withLine.length).toFixed(3)):null}];
 }));
}
