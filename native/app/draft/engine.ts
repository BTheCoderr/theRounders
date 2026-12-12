import data from "./historical.generated.ts";
import {historicalEligible,type HistoricalCatalog} from "./historicalDraft.ts";
export const positions = ["PG","SG","SF","PF","C"] as const;
export const legacyEras = ["1980s–90s","2000s","2010s–20s"] as const;
export const eras = ["1946–1959","1960–1969","1970–1979","1980–1989","1990–1999","2000–2009","2010–2019","2020–2026"] as const;
export type Position = typeof positions[number];
export type Era = typeof eras[number];
export type LegacyEra=typeof legacyEras[number];
export type Player = {id:string; name:string; team:string; position:Position; era:Era|LegacyEra; offense:number; defense:number; spacing:number; creation:number; athleteId?:string; season?:number; league?:string; teamName?:string; positionEstimated?:boolean};
export const draftRulesVersion=9;
export function randomSeed(){return Math.floor(Math.random()*4294967296)>>>0}
export function rng(seed:number){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
export const eraIdentity:Record<Era,{label:string;spacing:number;creation:number;defense:number}>={
 "1946–1959":{label:"Pioneers",spacing:-9,creation:-2,defense:1},
 "1960–1969":{label:"Interior dominance",spacing:-8,creation:0,defense:2},
 "1970–1979":{label:"Creative expansion",spacing:-4,creation:2,defense:0},
 "1980–1989":{label:"Showtime",spacing:-2,creation:3,defense:0},
 "1990–1999":{label:"Physical defense",spacing:-2,creation:0,defense:3},
 "2000–2009":{label:"Isolation",spacing:0,creation:1,defense:1},
 "2010–2019":{label:"Three-point revolution",spacing:3,creation:0,defense:-1},
 "2020–2026":{label:"Positionless",spacing:4,creation:2,defense:0}
};
const historical=data as HistoricalCatalog;
export const franchiseNames:Record<string,string>=Object.fromEntries(historical.players.map(p=>[p.teamName,p.teamName]));
export const players:Player[]=historical.players.flatMap(p=>positions.filter(pos=>historicalEligible(p,pos)).map(pos=>({...p,id:p.id+"~"+pos,position:pos,era:p.era as Era,team:p.teamName,positionEstimated:p.position===null})));
export const legacyPlayers:Player[]=[]; // historical migration retires fabricated rosters
const draftPools=new Map<string,Map<string,Player[]>>();
for(const p of players){let teams=draftPools.get(p.era);if(!teams){teams=new Map();draftPools.set(p.era,teams)}const list=teams.get(p.team)??[];list.push(p);teams.set(p.team,list)}
export function draftRound(seed:number,round:number,rerolled=false,previous:readonly Player[]=[]){
 if(round<0||round>=5)return null;
 const random=rng((seed+Math.imul(round+1,2654435761))>>>0);
 const excluded=new Set(previous.map(p=>p.athleteId??p.id));
 const filled=new Set(previous.map(p=>p.position));
 const open=positions.filter(p=>!filled.has(p));
 const era=eras[(Math.floor(random()*eras.length)+(rerolled?1:0))%eras.length];
 const teams=draftPools.get(era);
 const eligible=[...(teams??new Map<string,Player[]>())].map(([team,pool])=>[team,pool.filter(p=>open.includes(p.position)&&!excluded.has(p.athleteId??p.id))] as const).filter(([,pool])=>new Set(pool.map(p=>p.athleteId??p.id)).size>=3);
 if(!eligible.length)return null;
 const [franchise,pool]=eligible[Math.floor(random()*eligible.length)];
 const choices:Player[]=[];
 // Prefer distinct positions while at least three remain, then allow competition within open positions.
 while(choices.length<3){
  const remaining=pool.filter(p=>!choices.some(q=>(q.athleteId??q.id)===(p.athleteId??p.id)));
  const diverse=remaining.filter(p=>!choices.some(q=>q.position===p.position));
  const available=diverse.length?diverse:remaining;
  if(!available.length)break;
  choices.push(available[Math.floor(random()*available.length)]);
 }
 return {era,franchise,choices};
}
export function offer(seed:number,round:number,rerolled=false,previous:readonly Player[]=[]){return draftRound(seed,round,rerolled,previous)?.choices??[]}
export function franchiseMatches(roster:Player[],seed:number,rerollRound:number|null){
 return roster.filter((p,i)=>p.team===draftRound(seed,i,rerollRound===i,roster.slice(0,i))?.franchise).length;
}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function grade(roster:Player[]){
 if(roster.length!==5||new Set(roster.map(p=>p.position)).size!==5||new Set(roster.map(p=>p.athleteId??p.id)).size!==5) throw new Error("A complete five-position lineup is required.");
 const avg=(key:"offense"|"defense"|"spacing"|"creation")=>roster.reduce((s,p)=>s+p[key],0)/5;
 const offense=Math.round(avg("offense")),defense=Math.round(avg("defense")),spacing=Math.round(avg("spacing"));
 const creation=Math.round(avg("creation"));
 const shooters=roster.filter(p=>p.spacing>=85).length;
 const creators=roster.filter(p=>p.creation>=85).length;
 const chemistry=clamp(Math.round(65+shooters*5+Math.min(creators,3)*5-(shooters===0?12:0)),45,100);
 const overall=Math.round(.32*offense+.30*defense+.15*spacing+.13*creation+.10*chemistry);
 return {offense,defense,spacing,creation,chemistry,overall};
}
// Elite lineups gain a nonlinear regular-season advantage; playoffs and Dynasty
// intentionally retain their own harder simulation curves.
export function regularSeasonWinChance(overall:number,opponent:number,home:boolean){
 const eliteBonus=2*Math.max(0,overall-84);
 return 1/(1+Math.exp(-(overall-opponent+(home?2:-2)+eliteBonus)/5));
}
export function simulate(roster:Player[],seed:number,rerollRound:number|null=null){
 const base=grade(roster),matches=franchiseMatches(roster,seed,rerollRound);
 const chemistry=base.chemistry;
 const ratings={...base,chemistry,overall:Math.round(.32*base.offense+.30*base.defense+.15*base.spacing+.13*base.creation+.10*chemistry)};
 const random=rng(seed^0x51C0FFEE);
 const fixtures=Array.from({length:82},(_,i)=>{
 const opponent=70+random()*24;
 const home=i%2===0;
 const probability=regularSeasonWinChance(ratings.overall,opponent,home);
 return {opponent,probability,won:random()<probability};
 });
 const results=fixtures.map(g=>g.won);
 // Separate random stream keeps existing seeded records and challenge codes stable.
 const scoreRandom=rng(seed^0x6A09E667);
 let streak=0;
 const games=results.map((won,i)=>{
  const pace=96+Math.floor(scoreRandom()*17);
  const margin=1+Math.floor(scoreRandom()*18);
  const points=pace+(won?margin:0),opponentPoints=pace+(won?0:margin);
  streak=won?Math.max(0,streak)+1:Math.min(0,streak)-1;
  const chance=fixtures[i].probability;
  const upset=won?chance<.35:chance>.65;
  const event=upset?(won?'UPSET WIN':'UPSET LOSS'):margin<=3?'CLOSE FINISH':streak===10?'TEN STRAIGHT':streak===-5?'FIVE STRAIGHT LOSSES':margin>=15?(won?'STATEMENT WIN':'TOUGH LOSS'):won?'WIN':'LOSS';
  return {number:i+1,home:i%2===0,won,points,opponentPoints,margin,streak,close:margin<=3,upset,event,opponentRating:Math.round(fixtures[i].opponent)};
 });
 // A separate stream keeps prior challenge outcomes and records compatible.
 const statRandom=rng(seed^0x243F6A88);
 const boxScores=games.map(g=>{
  const weights=roster.map(p=>Math.max(1,p.offense*.65+p.creation*.25+p.spacing*.10)*(.65+statRandom()*.7));
  const total=weights.reduce((a,b)=>a+b,0);
  const raw=weights.map(w=>g.points*w/total);
  const points=raw.map(Math.floor);
  const order=raw.map((v,i)=>({i,fraction:v-points[i]})).sort((a,b)=>b.fraction-a.fraction||a.i-b.i);
  const remainder=g.points-points.reduce((a,b)=>a+b,0);
  for(let i=0;i<remainder;i++)points[order[i].i]++;
  const lines=roster.map((p,i)=>({id:p.id,name:p.name,position:p.position,points:points[i],
   rebounds:Math.max(0,Math.round((p.position==="C"?10:p.position==="PF"?8:p.position==="SF"?5:3)*(p.defense/85)*(.45+statRandom()*1.1))),
   assists:Math.max(0,Math.round((p.position==="PG"?9:p.position==="SG"?5:3)*(p.creation/85)*(.4+statRandom()*1.2))),
   steals:Math.floor(statRandom()*p.defense/35),blocks:Math.floor(statRandom()*p.defense/(p.position==="C"||p.position==="PF"?27:70))}));
  const impact=(p:typeof lines[number])=>p.points+1.2*p.rebounds+1.5*p.assists+3*(p.steals+p.blocks);
  const mvp=[...lines].sort((a,b)=>impact(b)-impact(a))[0];
  return {number:g.number,lines,mvp};
 });
 const seasonStats=roster.map(p=>{
  const lines=boxScores.flatMap(g=>g.lines.filter(l=>l.id===p.id));
  const avg=(key:"points"|"rebounds"|"assists"|"steals"|"blocks")=>Math.round(lines.reduce((sum,l)=>sum+l[key],0)/82*10)/10;
  return {id:p.id,name:p.name,position:p.position,points:avg("points"),rebounds:avg("rebounds"),assists:avg("assists"),steals:avg("steals"),blocks:avg("blocks"),mvpGames:boxScores.filter(g=>g.mvp.id===p.id).length};
 });
 const awards=teamAwards(seasonStats);
 const wins=results.filter(Boolean).length;
 return {...ratings,matches,wins,losses:82-wins,results,games,boxScores,seasonStats,awards,postseason:playoffs(wins,ratings.overall,seed)};
}

export const playoffRounds=["First round","Conference semifinals","Conference finals","Finals"] as const;
export type Series={round:typeof playoffRounds[number];wins:number;losses:number;games:boolean[]};
export function playoffs(regularWins:number,overall:number,seed:number){
 const series:Series[]=[];
 if(regularWins<42)return {qualified:false,champion:false,series};
 const random=rng(seed^0xB451C0DE);
 const strengths=[82,86,89,92];
 for(let i=0;i<playoffRounds.length;i++){
  const opponent=strengths[i]+random()*4-2;
  const games:boolean[]=[];
  let wins=0,losses=0;
  while(wins<4&&losses<4){
   const home=[0,1,4,6].includes(games.length);
   const advantage=(regularWins>=52?1:-1)*(home?2:-2);
   const probability=1/(1+Math.exp(-(overall-opponent+advantage)/7));
   const won=random()<probability;
   games.push(won);if(won)wins++;else losses++;
  }
  series.push({round:playoffRounds[i],wins,losses,games});
  if(losses===4)break;
 }
 return {qualified:true,champion:series.length===4&&series[3].wins===4,series};
}

export function playerRating(p:Player){return Math.round(.36*p.offense+.30*p.defense+.18*p.spacing+.16*p.creation)}
export function playerArchetype(p:Player){
 if(p.offense>=90&&p.defense>=90)return "Two-way star";
 if(p.spacing>=92)return "Sharpshooter";
 if(p.creation>=91)return "Floor general";
 if(p.defense>=92)return "Defensive anchor";
 if(p.offense>=90)return "Scoring threat";
 return "Versatile rotation";
}
export function reelSequence(final:string,values:readonly string[],seed:number){
 const alternatives=values.filter(v=>v!==final);
 if(!alternatives.length)return [final];
 const random=rng(seed^0x5EED);
 const frames=Array.from({length:6},()=>alternatives[Math.floor(random()*alternatives.length)]);
 return [...frames,final];
}

export function teamAwards<T extends {points:number;rebounds:number;assists:number;steals:number;blocks:number}>(lines:T[]){
 const top=(score:(p:T)=>number)=>[...lines].sort((a,b)=>score(b)-score(a))[0];
 return {mvp:top(p=>p.points+1.2*p.rebounds+1.5*p.assists+3*(p.steals+p.blocks)),defender:top(p=>p.steals*2+p.blocks*2+p.rebounds*.35),scorer:top(p=>p.points),playmaker:top(p=>p.assists)};
}
