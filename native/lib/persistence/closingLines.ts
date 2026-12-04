import {rest} from "./history";
import {saveEspnLines,saveMultiBook} from "./odds";
import {fetchUpcomingWithLines} from "../results/espnSchedule";
import {fetchMultiBook} from "../results/espnMultiBook";
import {ENGINE_SPORTS,type EngineSport} from "../engine/models";

const MIN=60000;
/** How close to the start a line must be captured to count as the closing line. */
export const CLOSE_WINDOW_MIN=30;
/**
 * Closing lines: every 15 minutes, for games starting within the next 18 minutes, capture ESPN's
 * current line (single book and every listed book). Free (no paid provider calls) and only run
 * when we have a pick for a game about to start, so quiet slots cost one database read.
 */
export async function captureClosingLines(sport:EngineSport,now=new Date()){
 const to=new Date(now.getTime()+18*MIN);
 const r=await rest(`rounders_predictions?select=provider_event_id&sport=eq.${sport}&starts_at=gt.${encodeURIComponent(now.toISOString())}&starts_at=lte.${encodeURIComponent(to.toISOString())}&limit=200`);
 const due=new Set((await r.json() as Array<{provider_event_id:string}>).map(x=>x.provider_event_id));
 if(!due.size)return {due:0};
 const feed=await fetchUpcomingWithLines(sport,now,to);
 const lines=feed.lines.filter(l=>due.has(l.eventId)),events=feed.events.filter(e=>due.has(String(e.id||"")));
 let single=0,multi:{games:number;books:number}={games:0,books:0};
 try{single=await saveEspnLines(sport,lines,now);}catch{/* optional */}
 try{multi=await saveMultiBook(sport,await fetchMultiBook(sport,events,to,15),now);}catch{/* optional */}
 return {due:due.size,single,multi:multi.games,books:multi.books};
}
export async function captureAllClosingLines(now=new Date(),budgetMs=15000){
 const started=Date.now(),out:Record<string,unknown>={};
 for(const s of ENGINE_SPORTS){
  if(Date.now()-started>budgetMs){out[s]="deferred";continue;}
  try{out[s]=await captureClosingLines(s,now);}catch(e){out[s]={error:e instanceof Error?e.message:"failed"};}
 }
 return out;
}
