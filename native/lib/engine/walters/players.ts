import type {CompletedGame} from "../../powerRatings.ts";
import {BOOK_PLAYER_VALUES} from "./coefficients/nflBook2022.ts";
import type {InjuryLookup} from "./ratings.ts";

/**
 * Player impact engine (Chapter 22): every key player has a value in points; an injured player's
 * value is removed and his replacement's value added back; quarterbacks are rated separately
 * (Walters: 67 ranked QBs worth 6.0-9.5, average 7.74); cluster injuries at one position group cost
 * more than the sum. The team's injury deduction (a positive magnitude) feeds the rating formula.
 *
 * Point-in-time: a value or an injury report is used only if it was published before the game
 * (reports also need `leadMinutes` before kickoff), so a later report can never leak into a past
 * prediction. We hold no historical player values or injury reports, so backtests run with none.
 */
export type PlayerValue={playerId:string;name:string;team:string;position:string;value:number;replacementValue:number;
 isQB:boolean;validFrom:string;validTo?:string;source:string;verification:"rounders-assumption"|"rounders-fitted"|"external"};
export type InjuryStatus="out"|"doubtful"|"questionable"|"probable"|"active";
export type InjuryReport={playerId:string;team:string;status:InjuryStatus;reportedAt:string;source:string};
export type PlayerConfig={
 /** Probability the player does NOT play, by status. Out = 1 and questionable = 0.5 are from the book;
  * doubtful ("significantly less than 50 percent" to play) = 0.75 is our assumption. */
 missProbability:Record<InjuryStatus,number>;
 /** Cluster ("stack") injuries: multiplier on a group's total when 2+ players are likely out. */
 clusterMultiplier:Record<string,number>;
 positionGroup:Record<string,string>;
 leadMinutes:number;
};
export const PLAYER_CONFIG:PlayerConfig={
 missProbability:{out:1,doubtful:0.75,questionable:1-BOOK_PLAYER_VALUES.statusPlayProbability.questionable,probable:0.1,active:0},
 // Book examples: two receivers "may be worth 50 percent more"; a defensive lineman "might only add 40 percent".
 // Other stack positions are named in the book without a number: 1.0 (no uplift) until we have evidence.
 clusterMultiplier:{receivers:BOOK_PLAYER_VALUES.clusterExamples.receivers,dline:BOOK_PLAYER_VALUES.clusterExamples.defensiveLine,oline:1,secondary:1,linebackers:1,backs:1},
 positionGroup:{WR:"receivers",TE:"receivers",DE:"dline",DT:"dline",NT:"dline",DL:"dline",OT:"oline",OG:"oline",C:"oline",G:"oline",T:"oline",OL:"oline",
  CB:"secondary",S:"secondary",FS:"secondary",SS:"secondary",DB:"secondary",LB:"linebackers",ILB:"linebackers",OLB:"linebackers",MLB:"linebackers",RB:"backs",FB:"backs"},
 leadMinutes:0
};
/** Sanity checks against the ranges the book reports for Walters' own database. */
export function validatePlayerValue(p:PlayerValue):string|null{
 if(!Number.isFinite(p.value)||p.value<0)return "value must be a non-negative number";
 if(p.replacementValue<0||p.replacementValue>p.value)return "replacement must be between 0 and the starter's value";
 if(p.isQB&&p.value>BOOK_PLAYER_VALUES.qbMax+1)return `QB value above the book's maximum (${BOOK_PLAYER_VALUES.qbMax})`;
 if(!p.isQB&&p.value>BOOK_PLAYER_VALUES.bestNonQbRange[1]+3)return "non-QB value far above the book's best non-QBs (2.5-3)";
 if(!Number.isFinite(Date.parse(p.validFrom)))return "validFrom must be a date";
 return null;
}
const asOfValue=(values:readonly PlayerValue[],playerId:string,t:number)=>{
 let best:PlayerValue|null=null;
 for(const v of values){if(v.playerId!==playerId)continue;const a=Date.parse(v.validFrom),b=v.validTo?Date.parse(v.validTo):Infinity;
  if(a<=t&&t<b&&(!best||a>Date.parse(best.validFrom)))best=v;}
 return best;
};
export type TeamDeduction={points:number;players:Array<{playerId:string;name:string;status:InjuryStatus;missProbability:number;netValue:number;expected:number;group:string}>};
/** Expected points a team is missing at kickoff, from reports published before it. */
export function teamInjuryDeduction(team:string,kickoff:string|number,values:readonly PlayerValue[],reports:readonly InjuryReport[],cfg:PlayerConfig=PLAYER_CONFIG):TeamDeduction{
 const t=typeof kickoff==="number"?kickoff:Date.parse(kickoff),cutoff=t-cfg.leadMinutes*60000;
 const latest=new Map<string,InjuryReport>();
 for(const r of reports){if(r.team!==team)continue;const at=Date.parse(r.reportedAt);if(!(at<cutoff))continue;
  const cur=latest.get(r.playerId);if(!cur||Date.parse(cur.reportedAt)<at)latest.set(r.playerId,r);}
 const rows:TeamDeduction["players"]=[];
 for(const r of latest.values()){
  const v=asOfValue(values,r.playerId,t);if(!v)continue;
  const p=cfg.missProbability[r.status]??0;if(p<=0)continue;
  const group=v.isQB?"qb":cfg.positionGroup[v.position.toUpperCase()]??"other";
  const net=v.value-v.replacementValue;
  rows.push({playerId:v.playerId,name:v.name,status:r.status,missProbability:p,netValue:net,expected:p*net,group});
 }
 const byGroup=new Map<string,typeof rows>();for(const r of rows){const l=byGroup.get(r.group)||[];l.push(r);byGroup.set(r.group,l);}
 let points=0;
 for(const [g,l] of byGroup){
  const sum=l.reduce((a,r)=>a+r.expected,0),likelyOut=l.filter(r=>r.missProbability>=0.5).length;
  points+=likelyOut>=2?sum*(cfg.clusterMultiplier[g]??1):sum;
 }
 return {points:Number(points.toFixed(3)),players:rows};
}
/** InjuryLookup for the rating update: each game uses only what was known before its kickoff. */
export function injuryLookup(values:readonly PlayerValue[],reports:readonly InjuryReport[],cfg:PlayerConfig=PLAYER_CONFIG):InjuryLookup{
 return (team:string,game:CompletedGame)=>teamInjuryDeduction(team,game.date,values,reports,cfg).points;
}
