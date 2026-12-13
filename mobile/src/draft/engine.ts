import data from "./historical.generated.ts";
import {rotateFranchise} from "./franchiseRotation.ts";
import {simulatePossessions,type GamePlan} from "./possessions.ts";
import {lineupV16,type RatedPlayer} from "./lineupV16.ts";
import type {HistoricalRatingV2} from "./historicalDraft.ts";
import {historicalEligible,type HistoricalCatalog,type HistoricalStats,type HistoricalTeam} from "./historicalDraft.ts";
export const positions = ["PG","SG","SF","PF","C"] as const;
export const legacyEras = ["1980s–90s","2000s","2010s–20s"] as const;
export const eras = ["1946–1959","1960–1969","1970–1979","1980–1989","1990–1999","2000–2009","2010–2019","2020–2026"] as const;
export type Position = typeof positions[number];
export type Era = typeof eras[number];
export type LegacyEra=typeof legacyEras[number];
export type Player = Partial<HistoricalRatingV2> & {id:string; name:string; team:string; position:Position; era:Era|LegacyEra; offense:number; defense:number; spacing:number; creation:number; athleteId?:string; season?:number; league?:string; teamName?:string; positionEstimated?:boolean;stats?:HistoricalStats;overall?:number};
export const draftRulesVersion=17; // draft simulation calibration; old challenge codes are intentionally versioned out
export type DraftPool="classic"|"alltime"|"oldschool";
export type DraftMode=DraftPool|"daily"|"weekly"|"challenge";
export function draftPool(mode:DraftMode,opponent?:{pool?:DraftPool}|null):DraftPool{return mode==="challenge"?opponent?.pool??"alltime":mode==="daily"||mode==="weekly"?"classic":mode}
export function draftModeName(mode:DraftMode){return ({classic:"Classic",alltime:"All-Time",oldschool:"Old School",daily:"Daily",weekly:"Weekly",challenge:"Friend challenge"} as const)[mode]}
export function poolEras(pool:DraftPool){return pool==="classic"?eras.slice(3):pool==="oldschool"?eras.slice(0,3):eras}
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
export function draftRound(seed:number,round:number,rerolled=false,previous:readonly Player[]=[],pool:DraftPool="alltime",rulesVersion:number=draftRulesVersion){
 if(round<0||round>=5)return null;
 const random=rng((seed+Math.imul(round+1,2654435761))>>>0);
 const excluded=new Set(previous.map(p=>p.athleteId??p.id));
 const filled=new Set(previous.map(p=>p.position));
 const open=positions.filter(p=>!filled.has(p));
 const availableEras=poolEras(pool);
 if(rulesVersion===17){
  const candidates=availableEras.flatMap(era=>[...(draftPools.get(era)??new Map<string,Player[]>())].map(([franchise,list])=>({era,franchise,choices:list.filter(p=>open.includes(p.position)&&!excluded.has(p.athleteId??p.id))})).filter(c=>c.choices.length));
  const selected=rotateFranchise(candidates,previous.map(p=>({era:p.era,franchise:p.team})),seed,round,rerolled);
  if(!selected)return null;
  return {...selected,choices:[...selected.choices].sort((a,b)=>playerRating(b)-playerRating(a)||(b.stats?.points??0)-(a.stats?.points??0)||a.id.localeCompare(b.id))};
 }
 const era=availableEras[(Math.floor(random()*availableEras.length)+(rerolled?1:0))%availableEras.length];
 const teams=draftPools.get(era);
 const eligible=[...(teams??new Map<string,Player[]>())].map(([team,pool])=>[team,pool.filter(p=>open.includes(p.position)&&!excluded.has(p.athleteId??p.id))] as const).filter(([,pool])=>pool.length>0);
 if(!eligible.length)return null;
 const [franchise,teamPool]=eligible[Math.floor(random()*eligible.length)];
 // Every eligible season/position is selectable; the interface groups seasons by athlete.
 const choices=[...teamPool].sort((a,b)=>playerRating(b)-playerRating(a)||(b.stats?.points??0)-(a.stats?.points??0)||a.id.localeCompare(b.id));
 return {era,franchise,choices};
}
export function offer(seed:number,round:number,rerolled=false,previous:readonly Player[]=[],pool:DraftPool="alltime",rulesVersion:number=draftRulesVersion){return draftRound(seed,round,rerolled,previous,pool,rulesVersion)?.choices??[]}
export function franchiseMatches(roster:Player[],seed:number,rerollRound:number|null,pool:DraftPool="alltime",rulesVersion:number=draftRulesVersion){
 return roster.filter((p,i)=>p.team===draftRound(seed,i,rerollRound===i,roster.slice(0,i),pool,rulesVersion)?.franchise).length;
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
// Draft-only version 15 calibration. Individual season impact now influences
// team strength, alongside role-specific attributes and lineup chemistry.
// Keep grade() unchanged for historical Dynasty action replay.
export function draftGradeV2(roster:Player[]){
 for(const p of roster)if(p.ratingVersion!==2||!Number.isFinite(p.ratingConfidence)||p.ratingConfidence!<0||p.ratingConfidence!>1)throw Error("V2 catalog required");
 const result=lineupV16(roster as RatedPlayer[]);
 return {...result,chemistry:Math.round(80+result.fit*3)};
}
export function draftGrade(roster:Player[]){
 const base=grade(roster);
 const impact=roster.reduce((sum,p)=>sum+playerRating(p),0)/roster.length;
 const chemistryAdjustment=(base.chemistry-80)*.08;
 const blend=(skill:number)=>Math.round(clamp(.65*skill+.35*impact+chemistryAdjustment,45,99));
 const offense=blend(base.offense),defense=blend(base.defense),spacing=blend(base.spacing),creation=blend(base.creation),chemistry=base.chemistry;
 return {offense,defense,spacing,creation,chemistry,overall:Math.round(.32*offense+.30*defense+.15*spacing+.13*creation+.10*chemistry)};
}
// Descriptive matchup estimate, not a predetermined game outcome.
export function regularSeasonWinChance(overall:number,opponent:number,home:boolean){
 return 1/(1+Math.exp(-(overall-opponent+(home?2:-2)-3)/12));
}
const historicalOpponents=historical.teams??[];
export function seasonEnvironment(roster:readonly Player[],year?:number){
 const years=roster.map(p=>p.season??2000).sort((a,b)=>a-b);
 const season=year??years[Math.floor(years.length/2)]??2000;
 const available=historicalOpponents.filter(p=>p.season===season&&p.league==="NBA");
 const alternatives=historicalOpponents.filter(p=>p.season===season);
 const pool=available.length?available:alternatives.length?alternatives:historicalOpponents;
 const pace=pool.length?pool.reduce((n,p)=>n+p.pace,0)/pool.length:98;
 const threeRate=pool.length?pool.reduce((n,p)=>n+p.threeRate,0)/pool.length:.32;
 return {season,pool,pace,threeRate};
}
// Player percentiles and historical team ratings have different spreads. Shrink
// both toward a shared baseline and model independent, seeded game-day form.
export function competitiveSkills(p:{offense:number;defense:number;spacing:number;creation:number},form:number){
 return {offense:80+(p.offense-80)*.48+form,defense:80+(p.defense-80)*.48+form,spacing:75+(p.spacing-75)*.42,creation:80+(p.creation-80)*.48+form};
}
export function historicalMatch(skills:{offense:number;defense:number;spacing:number;creation:number;overall:number},environment:ReturnType<typeof seasonEnvironment>,seed:number,home:boolean,plan:GamePlan="balanced",excludedTeam?:string,legacy=false,selectedOpponent?:HistoricalTeam){
 const random=rng(seed^0xA271);
 const pool=environment.pool.filter(p=>p.team!==excludedTeam);
 const opponent:HistoricalTeam=selectedOpponent??pool[Math.floor(random()*pool.length)]??{team:"All-era opponent",season:environment.season,league:"NBA",offense:80,defense:80,spacing:80,creation:80,pace:98,threeRate:.32};
 const opponentRating=Math.round(.32*opponent.offense+.30*opponent.defense+.20*opponent.spacing+.18*opponent.creation);
 const formRandom=rng(seed^0xB4A1);
 const gameForm=()=>{let total=0;for(let i=0;i<6;i++)total+=formRandom();return (total-3)*7};
 const a=legacy?skills:competitiveSkills(skills,gameForm()-2);
 const b=legacy?opponent:competitiveSkills(opponent,gameForm());
 const game=simulatePossessions(a,b,seed,plan,{pace:environment.pace,threeRate:environment.threeRate,homeEdge:home?2:-2,initialPlan:plan});
 return {opponent,opponentRating,game};
}
function allocate(total:number,weights:number[]){
 const sum=weights.reduce((a,b)=>a+b,0)||1;
 const raw=weights.map(w=>total*w/sum),out=raw.map(Math.floor);
 const order=raw.map((v,i)=>({i,f:v-out[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);
 const remainder=total-out.reduce((a,b)=>a+b,0);for(let i=0;i<remainder;i++)out[order[i].i]++
 return out;
}
export function simulate(roster:Player[],seed:number,rerollRound:number|null=null,pool:DraftPool="alltime",rulesVersion:number=draftRulesVersion){
 const ratings=draftGrade(roster),matches=franchiseMatches(roster,seed,rerollRound,pool,rulesVersion);
 const environment=seasonEnvironment(roster);
 let streak=0;
 const games=Array.from({length:82},(_,i)=>{
  const home=i%2===0;
  const match=historicalMatch(ratings,environment,(seed+Math.imul(i+1,0x9E3779B1))>>>0,home);
  const points=match.game.home.points,opponentPoints=match.game.away.points,won=points>opponentPoints,margin=Math.abs(points-opponentPoints);
  streak=won?Math.max(0,streak)+1:Math.min(0,streak)-1;
  const chance=regularSeasonWinChance(ratings.overall,match.opponentRating,home);
  const upset=won?chance<.35:chance>.65;
  const event=match.game.overtime?"OVERTIME":upset?(won?"UPSET WIN":"UPSET LOSS"):margin<=3?"CLOSE FINISH":streak===10?"TEN STRAIGHT":streak===-5?"FIVE STRAIGHT LOSSES":margin>=15?(won?"STATEMENT WIN":"TOUGH LOSS"):won?"WIN":"LOSS";
  return {number:i+1,home,won,points,opponentPoints,margin,streak,close:margin<=3,upset,event,opponentRating:match.opponentRating,opponent:match.opponent.team,opponentSeason:match.opponent.season,frames:match.game.frames,teamStats:match.game.home,opponentStats:match.game.away,overtime:match.game.overtime};
 });
 const results=games.map(g=>g.won);
 const statRandom=rng(seed^0x243F6A88);
 const boxScores=games.map(g=>{
  const weights=(key:keyof HistoricalStats,fallback:(p:Player)=>number)=>roster.map(p=>Math.max(.2,p.stats?.[key]??fallback(p))*(.65+statRandom()*.7));
  const points=allocate(g.points,weights("points",p=>Math.max(1,(p.offense-45)/2)));
  const rebounds=allocate(g.teamStats.oreb+g.teamStats.dreb,weights("rebounds",p=>p.position==="C"?10:p.position==="PF"?8:4));
  const assists=allocate(Math.min(g.teamStats.fgm,Math.round(g.teamStats.fgm*.63)),weights("assists",p=>Math.max(1,(p.creation-50)/8)));
  const lines=roster.map((p,i)=>({id:p.id,name:p.name,position:p.position,points:points[i],rebounds:rebounds[i],assists:assists[i],steals:Math.max(0,Math.round((p.stats?.steals??.8)*(.4+statRandom()*1.2))),blocks:Math.max(0,Math.round((p.stats?.blocks??(p.position==="C"?1:.3))*(.4+statRandom()*1.2)))}));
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
 return {...ratings,matches,wins,losses:82-wins,results,games,boxScores,seasonStats,awards,postseason:playoffs(wins,ratings.overall,seed,ratings,environment)};
}

export const playoffRounds=["First round","Conference semifinals","Conference finals","Finals"] as const;
export type Series={round:typeof playoffRounds[number];wins:number;losses:number;games:boolean[]};
export function playoffs(regularWins:number,overall:number,seed:number,skills?:Parameters<typeof historicalMatch>[0],environment?:ReturnType<typeof seasonEnvironment>,excludedTeam?:string,seededPlan?:GamePlan){
 const series:Series[]=[];
 if(regularWins<42)return {qualified:false,champion:false,series};
 const random=rng(seed^0xB451C0DE);
 const strengths=[82,86,89,92];
 const ranked=environment?.pool.filter(p=>p.team!==excludedTeam).sort((a,b)=>(a.offense+a.defense)-(b.offense+b.defense))??[];
 const used=new Set<string>();
 for(let i=0;i<playoffRounds.length;i++){
  const opponent=strengths[i]+random()*4-2;
  const available=ranked.filter(p=>!used.has(p.team));
  const candidates=available.length?available:ranked;
  // New dynasty rules use a record-sensitive first-round draw, then stronger opponents.
  // Old careers retain their original opponent selection and RNG stream.
  const band=seededPlan!==undefined?(i===0?(regularWins>=60?[.30,.60]:regularWins>=52?[.45,.75]:[.70,1]):i===1?[.60,.85]:i===2?[.75,.95]:[.88,1]):[[.45,1],[.60,1],[.75,1],[.88,1]][i];
  const start=Math.min(Math.max(0,candidates.length-1),Math.floor(candidates.length*band[0]));
  const end=Math.min(candidates.length,Math.max(start+1,Math.ceil(candidates.length*band[1])));
  const historicalOpponent=candidates.length?candidates[start+Math.floor(random()*(end-start))]:undefined;
  if(historicalOpponent)used.add(historicalOpponent.team);
  const games:boolean[]=[];
  let wins=0,losses=0;
  while(wins<4&&losses<4){
   const home=[0,1,4,6].includes(games.length);
   const advantage=(regularWins>=52?1:-1)*(home?2:-2);
   const probability=1/(1+Math.exp(-(overall-opponent+advantage)/7));
   const won=skills&&environment?historicalMatch(skills,environment,(seed^Math.imul(i+1,0x9e3779b1)^Math.imul(games.length+1,0x85ebca6b))>>>0,regularWins>=52?home:!home,seededPlan??"balanced",excludedTeam,false,historicalOpponent).game.winner==="home":random()<probability;
   games.push(won);if(won)wins++;else losses++;
  }
  series.push({round:playoffRounds[i],wins,losses,games});
  if(losses===4)break;
 }
 return {qualified:true,champion:series.length===4&&series[3].wins===4,series};
}

export function playerRating(p:Player){return p.overall??Math.round(.36*p.offense+.30*p.defense+.18*p.spacing+.16*p.creation)}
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
