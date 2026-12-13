// Run from repository root after python3 scripts/import_historical_draft.py.
// Node 22: node --experimental-strip-types scripts/calibrate-rounders-draft.mjs 40
import {draftRound,rng,simulate} from "../native/app/draft/engine.ts";
import {teamSkillScore} from "../native/app/draft/draftBoard.ts";
const count=Number(process.argv[2]??40);
if(!Number.isInteger(count)||count<1||count>1000)throw Error("Use 1–1000 seeds per strategy.");
const rows=[];
for(const mode of ["classic","alltime","oldschool"])for(const strategy of ["random","highest OVR","team skills"]){
 let total=0,qualified=0,titles=0,max=0,min=82,perfect=0,completed=0,dead=0;
 for(let i=0;i<count;i++){
  const seed=(Math.imul(i+1,7919)^0xBEEF)>>>0,random=rng(seed^0xBADA),roster=[];
  for(let j=0;j<5;j++){
   const options=draftRound(seed,j,false,roster,mode)?.choices??[];
   if(!options.length)break;
   roster.push(strategy==="random"?options[Math.floor(random()*options.length)]:strategy==="highest OVR"?options[0]:[...options].sort((a,b)=>teamSkillScore(b)-teamSkillScore(a)||(b.overall??0)-(a.overall??0)||a.id.localeCompare(b.id))[0]);
  }
  if(roster.length!==5){dead++;continue}
  const out=simulate(roster,seed,null,mode);
  completed++;total+=out.wins;qualified+=Number(out.postseason.qualified);titles+=Number(out.postseason.champion);perfect+=Number(out.wins===82);min=Math.min(min,out.wins);max=Math.max(max,out.wins);
 }
 rows.push({mode,strategy,completed,dead,meanWins:completed?Math.round(total/completed*10)/10:null,qualified,titles,min:completed?min:null,max:completed?max:null,perfect});
}
console.table(rows);
console.log(JSON.stringify(rows,null,2));
if(rows.some(r=>r.dead))process.exitCode=1;
