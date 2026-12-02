import {normalCdf} from "../metrics.ts";
import {probit} from "../blend.ts";

/**
 * Market evaluation helpers (standard betting math; nothing proprietary):
 *  projected margin -> win probability (normal, calibrated sigma) -> fair spread and moneyline;
 *  sportsbook price -> implied probability -> no-vig probability; edge, expected value, CLV.
 */
export const winProbability=(margin:number,sigma:number)=>Math.min(0.995,Math.max(0.005,normalCdf(margin/sigma)));
/** Fair home spread from a projected home margin (home favored by 3 -> -3). */
export const fairSpread=(margin:number)=>Number((-margin).toFixed(1));
/** Margin implied by a win probability (inverse of winProbability). */
export const marginFromProbability=(p:number,sigma:number)=>sigma*probit(p);
/** Fair American odds for a probability (no vig). */
export function fairMoneyline(p:number):number{
 const q=Math.min(0.995,Math.max(0.005,p));
 return q>=0.5?-Math.round(100*q/(1-q)):Math.round(100*(1-q)/q);
}
/** Implied probability of an American price (includes the book's margin). */
export function impliedProbability(american:number):number{
 if(!Number.isFinite(american)||Math.abs(american)<100)throw new Error("Invalid American odds");
 return american<0?-american/(-american+100):100/(american+100);
}
/** Two-way no-vig probabilities by normalising implied probabilities to sum to 1. */
export function noVig(homeAmerican:number,awayAmerican:number):{home:number;away:number;overround:number}{
 const h=impliedProbability(homeAmerican),a=impliedProbability(awayAmerican),s=h+a;
 return {home:h/s,away:a/s,overround:Number((s-1).toFixed(4))};
}
/** Net profit per 1 unit staked at an American price. */
export const payout=(american:number)=>american>0?american/100:100/-american;
/** Expected value per unit staked: p * payout - (1 - p). */
export const expectedValue=(p:number,american:number)=>p*payout(american)-(1-p);
/** Model vs market differential in probability points and in spread points. */
export function modelVsMarket(modelProb:number,marketProb:number,modelMargin:number,marketSpreadHome:number|null){
 return {probability:Number((modelProb-marketProb).toFixed(4)),points:marketSpreadHome===null?null:Number((modelMargin+marketSpreadHome).toFixed(2))};
}
/**
 * Closing line value for a spread bet on `side` taken at `betLine` (home spread), versus the close:
 * positive = the market moved toward the bet (we got a better number than the close).
 */
export function clvPoints(side:"home"|"away",betLine:number,closeLine:number){return side==="home"?betLine-closeLine:closeLine-betLine;}
/** CLV in probability for a moneyline bet: no-vig closing probability minus implied probability at the bet price. */
export function clvProbability(betAmerican:number,closeNoVigProb:number){return Number((closeNoVigProb-impliedProbability(betAmerican)).toFixed(4));}
/** Settle a moneyline bet: profit in units. */
export const settleMoneyline=(american:number,won:boolean)=>won?payout(american):-1;
