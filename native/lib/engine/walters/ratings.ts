import type {CompletedGame} from "../../powerRatings.ts";
import type {EngineSport} from "../models.ts";
import {seasonOf} from "../v3.ts";
import type {WaltersConfig} from "./config.ts";

/**
 * Walters power ratings, as verified against Chapter 22 of "Gambler":
 *
 *   TrueGamePerformance = ActualScoringMargin + OpponentPreviousRating
 *                         + OwnInjuryDeduction - OpponentInjuryDeduction - SignedHomeFieldAdvantage
 *   NewRating = 0.90 x PreviousRating + 0.10 x TrueGamePerformance
 *
 *  - Ratings are points against an average team (0) on a neutral field.
 *  - SignedHomeFieldAdvantage is +HFA for the home team and -HFA for the visitor (0 on a neutral
 *    field): the book subtracts 2.0 from the home Bears and adds 2.0 to the visiting Vikings.
 *  - Injury deductions are positive magnitudes of what each team was missing.
 *  - Both teams are updated from their PRE-game ratings (never the other's freshly updated value).
 * Our additions (documented, configurable): the home advantage is measured from past games rather
 * than fixed at 2.0; between seasons ratings carry over by `seasonCarry` (or the book's off-season
 * adjustments when supplied); an optional margin cap (off for the NFL, as in the book).
 */
export type PairInput={margin:number;homePrev:number;awayPrev:number;homeInjury:number;awayInjury:number;hfa:number;neutral:boolean};
export type PairResult={homeTgp:number;awayTgp:number;homeNew:number;awayNew:number};
export function trueGamePerformance(ownMargin:number,opponentPrev:number,ownInjury:number,opponentInjury:number,signedHfa:number){
 return ownMargin+opponentPrev+ownInjury-opponentInjury-signedHfa;
}
/** Simultaneous update of both teams from their pre-game ratings. */
export function updatePair(p:PairInput,updateWeight=0.10):PairResult{
 const hfa=p.neutral?0:p.hfa;
 const homeTgp=trueGamePerformance(p.margin,p.awayPrev,p.homeInjury,p.awayInjury,hfa);
 const awayTgp=trueGamePerformance(-p.margin,p.homePrev,p.awayInjury,p.homeInjury,-hfa);
 const k=updateWeight;
 return {homeTgp,awayTgp,homeNew:(1-k)*p.homePrev+k*homeTgp,awayNew:(1-k)*p.awayPrev+k*awayTgp};
}

export type InjuryLookup=(team:string,game:CompletedGame)=>number;
export type OffseasonLookup=(team:string,season:number)=>number|null;
export type RatingState={ratings:Map<string,number>;season:number|null};
export type GameStep={game:CompletedGame;home:string;away:string;preHome:number;preAway:number;homeEdge:number;predicted:number;ratings:ReadonlyMap<string,number>};
const clamp=(x:number,c:number|null)=>c===null?x:Math.max(-c,Math.min(c,x));

/** Home edge from non-neutral games before `cutoff`, recency weighted and shrunk to the prior. */
export function homeEdge(games:readonly CompletedGame[],cfg:WaltersConfig,cutoff:number):number{
 if(cfg.fixedHomeEdge!==null)return cfg.fixedHomeEdge;
 let s=0,w=0;
 for(const g of games){const t=Date.parse(g.date);if(g.neutral||t>=cutoff)continue;
  const k=Math.pow(0.5,(cutoff-t)/86400000/cfg.homeEdgeHalfLifeDays);s+=k*clamp(g.homeScore-g.awayScore,cfg.marginCap);w+=k;}
 return (s+cfg.homeEdgePriorGames*cfg.homeEdgePrior)/(w+cfg.homeEdgePriorGames);
}
/**
 * One chronological pass. `onGame` sees each game with the PRE-game ratings (what a forecast at
 * that moment would have used), so errors collected there are genuinely out of sample. Injury
 * lookups must only use information published before the game (see players.ts).
 */
export function runRatings(games:readonly CompletedGame[],sport:EngineSport,cfg:WaltersConfig,alpha:number,hfa:number,
 injury?:InjuryLookup,onGame?:(s:GameStep)=>void,offseason?:OffseasonLookup,canonical:(n:string)=>string=n=>n):RatingState{
 const ratings=new Map<string,number>();let season:number|null=null;
 const sorted=[...games].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 for(const g of sorted){
  const s=seasonOf(Date.parse(g.date),sport);
  if(season!==null&&s!==season)for(const [t,r] of ratings){
   const adj=offseason?.(t,s)??null;
   // Book: last season's rating plus explicit off-season adjustments. Without them, regress.
   ratings.set(t,adj===null?r*cfg.seasonCarry:r+adj);
  }
  season=s;
  const home=canonical(g.home),away=canonical(g.away);
  const rh=ratings.get(home)??0,ra=ratings.get(away)??0,edge=g.neutral?0:hfa;
  onGame?.({game:g,home,away,preHome:rh,preAway:ra,homeEdge:edge,predicted:rh-ra+edge,ratings});
  const u=updatePair({margin:clamp(g.homeScore-g.awayScore,cfg.marginCap),homePrev:rh,awayPrev:ra,
   homeInjury:injury?.(home,g)??0,awayInjury:injury?.(away,g)??0,hfa,neutral:g.neutral},alpha);
  ratings.set(home,u.homeNew);ratings.set(away,u.awayNew);
 }
 return {ratings,season};
}
/**
 * Update weight chosen on training data only (used where the book value does not apply, e.g. the
 * NBA): the grid value with the lowest squared pre-game error over the last `evalSeasons` seasons.
 */
export function calibrateAlpha(games:readonly CompletedGame[],sport:EngineSport,cfg:WaltersConfig,hfa:number,cutoff:number,evalSeasons=2,
 canonical:(n:string)=>string=n=>n):{alpha:number;games:number}{
 if(!cfg.calibrateUpdateWeight)return {alpha:cfg.updateWeight,games:0};
 const lastSeason=seasonOf(cutoff-1,sport),from=lastSeason-evalSeasons+1;
 let best=cfg.updateWeight,bestErr=Infinity,n=0;
 for(const a of cfg.updateWeightGrid){
  let e=0,k=0;
  runRatings(games,sport,cfg,a,hfa,undefined,st=>{const t=Date.parse(st.game.date);if(t>=cutoff||seasonOf(t,sport)<from)return;
   e+=(st.predicted-(st.game.homeScore-st.game.awayScore))**2;k++;},undefined,canonical);
  if(k&&e/k<bestErr-1e-9){bestErr=e/k;best=a;n=k;}
 }
 return {alpha:best,games:n};
}
