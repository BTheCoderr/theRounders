import {SPORT_CONFIG,mapLimit,type Sport} from "../sports.ts";
import {parseBookOdds,type BookLine,type EspnEvent,type EspnOdds} from "./espnLines.ts";

/**
 * Every sportsbook ESPN lists for a game: the scoreboard's odds array plus ESPN's per-event
 * odds API (unofficial, unlicensed; internal use only). Each book is parsed with the same
 * sign-checked rules as the single-book capture; books that fail the checks are left out.
 */
export const coreOddsUrl=(sport:Sport,eventId:string)=>{const {kind,slug}=SPORT_CONFIG[sport].espn;
 return `https://sports.core.api.espn.com/v2/sports/${kind}/leagues/${slug}/events/${eventId}/competitions/${eventId}/odds`;};

export type MultiBook={eventId:string;startsAt:string;home:string;away:string;books:BookLine[];
 consensus:{spreadHome:number|null;total:number|null;homeWinProb:number|null};
 best:{homeSpread:{line:number;book:string}|null;awaySpread:{line:number;book:string}|null;
  homeMoneyline:{price:number;book:string}|null;awayMoneyline:{price:number;book:string}|null;
  over:{line:number;book:string}|null;under:{line:number;book:string}|null}};

const median=(xs:number[])=>{if(!xs.length)return null;const s=[...xs].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
/** Consensus (median spread and total, mean vig-free probability) and the best number on each side. */
export function combineBooks(books:readonly BookLine[]):Pick<MultiBook,"consensus"|"best">{
 const sp=books.filter(b=>b.spreadHome!==null),to=books.filter(b=>b.total!==null),pr=books.filter(b=>b.homeWinProb!==null);
 const pick=<T>(xs:T[],better:(a:T,b:T)=>boolean)=>xs.reduce<T|null>((acc,x)=>acc===null||better(x,acc)?x:acc,null);
 const hs=pick(sp,(a,b)=>a.spreadHome!>b.spreadHome!),as=pick(sp,(a,b)=>a.spreadHome!<b.spreadHome!);
 const hm=pick(books.filter(b=>b.homeMoneyline!==null),(a,b)=>a.homeMoneyline!>b.homeMoneyline!);
 const am=pick(books.filter(b=>b.awayMoneyline!==null),(a,b)=>a.awayMoneyline!>b.awayMoneyline!);
 const ov=pick(to,(a,b)=>a.total!<b.total!),un=pick(to,(a,b)=>a.total!>b.total!);
 return {consensus:{spreadHome:median(sp.map(b=>b.spreadHome!)),total:median(to.map(b=>b.total!)),
   homeWinProb:pr.length?Number((pr.reduce((s,b)=>s+b.homeWinProb!,0)/pr.length).toFixed(4)):null},
  best:{homeSpread:hs?{line:hs.spreadHome!,book:hs.book}:null,awaySpread:as?{line:-as.spreadHome!,book:as.book}:null,
   homeMoneyline:hm?{price:hm.homeMoneyline!,book:hm.book}:null,awayMoneyline:am?{price:am.awayMoneyline!,book:am.book}:null,
   over:ov?{line:ov.total!,book:ov.book}:null,under:un?{line:un.total!,book:un.book}:null}};
}
type Comp={homeAway?:string;team?:{id?:string;displayName?:string;abbreviation?:string}};
/** Books for the soonest `max` scheduled games starting before `until`. Each game costs one extra request. */
export async function fetchMultiBook(sport:Sport,events:readonly EspnEvent[],until:Date,max=12):Promise<MultiBook[]>{
 const now=Date.now();
 const all=events.filter(e=>e?.status?.type?.state==="pre"&&Date.parse(e.date||"")>now&&Date.parse(e.date||"")<until.getTime())
  .sort((a,b)=>Date.parse(a.date!)-Date.parse(b.date!));
 // Closing lines first (games within 2 hours), then the rest in turns by hour, so a 60-game slate
 // is covered across the day while each run stays well inside the function's time limit.
 const closing=all.filter(e=>Date.parse(e.date!)-now<2*3600000).slice(0,max);
 const rest=all.filter(e=>!closing.includes(e));
 const slots=Math.max(0,max-closing.length),turn=rest.length&&slots?Math.floor(now/3600000)%Math.ceil(rest.length/slots):0;
 const todo=[...closing,...rest.slice(turn*slots,turn*slots+slots)];
 let logged=false;
 const out=await mapLimit(todo,6,async e=>{
  const c=e.competitions?.[0] as {competitors?:Comp[];odds?:EspnOdds[]}|undefined;const id=String(e.id||"");
  const h=c?.competitors?.find(x=>x.homeAway==="home"),a=c?.competitors?.find(x=>x.homeAway==="away");
  const ha=h?.team?.abbreviation||"",aa=a?.team?.abbreviation||"";
  const raw:EspnOdds[]=[...(c?.odds||[])];
  try{
   const r=await fetch(coreOddsUrl(sport,id),{signal:AbortSignal.timeout(4000),cache:"no-store"});
   if(r.ok){const j=await r.json() as {items?:EspnOdds[]};
    if(!logged&&j.items?.length){logged=true;console.log("espn core odds shape",sport,JSON.stringify({count:j.items.length,keys:Object.keys(j.items[0]),providers:j.items.map(x=>x.provider?.name)}));}
    raw.push(...(j.items||[]));}
  }catch{/* scoreboard books only */}
  const seen=new Set<string>(),books:BookLine[]=[];
  for(const o of raw){const b=parseBookOdds(o,ha,aa,sport);if(!b||seen.has(b.book.toLowerCase()))continue;seen.add(b.book.toLowerCase());books.push(b);}
  if(!books.length)return null;
  return {eventId:id,startsAt:new Date(Date.parse(e.date!)).toISOString(),home:h?.team?.displayName||"",away:a?.team?.displayName||"",books,...combineBooks(books)} as MultiBook;
 });
 return out.filter((x):x is MultiBook=>x!==null);
}
