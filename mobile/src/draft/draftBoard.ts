import {playerRating,type Player,type Position} from "./engine.ts";
export const boardSorts=["rating","points","rebounds","assists","steals","blocks"] as const;
export type BoardSort=typeof boardSorts[number];
export function boardValue(p:Player,sort:BoardSort){return sort==="rating"?playerRating(p):p.stats?.[sort]??null}
export function statLabel(p:Player,key:Exclude<BoardSort,"rating">){const v=boardValue(p,key);return v===null?"—":v.toFixed(1)}
export function draftBoard(choices:readonly Player[],query="",position:Position|"all"="all",sort:BoardSort="rating"){
 const normalized=query.trim().toLocaleLowerCase();
 const filtered=choices.filter(p=>(position==="all"||p.position===position)&&(!normalized||p.name.toLocaleLowerCase().includes(normalized)||String(p.season??"").includes(normalized)));
 const compare=(a:Player,b:Player)=>(boardValue(b,sort)??-1)-(boardValue(a,sort)??-1)||playerRating(b)-playerRating(a)||a.id.localeCompare(b.id);
 const groups=new Map<string,Player[]>();
 for(const p of filtered){const key=p.athleteId??p.id;const list=groups.get(key)??[];list.push(p);groups.set(key,list)}
 return [...groups.entries()].map(([id,versions])=>{versions.sort(compare);return {id,player:versions[0],versions}}).sort((a,b)=>compare(a.player,b.player));
}
