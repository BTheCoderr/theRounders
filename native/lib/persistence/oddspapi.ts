import {rest} from "./history";
import {recordUsage,spendState} from "./odds";
import {decideSpend,spendPolicy} from "../providers/spend";
import {compactMarkets,marketIdsIn} from "../providers/oddspapiMarkets";

/**
 * OddsPapi (Pinnacle), discovery stage. Internal only: nothing here is shown on the site.
 * The free plan is 250 requests a month (one call = one request). This job:
 *  1. once: the sports list, the tournaments of basketball, American football and ice hockey,
 *     and the market list (about 6 requests in total), stored raw so ids can be verified;
 *  2. once every 16 hours (the first run after that): Pinnacle odds for the NBA, NFL, NHL and NCAA tournaments in
 *     ONE call (about 30 requests a month), stored raw.
 * Parsing into lines comes after the stored responses have been checked, so wrong market or
 * tournament ids can never reach a pick.
 */
const API="https://api.oddspapi.io/v4";
const SPORTS=["basketball","american football","ice hockey"];
const LEAGUES:Array<{sport:string;test:(name:string,category:string)=>boolean}>=[
 // Main leagues by name; when several match (OddsPapi lists NCAA D-II, women's, postseason...),
 // the one with the most upcoming fixtures wins (in season: "NCAA, Regular Season").
 {sport:"basketball",test:n=>/^nba\b/i.test(n.trim())},
 {sport:"basketball",test:(n,c)=>/ncaa/i.test(n)&&!/women|division ii|division iii/i.test(n)&&(/usa/i.test(c)||c==="")},
 {sport:"american football",test:n=>/^nfl\b/i.test(n.trim())},
 {sport:"american football",test:n=>/ncaa/i.test(n)&&!/women|fcs|division ii|division iii/i.test(n)},
 {sport:"ice hockey",test:n=>/^nhl\b/i.test(n.trim())||/national hockey league/i.test(n)}
];
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
type Raw={kind:string;fetched_at:string;status:number;body:unknown};
/** Latest stored response of a kind within the window; `ok` = successful responses only. */
async function latest(kind:string,sinceMs:number,ok=true):Promise<Raw|null>{
 const r=await rest(`rounders_provider_raw?select=kind,fetched_at,status,body&provider=eq.oddspapi&kind=eq.${encodeURIComponent(kind)}${ok?"&status=eq.200":""}&fetched_at=gte.${encodeURIComponent(new Date(Date.now()-sinceMs).toISOString())}&order=fetched_at.desc&limit=1`);
 return ((await r.json()) as Raw[])[0]??null;
}
/** A failed call is retried at most every 6 hours (a bad key must not burn the monthly quota). */
const recentlyTried=async(kind:string)=>Boolean(await latest(kind,6*3600000,false));
const str=(o:Record<string,unknown>,...keys:string[])=>{for(const k of keys){const v=o[k];if(typeof v==="string"&&v)return v;}return "";};
const id=(o:Record<string,unknown>,...keys:string[])=>{for(const k of keys){const v=o[k];if(typeof v==="number"||typeof v==="string"&&/^\d+$/.test(v))return Number(v);}return null;};
const arr=(b:unknown):Record<string,unknown>[]=>Array.isArray(b)?b as Record<string,unknown>[]:b&&typeof b==="object"&&Array.isArray((b as {data?:unknown}).data)?(b as {data:Record<string,unknown>[]}).data:[];

export async function runOddsPapi(now=new Date()){
 const key=process.env.ODDSPAPI_API_KEY;
 if(!key)return {skipped:"no key"};
 let calls=0;const log:Record<string,unknown>={};
 const started=Date.now();
 const get=async(kind:string,path:string,shrink?:(body:unknown)=>unknown)=>{
  const budget=decideSpend(spendPolicy("oddspapi"),await spendState("oddspapi",now),1);
  if(!budget.allow){log[kind]=budget.reason;return null;}
  if(calls)await sleep(2200);   // endpoint cooldowns are 1-5 seconds
  calls++;
  const sep=path.includes("?")?"&":"?";
  const res=await fetch(`${API}${path}${sep}apiKey=${encodeURIComponent(key)}`,{cache:"no-store",signal:AbortSignal.timeout(15000)});
  // A rate-limited call (429) is refused by OddsPapi before it counts; don't charge our budget for it.
  if(res.status!==429)await recordUsage("oddspapi",1,null);
  let body:unknown=null;try{body=await res.json();}catch{/* non-JSON */}
  const stored=res.ok&&shrink?shrink(body):body;
  // A shrunk response that kept nothing is stored as 299 so it isn't mistaken for a usable list.
  const status=res.ok&&shrink&&(stored as {kept?:number})?.kept===0?299:res.status;
  await rest("rounders_provider_raw",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({provider:"oddspapi",kind,status,body:stored})});
  log[kind]=res.status;
  return res.ok?body:null;
 };
 const MONTH=30*86400000;
 // 1) Sports list (once a month at most).
 let sports:unknown=(await latest("sports",MONTH))?.body??null;
 if(!sports&&!(await recentlyTried("sports")))sports=await get("sports","/sports");
 const sportIds=new Map<string,number>();
 for(const s of arr(sports)){const name=str(s,"sportName","name","slug").toLowerCase();const i=id(s,"sportId","id");if(i!==null&&SPORTS.includes(name))sportIds.set(name,i);}
 // 2) Tournaments per sport (once a month), at most two new calls per run.
 const tournaments:Array<{sport:string;id:number;name:string;category:string;upcoming:number}>=[];
 for(const [name,sid] of sportIds){
  let t:unknown=(await latest("tournaments:"+sid,MONTH))?.body??null;
  if(!t&&calls<2&&!(await recentlyTried("tournaments:"+sid)))t=await get("tournaments:"+sid,"/tournaments?sportId="+sid);
  for(const x of arr(t)){const tid=id(x,"tournamentId","id");if(tid!==null)tournaments.push({sport:name,id:tid,name:str(x,"tournamentName","name"),category:str(x,"categoryName","category"),upcoming:id(x,"upcomingFixtures")??0});}
 }
 // 4) Daily Pinnacle odds for the leagues found, one call for all of them.
 const ids=[...new Set(LEAGUES.flatMap(l=>tournaments.filter(t=>t.sport===l.sport&&l.test(t.name,t.category)).sort((a,b)=>b.upcoming-a.upcoming).slice(0,1).map(t=>t.id)))].slice(0,5);
 log.tournaments=ids;
 // The odds call comes first in priority: one per 16 hours, whatever else is pending.
 if(ids.length&&calls<3&&!(await latest("odds",16*3600000,false)))
  await get("odds",`/odds-by-tournaments?tournamentIds=${ids.join(",")}&bookmaker=pinnacle`);
 // 5) Market list (once a month), only after the day's odds are in. The full list is too large to store
 //    within the function's time limit (a timed-out run was retried and re-charged), so: record the
 //    attempt BEFORE calling, then keep only the markets that appear in our stored odds.
 const odds=await latest("odds",16*3600000);
 if(odds&&!(await latest("markets",MONTH))&&calls<2&&!(await recentlyTried("markets"))&&Date.now()-started<5000){
  await rest("rounders_provider_raw",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({provider:"oddspapi",kind:"markets",status:0,body:{attempt:true}})});
  const seen=marketIdsIn(odds.body);
  log.marketsSeen=seen.size;
  await get("markets","/markets",b=>compactMarkets(b,seen));
 }
 return {calls,...log};
}
