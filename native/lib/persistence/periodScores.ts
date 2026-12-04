import {rest} from "./history";
import {fetchPeriodScores,type PeriodScore} from "../results/espnSchedule";
import {ENGINE_SPORTS,type EngineSport} from "../engine/models";

const DAY=86400000;
/** Seasons of period scores to backfill per sport (enough to fit and backtest 1Q/1H models). */
export const PERIOD_BACKFILL_DAYS:Record<EngineSport,number>={NBA:3*365,NFL:3*365,NCAAM:2*365,NCAAF:2*365,NHL:2*365,MLB:0};
const toRows=(sport:EngineSport,xs:readonly PeriodScore[])=>xs.map(x=>({sport,event_id:x.eventId,game_at:x.startsAt,season_type:x.seasonType,
 home:x.home,away:x.away,home_team_id:x.homeId,away_team_id:x.awayId,home_periods:x.homePeriods,away_periods:x.awayPeriods,home_score:x.homeScore,away_score:x.awayScore}));
async function save(sport:EngineSport,xs:readonly PeriodScore[]){
 const rows=toRows(sport,xs);
 for(let i=0;i<rows.length;i+=500)
  await rest("rounders_period_scores?on_conflict=sport,event_id",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(rows.slice(i,i+500))});
 return rows.length;
}
/** Game days (UTC dates) that have finished archive games but no period scores yet, oldest first. */
async function missingDays(sport:EngineSport,now:Date,limit:number):Promise<string[]>{
 const since=new Date(now.getTime()-PERIOD_BACKFILL_DAYS[sport]*DAY).toISOString();
 const have=new Set<string>(),checked=new Set<string>();
 for(let o=0;o<20000;o+=1000){
  const b=await (await rest(`rounders_period_days?select=day&sport=eq.${sport}&order=day.asc&limit=1000&offset=${o}`)).json() as Array<{day:string}>;
  for(const x of b)checked.add(x.day);if(b.length<1000)break;
 }
 for(let o=0;o<100000;o+=1000){
  const b=await (await rest(`rounders_period_scores?select=event_id&sport=eq.${sport}&game_at=gte.${encodeURIComponent(since)}&order=event_id.asc&limit=1000&offset=${o}`)).json() as Array<{event_id:string}>;
  for(const x of b)have.add(x.event_id);if(b.length<1000)break;
 }
 const days=new Set<string>();
 for(let o=0;o<100000&&days.size<limit;o+=1000){
  const b=await (await rest(`rounders_games?select=provider_event_id,occurred_at&sport=eq.${sport}&season_phase=eq.regular&provider_event_id=not.is.null&occurred_at=gte.${encodeURIComponent(since)}&occurred_at=lt.${encodeURIComponent(new Date(now.getTime()-6*3600000).toISOString())}&order=occurred_at.asc&limit=1000&offset=${o}`)).json() as Array<{provider_event_id:string;occurred_at:string}>;
  for(const g of b){const d=g.occurred_at.slice(0,10);if(!have.has(g.provider_event_id)&&!checked.has(d)){days.add(d);if(days.size>=limit)break;}}
  if(b.length<1000)break;
 }
 return [...days];
}
/**
 * Hourly: yesterday and today's finals for every sport, then a bounded backfill of older game days
 * (oldest missing first). ESPN's public scoreboard only; one request per day fetched.
 */
export async function refreshPeriodScores(now=new Date(),daysPerSport=6,budgetMs=20000){
 const started=Date.now(),out:Record<string,unknown>={};
 for(const sport of ENGINE_SPORTS){
  if(Date.now()-started>budgetMs){out[sport]="deferred";continue;}
  try{
   const recent=await save(sport,await fetchPeriodScores(sport,new Date(now.getTime()-DAY),now));
   let backfilled=0,days:string[]=[];
   if(PERIOD_BACKFILL_DAYS[sport]>0&&Date.now()-started<budgetMs){
    days=await missingDays(sport,now,daysPerSport);
    for(const d of days){
     if(Date.now()-started>budgetMs)break;
     // Archive times are UTC; ESPN's scoreboard days are US dates, so an evening game sits on the day before.
     const t=Date.parse(d+"T00:00:00Z");
     const n=await save(sport,await fetchPeriodScores(sport,new Date(t-DAY),new Date(t)));
     backfilled+=n;
     await rest("rounders_period_days?on_conflict=sport,day",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({sport,day:d,games:n,checked_at:new Date().toISOString()})});
    }
   }
   out[sport]={recent,backfilled,days:days.length};
  }catch(e){out[sport]={error:e instanceof Error?e.message:"failed"};}
 }
 return out;
}
