export type DraftRecord={id:string;mode:"classic"|"daily";day:string;wins:number;overall:number;champion:boolean;players:string[]};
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
   if(!r||typeof r.id!=="string"||ids.has(r.id)||!["classic","daily"].includes(r.mode)||typeof r.day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||!Number.isInteger(r.wins)||r.wins<0||r.wins>82||!Number.isInteger(r.overall)||r.overall<0||r.overall>100||typeof r.champion!=="boolean"||!Array.isArray(r.players)||r.players.length!==5||!r.players.every((p:unknown)=>typeof p==="string"))continue;
   ids.add(r.id);result.push({id:r.id,mode:r.mode,day:r.day,wins:r.wins,overall:r.overall,champion:r.champion,players:r.players});
   if(result.length===200)break;
  }
  return result;
 }catch{return []}
}
export function career(records:DraftRecord[],day:string){
 const daily=records.filter(r=>r.mode==="daily"&&r.day===day);
 return {played:records.length,championships:records.filter(r=>r.champion).length,best:records.length?Math.max(...records.map(r=>r.wins)):null,dailyBest:daily.length?Math.max(...daily.map(r=>r.wins)):null};
}
