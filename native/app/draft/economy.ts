// Shared economy rules. Pure ledger projection, NOT a trusted multiplayer wallet.
export type Currency="coins"|"credits";
export const rewardRules={dailyGame:150,hoopIQ:75,playoffRound:250,championship:1000} as const;
export const shop={scouting:250,training:400,recovery:300,chemistry:600,facility:1000} as const;
export type Reward=keyof typeof rewardRules;
export type Upgrade=keyof typeof shop;
export type Entry={id:string;eventId:string;currency:Currency;amount:number;reason:string};
export type Wallet={coins:number;credits:number};
export function projectWallet(entries:readonly Entry[]):Wallet{
 const balance={coins:0,credits:0}, ids=new Set<string>(),events=new Set<string>();
 for(const e of entries){
  if(!e.id||!e.eventId||ids.has(e.id)||events.has(e.eventId))throw Error("Duplicate or missing ledger identity");
  if(e.currency!=="coins"&&e.currency!=="credits")throw Error("Invalid currency");
  if(!Number.isSafeInteger(e.amount)||e.amount===0)throw Error("Invalid ledger amount");
  ids.add(e.id);events.add(e.eventId);
  balance[e.currency]+=e.amount;
  if(!Number.isSafeInteger(balance[e.currency])||balance[e.currency]<0)throw Error("Invalid wallet balance");
 }
 return balance;
}
// Caller MUST verify the underlying game event on the server for online rewards.
export function rewardEntry(eventId:string,reward:Reward):Entry{
 if(!Object.hasOwn(rewardRules,reward))throw Error("Unknown reward");
 return {id:"reward:"+eventId,eventId:"reward:"+eventId,currency:"coins",amount:rewardRules[reward],reason:reward};
}
export function purchaseEntry(eventId:string,upgrade:Upgrade):Entry{
 if(!Object.hasOwn(shop,upgrade))throw Error("Unknown upgrade");
 return {id:"purchase:"+eventId,eventId:"purchase:"+eventId,currency:"coins",amount:-shop[upgrade],reason:upgrade};
}
export function appendEntry(entries:readonly Entry[],entry:Entry):readonly Entry[]{
 const prior=entries.find(e=>e.eventId===entry.eventId);
 if(prior){
  if(prior.id!==entry.id||prior.amount!==entry.amount||prior.currency!==entry.currency||prior.reason!==entry.reason)throw Error("Conflicting transaction");
  return entries;
 }
 const next=[...entries,{...entry}];projectWallet(next);return next;
}
export type EconomyMode="solo"|"open"|"ranked"|"private-normalized"|"private-open";
export type Development={conditioning:number;chemistry:number;recovery:number;facilities:number};
export function effectiveDevelopment(d:Development,mode:EconomyMode):Development{
 if(mode==="ranked"||mode==="private-normalized")return {conditioning:0,chemistry:0,recovery:0,facilities:0};
 const bounded=(n:number)=>{if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid development");return Math.min(n,5)};
 return {conditioning:bounded(d.conditioning),chemistry:bounded(d.chemistry),recovery:bounded(d.recovery),facilities:bounded(d.facilities)};
}
