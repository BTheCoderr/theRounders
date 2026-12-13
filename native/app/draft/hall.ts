import {parseRecords,type DraftRecord} from "./records.ts";
import {decodeChallenge} from "./challenge.ts";
import {draftRulesVersion,simulate,draftPool} from "./engine.ts";
import {parseDynasty,serializeDynasty,legacy,type Dynasty} from "./dynasty.ts";
export const hallKey="rounders.draft.hall.v1";
export const dynastyHallKey="rounders.dynasty.hall.v1";
export function rankLineups(records:DraftRecord[]){
 const unique=new Map<string,DraftRecord>();
 for(const r of records)if(!unique.has(r.id))unique.set(r.id,r);
 return [...unique.values()].sort((a,b)=>Number(b.wins===82)-Number(a.wins===82)||Number(b.champion)-Number(a.champion)||b.wins-a.wins||b.overall-a.overall||b.day.localeCompare(a.day)||a.id.localeCompare(b.id)).slice(0,20);
}
export function parseHall(raw:string|null){return rankLineups(parseRecords(raw))}
export function restoreLineup(record:DraftRecord){
 const [version,mode,seed,reroll,...ids]=record.id.split(":");
 if(version!==String(draftRulesVersion)||mode!==record.mode)return null;
 const draft=decodeChallenge([version,seed,reroll==="null"?"-1":reroll,...ids,record.pool??draftPool(record.mode)].join("."));
 if(!draft)return null;
 const result=simulate(draft.roster,draft.seed,draft.reroll,draft.pool);
 if(result.wins!==record.wins||result.overall!==record.overall||result.postseason.champion!==record.champion||draft.roster.some((p,i)=>p.name!==record.players[i]))return null;
 return {...draft,result};
}
export function rankDynasties(careers:Dynasty[]){
 const unique=new Map<number,Dynasty>();
 for(const d of careers)if(d.history.length===10&&!unique.has(d.seed))unique.set(d.seed,d);
 return [...unique.values()].sort((a,b)=>legacy(b).score-legacy(a).score||a.seed-b.seed).slice(0,10);
}
export function serializeDynastyHall(careers:Dynasty[]){return JSON.stringify(rankDynasties(careers).map(serializeDynasty))}
export function parseDynastyHall(raw:string|null):Dynasty[]{
 try{const data=JSON.parse(raw??"[]");if(!Array.isArray(data))return [];return rankDynasties(data.slice(0,10).map(x=>typeof x==="string"?parseDynasty(x):null).filter((d):d is Dynasty=>d!==null))}catch{return []}
}
