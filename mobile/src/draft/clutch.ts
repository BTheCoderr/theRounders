import {rng,type simulate} from "./engine.ts";
type Ratings=Pick<ReturnType<typeof simulate>,"offense"|"defense"|"spacing"|"creation"|"chemistry">;
export const calls=["paint","perimeter","pickRoll"] as const;
export type Call=typeof calls[number];
export const callInfo={
 paint:{title:"Attack the paint",description:"Two-point attack · scoring rating"},
 perimeter:{title:"Find the shooter",description:"Three-point attempt · spacing rating"},
 pickRoll:{title:"Run pick-and-roll",description:"Two-point attack · playmaking rating"}
} as const;
const coverages=["protectPaint","closeOut","switch"] as const;
type Coverage=typeof coverages[number];
export const coverageInfo={protectPaint:"Protecting the paint",closeOut:"Closing out shooters",switch:"Switching screens"} as const;
export type Possession={call:Call;coverage:Coverage;points:number;opponentPoints:number;chance:number};
export type Clutch={seed:number;score:number;opponentScore:number;history:Possession[]};
export function createClutch(seed:number):Clutch{return {seed:seed>>>0,score:94,opponentScore:96,history:[]}}
export function coverageFor(seed:number,turn:number):Coverage{return coverages[Math.floor(rng((seed^0xC107C4^Math.imul(turn+1,0x9E3779B1))>>>0)()*coverages.length)]}
export function shotChance(r:Ratings,call:Call,coverage:Coverage){
 const rating=call==="paint"?r.offense:call==="perimeter"?r.spacing:r.creation;
 const matchup=call==="paint"?(coverage==="protectPaint"?-.17:coverage==="closeOut"?.11:0):call==="perimeter"?(coverage==="closeOut"?-.17:coverage==="protectPaint"?.10:0):(coverage==="switch"?-.15:coverage==="closeOut"?.07:.05);
 return Math.max(.12,Math.min(.88,(call==="perimeter"?.37:.56)+(rating-80)*.007+(r.chemistry-80)*.002+matchup));
}
export function playPossession(g:Clutch,r:Ratings,call:Call):Clutch{
 if(g.history.length>=3||!calls.includes(call))return g;
 const turn=g.history.length,coverage=coverageFor(g.seed,turn),chance=shotChance(r,call,coverage);
 const random=rng((g.seed^0xC107C5^Math.imul(turn+1,0x85EBCA6B))>>>0);
 const points=random()<chance?(call==="perimeter"?3:2):0;
 const opponentChance=Math.max(.24,Math.min(.75,.54-(r.defense-80)*.007));
 const opponentPoints=random()<opponentChance?2:0;
 return {...g,score:g.score+points,opponentScore:g.opponentScore+opponentPoints,history:[...g.history,{call,coverage,points,opponentPoints,chance}]};
}
export function clutchOutcome(g:Clutch){return g.history.length<3?"live":g.score>g.opponentScore?"win":g.score<g.opponentScore?"loss":"tie"}
