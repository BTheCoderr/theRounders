import type {CompletedGame} from "../../powerRatings.ts";
import type {EngineSport} from "../models.ts";
import {seasonOf} from "../v3.ts";
import type {WaltersConfig} from "./config.ts";

/**
 * Walters-inspired power ratings (preliminary, per the user's reading of Chapter 22):
 *   NewRating = 0.90 x PreviousRating + 0.10 x TrueGamePerformance
 *   TrueGamePerformance = ActualScoringMargin + OpponentPowerRating
 *                         + OwnInjuryDeduction - OpponentInjuryDeduction
 * Assumptions (ours, documented, to verify against the book):
 *  - Ratings are points vs an average team on a neutral field; everyone starts at 0.
 *  - The actual margin is neutral-field adjusted: the home team's margin minus the home edge
 *    (the away team's plus it), so home games do not inflate ratings.
 *  - The opponent rating used is its rating BEFORE the game; both teams update simultaneously.
 *  - Injury deductions are positive magnitudes: a team that won while short-handed performed
 *    better than the margin shows, so its own deduction is added and the opponent's subtracted.
 *    No historical injury data is stored, so history uses 0 (see config.injury).
 *  - Margins are capped (config.marginCap) and ratings regress toward 0 between seasons.
 */
export type InjuryLookup=(team:string,game:CompletedGame)=>number;
export type RatingState={ratings:Map<string,number>;season:number|null};
export type GameStep={game:CompletedGame;preHome:number;preAway:number;homeEdge:number;predicted:number};
const clamp=(x:number,c:number)=>Math.max(-c,Math.min(c,x));

/** Home edge from non-neutral games before `cutoff`, recency weighted and shrunk to the prior. */
export function homeEdge(games:readonly CompletedGame[],cfg:WaltersConfig,cutoff:number):number{
 let s=0,w=0;
 for(const g of games){const t=Date.parse(g.date);if(g.neutral||t>=cutoff)continue;
  const k=Math.pow(0.5,(cutoff-t)/86400000/cfg.homeEdgeHalfLifeDays);s+=k*clamp(g.homeScore-g.awayScore,cfg.marginCap);w+=k;}
 return (s+cfg.homeEdgePriorGames*cfg.homeEdgePrior)/(w+cfg.homeEdgePriorGames);
}
/**
 * One chronological pass. `onGame` sees each game with the PRE-game ratings (what a forecast at
 * that moment would have used), so errors collected there are genuinely out of sample.
 */
export function runRatings(games:readonly CompletedGame[],sport:EngineSport,cfg:WaltersConfig,alpha:number,hfa:number,
 injury?:InjuryLookup,onGame?:(s:GameStep)=>void):RatingState{
 const ratings=new Map<string,number>();let season:number|null=null;
 const sorted=[...games].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 for(const g of sorted){
  const s=seasonOf(Date.parse(g.date),sport);
  if(season!==null&&s!==season)for(const [t,r] of ratings)ratings.set(t,r*cfg.seasonCarry);
  season=s;
  const rh=ratings.get(g.home)??0,ra=ratings.get(g.away)??0,edge=g.neutral?0:hfa;
  onGame?.({game:g,preHome:rh,preAway:ra,homeEdge:edge,predicted:rh-ra+edge});
  const margin=clamp(g.homeScore-g.awayScore,cfg.marginCap)-edge;      // neutral-field margin, home view
  const injH=injury?.(g.home,g)??0,injA=injury?.(g.away,g)??0;
  const tgpHome=margin+ra+injH-injA,tgpAway=-margin+rh+injA-injH;
  ratings.set(g.home,(1-alpha)*rh+alpha*tgpHome);
  ratings.set(g.away,(1-alpha)*ra+alpha*tgpAway);
 }
 return {ratings,season};
}
/**
 * Update weight for a sport chosen on training data only: the grid value with the lowest
 * squared pre-game error over the most recent `evalSeasons` seasons of the training games.
 */
export function calibrateAlpha(games:readonly CompletedGame[],sport:EngineSport,cfg:WaltersConfig,hfa:number,cutoff:number,evalSeasons=2):{alpha:number;games:number}{
 if(!cfg.calibrateUpdateWeight)return {alpha:cfg.updateWeight,games:0};
 const lastSeason=seasonOf(cutoff-1,sport),from=lastSeason-evalSeasons+1;
 let best=cfg.updateWeight,bestErr=Infinity,n=0;
 for(const a of cfg.updateWeightGrid){
  let e=0,k=0;
  runRatings(games,sport,cfg,a,hfa,undefined,st=>{const t=Date.parse(st.game.date);if(t>=cutoff||seasonOf(t,sport)<from)return;
   e+=(st.predicted-(st.game.homeScore-st.game.awayScore))**2;k++;});
  if(k&&e/k<bestErr-1e-9){bestErr=e/k;best=a;n=k;}
 }
 return {alpha:best,games:n};
}
