// Calibrate the actual V16 possession model with reproducible synthetic skill tiers.
// Full season samples use 82 games; no surrogate win-probability formula.
import {simulatePossessionsV16,type TeamSkills} from "../native/app/draft/possessionsV16.ts";
const team=(n:number):TeamSkills=>({offense:n,defense:n,spacing:n,creation:n,scoring:n,finishing:n,perimeterDefense:n,interiorDefense:n,rebounding:n});
const seed=(i:number,j:number)=>(Math.imul(i+1,0x9e3779b1)^Math.imul(j+1,0x85ebca6b))>>>0;
const seasons=Number(process.argv[2]??100000);
if(!Number.isSafeInteger(seasons)||seasons<1||seasons>1000000)throw Error("Invalid season count");
const baseline=team(80);
const winRates=[0,5,10].map(delta=>{
 let wins=0,ties=0;
 for(let i=0;i<10000;i++){
  const g=simulatePossessionsV16(team(80+delta),baseline,seed(i,0),"balanced",{homeEdge:0});
  wins+=Number(g.winner==="home");ties+=Number(g.winner==="tie");
 }
 return {delta,winRate:wins/10000,ties};
});
const elite=team(90),histogram=Array<number>(83).fill(0);
let sum=0,ties=0;
for(let i=0;i<seasons;i++){
 let wins=0;
 for(let j=0;j<82;j++){
  const g=simulatePossessionsV16(elite,baseline,seed(i,j),"balanced",{homeEdge:j%2===0?2:-2});
  wins+=Number(g.winner==="home");ties+=Number(g.winner==="tie");
 }
 histogram[wins]++;sum+=wins;
}
const perfect=histogram[82],report={simulationVersion:16,fixture:"synthetic uniform skill tiers, fixed 80 opponent",seasons,winRates,averageEliteWins:sum/seasons,perfect,perfectRate:perfect/seasons,wins74Plus:histogram.slice(74).reduce((a,b)=>a+b,0),ties,histogram};
console.log(JSON.stringify(report,null,2));
const checks=[winRates[0].winRate>=.49&&winRates[0].winRate<=.51,winRates[1].winRate>=.60&&winRates[1].winRate<=.67,winRates[2].winRate>=.72&&winRates[2].winRate<=.82,ties===0&&winRates.every(x=>x.ties===0)];
if(seasons>=100000)checks.push(perfect/seasons<.00001);
if(checks.some(x=>!x))process.exitCode=1;
