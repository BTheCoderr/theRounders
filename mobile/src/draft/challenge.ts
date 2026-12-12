import {draftRulesVersion,offer,simulate,type Player} from "./engine.ts";
import {migratePlayerId} from "./migration.ts";
export type Challenge={seed:number;reroll:number|null;roster:Player[]};
export function encodeChallenge(seed:number,reroll:number|null,roster:Player[]){
 return [draftRulesVersion,seed,reroll??-1,...roster.map(p=>p.id)].join(".");
}
export function decodeChallenge(code:string):Challenge|null{
 if(code.length>512)return null;
 const parts=code.split(".");
 if(parts.length!==8||(parts[0]!==String(draftRulesVersion)&&parts[0]!=="4")||!/^\d{1,10}$/.test(parts[1])||!/^(-1|[0-4])$/.test(parts[2]))return null;
 const seed=Number(parts[1]);if(!Number.isSafeInteger(seed)||seed>4294967295)return null;
 const reroll=parts[2]==="-1"?null:Number(parts[2]);
 const roster:Player[]=[];
 for(let i=0;i<5;i++){
  const player=offer(seed,i,reroll===i).find(p=>p.id===(parts[0]==="4"?migratePlayerId(parts[i+3]):parts[i+3]));
  if(!player)return null;
  roster.push(player);
 }
 return {seed,reroll,roster};
}
type Score=ReturnType<typeof simulate>;
export function compareScores(a:Score,b:Score){
 // Championships first, then regular-season wins, then team rating.
 const diff=Number(a.postseason.champion)-Number(b.postseason.champion)||a.wins-b.wins||a.overall-b.overall;
 return diff>0?"win":diff<0?"loss":"tie";
}
