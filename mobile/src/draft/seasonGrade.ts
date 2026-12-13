import type {DraftRecord} from "./records.ts";
type Outcome=Pick<DraftRecord,"wins"|"champion"|"overall"|"mode"|"pool"|"id">;
export function seasonGrade(wins:number,champion:boolean){
 if(champion&&wins>=70)return {letter:"S+",label:"Historic season",target:null};
 if(champion||wins>=65)return {letter:"S",label:"Elite season",target:"Win a title with 70+ wins"};
 if(wins>=55)return {letter:"A",label:"Contender",target:"Reach 65 wins or win the title"};
 if(wins>=42)return {letter:"B",label:"Playoff team",target:"Reach 55 wins"};
 if(wins>=30)return {letter:"C",label:"Building blocks",target:"Reach 42 wins"};
 return {letter:"D",label:"Rebuild",target:"Reach 30 wins"};
}
export function personalRecords(current:Outcome,history:readonly DraftRecord[]){
 // History is newest-first. Compare against earlier completed runs, never later ones.
 const index=history.findIndex(r=>r.id===current.id);
 const previous=(index>=0?history.slice(index+1):history).filter(r=>r.id!==current.id&&r.mode===current.mode&&r.pool===current.pool&&r.id.split(":")[0]===current.id.split(":")[0]);
 const bestWins=previous.length?Math.max(...previous.map(r=>r.wins)):null;
 const bestOverall=previous.length?Math.max(...previous.map(r=>r.overall)):null;
 const items:string[]=[];
 if(previous.length){if(current.wins>bestWins!)items.push("New wins record");if(current.overall>bestOverall!)items.push("New team rating record");if(current.champion&&!previous.some(r=>r.champion))items.push("First championship in this mode")}
 return {bestWins,bestOverall,first:!previous.length,items};
}
