import type {DraftRecord} from "./records.ts";
export const progressionKey="rounders.draft.progression.v1";
export const boosterCost=100;
const maxEvents=20000;
export type Progress={xp:number;coins:number;boost:boolean;events:string[]};
export function freshProgress():Progress{return {xp:0,coins:0,boost:false,events:[]}}
const int=(x:unknown,max=100000000)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0&&x<=max;
export function parseProgress(raw:string|null):Progress{
 try{
  const p=JSON.parse(raw??"null");
  if(!p||!int(p.xp)||!int(p.coins)||typeof p.boost!=="boolean"||!Array.isArray(p.events)||p.events.length>maxEvents||!p.events.every((e:unknown)=>typeof e==="string"&&e.length<=512))return freshProgress();
  return {xp:p.xp,coins:p.coins,boost:p.boost,events:[...new Set<string>(p.events)]};
 }catch{return freshProgress()}
}
function award(p:Progress,id:string,xp:number,coins:number):Progress{
 if(p.events.includes(id)||p.events.length>=maxEvents)return p;
 return {...p,xp:Math.min(100000000,p.xp+xp),coins:Math.min(100000000,p.coins+coins),events:[...p.events,id]};
}
export function levelInfo(xp:number){
 const level=1+Math.floor(xp/250);
 const ranks=["Rookie","Rotation","Starter","All-Star","MVP","Hall of Famer"];
 return {level,rank:ranks[Math.min(5,Math.floor((level-1)/5))],into:xp%250,next:250};
}
export function missions(day:string){
 const target=45+(Number(day.replaceAll("-",""))%3||0)*5;
 return [{id:"daily",title:"Daily tip-off",description:"Complete today's daily draft",xp:60,coins:30},{id:"wins",title:"Win column",description:"Win "+target+" games in a classic draft",xp:80,coins:40},{id:"quiz",title:"Hoop scholar",description:"Get at least 3 of 4 in Hoop IQ",xp:60,coins:30}];
}
function mission(p:Progress,day:string,id:string){
 const m=missions(day).find(m=>m.id===id);
 return m?award(p,"mission:"+day+":"+id,m.xp,m.coins):p;
}
export function draftReward(p:Progress,r:DraftRecord){
 const id="draft:"+r.id;
 if(p.events.includes(id)||p.events.length>=maxEvents)return p;
 const boosted=p.boost&&r.mode==="classic";
 const xp=(50+r.wins+(r.champion?100:0))*(boosted?2:1);
 let next=award(p,id,xp,20+Math.floor(r.wins/5)+(r.champion?50:0));
 if(boosted)next={...next,boost:false};
 if(r.mode==="daily")next=mission(next,r.day,"daily");
 const target=45+(Number(r.day.replaceAll("-",""))%3||0)*5;
 if(r.mode==="classic"&&r.wins>=target)next=mission(next,r.day,"wins");
 return next;
}
export function quizReward(p:Progress,day:string,difficulty:string,correct:number){
 if(!["rookie","pro","legend"].includes(difficulty)||!int(correct,4)||!/^\d{4}-\d{2}-\d{2}$/.test(day))return p;
 const id="quiz:"+day+":"+difficulty;
 if(p.events.includes(id))return p;
 const multiplier=difficulty==="legend"?3:difficulty==="pro"?2:1;
 let next=award(p,id,correct*15*multiplier,correct*5*multiplier);
 if(correct>=3)next=mission(next,day,"quiz");
 return next;
}
export function buyBooster(p:Progress):Progress{
 if(p.boost||p.coins<boosterCost||p.events.length>=maxEvents)return p;
 return {...p,coins:p.coins-boosterCost,boost:true};
}
