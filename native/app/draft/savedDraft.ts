import {rivalLabel} from "./rivalries.ts";
import {draftRulesVersion,offer,draftPool,type DraftMode,type Player} from "./engine.ts";
import {decodeChallenge,encodeChallenge,type Challenge} from "./challenge.ts";
import {validDay} from "./clock.ts";
import {weeklyChallenge} from "./weekly.ts";
export const savedDraftKey="rounders.draft.unfinished.v1";
export type SavedDraft={seed:number;roster:Player[];rerollRound:number|null;day:string;mode:DraftMode;opponent:Challenge|null;rulesVersion?:number};
export function serializeDraft(run:SavedDraft){
 return JSON.stringify({version:run.rulesVersion??draftRulesVersion,seed:run.seed,ids:run.roster.map(p=>p.id),rerollRound:run.rerollRound,day:run.day,mode:run.mode,opponent:run.opponent?encodeChallenge(run.opponent.seed,run.opponent.reroll,run.opponent.roster,run.opponent.pool,run.opponent.rulesVersion):null,rivalName:run.opponent?rivalLabel(run.opponent.rivalName):undefined});
}
export function parseDraft(raw:string|null):SavedDraft|null{
 try{
  if(!raw||raw.length>4096)return null;
  const x=JSON.parse(raw);
  if(!x||![15,draftRulesVersion].includes(x.version)||!Number.isSafeInteger(x.seed)||x.seed<0||x.seed>4294967295||!validDay(x.day)||!["classic","alltime","oldschool","daily","weekly","challenge"].includes(x.mode)||!Array.isArray(x.ids)||x.ids.length>5)return null;
  if(x.rerollRound!==null&&(!Number.isInteger(x.rerollRound)||x.rerollRound<0||x.rerollRound>Math.min(4,x.ids.length)))return null;
  if(x.mode==="daily"&&x.seed!==Number(x.day.replaceAll("-","")))return null;
  if(x.mode==="weekly"&&x.seed!==weeklyChallenge(x.day)?.seed)return null;
  const opponent=typeof x.opponent==="string"?decodeChallenge(x.opponent):null;
 if(opponent&&rivalLabel(x.rivalName))opponent.rivalName=rivalLabel(x.rivalName);
  if(x.mode==="challenge"?(!opponent||opponent.seed!==x.seed||opponent.rulesVersion!==x.version):x.opponent!==null)return null;
  const roster:Player[]=[];
  for(let i=0;i<x.ids.length;i++){const p=offer(x.seed,i,x.rerollRound===i,roster,draftPool(x.mode,opponent),x.version).find(p=>p.id===x.ids[i]);if(!p)return null;roster.push(p)}
  return {rulesVersion:x.version,seed:x.seed,roster,rerollRound:x.rerollRound,day:x.day,mode:x.mode,opponent};
 }catch{return null}
}
