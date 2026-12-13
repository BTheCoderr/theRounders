// Experimental season engine. Does not alter V15 saves.
import {simulatePossessionsV16,type TeamSkills,type GameEnvironment} from "./possessionsV16.ts";
import {franchiseGameSkills} from "./franchiseManagementV2.ts";
import type {Levels} from "./franchiseProgressionV2.ts";
import type {EconomyMode} from "./economy.ts";
export const simulationVersion=16;
export type Opponent={id:string;skills:TeamSkills};
export type SeasonRules={seed:number;games?:number;environment?:GameEnvironment;opponents:readonly Opponent[];playoffSlots?:number;development?:{levels:Levels;mode:EconomyMode}};
const mix=(seed:number,n:number)=>(seed^Math.imul(n+1,0x9e3779b1))>>>0;
function rng(seed:number){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function shuffle<T>(items:readonly T[],random:()=>number){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function opponentStrength(p:Opponent){return .5*p.skills.offense+.5*p.skills.defense}
export function seasonV16(team:TeamSkills,rules:SeasonRules){
 const count=rules.games??82;
 if(!Number.isInteger(count)||count<1||count>82)throw new Error("Invalid season length");
 if(!rules.opponents.length||new Set(rules.opponents.map(p=>p.id)).size!==rules.opponents.length)throw new Error("Unique opponents required");
 const random=rng(rules.seed),schedule:Opponent[]=[];
 const stable=[...rules.opponents].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 while(schedule.length<count)schedule.push(...shuffle(stable,random));
 let fatigue=0;
 const match=(opponent:Opponent,seed:number,home:boolean)=>{
  // Deterministic schedule fatigue; recovery is applied before the matchup.
  const before=fatigue;
  const active=rules.development?franchiseGameSkills(team,rules.development.levels,rules.development.mode,before):team;
  const g=simulatePossessionsV16(active,opponent.skills,seed,"balanced",{...rules.environment,homeEdge:home?2:-2});
  if(g.winner==="tie")throw new Error("Unresolved overtime");
  fatigue=Math.min(1,Math.max(0,fatigue+(home?.035:.055)-(g.overtime===0?.015:0)+Math.min(.08,g.overtime*.02)));
  return {opponent:opponent.id,seed,home,fatigue:before,won:g.winner==="home",points:g.home.points,opponentPoints:g.away.points};
 };
 const games=schedule.slice(0,count).map((p,i)=>match(p,mix(rules.seed,i),i%2===0));
 const wins=games.filter(g=>g.won).length;
 // Project opponent records using the same possession model against the same pool.
 // This is an independent schedule projection, not a full league standings table.
 const projected=stable.map((p,i)=>{
  let w=0;
  for(let j=0;j<count;j++){
   const candidates=stable.filter(q=>q.id!==p.id);
   const q=candidates.length?candidates[j%candidates.length]:p;
   const g=simulatePossessionsV16(p.skills,q.skills,mix(rules.seed^0x5f3759df,i*count+j),"balanced",{...rules.environment,homeEdge:j%2===0?2:-2});
   w+=Number(g.winner==="home");
  }
  return {opponent:p,wins:w};
 }).sort((a,b)=>b.wins-a.wins||opponentStrength(b.opponent)-opponentStrength(a.opponent)||a.opponent.id.localeCompare(b.opponent.id));
 const slots=rules.playoffSlots??Math.max(1,Math.ceil((stable.length+1)*.5));
 if(!Number.isInteger(slots)||slots<1||slots>stable.length+1)throw new Error("Invalid playoff slots");
 const rank=1+projected.filter(p=>p.wins>=wins).length;
 const qualified=rank<=slots;
 const series:{opponent:string;wins:number;losses:number;games:ReturnType<typeof match>[]}[]=[];
 if(qualified){
  const pool=projected.slice(0,Math.max(1,slots-1)).map(p=>p.opponent);
  const used=new Set<string>();
  const rounds=Math.min(4,Math.ceil(Math.log2(slots)),pool.length);
  for(let r=0;r<rounds;r++){
   const candidates=pool.filter(p=>!used.has(p.id));
   const start=Math.floor(candidates.length*(1-(r+1)/rounds));
   const opponent=candidates[start];used.add(opponent.id);
   const opponentWins=projected.find(p=>p.opponent.id===opponent.id)!.wins;
   let w=0,l=0;const results:ReturnType<typeof match>[]=[];
   while(w<4&&l<4){
    const favorable=[0,1,4,6].includes(results.length);
    const g=match(opponent,mix(rules.seed^0xabc123,r*7+results.length),wins>opponentWins?favorable:!favorable);
    results.push(g);if(g.won)w++;else l++;
   }
   series.push({opponent:opponent.id,wins:w,losses:l,games:results});
   if(l===4)break;
  }
 }
 return {simulationVersion,seed:rules.seed,development:rules.development?{mode:rules.development.mode,levels:{...rules.development.levels}}:undefined,wins,losses:count-wins,games,rank,qualified,series,champion:qualified&&series.length>0&&series.length===Math.min(4,Math.ceil(Math.log2(slots)),Math.max(1,slots-1))&&series.every(s=>s.wins===4)};
}
