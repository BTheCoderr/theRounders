import {draftRulesVersion,offer,type Player} from "./engine.ts";
import {decodeChallenge,encodeChallenge,type Challenge} from "./challenge.ts";
import {migratePlayerId} from "./migration.ts";
import {validDay} from "./clock.ts";
export const savedDraftKey="rounders.draft.unfinished.v1";
export type SavedDraft={seed:number;roster:Player[];rerollRound:number|null;day:string;mode:"classic"|"daily"|"challenge";opponent:Challenge|null};
export function serializeDraft(run:SavedDraft){
 return JSON.stringify({version:draftRulesVersion,seed:run.seed,ids:run.roster.map(p=>p.id),rerollRound:run.rerollRound,day:run.day,mode:run.mode,opponent:run.opponent?encodeChallenge(run.opponent.seed,run.opponent.reroll,run.opponent.roster):null});
}
export function parseDraft(raw:string|null):SavedDraft|null{
 try{
  if(!raw||raw.length>4096)return null;
  const x=JSON.parse(raw);
  if(!x||(x.version!==draftRulesVersion&&x.version!==4)||!Number.isSafeInteger(x.seed)||x.seed<0||x.seed>4294967295||!validDay(x.day)||!["classic","daily","challenge"].includes(x.mode)||!Array.isArray(x.ids)||x.ids.length>5)return null;
  if(x.rerollRound!==null&&(!Number.isInteger(x.rerollRound)||x.rerollRound<0||x.rerollRound>Math.min(4,x.ids.length)))return null;
  if(x.mode==="daily"&&x.seed!==Number(x.day.replaceAll("-","")))return null;
  const opponent=typeof x.opponent==="string"?decodeChallenge(x.opponent):null;
  if(x.mode==="challenge"?(!opponent||opponent.seed!==x.seed):x.opponent!==null)return null;
  const roster:Player[]=[];
  for(let i=0;i<x.ids.length;i++){const p=offer(x.seed,i,x.rerollRound===i).find(p=>p.id===(x.version===4&&typeof x.ids[i]==="string"?migratePlayerId(x.ids[i]):x.ids[i]));if(!p)return null;roster.push(p)}
  return {seed:x.seed,roster,rerollRound:x.rerollRound,day:x.day,mode:x.mode,opponent};
 }catch{return null}
}
