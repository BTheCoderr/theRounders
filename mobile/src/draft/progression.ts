import {parseRivalries,type RivalryMatch} from "./rivalries.ts";
import {creditRings} from "./museumRecords.ts";
import {parseFranchise,type FranchiseIdentity} from "./franchiseIdentity.ts";
import {creditDraftFinishes,equippedFinish,type FinishId} from "./cosmetics.ts";
import {validDay} from "./clock.ts";
import {weeklyStatus,weeklyRewards} from "./weekly.ts";
import type {Dynasty} from "./dynasty.ts";
import type {DraftRecord} from "./records.ts";
export const progressionKey="rounders.draft.progression.v1";
export const boosterCost=100;
const maxEvents=20000;
export type Progress={rp:number;xp:number;coins:number;boost:boolean;events:string[];finish?:FinishId;franchise?:FranchiseIdentity;rivalries?:RivalryMatch[]};
export function freshProgress():Progress{return {rp:0,xp:0,coins:0,boost:false,events:[]}}
const int=(x:unknown,max=100000000)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0&&x<=max;
export function parseProgress(raw:string|null):Progress{
 try{
  const p=JSON.parse(raw??"null");
  if(!p||!int(p.xp)||!int(p.coins)||typeof p.boost!=="boolean"||!Array.isArray(p.events)||p.events.length>maxEvents||!p.events.every((e:unknown)=>typeof e==="string"&&e.length<=512))return freshProgress();
  const next:Progress={rp:int(p.rp)?p.rp:0,xp:p.xp,coins:p.coins,boost:p.boost,events:[...new Set<string>(p.events)]};
  const finish=equippedFinish({...next,finish:p.finish});if(finish.id!=="original")next.finish=finish.id;const franchise=parseFranchise(p.franchise);if(franchise)next.franchise=franchise;const rivalries=parseRivalries(p.rivalries);if(rivalries.length)next.rivalries=rivalries;return next;
 }catch{return freshProgress()}
}
function award(p:Progress,id:string,xp:number,coins:number,rp=0):Progress{
 if(p.events.includes(id)||p.events.length>=maxEvents)return p;
 return {...p,rp:Math.min(100000000,(p.rp??0)+rp),xp:Math.min(100000000,p.xp+xp),coins:Math.min(100000000,p.coins+coins),events:[...p.events,id]};
}
export const rpRanks=[{name:"Rookie",min:0},{name:"Starter",min:5000},{name:"All-Star",min:20000},{name:"Superstar",min:60000},{name:"MVP",min:150000},{name:"Hall of Famer",min:350000},{name:"GOAT",min:750000}] as const;
export function rankInfo(rp:number){
 const index=rpRanks.reduce((i,r,j)=>rp>=r.min?j:i,0),rank=rpRanks[index],next=rpRanks[index+1];
 return {rank:rank.name,next:next?.name??null,remaining:next?Math.max(0,next.min-rp):0,percent:next?Math.min(100,Math.max(0,(rp-rank.min)/(next.min-rank.min)*100)):100};
}
export type PointRun={wins:number;champion:boolean;qualified?:boolean;playoffRounds?:number;mode?:string};
export function pointBreakdown(r:PointRun,dailyBonus=false){
 const wins=Math.max(0,Math.min(82,Math.floor(r.wins)));
 const qualified=r.qualified??(wins>=42||r.champion);
 const rounds=r.champion?4:qualified?Math.max(0,Math.min(3,Math.floor(r.playoffRounds??0))):0;
 const items=[{label:"Run completed",points:100},{label:"Regular-season wins",points:wins*10},{label:"Playoff qualification",points:qualified?100:0},{label:"Playoff series won",points:rounds*150},{label:"Championship",points:r.champion?500:0},{label:"Perfect season",points:wins===82?2000:0},{label:"Daily challenge",points:dailyBonus?200:0}].filter(x=>x.points>0);
 if(r.mode==="oldschool")items.push({label:"Old School difficulty bonus",points:Math.floor(items.reduce((s,x)=>s+x.points,0)*.25)});
 return {items,total:items.reduce((s,x)=>s+x.points,0)};
}
export function levelInfo(xp:number){
 const level=1+Math.floor(xp/250);
 const ranks=["Rookie","Rotation","Starter","All-Star","MVP","Hall of Famer"];
 return {level,rank:ranks[Math.min(5,Math.floor((level-1)/5))],into:xp%250,next:250};
}
export function missions(day:string){
 const target=45+(Number(day.replaceAll("-",""))%3||0)*5;
 return [{id:"daily",title:"Daily tip-off",description:"Complete today's daily draft",xp:60,coins:30},{id:"wins",title:"Win column",description:"Win "+target+" games in a classic draft",xp:80,coins:40},{id:"quiz",title:"Hoop scholar",description:"Get at least 6 of 8 in Hoop IQ",xp:60,coins:30}];
}
function mission(p:Progress,day:string,id:string){
 const m=missions(day).find(m=>m.id===id);
 return m?award(p,"mission:"+day+":"+id,m.xp,m.coins):p;
}
// A daily seed is a competitive opportunity once per UTC date. Replays remain available for practice.
export function dailyRankEligible(p:Progress,day:string,recordId:string){
 const missionIndex=p.events.indexOf("mission:"+day+":daily");
 const recordIndex=p.events.indexOf("draft:"+recordId);
 return missionIndex<0||(recordIndex>=0&&recordIndex<missionIndex);
}
export function draftReward(p:Progress,r:DraftRecord){
 const weekly=r.mode==="weekly"?weeklyStatus(r.day,p.events,r):null;
 if(r.mode==="weekly"&&(!weekly||r.id.split(":")[2]!==String(weekly.challenge.seed)||r.pool!=="classic"))return p;
 p=creditRings(creditDraftFinishes(p,[r]),[r]);
 const id="draft:"+r.id;
 if(p.events.includes(id)||p.events.length>=maxEvents)return p;
 if(r.mode==="weekly"){
  const status=weeklyStatus(r.day,p.events,r);
  if(!status||status.credited||!status.qualified||p.events.length>maxEvents-3)return p;
  if(r.id.split(":")[2]!==String(status.challenge.seed)||r.pool!=="classic")return p;
  const next=award(p,status.rewardKey,weeklyRewards.xp,weeklyRewards.coins,weeklyRewards.rp);
  return {...next,events:[...next.events,status.rewardKey+":"+r.id,id]};
 }
 const boosted=p.boost&&r.mode==="classic";
 const xp=(50+r.wins+(r.champion?100:0))*(boosted?2:1);
 const dailyBonus=r.mode==="daily"&&!p.events.includes("mission:"+r.day+":daily");
 let next=award(p,id,xp,20+Math.floor(r.wins/5)+(r.champion?50:0),r.mode==="daily"&&!dailyBonus?0:pointBreakdown(r,dailyBonus).total);
 if(boosted)next={...next,boost:false};
 if(r.mode==="daily")next=mission(next,r.day,"daily");
 const target=45+(Number(r.day.replaceAll("-",""))%3||0)*5;
 if(r.mode==="classic"&&r.wins>=target)next=mission(next,r.day,"wins");
 return next;
}
export function quizReward(p:Progress,day:string,difficulty:string,correct:number,units:number){
 if(!["rookie","pro","legend"].includes(difficulty)||!int(correct,8)||!int(units,12)||units<correct+Math.max(0,correct-4)||units>correct+Math.min(correct,4)||!validDay(day))return p;
 const id="quiz:"+day+":"+difficulty;
 if(p.events.includes(id))return p;
 const multiplier=difficulty==="legend"?3:difficulty==="pro"?2:1;
 let next=award(p,id,units*5*multiplier,Math.floor(units*5/3)*multiplier);
 if(correct>=6)next=mission(next,day,"quiz");
 return next;
}
export function buyBooster(p:Progress):Progress{
 if(p.boost||p.coins<boosterCost||p.events.length>=maxEvents)return p;
 return {...p,coins:p.coins-boosterCost,boost:true};
}

export function dynastySeasonReward(wins:number,champion:boolean){return {xp:35+Math.floor(wins/2)+(champion?65:0),coins:10+Math.floor(wins/10)+(champion?25:0)}}
export function dynastyRewards(p:Progress,d:Dynasty):Progress{
 let next=p;
 const prefix="dynasty:"+d.seed+":";
 for(const y of d.history){
  const value=dynastySeasonReward(y.wins,y.champion);
  next=award(next,prefix+"season:"+y.year,value.xp,value.coins,pointBreakdown(y).total);
  if(y.champion)next=award(next,prefix+"title:"+y.year,0,0);
 }
 if(d.history.length===10)next=award(next,prefix+"complete",150,75,500);
 return next;
}
export function dynastyAchievements(p:Progress){
 const seasons=p.events.filter(e=>/^dynasty:\d+:season:\d+$/.test(e)).length;
 const titles=p.events.filter(e=>/^dynasty:\d+:title:\d+$/.test(e)).length;
 const careers=p.events.filter(e=>/^dynasty:\d+:complete$/.test(e)).length;
 return [
  {id:"franchise-first",title:"Front office",description:"Complete one Dynasty season",earned:seasons>=1},
  {id:"franchise-title",title:"Banner year",description:"Win a Dynasty championship",earned:titles>=1},
  {id:"franchise-decade",title:"The long game",description:"Complete a ten-season Dynasty",earned:careers>=1}
 ];
}
