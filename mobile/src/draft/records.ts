import {migratePlayerName} from "./migration.ts";
import {validDay} from "./clock.ts";
import type {DraftMode,DraftPool} from "./engine.ts";
export type DraftRecord={id:string;mode:DraftMode;pool?:DraftPool;day:string;wins:number;overall:number;champion:boolean;players:string[];defense?:number;qualified?:boolean;playoffRounds?:number};
export const recordKey="rounders.draft.records.v1";
export function mergeRecord(records:DraftRecord[],record:DraftRecord){
 if(records.some(r=>r.id===record.id))return records;
 return [record,...records].slice(0,200);
}
export function parseRecords(raw:string|null):DraftRecord[]{
 try{
  const data:unknown=JSON.parse(raw??"[]");
  if(!Array.isArray(data))return [];
  const result:DraftRecord[]=[];
  const ids=new Set<string>();
  for(const r of data){
   if(!r||typeof r.id!=="string"||r.id.length===0||r.id.length>500||ids.has(r.id)||!["classic","alltime","oldschool","daily","weekly","challenge"].includes(r.mode)||!validDay(r.day)||!Number.isInteger(r.wins)||r.wins<0||r.wins>82||!Number.isInteger(r.overall)||r.overall<0||r.overall>100||typeof r.champion!=="boolean"||!Array.isArray(r.players)||r.players.length!==5||!r.players.every((p:unknown)=>typeof p==="string"&&p.length>0&&p.length<=100))continue;
   ids.add(r.id);result.push({id:r.id,mode:r.mode,...(["classic","alltime","oldschool"].includes(r.pool)?{pool:r.pool}:{}),day:r.day,wins:r.wins,overall:r.overall,champion:r.champion,players:r.players.map(migratePlayerName),...(typeof r.qualified==="boolean"?{qualified:r.qualified}:{}),...(Number.isInteger(r.playoffRounds)&&r.playoffRounds>=0&&r.playoffRounds<=4?{playoffRounds:r.playoffRounds}:{}),...(Number.isInteger(r.defense)&&r.defense>=0&&r.defense<=100?{defense:r.defense}:{})});
   if(result.length===200)break;
  }
  return result;
 }catch{return []}
}
export function career(records:DraftRecord[],day:string){
 const daily=records.filter(r=>r.mode==="daily"&&r.day===day);
 return {played:records.length,championships:records.filter(r=>r.champion).length,best:records.length?Math.max(...records.map(r=>r.wins)):null,dailyBest:daily.length?Math.max(...daily.map(r=>r.wins)):null};
}

function dayNumber(day:string){
 const ms=Date.parse(day+"T00:00:00Z");
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===day?ms/86400000:NaN;
}
export function streaks(records:DraftRecord[],today:string){
 const end=dayNumber(today);
 if(!Number.isFinite(end))return {current:0,best:0};
 const days=[...new Set(records.filter(r=>r.mode==="daily").map(r=>dayNumber(r.day)).filter(d=>Number.isFinite(d)&&d<=end))].sort((a,b)=>a-b);
 let best=0,run=0,previous=-Infinity;
 for(const d of days){run=d===previous+1?run+1:1;best=Math.max(best,run);previous=d}
 return {current:previous>=end-1?run:0,best};
}
export function achievements(records:DraftRecord[],today:string){
 const titles=records.filter(r=>r.champion).length;
 return [
  {id:"first",title:"First tip-off",description:"Complete one lineup",earned:records.length>=1},
  {id:"title",title:"Champion",description:"Win your first championship",earned:titles>=1},
  {id:"dynasty",title:"The dynasty",description:"Win five championships",earned:titles>=5},
  {id:"hot",title:"On fire",description:"Win 70 regular-season games",earned:records.some(r=>r.wins>=70)},
  {id:"perfect",title:"Perfect season",description:"Finish 82–0",earned:records.some(r=>r.wins===82)},
  {id:"defense",title:"Lockdown",description:"Reach 90 defense",earned:records.some(r=>(r.defense??0)>=90)},
  {id:"team",title:"Dream team",description:"Reach 90 overall",earned:records.some(r=>r.overall>=90)},
  {id:"streak",title:"The regular",description:"Play seven consecutive daily drafts",earned:streaks(records,today).best>=7}
 ];
}
