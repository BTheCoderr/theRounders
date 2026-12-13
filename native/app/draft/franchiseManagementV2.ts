import {costs,upgradeCost,startingCoins,rewards,dailyLimits,type Levels,type Upgrade} from "./franchiseProgressionV2.ts";
import {appendEntry,projectWallet,type Entry,type EconomyMode} from "./economy.ts";
import type {TeamSkills} from "./possessionsV16.ts";
export type FranchiseState={ledger:readonly Entry[];levels:Levels};
export function newFranchise():FranchiseState{return {ledger:[{id:"starter",eventId:"starter",currency:"coins",amount:startingCoins,reason:"starter"}],levels:{training:0,recovery:0,scouting:0,chemistry:0,coaching:0,facility:0}}}
export function buyUpgrade(state:FranchiseState,kind:Upgrade,requestId:string):FranchiseState{
 if(!requestId||!Object.hasOwn(costs,kind))throw Error("Invalid purchase");
 const id="upgrade:"+requestId;
 const existing=state.ledger.find(e=>e.eventId===id);
 if(existing){if(existing.reason!==kind)throw Error("Conflicting purchase");return state}
 const level=state.levels[kind],amount=-upgradeCost(kind,level);
 const ledger=appendEntry(state.ledger,{id,eventId:id,currency:"coins",amount,reason:kind});
 return {ledger,levels:{...state.levels,[kind]:level+1}};
}
export type RewardKind=keyof typeof rewards;
// Only trusted, verified events and server UTC dates may be passed for online play.
export function creditReward(state:FranchiseState,kind:RewardKind,eventId:string,day:string):FranchiseState{
 if(!Object.hasOwn(rewards,kind)||!eventId||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)throw Error("Invalid reward");
 const id="earned:"+kind+":"+eventId;
 if(state.ledger.some(e=>e.eventId===id))return state;
 const reason=kind+":"+day;
 const limit=Object.hasOwn(dailyLimits,kind)?dailyLimits[kind as keyof typeof dailyLimits]:Infinity;
 if(state.ledger.filter(e=>e.currency==="coins"&&e.amount>0&&e.reason===reason).length>=limit)return state;
 return {...state,ledger:appendEntry(state.ledger,{id,eventId:id,currency:"coins",amount:rewards[kind],reason})};
}
export function franchiseGameSkills(base:TeamSkills,levels:Levels,mode:EconomyMode,fatigue:number):TeamSkills{
 for(const k of Object.keys(costs) as Upgrade[])if(!Number.isInteger(levels[k])||levels[k]<0||levels[k]>5)throw Error("Invalid facility level");
 if(!Number.isFinite(fatigue)||fatigue<0||fatigue>1)throw Error("Invalid fatigue");
 if(mode==="ranked"||mode==="private-normalized")return {...base};
 if(!["solo","open","private-open"].includes(mode))throw Error("Invalid economy mode");
 const rest=Math.max(0,fatigue*(1-.08*levels.recovery-.04*levels.facility));
 const conditioning=levels.training*.35;
 const cohesion=levels.chemistry*.3;
 const coach=levels.coaching*.25;
 const skill=(v:number,delta:number)=>Math.max(0,Math.min(100,v+Math.max(-6,Math.min(3,delta))));
 return {...base,finishing:skill(base.finishing,conditioning-4*rest),scoring:skill(base.scoring,conditioning-3*rest),spacing:skill(base.spacing,-3*rest),creation:skill(base.creation,cohesion+coach-4*rest),perimeterDefense:skill(base.perimeterDefense,coach-4*rest),interiorDefense:skill(base.interiorDefense,coach-4*rest),rebounding:skill(base.rebounding,conditioning-4*rest)};
}
export {projectWallet};
