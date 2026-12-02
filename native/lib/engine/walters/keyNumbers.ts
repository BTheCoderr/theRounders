import type {CompletedGame} from "../../powerRatings.ts";
import {BOOK_IMPLIED_SPREAD,BOOK_KEY_NUMBER_PERCENT,BOOK_MONEYLINE_EQUIVALENT,BOOK_STARS} from "./coefficients/nflBook2022.ts";
import {nflSeason} from "./factors/context.ts";

/**
 * NFL scoring-margin distribution and the Chapter 22 point-value / star system.
 *
 * The book's "chance of hitting point spread" is the share of games the FAVORITE wins by exactly
 * that number (3 = 8%, 7 = 6%, ...), from Walters' data since 1974. We have no historical NFL
 * point spreads, so the favorite is identified either by a pre-game model projection supplied by
 * the caller (walk-forward, no hindsight) or, for the unconditional view, not at all (either team).
 * Rule changes split the eras: 2015 moved the extra point back to the 15-yard line; 2024 introduced
 * the dynamic kickoff. Archive rows of 0-0 before 2003 are placeholders and are excluded.
 */
export const NFL_ERAS=[{label:"2003-2014",from:2003,to:2014},{label:"2015-2023 (extra point moved back)",from:2015,to:2023},{label:"2024+ (dynamic kickoff)",from:2024,to:9999}] as const;
export type MarginDistribution={era:string;games:number;ties:number;either:Record<number,number>;favorite:Record<number,number>|null;favoriteGames:number};
const pct=(n:number,d:number)=>d?Number((100*n/d).toFixed(2)):0;

/**
 * Distribution of margins in each era. `favoriteOf` returns +1 if the home team was the pre-game
 * favorite, -1 if the visitor was, 0/null if unknown or a pick'em.
 */
export function marginDistribution(games:readonly CompletedGame[],favoriteOf?:(g:CompletedGame)=>number|null,maxMargin=24):MarginDistribution[]{
 return NFL_ERAS.map(e=>{
  const rows=games.filter(g=>{const s=nflSeason(Date.parse(g.date));return s>=e.from&&s<=e.to&&!(g.homeScore===0&&g.awayScore===0);});
  const either:Record<number,number>={},fav:Record<number,number>={};let ties=0,fn=0;
  for(const g of rows){
   const m=g.homeScore-g.awayScore;if(m===0)ties++;
   const a=Math.abs(m);if(a>=1&&a<=maxMargin)either[a]=(either[a]??0)+1;
   const f=favoriteOf?.(g);
   if(f){fn++;const fm=f>0?m:-m;if(fm>=1&&fm<=maxMargin)fav[fm]=(fav[fm]??0)+1;}
  }
  const out=(c:Record<number,number>,n:number)=>Object.fromEntries(Array.from({length:maxMargin},(_,i)=>[i+1,pct(c[i+1]??0,n)]));
  return {era:e.label,games:rows.length,ties,either:out(either,rows.length),favorite:favoriteOf?out(fav,fn):null,favoriteGames:fn};
 });
}
/** Book vs modern, for the numbers the book states. */
export function compareWithBook(d:MarginDistribution){
 return Object.entries(BOOK_KEY_NUMBER_PERCENT).map(([n,book])=>({number:Number(n),bookFavoritePercent:book,
  favoritePercent:d.favorite?.[Number(n)]??null,eitherTeamPercent:d.either[Number(n)]??null}));
}

/**
 * Percentage value of each margin for the star system. Book values where the book states them;
 * other numbers come from `fallback` (e.g. our own modern favorite distribution) and are labelled.
 */
export type PointValues={value:(n:number)=>number;source:(n:number)=>"book"|"rounders-fitted"|"none"};
export function pointValues(fallback?:Readonly<Record<number,number>>):PointValues{
 return {
  value:n=>BOOK_KEY_NUMBER_PERCENT[n]??fallback?.[n]??0,
  source:n=>BOOK_KEY_NUMBER_PERCENT[n]!==undefined?"book":fallback?.[n]!==undefined?"rounders-fitted":"none"
 };
}
/**
 * Value of the gap between our projected margin and the market's (both as the favorite's margin,
 * or both from one team's view). Each whole number n "occupies" [n-0.5, n+0.5]; its value counts in
 * proportion to how much of that band lies between the two numbers. This reproduces every book
 * example: 7.5 vs 4.5 -> 5+6+7 = 14%; 4 vs 2.5 -> all of 3 + half of 4 = 9.5%; 4.5 vs 3.25 -> a
 * quarter of 3 + all of 4 = 5%. Crossing zero (an upset) deducts the value of 1 once.
 */
export function differentialPercent(projected:number,market:number,v:PointValues=pointValues()):number{
 const lo=Math.min(projected,market),hi=Math.max(projected,market);
 let s=0;
 for(let n=Math.floor(lo)-1;n<=Math.ceil(hi)+1;n++){
  if(n===0)continue;
  const overlap=Math.max(0,Math.min(hi,n+0.5)-Math.max(lo,n-0.5));
  if(overlap>0)s+=overlap*v.value(Math.abs(n));
 }
 if(lo<0&&hi>0)s-=v.value(1);
 return Number(s.toFixed(3));
}
/** Play strength in stars (0 = no play) from the book's table. */
export function stars(percent:number):number{let s=0;for(const r of BOOK_STARS)if(percent>=r.minPercent)s=r.stars;return s;}
/**
 * Spread equivalent at -110 for a posted spread and price (book table, around 3 and 7). Other
 * numbers are returned unchanged with `fromBook: false`: the book gives no adjustment for them.
 */
export function impliedSpread(spread:number,price:number):{spread:number;fromBook:boolean}{
 const a=Math.abs(spread),sign=spread<0?-1:1;
 for(const row of BOOK_IMPLIED_SPREAD)for(const q of row.quotes)if(q.spread===a&&q.price===price)return {spread:sign*row.equivalent,fromBook:true};
 return {spread,fromBook:false};
}
/** Book's moneyline equivalent of a spread at -110/-110 (favorite and dog prices), null outside 1-20. */
export function moneylineEquivalent(points:number){return BOOK_MONEYLINE_EQUIVALENT.find(r=>r.points===Math.abs(points))??null;}
