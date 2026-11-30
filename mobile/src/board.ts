import {apiOrigin} from "./api";
import type {Sport} from "./markets";

/**
 * Public, read-only Rounders data. The iOS app never sends a sign-in token with these requests:
 * every user sees the same free tier, so no paid content bought outside the App Store is
 * unlocked in the app (App Store guideline 3.1.1).
 */
export type Picks={
 moneyline:{side:"home"|"away";prob:number;model:string}|null;
 spread:{side:"home"|"away";line:number;prob:number;ourLine:number;edge:number;play:boolean}|null;
 total:{side:"over"|"under";line:number;prob:number;ourTotal:number;edge:number;play:boolean}|null;
 strong:boolean;play:boolean};
export type BoardGame={eventId:string;startsAt:string;home:string;away:string;neutral:boolean;status:"pending"|"graded"|"void";
 final:{home:number;away:number}|null;lockedAt:string;picks:Picks;
 market:{spreadHome:number|null;total:number|null;homeProb:number|null;source:string;capturedAt:string}|null;
 outs:{home:string[];away:string[]};locked:string[]};
export type Board={sport:Sport;ready:boolean;reason?:string;championLabel?:string;games:BoardGame[];notes?:string[]};
export type GameDetail=BoardGame&{models:Array<{model:string;label:string;spreadHome:number;total:number;homeProb:number;pick:string}>;open:{spreadHome:number|null}|null};
export type Rec={wins:number;losses:number;pushes?:number;winRate:number|null};
export type TrackAll={ready:boolean;wins:number;losses:number;winRate:number|null;strong?:Rec;ats?:Rec;ou?:Rec;bySport:Array<{sport:string;wins:number;losses:number;winRate:number|null}>;notes?:string[]};
export type TrackSport={ready:boolean;reason?:string;modelLabel?:string;
 summary?:{decided:number;winnerAccuracy:number|null;againstSpread:Rec&{games:number};againstTotal:Rec&{games:number}};
 picks?:Array<{eventId:string;startsAt:string;home:string;away:string;winner:string;probability:number;correct:boolean|null;final:{home:number|null;away:number|null}}>};

async function get<T>(path:string,ms=12000):Promise<T>{
 if(!/^https:\/\//i.test(apiOrigin))throw new Error("Rounders API is not configured");
 const abort=new AbortController();const t=setTimeout(()=>abort.abort(),ms);
 try{
  const r=await fetch(apiOrigin+path,{signal:abort.signal,headers:{Accept:"application/json"}});
  const d=await r.json().catch(()=>null) as (T&{ready?:boolean;reason?:string;error?:string})|null;
  if(!d)throw new Error("Unexpected response");
  if(!r.ok&&d.ready!==false)throw new Error(d.reason||d.error||"Request failed ("+r.status+")");
  return d;
 }catch(e){throw new Error(e instanceof Error&&e.name==="AbortError"?"The request timed out. Pull to refresh.":e instanceof Error?e.message:"Network error");}
 finally{clearTimeout(t);}
}
export const fetchBoard=(sport:Sport)=>get<Board>("/api/board?sport="+sport);
export async function fetchGame(sport:Sport,id:string):Promise<GameDetail>{
 if(!/^\d{1,20}$/.test(id))throw new Error("Unknown game");
 const d=await get<{ready:boolean;reason?:string;game?:GameDetail}>(`/api/board?sport=${sport}&event=${id}`);
 if(!d.ready||!d.game)throw new Error(d.reason||"This game has no locked pick.");
 return d.game;
}
export const fetchTrackAll=()=>get<TrackAll>("/api/track-record?sport=ALL");
export const fetchTrackSport=(sport:Sport)=>get<TrackSport>("/api/track-record?sport="+sport);

export const pct=(x:number|null|undefined,d=0)=>x===null||x===undefined?"—":(x*100).toFixed(d)+"%";
export const signed=(x:number)=>(x>0?"+":"")+x.toFixed(1);
export const sideLine=(homeLine:number,side:"home"|"away")=>side==="home"?homeLine:-homeLine;
export const kickoff=(iso:string)=>new Date(iso).toLocaleString([],{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
export const SPORT_LABEL:Record<Sport,string>={NBA:"NBA",NFL:"NFL",NCAAM:"CBB",NCAAF:"CFB",NHL:"NHL",MLB:"MLB"};
/** Win/loss/push of a market pick once the final is in. */
export function outcome(g:BoardGame,market:"moneyline"|"spread"|"total"):"win"|"loss"|"push"|null{
 if(!g.final)return null;const m=g.final.home-g.final.away,t=g.final.home+g.final.away;
 if(market==="moneyline"){const p=g.picks.moneyline;if(!p||m===0)return null;return (m>0)===(p.side==="home")?"win":"loss";}
 if(market==="spread"){const p=g.picks.spread;if(!p)return null;const c=m+p.line;if(c===0)return "push";return (c>0)===(p.side==="home")?"win":"loss";}
 const p=g.picks.total;if(!p)return null;if(t===p.line)return "push";return (t>p.line)===(p.side==="over")?"win":"loss";
}
