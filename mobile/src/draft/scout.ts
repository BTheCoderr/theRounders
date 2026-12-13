import {rng,regularSeasonWinChance,type simulate} from "./engine.ts";
export type ScoutResult=ReturnType<typeof simulate>;
export const scoutMetrics=[
 {key:"offense",label:"Scoring",weight:.32,tip:"Prioritize a stronger scorer without sacrificing defense."},
 {key:"defense",label:"Defense",weight:.30,tip:"Look for a two-way player or a defensive anchor."},
 {key:"spacing",label:"Spacing",weight:.15,tip:"Look for a reliable outside shooter to open the floor."},
 {key:"creation",label:"Playmaking",weight:.13,tip:"Add a floor general who can create shots for teammates."},
 {key:"chemistry",label:"Chemistry",weight:.10,tip:"Balance shooters and creators, and consider featured club picks."}
] as const;
export function expectedSeasonWins(overall:number,seed:number){
 const random=rng(seed^0x51C0FFEE);
 let expected=0;
 for(let i=0;i<82;i++){const opponent=70+random()*24;random();expected+=regularSeasonWinChance(overall,opponent,i%2===0)}
 return expected;
}
export function scoutReport(result:ScoutResult,seed:number){
 const attributes=scoutMetrics.map(m=>({...m,value:result[m.key]}));
 const strongest=[...attributes].sort((a,b)=>b.value-a.value||b.weight-a.weight)[0];
 const weakest=[...attributes].sort((a,b)=>a.value-b.value||b.weight-a.weight)[0];
 const raw=attributes.reduce((sum,m)=>sum+m.value*m.weight,0);
 const expected=expectedSeasonWins(result.overall,seed);
 const improve=[...attributes].map(m=>{
  const increase=Math.min(5,100-m.value);
  const grade=Math.round(raw+increase*m.weight);
  return {...m,increase,grade,expected:expectedSeasonWins(grade,seed)};
 }).sort((a,b)=>b.expected-a.expected||a.value-b.value||b.weight-a.weight)[0];
 return {attributes,strongest,weakest,expected,delta:result.wins-expected,improve:{...improve,extraWins:improve.expected-expected},
  identity:strongest.key==="offense"?"Scoring-first":strongest.key==="defense"?"Defensive unit":strongest.key==="spacing"?"Floor spacers":strongest.key==="creation"?"Playmaking unit":"Connected lineup"};
}
