import {playerRating,type Player,type Position} from "./engine.ts";
export const boardSorts=["rating","fit","points","rebounds","assists","steals","blocks"] as const;
export type BoardSort=typeof boardSorts[number];
// Weighted contribution to team attributes; not a win probability or a replacement for individual OVR.
export function teamSkillScore(p:Player){return (.32*p.offense+.30*p.defense+.15*p.spacing+.13*p.creation)/.90}
export function boardValue(p:Player,sort:BoardSort){return sort==="rating"?playerRating(p):sort==="fit"?teamSkillScore(p):p.stats?.[sort]??null}
export function statLabel(p:Player,key:Exclude<BoardSort,"rating"|"fit">){const v=boardValue(p,key);return v===null?"—":v.toFixed(1)}
export function draftBoard(choices:readonly Player[],query="",position:Position|"all"="all",sort:BoardSort="rating"){
 const normalized=query.trim().toLocaleLowerCase();
 const filtered=choices.filter(p=>(position==="all"||p.position===position)&&(!normalized||p.name.toLocaleLowerCase().includes(normalized)||String(p.season??"").includes(normalized)));
 const compare=(a:Player,b:Player)=>(boardValue(b,sort)??-1)-(boardValue(a,sort)??-1)||playerRating(b)-playerRating(a)||a.id.localeCompare(b.id);
 const groups=new Map<string,Player[]>();
 for(const p of filtered){const key=p.athleteId??p.id;const list=groups.get(key)??[];list.push(p);groups.set(key,list)}
 return [...groups.entries()].map(([id,versions])=>{versions.sort(compare);return {id,player:versions[0],versions}}).sort((a,b)=>compare(a.player,b.player));
}

// Card rarity describes the selected season's game rating, not career accolades.
export function cardTier(rating:number){return rating>=97?"legend":rating>=90?"elite":rating>=80?"star":"standard"}
export function tierLabel(rating:number){return ({legend:"Legend",elite:"Elite",star:"Star",standard:"Rotation"} as const)[cardTier(rating)]}
export function bestAvailable(choices:readonly Player[]){return choices.reduce<Player|null>((best,p)=>!best||playerRating(p)>playerRating(best)?p:best,null)}
