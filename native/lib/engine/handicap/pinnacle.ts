/** Pinnacle benchmark lines from stored OddsPapi odds (pure; no I/O). */
const MIN=60000;
export type Pin={startTime:number;spreadHome:number|null;total:number|null;homeProb:number|null};
/** Pinnacle full-game lines (period 0) per fixture from a stored OddsPapi odds response. */
export function pinnacleLines(body:unknown,tournament:number):Pin[]{
 const out:Pin[]=[];
 for(const f of Array.isArray(body)?body as Array<Record<string,unknown>>:[]){
  if(Number(f.tournamentId)!==tournament)continue;
  const mk=((f.bookmakerOdds as Record<string,{markets?:Record<string,{bookmakerMarketId?:string;outcomes?:Record<string,{players?:Record<string,{bookmakerOutcomeId?:string;priceAmerican?:string;mainLine?:boolean}>}>}>}>|undefined)?.pinnacle?.markets)||{};
  let spread:number|null=null,total:number|null=null,mh:number|null=null,ma:number|null=null;
  for(const m of Object.values(mk)){
   const id=m.bookmakerMarketId||"";if(!/^line\/.*\/0\/(moneyline|totals|spreads?|handicap)$/.test(id))continue;
   for(const o of Object.values(m.outcomes||{}))for(const p of Object.values(o.players||{})){
    if(p.mainLine===false)continue;const bo=p.bookmakerOutcomeId||"";
    if(id.endsWith("/moneyline")){const v=Number(p.priceAmerican);if(bo==="home")mh=v;if(bo==="away")ma=v;}
    else if(id.endsWith("/totals")){const x=/^(\d+(?:\.\d+)?)\/over$/.exec(bo);if(x)total=Number(x[1]);}
    else{const x=/^home\/(-?\d+(?:\.\d+)?)$/.exec(bo);if(x)spread=Number(x[1]);}
   }
  }
  const imp=(a:number)=>a<0?-a/(-a+100):100/(a+100);
  const homeProb=mh!==null&&ma!==null&&Number.isFinite(mh)&&Number.isFinite(ma)?imp(mh)/(imp(mh)+imp(ma)):null;
  out.push({startTime:Date.parse(String(f.startTime)),spreadHome:spread,total,homeProb});
 }
 return out;
}
/** Unique Pinnacle fixture for a game: same start (±20 min) and lines close to ESPN's; ambiguous = none. */
export function matchPinnacle(pins:readonly Pin[],startsAt:number,spreadHome:number|null,total:number|null):Pin|null{
 const c=pins.filter(p=>Math.abs(p.startTime-startsAt)<=20*MIN).map(p=>{
  let d=0,checks=0;
  if(spreadHome!==null&&p.spreadHome!==null){const x=Math.abs(p.spreadHome-spreadHome);if(x>2.5)return null;d+=x;checks++;}
  if(total!==null&&p.total!==null){const x=Math.abs(p.total-total);if(x>3)return null;d+=x;checks++;}
  return checks?{p,d}:null;}).filter((x):x is {p:Pin;d:number}=>x!==null).sort((a,b)=>a.d-b.d);
 if(!c.length||(c.length>1&&Math.abs(c[0].d-c[1].d)<0.25))return null;
 return c[0].p;
}
