import type {CompletedGame} from "../powerRatings.ts";
import type {EngineSport} from "./models";
import {fitPowerV3} from "./powerV3.ts";
import {buildSchedule,type Schedule} from "./v3.ts";

/**
 * Rounders Power Index v4 (challenger): power-v3 plus situational factors, each estimated from
 * the training residuals and shrunk toward zero, so a factor that does not show up in the data
 * contributes nothing:
 *  1. Back-to-back: played the day before (NBA, NHL, college basketball, MLB).
 *  2. Three games in four nights.
 *  3. Road trip: how many games in a row the away team has been on the road (a travel proxy:
 *     no arena coordinates are stored), against the home team's homestand length.
 *  4. Team home edge: each team's own home/road split beyond the league home edge, shrunk
 *     toward 0 with a 60-game prior, so only well-established splits move the line.
 * Every input is a schedule date or a past result, known before the game is played.
 * Whether v4 beats the champion is decided by the walk-forward backtest gate, not assumed.
 */
const DAY=86400000;
export const V4_FEATURES=["b2b","threeInFour","roadTrip"] as const;
export const V4_RIDGE=25;            // weighted games of shrinkage for the situational coefficients
export const V4_HOME_PRIOR_GAMES=60; // weighted games of shrinkage for each team's home edge
const TRIP_CAP=6;

/** Team -> [time, wasHome] for every scheduled game, sorted. Dates and venues only. */
export type VenueSchedule=Map<string,Array<[number,boolean]>>;
export function buildVenueSchedule(games:ReadonlyArray<{date:string;home:string;away:string;neutral?:boolean}>):VenueSchedule{
 const s:VenueSchedule=new Map();
 for(const g of games){const t=Date.parse(g.date);if(!Number.isFinite(t))continue;
  const add=(team:string,home:boolean)=>{const l=s.get(team)||[];l.push([t,home]);s.set(team,l);};
  add(g.home,!g.neutral);add(g.away,false);}
 for(const l of s.values())l.sort((a,b)=>a[0]-b[0]);
 return s;
}
/** Index of the first entry at or after t (games strictly before t are [0, idx)). */
function before(list:Array<[number,boolean]>,t:number){let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m][0]<t-60000)lo=m+1;else hi=m;}return lo;}
export type Situation={b2b:number;threeInFour:number;trip:number};
/** Schedule situation of one team for a game at time t (home = playing at home). */
export function situation(v:VenueSchedule,team:string,t:number,home:boolean):Situation{
 const list=v.get(team)||[];const i=before(list,t);
 const prev=i>0?list[i-1][0]:null;
 const b2b=prev!==null&&t-prev<1.6*DAY?1:0;
 let recent=1;for(let j=i-1;j>=0&&t-list[j][0]<3.6*DAY;j--)recent++;
 // Consecutive games at the same venue type ending with this one (road trip or homestand), capped.
 let trip=1;for(let j=i-1;j>=0&&trip<TRIP_CAP&&list[j][1]===home&&t-list[j][0]<10*DAY;j--)trip++;
 return {b2b,threeInFour:recent>=3?1:0,trip};
}
/** Feature vector for a game: home minus away for fatigue, away road-trip minus home homestand. */
export function features(v:VenueSchedule,home:string,away:string,t:number,neutral:boolean):number[]{
 const h=situation(v,home,t,!neutral),a=situation(v,away,t,false);
 return [h.b2b-a.b2b,h.threeInFour-a.threeInFour,neutral?0:(a.trip-1)-(h.trip-1)];
}
/** Solve (X'WX + ridge*I) b = X'Wy for a few features (Gaussian elimination). */
export function ridgeSolve(xtx:number[][],xty:number[],ridge:number):number[]{
 const n=xty.length;const a=xtx.map((row,i)=>[...row.map((v,j)=>v+(i===j?ridge:0)),xty[i]]);
 for(let c=0;c<n;c++){
  let p=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;
  [a[c],a[p]]=[a[p],a[c]];
  const d=a[c][c];if(Math.abs(d)<1e-12)return new Array(n).fill(0);
  for(let r=0;r<n;r++)if(r!==c){const f=a[r][c]/d;for(let k=c;k<=n;k++)a[r][k]-=f*a[c][k];}
 }
 return a.map((row,i)=>row[n]/row[i]);
}
export type PowerV4Fit={predict(home:string,away:string,neutral:boolean,date?:string):number|null;
 coefficients:Record<(typeof V4_FEATURES)[number],number>;teamHome:Map<string,number>};
export function fitPowerV4(history:CompletedGame[],sport:EngineSport,asOf:Date,schedule?:Schedule,venues?:VenueSchedule):PowerV4Fit{
 const cutoff=asOf.getTime();
 const games=history.filter(g=>Date.parse(g.date)<cutoff);
 const base=fitPowerV3(games,sport,asOf,schedule??buildSchedule(games));
 const v=venues??buildVenueSchedule(games);
 const k=V4_FEATURES.length;
 const xtx=Array.from({length:k},()=>new Array<number>(k).fill(0)),xty=new Array<number>(k).fill(0);
 const resid:Array<{g:CompletedGame;r:number;x:number[];w:number}>=[];
 for(const g of games){
  const t=Date.parse(g.date);const m=base.predict(g.home,g.away,g.neutral,g.date);if(m===null)continue;
  const w=Math.pow(0.5,(cutoff-t)/DAY/365);
  const x=features(v,g.home,g.away,t,g.neutral);const r=(g.homeScore-g.awayScore)-m;
  resid.push({g,r,x,w});
  for(let i=0;i<k;i++){xty[i]+=w*x[i]*r;for(let j=0;j<k;j++)xtx[i][j]+=w*x[i]*x[j];}
 }
 const beta=ridgeSolve(xtx,xty,V4_RIDGE);
 // Team home edge from what is left: home residual minus road residual, per team, shrunk.
 const acc=new Map<string,{hs:number;hw:number;as:number;aw:number}>();
 const get=(t:string)=>{let a=acc.get(t);if(!a){a={hs:0,hw:0,as:0,aw:0};acc.set(t,a);}return a;};
 for(const {g,r,x,w} of resid){
  if(g.neutral)continue;
  const e=r-x.reduce((s,xi,i)=>s+xi*beta[i],0);
  const h=get(g.home);h.hs+=w*e;h.hw+=w;
  const a=get(g.away);a.as+=w*-e;a.aw+=w;
 }
 const teamHome=new Map<string,number>();
 for(const [t,a] of acc){
  // Half the difference between the team's home and road residuals, shrunk by the 60-game prior.
  const n=a.hw+a.aw;if(!n)continue;
  const raw=((a.hw?a.hs/a.hw:0)-(a.aw?a.as/a.aw:0))/2;
  teamHome.set(t,raw*n/(n+V4_HOME_PRIOR_GAMES));
 }
 const r4=(x:number)=>Number(x.toFixed(4));
 return {coefficients:{b2b:r4(beta[0]),threeInFour:r4(beta[1]),roadTrip:r4(beta[2])},teamHome,
  predict(home,away,neutral,date){
   let m=base.predict(home,away,neutral,date);if(m===null)return null;
   if(!neutral)m+=(teamHome.get(home)??0)+(teamHome.get(away)??0);
   if(date){const t=Date.parse(date);if(Number.isFinite(t)){const x=features(v,home,away,t,neutral);m+=x.reduce((s,xi,i)=>s+xi*beta[i],0);}}
   return m;
  }};
}
