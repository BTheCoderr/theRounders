import type {CompletedGame} from "../../powerRatings.ts";
import type {EngineSport} from "../models.ts";
import {restDays,type Schedule} from "../v3.ts";
import {features as v4Features,ridgeSolve,type VenueSchedule} from "../powerV4.ts";
import {statusWeight} from "../injuries.ts";
import type {WaltersConfig} from "./config.ts";

/**
 * Handicapping adjustments, each a small pure function so they can be tested, switched off and
 * audited one by one. None of them carries a Walters coefficient: situational effects are
 * LEARNED from the training window's residuals (ridge, shrunk to zero), so a factor that does not
 * show up in our data adds nothing. Factors already inside the rating are not re-applied:
 *  - opponent strength and strength of schedule: the True Game Performance adds the opponent's
 *    rating to every margin, so both are already in the rating (see strengthOfSchedule: report only);
 *  - home edge: applied once, in the prediction, and removed from margins before rating updates.
 */
const DAY=86400000;
export const ADJUSTMENT_KEYS=["rest","backToBack","roadTrip","bounceback","shortWeek","weather","travel"] as const;
export type AdjustmentKey=(typeof ADJUSTMENT_KEYS)[number];

/** Home edge in points for one game (neutral sites get none). */
export const homeFieldAdjustment=(edge:number,neutral:boolean)=>neutral?0:edge;
/** Rest-day difference (home minus away), capped like v3. Null when either team has no prior game. */
export function restDifference(s:Schedule,home:string,away:string,t:number,cap:number):number|null{
 const h=restDays(s,home,t,cap),a=restDays(s,away,t,cap);return h===null||a===null?null:h-a;}
/** Back-to-back and road-trip features from the v4 schedule features (dates and venues only). */
export function backToBackDifference(v:VenueSchedule,home:string,away:string,t:number,neutral:boolean){return v4Features(v,home,away,t,neutral)[0];}
export function roadTripDifference(v:VenueSchedule,home:string,away:string,t:number,neutral:boolean){return v4Features(v,home,away,t,neutral)[2];}
/** Last result before t for each team, for bounceback (Walters names a 19+ point loss as an upgrade spot). */
export type LastGames=Map<string,Array<{t:number;margin:number;dow:number}>>;
export function buildLastGames(games:readonly CompletedGame[]):LastGames{
 const m:LastGames=new Map();
 for(const g of games){const t=Date.parse(g.date);
  // Day of week in US Eastern (UTC-5 is close enough to tell Monday night from Sunday).
  const dow=new Date(t-5*3600000).getUTCDay();
  const add=(team:string,margin:number)=>{const l=m.get(team)||[];l.push({t,margin,dow});m.set(team,l);};
  add(g.home,g.homeScore-g.awayScore);add(g.away,g.awayScore-g.homeScore);}
 for(const l of m.values())l.sort((a,b)=>a.t-b.t);
 return m;
}
function last(m:LastGames,team:string,t:number){const l=m.get(team);if(!l)return null;let lo=0,hi=l.length;while(lo<hi){const k=(lo+hi)>>1;if(l[k].t<t-60000)lo=k+1;else hi=k;}return lo?l[lo-1]:null;}
/** +1 for a team whose previous game was a loss by `threshold`+ (home minus away). */
export function bouncebackDifference(m:LastGames,home:string,away:string,t:number,threshold=19){
 const f=(team:string)=>{const g=last(m,team,t);return g&&t-g.t<21*DAY&&g.margin<=-threshold?1:0;};return f(home)-f(away);}
/** NFL short-week spot: a road team whose previous game was on a Monday (Walters names this a big downgrade). */
export function shortWeekRoadSpot(m:LastGames,away:string,t:number,neutral:boolean){
 if(neutral)return 0;const g=last(m,away,t);return g&&g.dow===1&&t-g.t<8*DAY?-1:0;}
/** Weather (NFL, outdoor only): wind and precipitation hooks. No weather history is stored, so 0 until it is. */
export type Weather={windMph:number;precipitationMm:number;temperatureF:number;indoor:boolean};
export function weatherFeature(w:Weather|null|undefined){return !w||w.indoor?0:Math.max(0,w.windMph-10)/10+(w.precipitationMm>2?1:0);}
/** Travel distance: no venue coordinates are stored, so this returns 0 (flagged as missing data). */
export function travelFeature(_milesHome:number|null,_milesAway:number|null){return 0;}
/** Strength of schedule for reporting: mean current rating of past opponents. Not added to predictions. */
export function strengthOfSchedule(ratings:Map<string,number>,games:readonly CompletedGame[],team:string){
 const opp=games.filter(g=>g.home===team||g.away===team).map(g=>ratings.get(g.home===team?g.away:g.home)??0);
 return opp.length?opp.reduce((a,b)=>a+b,0)/opp.length:0;}

/**
 * Individual player injury value, status-weighted (out 1, doubtful 0.8, questionable 0.35, ...).
 * Position values are EXPERIMENTAL config and default to empty (= 0): Walters' player values are
 * proprietary and we do not have starters or depth charts to tell a starting QB from a backup.
 */
export function injuryDeduction(players:ReadonlyArray<{position:string|null;status:string}>,cfg:WaltersConfig){
 if(!cfg.injury.enabled)return 0;
 return players.reduce((a,p)=>a+(cfg.injury.positionValue[(p.position||"").toUpperCase()]??0)*statusWeight(p.status),0);
}

/** Feature vector for the enabled adjustments, home-minus-away, for one game. */
export type FeatureContext={schedule:Schedule;venues:VenueSchedule;last:LastGames;sport:EngineSport;restCap:number};
export function featureVector(ctx:FeatureContext,cfg:WaltersConfig,home:string,away:string,t:number,neutral:boolean):number[]{
 const on=cfg.adjustments,out:number[]=[];
 if(on.rest)out.push(restDifference(ctx.schedule,home,away,t,ctx.restCap)??0);
 if(on.backToBack)out.push(backToBackDifference(ctx.venues,home,away,t,neutral));
 if(on.roadTrip)out.push(roadTripDifference(ctx.venues,home,away,t,neutral));
 if(on.bounceback)out.push(bouncebackDifference(ctx.last,home,away,t));
 if(on.shortWeek)out.push(shortWeekRoadSpot(ctx.last,away,t,neutral));
 if(on.weather)out.push(0);
 if(on.travel)out.push(travelFeature(null,null));
 return out;
}
export const enabledKeys=(cfg:WaltersConfig)=>ADJUSTMENT_KEYS.filter(k=>cfg.adjustments[k]);
/** Ridge fit of residual = coefficients x features on training games (shrunk to 0 by `ridge`). */
export function fitAdjustments(rows:ReadonlyArray<{x:number[];residual:number;w:number}>,ridge:number):number[]{
 const k=rows[0]?.x.length??0;if(!k)return [];
 const xtx=Array.from({length:k},()=>new Array<number>(k).fill(0)),xty=new Array<number>(k).fill(0);
 for(const r of rows)for(let i=0;i<k;i++){xty[i]+=r.w*r.x[i]*r.residual;for(let j=0;j<k;j++)xtx[i][j]+=r.w*r.x[i]*r.x[j];}
 return ridgeSolve(xtx,xty,ridge);
}
