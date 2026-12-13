import {validDay} from "./clock.ts";
import type {DraftRecord} from "./records.ts";
export type RivalryScore={wins:number;overall:number;champion:boolean};
export type RivalryMatch={runId:string;opponentCode:string;label:string;day:string;you:RivalryScore;them:RivalryScore};
export const rivalryLimit=200;
export function rivalLabel(value:unknown){return typeof value==="string"?value.normalize("NFKC").trim().replace(/\s+/g," ").slice(0,32).replace(/[\u0000-\u001f\u007f]/g,""):""}
function isScore(value:unknown):value is RivalryScore{if(!value||typeof value!=="object")return false;const s=value as RivalryScore;return Number.isInteger(s.wins)&&s.wins>=0&&s.wins<=82&&Number.isInteger(s.overall)&&s.overall>=0&&s.overall<=100&&typeof s.champion==="boolean"}
const same=(a:RivalryMatch,b:RivalryMatch)=>a.runId===b.runId&&a.opponentCode===b.opponentCode;
export function parseRivalries(value:unknown):RivalryMatch[]{
 if(!Array.isArray(value))return [];
 const out:RivalryMatch[]=[];
 for(const r of value.slice(0,rivalryLimit)){if(!r||typeof r.runId!=="string"||!r.runId||r.runId.length>500||typeof r.opponentCode!=="string"||!r.opponentCode||r.opponentCode.length>512||!validDay(r.day)||!isScore(r.you)||!isScore(r.them))continue;const m={runId:r.runId,opponentCode:r.opponentCode,label:rivalLabel(r.label),day:r.day,you:{wins:r.you.wins,overall:r.you.overall,champion:r.you.champion},them:{wins:r.them.wins,overall:r.them.overall,champion:r.them.champion}};if(!out.some(a=>same(a,m)))out.push(m)}
 return out;
}
export function rivalryOutcome(m:RivalryMatch){const n=Number(m.you.champion)-Number(m.them.champion)||m.you.wins-m.them.wins||m.you.overall-m.them.overall;return n>0?"win":n<0?"loss":"tie"}
export function creditRivalry<T extends {rivalries?:RivalryMatch[]}>(p:T,record:DraftRecord,opponentCode:string,label:string,them:RivalryScore):T{
 if(record.mode!=="challenge")return p;
 const m={runId:record.id,opponentCode,label:rivalLabel(label),day:record.day,you:{wins:record.wins,overall:record.overall,champion:record.champion},them};
 const valid=parseRivalries([m])[0];if(!valid||(p.rivalries??[]).some(r=>same(r,valid)))return p;
 return {...p,rivalries:[valid,...(p.rivalries??[])].slice(0,rivalryLimit)};
}
export function rivalryGroups(matches:readonly RivalryMatch[]){
 const groups=new Map<string,{key:string;label:string;matches:RivalryMatch[];wins:number;losses:number;ties:number}>();
 for(const m of matches){const key=m.label?"name:"+m.label.toLowerCase():"lineup:"+m.opponentCode;let g=groups.get(key);if(!g){g={key,label:m.label||"Unnamed rival",matches:[],wins:0,losses:0,ties:0};groups.set(key,g)}g.matches.push(m);const o=rivalryOutcome(m);if(o==="win")g.wins++;else if(o==="loss")g.losses++;else g.ties++}
 return [...groups.values()];
}
// Raw code, challenge link, or text shared by the game.
export function challengeCodeFromText(value:string){
 const text=value.trim();const link=text.match(/https?:\/\/[^\s]+/g)?.find(u=>u.includes("challenge="));
 if(link){try{return new URL(link).searchParams.get("challenge")??""}catch{return ""}}
 return text.match(/(?:^|\n)Challenge code:\s*([^\s]+)/i)?.[1]??text;
}
