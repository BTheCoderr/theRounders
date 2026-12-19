import {players,positions,rng,grade,playoffs,playerRating,teamAwards,historicalMatch,seasonEnvironment,type Player,type Position} from "./engine.ts";
import {migratePlayerId} from "./migration.ts";
export const dynastyKey="rounders.dynasty.v1";
export const seasons=10;
export const salaryCap=120;
export const maxMoves=2;
export type Contract={playerId:string;age:number;tenure:number;salary:number};
export type CareerLine={id:string;name:string;position:Position;games:number;points:number;rebounds:number;assists:number;steals:number;blocks:number};
export type Year={strategy?:Strategy;stats:CareerLine[];year:number;wins:number;losses:number;overall:number;champion:boolean;playoffRounds:number;missed:{playerId:string;games:number}[]};
export type Action={type:"season";strategy?:Strategy}|{type:"sign";position:Position;playerId:string};
export type Dynasty={rosterVersion?:1|2|3|4|5|6|7|8; setup?:DynastySetup;seed:number;year:number;roster:Contract[];history:Year[];moves:number;actions:Action[]};
const byId=new Map(players.map(p=>[p.id,p]));
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function salary(p:Player){return Math.round(8+Math.max(0,playerRating(p)-65)*.65)}
export function payroll(d:Dynasty){return d.roster.reduce((sum,p)=>sum+p.salary,0)}
function contract(p:Player,random:()=>number):Contract{return {playerId:p.id,age:22+Math.floor(random()*7),tenure:0,salary:salary(p)}}
export type DynastySetup={era:string;team:string;season:number};
export function dynastyCap(d:Dynasty){return d.setup?145:salaryCap}
const franchiseSeasons=new Map<string,{setup:DynastySetup;pool:Player[]}>();
for(const p of players){if(!p.season)continue;const key=JSON.stringify([p.era,p.team,p.season]);let group=franchiseSeasons.get(key);if(!group){group={setup:{era:p.era,team:p.team,season:p.season},pool:[]};franchiseSeasons.set(key,group)}group.pool.push(p)}
function historicalLineup(pool:Player[]):Player[]|null{
 const used=new Set<string>();const result:Player[]=[];
 const options=positions.map(pos=>pool.filter(p=>p.position===pos).sort((a,b)=>playerRating(b)-playerRating(a)||(b.season??0)-(a.season??0)||a.id.localeCompare(b.id)));
 function fill(i:number,budget:number):boolean{
  if(i===positions.length)return true;
  for(const p of options[i]){const id=p.athleteId??p.id,cost=salary(p);if(used.has(id)||cost>budget-8*(4-i))continue;
   used.add(id);result.push(p);if(fill(i+1,budget-cost))return true;result.pop();used.delete(id);
  }return false;
 }
 return fill(0,145)?result:null;
}
let availableSetups:DynastySetup[]|undefined;
export function dynastySetups(){return availableSetups??=(Array.from(franchiseSeasons.values()).filter(g=>historicalLineup(g.pool)!==null).map(g=>g.setup).sort((a,b)=>a.era.localeCompare(b.era)||a.team.localeCompare(b.team)||a.season-b.season))}
export function createHistoricalDynasty(seed:number,setup:DynastySetup,version:4|5|6|7|8=8):Dynasty{
 const group=franchiseSeasons.get(JSON.stringify([setup.era,setup.team,setup.season]));
 const lineup=group?historicalLineup(group.pool):null;
 if(!lineup)throw Error("No complete historical lineup for this team and season");
 const random=rng(seed^0xD1A57);
 return {rosterVersion:version,setup:{...setup},seed:seed>>>0,year:1,roster:lineup.map(p=>contract(p,random)),history:[],moves:0,actions:[]};
}
export function createDynasty(seed:number,rosterVersion:1|2|3=3):Dynasty{
 const random=rng(seed^0xD1A57);
 const used=new Set<string>();
 const roster=positions.map(pos=>{
  const pool=players.filter(p=>p.position===pos&&salary(p)<=salaryCap/5&&!used.has(p.athleteId??p.id));
  const p=pool[Math.floor(random()*pool.length)];used.add(p.athleteId??p.id);return contract(p,random);
 });
 return {...(rosterVersion===1?{}:{rosterVersion}),seed:seed>>>0,year:1,roster,history:[],moves:0,actions:[]};
}
export function activePlayer(c:Contract):Player{
 const p=byId.get(c.playerId)!;
 const change=Math.min(3,Math.max(0,c.age-22),c.tenure)-Math.max(0,c.age-30)*2;
 return {...p,overall:p.overall===undefined?undefined:clamp(p.overall+change,20,99),offense:clamp(p.offense+change,20,99),defense:clamp(p.defense+change,20,99),spacing:clamp(p.spacing+Math.round(change/2),20,99),creation:clamp(p.creation+change,20,99)};
}
export function market(d:Dynasty,position:Position):Player[]{
 if(d.year>seasons)return [];
 const current=d.roster[positions.indexOf(position)]?.playerId;
 const available=players.filter(p=>p.position===position&&p.id!==current&&!d.roster.some(c=>byId.get(c.playerId)?.athleteId===p.athleteId));
 const random=rng((d.seed+Math.imul(d.year,0x9E3779B1)+positions.indexOf(position)*271)>>>0);
 if(d.setup){
  const budget=dynastyCap(d)-payroll(d)+(d.roster[positions.indexOf(position)]?.salary??0);
  const sameEra=available.filter(p=>p.era===d.setup!.era);
  const ranked=sameEra.sort((a,b)=>playerRating(b)-playerRating(a)||a.id.localeCompare(b.id));
  const unique=new Map<string,Player>();for(const p of ranked){const id=p.athleteId??p.id;if(!unique.has(id))unique.set(id,p)}
  const pool=[...unique.values()], affordable=pool.filter(p=>salary(p)<=budget),selected:Player[]=[];
  const take=(p:Player|undefined)=>{if(p&&!selected.some(q=>q.athleteId===p.athleteId))selected.push(p)};
  if((d.rosterVersion===7||d.rosterVersion===8)){
   // A small, rotating shortlist rather than the same five names for ten years.
   // Always include the best attainable player; reserve other spots for tradeoffs.
   const pick=(list:Player[])=>{const rest=list.filter(p=>!selected.some(q=>q.athleteId===p.athleteId));take(rest[Math.floor(random()*rest.length)])};
   const incumbent=activePlayer(d.roster[positions.indexOf(position)]);
   const upgrades=affordable.filter(p=>playerRating(p)>playerRating(incumbent));
   take(affordable[0]);
   pick(upgrades.slice(0,12));
   pick(pool.slice(0,8));
   const bargains=affordable.filter(p=>salary(p)<=d.roster[positions.indexOf(position)].salary-3);
   pick(bargains.slice(0,10));
   const rolePlayers=affordable.filter(p=>playerRating(p)>=Math.max(70,playerRating(incumbent)-12));
   pick(rolePlayers.slice(0,40));pick(rolePlayers.slice(0,40));
   pick(pool.slice(0,25));
   for(const p of affordable){if(selected.length>=8)break;take(p)}
   for(const p of pool){if(selected.length>=8)break;take(p)}
   return selected.sort((a,b)=>playerRating(b)-playerRating(a)||a.id.localeCompare(b.id));
  }
  // Guaranteed strongest available affordable upgrades, marquee players and rotating options.
  affordable.slice(0,3).forEach(take);pool.slice(0,2).forEach(take);
  const value=affordable.filter(p=>salary(p)<=Math.max(8,budget-5));take(value[0]);
  const rotation=affordable.slice(3,Math.min(40,affordable.length));while(rotation.length&&selected.length<8){take(rotation.splice(Math.floor(random()*rotation.length),1)[0])}
  for(const p of affordable){if(selected.length>=8)break;take(p)}
  return selected.sort((a,b)=>playerRating(b)-playerRating(a));
 }
 for(let i=available.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[available[i],available[j]]=[available[j],available[i]]}
 const cheap=[...available].sort((a,b)=>salary(a)-salary(b))[0];
 return [...available.slice(0,4),cheap].filter((p,i,a)=>a.findIndex(q=>q.id===p.id)===i);
}
export function scoutMarket(d:Dynasty,position:Position){
 const slot=positions.indexOf(position),outgoing=d.roster[slot],current=activePlayer(outgoing),cap=dynastyCap(d);
 const offers=market(d,position).map(player=>{
  const cost=salary(player),after=payroll(d)-outgoing.salary+cost,delta=playerRating(player)-playerRating(current);
  const reason=d.moves>=maxMoves?"Move limit reached":after>cap?"Over salary cap":null;
  return {player,cost,after,capRoom:cap-after,delta,savings:outgoing.salary-cost,reason};
 });
 const best=offers.filter(o=>!o.reason&&o.delta>0).sort((a,b)=>b.delta-a.delta||b.savings-a.savings)[0];
 const value=offers.filter(o=>!o.reason&&o.savings>0&&o.player.id!==best?.player.id).sort((a,b)=>b.delta-a.delta||b.savings-a.savings)[0];
 return {current,budget:cap-payroll(d)+outgoing.salary,offers:offers.map(o=>({...o,tag:o.player.id===best?.player.id?"Best upgrade":o.player.id===value?.player.id?"Cap saver":playerRating(o.player)>=97?"Legend":playerRating(o.player)>=90?"Elite":"Rotation"}))};
}
export function sign(d:Dynasty,position:Position,playerId:string):Dynasty{
 const slot=positions.indexOf(position);
 if(d.year>seasons||d.moves>=maxMoves||slot<0)return d;
 const p=market(d,position).find(p=>p.id===playerId);
 if(!p||payroll(d)-d.roster[slot].salary+salary(p)>dynastyCap(d))return d;
 const random=rng(d.seed^Math.imul(d.year*13+slot*7+d.moves+1,0x9E3779B1));
 const roster=d.roster.map((c,i)=>i===slot?contract(p,random):c);
 return {...d,roster,moves:d.moves+1,actions:[...d.actions,{type:"sign",position,playerId}]};
}
export const strategies=["balanced","fast","slow","perimeter","inside","pressure","rest"] as const;
export type Strategy=typeof strategies[number];
export const strategyInfo:Record<Strategy,{label:string;description:string}>={
 balanced:{label:"Balanced",description:"Original baseline. No extra risk or bonus."},
 fast:{label:"Fast pace",description:"Rewards creation and spacing; higher fatigue and scoring."},
 slow:{label:"Slow pace",description:"Rewards defense and control; fewer points and less fatigue."},
 perimeter:{label:"Perimeter offense",description:"Rewards shooting and spacing; struggles with weak shooters."},
 inside:{label:"Inside offense",description:"Rewards interior scorers and size; less effective with weak bigs."},
 pressure:{label:"Defensive pressure",description:"Rewards defenders; raises fatigue and steals."},
 rest:{label:"Load management",description:"Reduces absence risk at a small competitive cost."}
};
export function strategyFit(d:Dynasty,strategy:Strategy){
 const roster=d.roster.map(activePlayer),r=grade(roster);
 const bigs=roster.filter(p=>p.position==="PF"||p.position==="C");
 const fit=strategy==="fast"?(r.creation+r.spacing)/2:strategy==="slow"?r.defense:strategy==="perimeter"?r.spacing:strategy==="inside"?bigs.reduce((s,p)=>s+p.offense,0)/2:strategy==="pressure"?r.defense:80;
 const boost=strategy==="balanced"?0:strategy==="rest"?-1.2:clamp((fit-80)/5,-3,3);
 const risk=strategy==="fast"?1.28:strategy==="pressure"?1.2:strategy==="slow"?.82:strategy==="rest"?.58:1;
 const scoring=strategy==="fast"?1.08:strategy==="slow"?.94:strategy==="rest"?.98:1;
 return {boost,risk,scoring};
}
export function playYear(d:Dynasty,strategy:Strategy="balanced"):Dynasty{
 if(d.year>seasons||!strategies.includes(strategy))return d;
 const plan=strategyFit(d,strategy);
 const seed=(d.seed+Math.imul(d.year,0x85EBCA6B))>>>0;
 const random=rng(seed);
 const ratings=grade(d.roster.map(activePlayer));
 const missed=d.roster.map(c=>{
  const risk=Math.min(.65,(.14+Math.max(0,c.age-28)*.045)*plan.risk);
  return {playerId:c.playerId,games:random()<risk?4+Math.floor(random()*23):0};
 });
 const absences=Array<number>(82).fill(0);
 for(const m of missed){
  const games=Array.from({length:82},(_,i)=>i);
  for(let j=0;j<m.games;j++){
   const k=j+Math.floor(random()*(82-j));[games[j],games[k]]=[games[k],games[j]];
   absences[games[j]]++;
  }
 }
 let wins=0;
 const environment=(d.rosterVersion===5||d.rosterVersion===6||(d.rosterVersion===7||d.rosterVersion===8))&&d.setup?seasonEnvironment(d.roster.map(activePlayer),d.setup.season):null;
 for(let i=0;i<82;i++){
  if(environment){const strength={...ratings,offense:clamp(ratings.offense+plan.boost-absences[i]*2,20,99),defense:clamp(ratings.defense+plan.boost-absences[i]*2,20,99)};const style=strategy==="fast"?"tempo":strategy==="pressure"||strategy==="slow"?"defense":strategy==="perimeter"?"threes":"balanced";const match=historicalMatch(strength,environment,(seed+Math.imul(i+1,0x9E3779B1))>>>0,i%2===0,style,d.setup?.team,d.rosterVersion===5);if(match.game.winner==="home")wins++;continue;}

  const opponent=70+random()*24;
  const chance=1/(1+Math.exp(-(ratings.overall+plan.boost-absences[i]*4-opponent+(i%2===0?2:-2))/7));
  if(random()<chance)wins++;
 }
 const injuryPenalty=missed.reduce((sum,m)=>sum+m.games,0)/82*3;
 const post=playoffs(wins,ratings.overall+plan.boost-injuryPenalty,seed,(d.rosterVersion===6||(d.rosterVersion===7||d.rosterVersion===8))?{...ratings,offense:clamp(ratings.offense+plan.boost-injuryPenalty,20,99),defense:clamp(ratings.defense+plan.boost-injuryPenalty,20,99)}:undefined,(d.rosterVersion===6||(d.rosterVersion===7||d.rosterVersion===8))?environment??undefined:undefined,d.setup?.team,d.rosterVersion===8?(strategy==="fast"?"tempo":strategy==="pressure"||strategy==="slow"?"defense":strategy==="perimeter"?"threes":"balanced"):undefined);
 // Independent stat stream preserves historical career results and v1 action replay.
 const statsRandom=rng(seed^0x31D4A73B);
 const stats=d.roster.map((contract,i)=>{
  const p=activePlayer(contract),games=82-missed[i].games;
  const total=(average:number)=>Math.round(games*average*(.9+statsRandom()*.2));
  return {id:p.id,name:p.name,position:p.position,games,points:total((9+p.offense*.12+p.creation*.045)*plan.scoring),rebounds:total((p.position==="C"?10:p.position==="PF"?8:p.position==="SF"?5:3)*p.defense/85),assists:total((p.position==="PG"?9:p.position==="SG"?5:3)*p.creation/85),steals:total(p.defense/65*(strategy==="pressure"?1.15:1)),blocks:total(p.defense/(p.position==="C"||p.position==="PF"?48:140))};
 });
 const year:Year={...(strategy==="balanced"?{}:{strategy}),stats,year:d.year,wins,losses:82-wins,overall:ratings.overall,champion:post.champion,playoffRounds:post.series.filter(s=>s.wins===4).length,missed};
 return {...d,year:d.year+1,moves:0,roster:d.roster.map(c=>({...c,age:c.age+1,tenure:c.tenure+1})),history:[...d.history,year],actions:[...d.actions,strategy==="balanced"?{type:"season"}:{type:"season",strategy}]};
}
export function legacy(d:Dynasty){
 const wins=d.history.reduce((sum,y)=>sum+y.wins,0);
 const titles=d.history.filter(y=>y.champion).length;
 let consecutive=0,bestStreak=0;
 for(const y of d.history){consecutive=y.champion?consecutive+1:0;bestStreak=Math.max(bestStreak,consecutive)}
 return {wins,titles,bestStreak,score:wins+titles*100+bestStreak*25};
}
export function serializeDynasty(d:Dynasty){return JSON.stringify({version:d.rosterVersion??1,seed:d.seed,actions:d.actions,...(d.setup?{setup:d.setup}:{})})}
export function parseDynasty(raw:string|null):Dynasty|null{
 try{
  const x=JSON.parse(raw??"null");
  if(!x||(x.version!==3&&x.version!==4&&x.version!==5&&x.version!==6&&x.version!==7&&x.version!==8)||!Number.isInteger(x.seed)||x.seed<0||x.seed>4294967295||!Array.isArray(x.actions)||x.actions.length>seasons*(maxMoves+1))return null;
  let d=x.version===4||x.version===5||x.version===6||x.version===7||x.version===8?createHistoricalDynasty(x.seed,x.setup,x.version):createDynasty(x.seed,3);
  for(const a of x.actions){
   if(!a||typeof a!=="object")return null;
   const next=a.type==="season"&&(a.strategy===undefined||strategies.includes(a.strategy))?playYear(d,a.strategy):a.type==="sign"&&positions.includes(a.position)&&typeof a.playerId==="string"?sign(d,a.position,migratePlayerId(a.playerId)):d;
   if(next===d)return null;
   d=next;
  }
  return d;
 }catch{return null}
}

export function careerLeaders(d:Dynasty){
 const totals=new Map<string,CareerLine&{seasons:number;titles:number;mvpAwards:number}>();
 for(const y of d.history){
  const awards=teamAwards(y.stats.map(p=>({...p,points:p.points/p.games,rebounds:p.rebounds/p.games,assists:p.assists/p.games,steals:p.steals/p.games,blocks:p.blocks/p.games})));
  for(const p of y.stats){
   const old=totals.get(p.id)??{...p,games:0,points:0,rebounds:0,assists:0,steals:0,blocks:0,seasons:0,titles:0,mvpAwards:0};
   totals.set(p.id,{...old,games:old.games+p.games,points:old.points+p.points,rebounds:old.rebounds+p.rebounds,assists:old.assists+p.assists,steals:old.steals+p.steals,blocks:old.blocks+p.blocks,seasons:old.seasons+1,titles:old.titles+Number(y.champion),mvpAwards:old.mvpAwards+Number(awards.mvp?.id===p.id)});
  }
 }
 return [...totals.values()].sort((a,b)=>b.points-a.points||a.id.localeCompare(b.id));
}
