/**
 * Off-season rating adjustments (Chapter 22): a team starts the new season from last season's
 * final rating plus point values for what changed. The book's 2021 -> 2022 Giants example:
 * -7 + 2.0 (draft) + 1.6 (coaching staff) + 1.8 (acquisitions) + 2.2 (expected development of key
 * players) - 3.9 (players lost) = -3.3.
 * The values are judgements Walters' team makes; we have no such data, so the backtest regresses
 * ratings instead (config.seasonCarry) unless adjustments are supplied here.
 */
export const OFFSEASON_CATEGORIES=["draft","coaching","additions","departures","development"] as const;
export type OffseasonCategory=(typeof OFFSEASON_CATEGORIES)[number];
export type OffseasonAdjustment={team:string;season:number;category:OffseasonCategory;points:number;note?:string;source?:string};

export function validateOffseason(a:OffseasonAdjustment):string|null{
 if(!OFFSEASON_CATEGORIES.includes(a.category))return "unknown category "+a.category;
 if(!Number.isFinite(a.points)||Math.abs(a.points)>10)return "points out of range";
 if(a.category==="departures"&&a.points>0)return "departures must be zero or negative";
 return null;
}
/** Net adjustment per team and season; null when nothing was supplied (the caller then regresses). */
export function offseasonLookup(adjustments:readonly OffseasonAdjustment[]){
 const m=new Map<string,number>();
 for(const a of adjustments){
  const err=validateOffseason(a);if(err)throw new Error(`${a.team} ${a.season}: ${err}`);
  const k=a.team+"|"+a.season;m.set(k,(m.get(k)??0)+a.points);
 }
 return (team:string,season:number)=>m.get(team+"|"+season)??null;
}
/** Starting rating for a new season under the book method. */
export function applyOffseason(previousRating:number,adjustments:ReadonlyArray<Pick<OffseasonAdjustment,"category"|"points">>){
 return previousRating+adjustments.reduce((s,a)=>s+a.points,0);
}
