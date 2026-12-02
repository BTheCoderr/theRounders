import {nflSeason} from "./context.ts";
import {COLD_DOME_TEAMS,WARM_TEAMS,nflTeam,venueOf} from "./nflTeams.ts";
import type {FactorHit} from "./sFactors.ts";

/**
 * W-factors (weather) from the Chapter 22 table, plus quarterback W-factors. They need game-time
 * weather, which the archive does not have for past games, so in backtests they are inactive unless
 * weather is supplied. Snow and heavy wind are "variable" in the book and are not scored.
 */
export type GameWeather={temperatureF:number|null;precipitation:"none"|"rain"|"hard_rain"|"snow";windMph:number|null};

export function wFactors(home:string,away:string,t:number,neutral:boolean,w:GameWeather|null|undefined):FactorHit[]{
 if(!w)return [];
 const H=nflTeam(home),A=nflTeam(away);if(!H||!A)return [];
 const venue=venueOf(H,nflSeason(t));if(venue.roof!=="outdoor")return [];
 const hits:FactorHit[]=[];
 const temp=w.temperatureF;
 if(temp!==null&&!neutral){
  if(WARM_TEAMS.has(A.key)){
   const k=temp<=10?"warm_cold_10":temp<=15?"warm_cold_15":temp<=20?"warm_cold_20":temp<=25?"warm_cold_25":temp<=30?"warm_cold_30":temp<=35?"warm_cold_35":null;
   if(k)hits.push({key:k,situation:"away",receiver:"home"});
  }
  if(COLD_DOME_TEAMS.has(A.key)){
   // Book rows: 30-20, 20-10, 10-5 degrees. Below 5 is not listed; we keep the 10-5 value (assumption).
   const k=temp<=10?"dome_cold_10_5":temp<=20?"dome_cold_20_10":temp<=30?"dome_cold_30_20":null;
   if(k)hits.push({key:k,situation:"away",receiver:"home"});
  }
 }
 if(w.precipitation==="rain")hits.push({key:"rain",situation:"home",receiver:"away"});
 if(w.precipitation==="hard_rain")hits.push({key:"hard_rain",situation:"home",receiver:"away"});
 return hits;
}
/**
 * Quarterback W-factors: the sum of W assignments for each starting quarterback under today's
 * conditions (e.g. +1 hot, -1 cold). Walters' assignments are not published; supply our own.
 * Returns points for the home side (0.15 points per W, from the book).
 */
export function qbWeatherPoints(homeQbW:number,awayQbW:number,pointsPerW=0.15){return (homeQbW-awayQbW)*pointsPerW;}
