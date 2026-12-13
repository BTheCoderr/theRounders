import {draftRulesVersion,offer,simulate,type Player,type DraftPool} from "./engine.ts";
export type Challenge={seed:number;reroll:number|null;roster:Player[];pool?:DraftPool;rivalName?:string;rulesVersion?:number};
export function encodeChallenge(seed:number,reroll:number|null,roster:Player[],pool:DraftPool="alltime",rulesVersion:number=draftRulesVersion){
 return [rulesVersion,seed,reroll??-1,...roster.map(p=>p.id),pool].join(".");
}
export function decodeChallenge(code:string):Challenge|null{
 if(code.length>512)return null;
 const parts=code.split(".");
 if(parts.length!==9||!["15",String(draftRulesVersion)].includes(parts[0])||!/^\d{1,10}$/.test(parts[1])||!/^(-1|[0-4])$/.test(parts[2]))return null;
 const rulesVersion=Number(parts[0]);const seed=Number(parts[1]);if(!Number.isSafeInteger(seed)||seed>4294967295)return null;
 const reroll=parts[2]==="-1"?null:Number(parts[2]);
 const pool=parts[8];if(pool!=="classic"&&pool!=="alltime"&&pool!=="oldschool")return null;
 const roster:Player[]=[];
 for(let i=0;i<5;i++){
  const player=offer(seed,i,reroll===i,roster,pool,rulesVersion).find(p=>p.id===parts[i+3]);
  if(!player)return null;
  roster.push(player);
 }
 return {seed,reroll,roster,pool,rulesVersion};
}
type Score=ReturnType<typeof simulate>;
export function compareScores(a:Score,b:Score){
 // Championships first, then regular-season wins, then team rating.
 const diff=Number(a.postseason.champion)-Number(b.postseason.champion)||a.wins-b.wins||a.overall-b.overall;
 return diff>0?"win":diff<0?"loss":"tie";
}
