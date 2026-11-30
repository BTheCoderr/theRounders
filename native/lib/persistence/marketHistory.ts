import {rest,readTeamRegistry} from "./history";
import {recordUsage,spendState} from "./odds";
import {decideSpend,spendPolicy} from "../providers/spend";
import {COLLEGE_API,matchArchive,parseCollegeLines,type ArchiveGame,type CollegeSport} from "../providers/collegeLines";
import {seasonFor} from "../sports";

/** Seasons (start-year labels) whose closing lines we keep: the backtest window plus the current season. */
export const LINE_SEASONS:Record<CollegeSport,number>={NCAAF:4,NCAAM:2};
const DAY=86400000;

async function archiveGames(sport:CollegeSport,from:Date,to:Date):Promise<ArchiveGame[]>{
 const names=await readTeamRegistry(sport);const out:ArchiveGame[]=[];
 for(let offset=0;offset<40000;offset+=1000){
  const r=await rest("rounders_games?select=occurred_at,provider_event_id,home,away,home_team_id,away_team_id&sport=eq."+sport+
   "&occurred_at=gte."+encodeURIComponent(from.toISOString())+"&occurred_at=lt."+encodeURIComponent(to.toISOString())+
   "&provider_event_id=not.is.null&order=occurred_at.asc,id.asc&limit=1000&offset="+offset);
  const rows=await r.json() as Array<{occurred_at:string;provider_event_id:string;home:string;away:string;home_team_id:string|null;away_team_id:string|null}>;
  for(const g of rows)out.push({occurredAt:g.occurred_at,eventId:g.provider_event_id,espnHome:g.home,espnAway:g.away,
   home:(g.home_team_id&&names.get(g.home_team_id))||g.home,away:(g.away_team_id&&names.get(g.away_team_id))||g.away});
  if(rows.length<1000)break;
 }
 return out;
}
async function loaded(sport:CollegeSport,season:number):Promise<number>{
 const r=await rest(`rounders_market_history?select=id&sport=eq.${sport}&season=eq.${season}&limit=1`,{headers:{Prefer:"count=exact"}});
 const range=r.headers.get("content-range")||"";const n=Number(range.split("/")[1]);
 return Number.isFinite(n)?n:0;
}
/** One season's closing lines: fetch (one call), match to archived games, upsert. */
export async function loadSeasonLines(sport:CollegeSport,season:number,now=new Date()){
 const key=process.env.CFBD_API_KEY;
 const policy=spendPolicy("cfbd");
 const budget=decideSpend(policy,await spendState("cfbd",now),1);
 if(!key||!budget.allow)return {season,skipped:budget.allow?"no key":budget.reason};
 const api=COLLEGE_API[sport];
 // CFBD labels a season by its start year; CBBD by the year it ends (2025-26 = 2026).
 const label=sport==="NCAAM"?season+1:season;
 const q=new URLSearchParams({[api.seasonParam]:String(label),...(sport==="NCAAF"?{seasonType:"both"}:{})});
 const res=await fetch(`${api.base}/lines?${q}`,{headers:{Authorization:"Bearer "+key,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(20000)});
 await recordUsage("cfbd",1,null);
 if(!res.ok)return {season,error:"HTTP "+res.status};
 const lines=parseCollegeLines(await res.json(),sport);
 if(!lines.length)return {season,parsed:0};
 const times=lines.map(l=>Date.parse(l.startsAt));
 const games=await archiveGames(sport,new Date(Math.min(...times)-2*DAY),new Date(Math.max(...times)+2*DAY));
 const rows=lines.flatMap(l=>{
  const m=matchArchive(l,games);if(!m)return [];
  const sw=m.swapped,flip=(x:number|null)=>x===null?null:-x;
  return [{sport,provider:api.provider,source_game_id:l.sourceId,season:seasonFor(sport,m.game.occurredAt),occurred_at:m.game.occurredAt,espn_event_id:m.game.eventId,
   home:m.game.home,away:m.game.away,books:l.books,
   spread_home:sw?flip(l.spreadHome):l.spreadHome,total:l.total,
   home_moneyline:sw?l.awayMoneyline:l.homeMoneyline,away_moneyline:sw?l.homeMoneyline:l.awayMoneyline,
   spread_open:sw?flip(l.spreadOpen):l.spreadOpen,total_open:l.totalOpen,fetched_at:now.toISOString()}];
 });
 for(let i=0;i<rows.length;i+=500)
  await rest("rounders_market_history?on_conflict=sport,provider,source_game_id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(rows.slice(i,i+500))});
 return {season,parsed:lines.length,matched:rows.length,archive:games.length};
}
/**
 * Daily: backfill one missing past season per sport per run, and refresh the current season.
 * About 2 calls a day plus a one-time backfill of ~6 calls, well inside the 1,000 a month.
 */
export async function refreshCollegeLines(now=new Date()){
 const out:Record<string,unknown>={};
 for(const sport of ["NCAAF","NCAAM"] as CollegeSport[]){
  const current=seasonFor(sport,now.getTime());
  const res:unknown[]=[];
  for(let s=current-LINE_SEASONS[sport]+1;s<current;s++){
   if(await loaded(sport,s)<200){res.push(await loadSeasonLines(sport,s,now));break;}
  }
  res.push(await loadSeasonLines(sport,current,now));
  out[sport]=res;
 }
 return out;
}
export type HistoricalLine={spreadHome:number|null;total:number|null};
/** Closing lines keyed like backtest games: ISO start | home | away (archive names). */
export async function historicalLines(sport:string):Promise<Map<string,HistoricalLine>>{
 const out=new Map<string,HistoricalLine>();
 for(let offset=0;offset<60000;offset+=1000){
  const r=await rest(`rounders_market_history?select=occurred_at,home,away,spread_home,total&sport=eq.${sport}&order=id.asc&limit=1000&offset=${offset}`);
  const rows=await r.json() as Array<{occurred_at:string;home:string;away:string;spread_home:number|null;total:number|null}>;
  for(const x of rows)out.set(lineKey(x.occurred_at,x.home,x.away),{spreadHome:x.spread_home===null?null:Number(x.spread_home),total:x.total===null?null:Number(x.total)});
  if(rows.length<1000)break;
 }
 return out;
}
export const lineKey=(date:string,home:string,away:string)=>`${new Date(date).toISOString()}|${home}|${away}`;
