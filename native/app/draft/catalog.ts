import {players,playerRating,eras,franchiseNames,positions,type Player} from "./engine.ts";
export const tiers=["Role player","Starter","All-star","Superstar","Legend","Immortal"] as const;
export function rarity(p:Player){const n=playerRating(p);return tiers[n>=95?5:n>=91?4:n>=87?3:n>=82?2:n>=75?1:0]}
export function signature(p:Player){const a=[{name:p.position==="C"||p.position==="PF"?"Rim protector":"Lockdown",value:p.defense},{name:"Deep range",value:p.spacing},{name:"Floor general",value:p.creation},{name:"Scoring engine",value:p.offense}];return a.sort((x,y)=>y.value-x.value)[0].name}
export type CatalogFilter={query:string;era:string;team:string;position:string;tier:string;discoveredOnly?:boolean};
export const emptyFilter:CatalogFilter={query:"",era:"",team:"",position:"",tier:""};
const byName=new Map<string,string[]>();for(const p of players){const list=byName.get(p.name)??[];list.push(p.id);byName.set(p.name,list)}
export function discoveredPlayers(records:readonly {players:string[]}[]){return new Set(records.flatMap(r=>r.players.flatMap(n=>byName.get(n)??[])))}
export function catalogPlayers(f:CatalogFilter,found:ReadonlySet<string>=new Set()){const q=f.query.trim().toLowerCase();return players.filter(p=>(!q||[p.name,franchiseNames[p.team],p.era,signature(p)].some(v=>v.toLowerCase().includes(q)))&&(!f.era||p.era===f.era)&&(!f.team||p.team===f.team)&&(!f.position||p.position===f.position)&&(!f.tier||rarity(p)===f.tier)&&(!f.discoveredOnly||found.has(p.id))).sort((a,b)=>playerRating(b)-playerRating(a)||a.id.localeCompare(b.id))}
export const catalogFilters=[{key:"era",label:"Era",options:eras.map(x=>[x,x])},{key:"team",label:"Franchise",options:Object.entries(franchiseNames)},{key:"position",label:"Position",options:positions.map(x=>[x,x])},{key:"tier",label:"Rarity",options:tiers.map(x=>[x,x])}] as const;

export const collectionKey="rounders.collection.v1";
const validIds=new Set(players.map(p=>p.id));
export function mergeCollection(...lists:readonly (readonly string[])[]){return [...new Set(lists.flat().filter(id=>validIds.has(id)))].sort()}
export function parseCollection(raw:string|null):string[]{try{const v=JSON.parse(raw??"[]");return Array.isArray(v)?mergeCollection(v):[]}catch{return []}}
