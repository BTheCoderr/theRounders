import {createHash} from "node:crypto";
import {SPORT_CONFIG,type Sport} from "../sports.ts";

/**
 * ESPN's public injury report (unofficial, unlicensed; used internally only).
 * Shape: {injuries:[{displayName:"Team", injuries:[{athlete:{id,displayName,position:{abbreviation}},status,shortComment,longComment,date,details:{returnDate}}]}]}.
 * Parsing is defensive: rows without a player id or a status are dropped.
 */
export const espnInjuriesUrl=(sport:Sport)=>{const {kind,slug}=SPORT_CONFIG[sport].espn;return `https://site.api.espn.com/apis/site/v2/sports/${kind}/${slug}/injuries`;};
type Raw={injuries?:Array<{displayName?:string;team?:{displayName?:string};injuries?:Array<{status?:string;shortComment?:string;longComment?:string;date?:string;type?:{description?:string};details?:{returnDate?:string;type?:string};athlete?:{id?:string|number;displayName?:string;position?:{abbreviation?:string};team?:{displayName?:string}}}>}>};
export type EspnInjury={playerId:string;name:string;team:string|null;position:string|null;status:string;description:string|null;returnDate:string|null;reportedAt:string|null;hash:string};
export function parseEspnInjuries(raw:Raw):EspnInjury[]{
 const out:EspnInjury[]=[];
 for(const t of raw?.injuries||[]){
  const team=(t.displayName||t.team?.displayName||"").trim()||null;
  for(const i of t.injuries||[]){
   const a=i.athlete;const status=(i.status||"").trim();const id=a?.id;
   if(id===undefined||id===null||!status)continue;
   const description=((i.shortComment||i.longComment||i.details?.type||i.type?.description||"").trim()||null)?.slice(0,500)??null;
   const returnDate=(i.details?.returnDate||"").trim()||null;
   const reportedAt=i.date&&Number.isFinite(Date.parse(i.date))?new Date(i.date).toISOString():null;
   const tm=team||a?.team?.displayName||null;
   out.push({playerId:String(id),name:(a?.displayName||String(id)).trim(),team:tm,position:a?.position?.abbreviation||null,status,description,returnDate,reportedAt,
    hash:createHash("sha256").update([status,description??"",returnDate??"",tm??""].join("|")).digest("hex").slice(0,32)});
  }
 }
 return out;
}
export async function fetchEspnInjuries(sport:Sport):Promise<EspnInjury[]>{
 const r=await fetch(espnInjuriesUrl(sport),{signal:AbortSignal.timeout(8000),cache:"no-store"});
 if(!r.ok)throw new Error("Injury feed HTTP "+r.status);
 return parseEspnInjuries(await r.json() as Raw);
}
