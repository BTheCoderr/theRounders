import type {DraftRecord} from "./records.ts";
import type {DraftMode} from "./engine.ts";
export const recordModes=["classic","alltime","oldschool","daily","weekly","challenge"] as const;
export const modeLabels:Record<DraftMode,string>={classic:"Classic",alltime:"All-Time",oldschool:"Old School",daily:"Daily",weekly:"Weekly",challenge:"Friend challenge"};
type Wallet={events:string[]};
export function creditRings<T extends Wallet>(p:T,records:readonly DraftRecord[]):T{
 const events=new Set(p.events);
 for(const r of records){if(r.champion&&r.id.length<=480&&events.size<20000)events.add("ring:"+r.mode+":"+r.id)}
 return events.size===p.events.length?p:{...p,events:[...events]};
}
export function ringCollection(events:readonly string[]){
 const unique=[...new Set(events)];
 const rings=recordModes.map(mode=>({id:mode,label:modeLabels[mode],count:unique.filter(e=>e.startsWith("ring:"+mode+":")).length}));
 const dynasty=unique.filter(e=>/^dynasty:\d+:title:\d+$/.test(e)).length;
 return {draft:rings.reduce((n,r)=>n+r.count,0),dynasty,total:rings.reduce((n,r)=>n+r.count,0)+dynasty,groups:[...rings,{id:"dynasty",label:"Dynasty",count:dynasty}]};
}
export function modeRecords(records:readonly DraftRecord[]){
 const unique=[...new Map(records.map(r=>[r.id,r])).values()];
 return recordModes.map(mode=>{
 const runs=unique.filter(r=>r.mode===mode);
 const top=[...runs].sort((a,b)=>Number(b.champion)-Number(a.champion)||b.wins-a.wins||b.overall-a.overall||a.id.localeCompare(b.id)).slice(0,3);
 return {mode,label:modeLabels[mode],played:runs.length,titles:runs.filter(r=>r.champion).length,bestWins:runs.length?Math.max(...runs.map(r=>r.wins)):null,top};
 });
}
