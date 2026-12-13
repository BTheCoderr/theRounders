import {players,eras,positions,franchiseNames,rng,simulate,playerRating,type Player} from "./engine.ts";
export type Restriction={kind:"era"|"franchise";value:string};
export type RestrictedRun={seed:number;restriction:Restriction;ids:string[]};
export type RestrictedRecord={key:string;wins:number;champion:boolean;ids:string[]};
export const restrictedKey="rounders.restricted.v1";
export const validRestriction=(r:Restriction)=>!!r&&(r.kind==="era"?eras.some(e=>e===r.value):r.kind==="franchise"?Object.hasOwn(franchiseNames,r.value):false);
const athlete=(p:Player)=>p.athleteId??p.id;
const restrictionPools=new Map<string,Map<string,Player[]>>();
function poolFor(restriction:Restriction){
 const key=restriction.kind+":"+restriction.value;
 let pool=restrictionPools.get(key);if(pool)return pool;
 pool=new Map();
 for(const p of players){
  if(!(restriction.kind==="era"?p.era===restriction.value:p.team===restriction.value)||!Number.isFinite(playerRating(p)))continue;
  const list=pool.get(p.position)??[];list.push(p);pool.set(p.position,list);
 }
 for(const [position,list] of pool){
  list.sort((a,b)=>playerRating(b)-playerRating(a)||a.id.localeCompare(b.id));
  const seen=new Set<string>();pool.set(position,list.filter(p=>{const id=athlete(p);if(seen.has(id))return false;seen.add(id);return true}));
 }
 restrictionPools.set(key,pool);return pool;
}
// A bipartite matching check ensures every offered pick leaves a legal path to five distinct athletes.
function canFill(pool:Map<string,Player[]>,start:number,used:Set<string>){
 const assigned=new Map<string,number>();
 function visit(slot:number,seen:Set<string>):boolean{
  for(const p of pool.get(positions[slot])??[]){
   const id=athlete(p);if(used.has(id)||seen.has(id))continue;seen.add(id);
   const old=assigned.get(id);if(old===undefined||visit(old,seen)){assigned.set(id,slot);return true}
  }
  return false;
 }
 for(let i=start;i<5;i++)if(!visit(i,new Set()))return false;
 return true;
}
export function restrictedOffer(r:RestrictedRun){
 if(!validRestriction(r.restriction)||r.ids.length>=5)return [];
 const pool=poolFor(r.restriction),used=new Set<string>();
 for(const id of r.ids){const p=players.find(q=>q.id===id);if(!p)return [];used.add(athlete(p))}
 const candidates=(pool.get(positions[r.ids.length])??[]).filter(p=>!used.has(athlete(p))&&canFill(pool,r.ids.length+1,new Set([...used,athlete(p)])));
 const random=rng(r.seed^Math.imul(r.ids.length+1,0x9E3779B1));
 // One high-end option, one mid-tier option and one wild card. No invented ratings.
 const top=Math.max(1,Math.ceil(candidates.length*.15)),mid=Math.max(top,Math.ceil(candidates.length*.55));
 const choices:Player[]=[];
 for(const tier of [candidates.slice(0,top),candidates.slice(top,mid),candidates.slice(mid)]){
  if(tier.length)choices.push(tier[Math.floor(random()*tier.length)]);
 }
 while(choices.length<Math.min(3,candidates.length)){const rest=candidates.filter(p=>!choices.includes(p));choices.push(rest[Math.floor(random()*rest.length)])}
 return choices.sort((a,b)=>playerRating(b)-playerRating(a));
}
export function restrictedPick(r:RestrictedRun,id:string):RestrictedRun{return restrictedOffer(r).some(p=>p.id===id)?{...r,ids:[...r.ids,id]}:r}
export function restrictedResult(r:RestrictedRun){if(r.ids.length!==5||!validRestriction(r.restriction))return null;let check:RestrictedRun={...r,ids:[]};const roster:Player[]=[];for(const id of r.ids){const p=restrictedOffer(check).find(p=>p.id===id);if(!p)return null;roster.push(p);check=restrictedPick(check,id)}return simulate(roster,r.seed)}
export function finishRestricted(records:RestrictedRecord[],r:RestrictedRun){const result=restrictedResult(r);if(!result)return records;const key=r.restriction.kind+":"+r.restriction.value;const old=records.find(x=>x.key===key);if(old&&(Number(old.champion)>Number(result.postseason.champion)||old.champion===result.postseason.champion&&old.wins>=result.wins))return records;return [...records.filter(x=>x.key!==key),{key,wins:result.wins,champion:result.postseason.champion,ids:r.ids}]}
export function parseRestricted(raw:string|null):RestrictedRecord[]{try{const a=JSON.parse(raw??"[]");if(!Array.isArray(a))return [];const seen=new Set<string>();return a.filter(x=>{if(!x||typeof x.key!=="string"||seen.has(x.key)||!Number.isInteger(x.wins)||x.wins<0||x.wins>82||typeof x.champion!=="boolean"||!Array.isArray(x.ids)||x.ids.length!==5)return false;const [kind,value]=x.key.split(":");if(!validRestriction({kind,value} as Restriction)||!x.ids.every((id:string,i:number)=>players.some(p=>p.id===id&&p.position===positions[i]&&(kind==="era"?p.era===value:p.team===value))))return false;seen.add(x.key);return true}).slice(0,40)}catch{return []}}
