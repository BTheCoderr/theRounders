import {players,playerRating,eras,type Player} from "./engine.ts";
export const athleteKey=(p:Player)=>p.athleteId??p.name;
function compare(a:Player,b:Player){return playerRating(b)-playerRating(a)||(b.stats?.points??0)-(a.stats?.points??0)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id)}
// One athlete per album, using the best available historical season within that era.
export function buildGoatAlbums(catalog:readonly Player[]){
 const grouped=new Map<string,Map<string,Player>>();
 for(const p of catalog){
  if(playerRating(p)<91)continue;
  const era=grouped.get(p.era)??new Map<string,Player>(),id=athleteKey(p),old=era.get(id);
  if(!old||compare(p,old)<0)era.set(id,p);
  grouped.set(p.era,era);
 }
 return eras.map(era=>({era,legends:[...(grouped.get(era)?.values()??[])].sort(compare).slice(0,10)}));
}
const albums=buildGoatAlbums(players);
const idToAthlete=new Map(players.map(p=>[p.id,athleteKey(p)]));
const eliteAthletes=new Set(players.filter(p=>playerRating(p)>=95).map(athleteKey));
export function goatCollection(ids:readonly string[]){
 const found=new Set(ids.map(id=>idToAthlete.get(id)).filter((id):id is string=>!!id));
 const eras=albums.map(album=>({...album,found:album.legends.filter(p=>found.has(athleteKey(p))).length,players:album.legends.map(p=>({id:athleteKey(p),name:p.name,rating:playerRating(p),season:p.season,position:p.position,discovered:found.has(athleteKey(p))}))}));
 const immortals=[...eliteAthletes].filter(id=>found.has(id)).length;
 return {athletes:found.size,immortals,immortalTotal:eliteAthletes.size,eras,completed:eras.filter(a=>a.legends.length>0&&a.found===a.legends.length).length};
}
