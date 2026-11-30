import {createHash} from "node:crypto";
import {SPORT_CONFIG,type Sport} from "../sports.ts";

/**
 * ESPN's public injury report (unofficial, unlicensed; used internally only).
 * Shape: {injuries:[{displayName:"Team", injuries:[{athlete:{id,displayName,position:{abbreviation}},status,shortComment,longComment,date,details:{returnDate}}]}]}.
 * Parsing is defensive: rows without a player id or a status are dropped.
 */
export const espnInjuriesUrl=(sport:Sport)=>{const {kind,slug}=SPORT_CONFIG[sport].espn;return `https://site.api.espn.com/apis/site/v2/sports/${kind}/${slug}/injuries`;};
type Athlete={id?:string|number;uid?:string;guid?:string;displayName?:string;fullName?:string;links?:Array<{href?:string}>;position?:{abbreviation?:string};team?:{displayName?:string}};
type Entry={id?:string|number;status?:string;shortComment?:string;longComment?:string;date?:string;type?:{description?:string;name?:string};details?:{returnDate?:string;type?:string;fantasyStatus?:{description?:string}};athlete?:Athlete};
type Raw={injuries?:Array<{id?:string|number;displayName?:string;team?:{displayName?:string};injuries?:Entry[]}>};
/** ESPN often omits athlete.id here: fall back to the id in the player's link or uid, then to name + team. */
export function athleteKey(a:Athlete|undefined,team:string|null):string|null{
 if(!a)return null;
 if(a.id!==undefined&&a.id!==null&&String(a.id).trim())return String(a.id);
 for(const l of a.links||[]){const m=/\/id\/(\d+)/.exec(l.href||"");if(m)return m[1];}
 const u=/a:(\d+)/.exec(a.uid||"");if(u)return u[1];
 const name=(a.displayName||a.fullName||"").trim();
 return name?`name:${(team||"").toLowerCase()}|${name.toLowerCase()}`:null;
}
export type EspnInjury={playerId:string;name:string;team:string|null;position:string|null;status:string;description:string|null;returnDate:string|null;reportedAt:string|null;hash:string};
export function parseEspnInjuries(raw:Raw):EspnInjury[]{
 const out:EspnInjury[]=[];
 for(const t of raw?.injuries||[]){
  const team=(t.displayName||t.team?.displayName||"").trim()||null;
  for(const i of t.injuries||[]){
   const a=i.athlete;const status=(i.status||i.type?.description||i.details?.fantasyStatus?.description||"").trim();
   const id=athleteKey(a,team);
   if(!id||!status)continue;
   const description=((i.shortComment||i.longComment||i.details?.type||i.type?.description||"").trim()||null)?.slice(0,500)??null;
   const returnDate=(i.details?.returnDate||"").trim()||null;
   const reportedAt=i.date&&Number.isFinite(Date.parse(i.date))?new Date(i.date).toISOString():null;
   const tm=team||a?.team?.displayName||null;
   out.push({playerId:id,name:(a?.displayName||a?.fullName||id).trim(),team:tm,position:a?.position?.abbreviation||null,status,description,returnDate,reportedAt,
    hash:createHash("sha256").update([status,description??"",returnDate??"",tm??""].join("|")).digest("hex").slice(0,32)});
  }
 }
 return out;
}
export async function fetchEspnInjuries(sport:Sport):Promise<EspnInjury[]>{
 const r=await fetch(espnInjuriesUrl(sport),{signal:AbortSignal.timeout(8000),cache:"no-store"});
 if(!r.ok)throw new Error("Injury feed HTTP "+r.status);
 const raw=await r.json() as Raw;
 const first=raw?.injuries?.find(t=>t.injuries?.length)?.injuries?.[0];
 // Shape check for the logs (keys only, no values): confirms where ESPN puts ids and statuses.
 if(first)console.log("espn injuries shape",sport,JSON.stringify({entry:Object.keys(first),athlete:Object.keys(first.athlete||{})}));
 return parseEspnInjuries(raw);
}
