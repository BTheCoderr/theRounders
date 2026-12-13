import type {DraftRecord} from "./records.ts";
type Outcome=Pick<DraftRecord,"wins"|"champion"|"overall"|"mode"|"pool"|"id">;
export function seasonGrade(wins:number,champion:boolean){
 const record=wins+"–"+(82-wins);
 if(champion&&wins>=70)return {letter:"S+",label:"Historic season",target:"Won the championship with a "+record+" regular-season record."};
 if(champion)return {letter:"S",label:"League champions",target:"Won the league championship with "+wins+" regular-season wins."};
 if(wins>=65)return {letter:"S",label:"Elite regular season",target:"Finished "+record+" without a championship."};
 if(wins>=55)return {letter:"A",label:"Contender",target:"Finished the regular season "+record+"."};
 if(wins>=42)return {letter:"B",label:"Winning season",target:"Finished the regular season "+record+"."};
 if(wins>=30)return {letter:"C",label:"Building blocks",target:"Finished the regular season "+record+"."};
 return {letter:"D",label:"Rebuild",target:"Finished the regular season "+record+"."};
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
