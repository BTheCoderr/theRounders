import {normalCdf} from "./metrics.ts";

/**
 * Rounders Props v1 (NBA): a projection and an over/under probability for points, rebounds,
 * assists, made threes and PRA (points + rebounds + assists).
 *   projection = projected minutes x per-minute rate x opponent adjustment
 *  - Minutes: recency-weighted average of recent games played (half-life 5 games), plus a share of
 *    the minutes of teammates ruled out, capped at 40.
 *  - Rate: recency-weighted per-minute production (half-life 15 games), shrunk toward the league
 *    rate with a 120-minute prior, so a hot week from a bench player does not dominate.
 *  - Opponent: what the opponent allows per game in that stat relative to the league, half-shrunk.
 *  - Spread: the player's own game-to-game variation around expectation, floored by a Poisson-like
 *    minimum, giving a normal approximation with a continuity correction for the over/under.
 * Settings are fixed in advance. Only games before the prediction time are used.
 */
export const PROPS_MODEL="props-v1";
export const PROP_STATS=["pts","reb","ast","fg3m","pra"] as const;
export type PropStat=(typeof PROP_STATS)[number];
export type BoxRow={playerId:string;name:string;teamId:string;gameAt:string;minutes:number;pts:number;reb:number;ast:number;fg3m:number};
export type PropProjection={playerId:string;name:string;teamId:string;stat:PropStat;minutes:number;projection:number;sd:number;games:number};

const value=(r:BoxRow,s:PropStat)=>s==="pra"?r.pts+r.reb+r.ast:r[s];
const MIN_HALF=5,RATE_HALF=15,RATE_PRIOR_MIN=120,MAX_MIN=40,MIN_GAMES=5;
/** League per-minute rate for each stat, from all rows. */
export function leagueRates(rows:readonly BoxRow[]):Record<PropStat,number>{
 const m=rows.reduce((a,r)=>a+r.minutes,0)||1;
 return Object.fromEntries(PROP_STATS.map(s=>[s,rows.reduce((a,r)=>a+value(r,s),0)/m])) as Record<PropStat,number>;
}
/** Opponent factor: stat allowed per game by team (sum of opposing players), relative to league, half-shrunk to 1. */
export function opponentFactors(rows:readonly (BoxRow&{opponentId:string;eventId:string})[]):Map<string,Record<PropStat,number>>{
 const games=new Map<string,Map<string,Record<PropStat,number>>>();   // opponent -> event -> totals allowed
 for(const r of rows){
  let g=games.get(r.opponentId);if(!g){g=new Map();games.set(r.opponentId,g);}
  const t=g.get(r.eventId)??Object.fromEntries(PROP_STATS.map(s=>[s,0])) as Record<PropStat,number>;
  for(const s of PROP_STATS)t[s]+=value(r,s);g.set(r.eventId,t);
 }
 const perTeam=new Map<string,Record<PropStat,number>>();
 const league=Object.fromEntries(PROP_STATS.map(s=>[s,0])) as Record<PropStat,number>;let n=0;
 for(const [team,g] of games){const avg=Object.fromEntries(PROP_STATS.map(s=>[s,0])) as Record<PropStat,number>;
  for(const t of g.values())for(const s of PROP_STATS)avg[s]+=t[s]/g.size;
  perTeam.set(team,avg);for(const s of PROP_STATS)league[s]+=avg[s];n++;}
 const out=new Map<string,Record<PropStat,number>>();
 for(const [team,avg] of perTeam){
  const played=games.get(team)!.size;
  out.set(team,Object.fromEntries(PROP_STATS.map(s=>{const lg=n?league[s]/n:0;const raw=lg>0?avg[s]/lg:1;
   const w=Math.min(1,played/20)*0.5;return [s,Number((1+(raw-1)*w).toFixed(4))];})) as Record<PropStat,number>);
 }
 return out;
}

/** Projections for every rotation player of one team in an upcoming game. */
export function projectTeam(history:readonly BoxRow[],teamId:string,opponent:Record<PropStat,number>|undefined,
 league:Record<PropStat,number>,outNames:readonly string[],at:Date):PropProjection[]{
 const t=at.getTime(),out=new Set(outNames.map(n=>n.toLowerCase()));
 const byPlayer=new Map<string,BoxRow[]>();
 for(const r of history){if(Date.parse(r.gameAt)>=t)continue;const l=byPlayer.get(r.playerId)||[];l.push(r);byPlayer.set(r.playerId,l);}
 // Players whose most recent game was for this team (trades move players between teams).
 const roster:Array<{id:string;rows:BoxRow[]}>=[];
 for(const [id,rows] of byPlayer){rows.sort((a,b)=>Date.parse(a.gameAt)-Date.parse(b.gameAt));
  if(rows[rows.length-1].teamId===teamId&&t-Date.parse(rows[rows.length-1].gameAt)<21*86400000)roster.push({id,rows});}
 const wavg=(xs:number[],half:number)=>{let s=0,w=0;for(let i=0;i<xs.length;i++){const k=Math.pow(0.5,(xs.length-1-i)/half);s+=k*xs[i];w+=k;}return w?s/w:0;};
 const base=roster.map(p=>({...p,min:wavg(p.rows.slice(-10).map(r=>r.minutes),MIN_HALF),name:p.rows[p.rows.length-1].name}));
 const missing=base.filter(p=>out.has(p.name.toLowerCase())).reduce((a,p)=>a+p.min,0);
 const active=base.filter(p=>!out.has(p.name.toLowerCase())&&p.rows.length>=MIN_GAMES&&p.min>=10);
 const pool=active.reduce((a,p)=>a+p.min,0)||1;
 const res:PropProjection[]=[];
 for(const p of active){
  const minutes=Math.min(MAX_MIN,p.min+missing*(p.min/pool)*0.8);
  const recent=p.rows.slice(-40);
  for(const s of PROP_STATS){
   // Recency-weighted per-minute rate, shrunk toward the league rate.
   let num=0,den=0;for(let i=0;i<recent.length;i++){const k=Math.pow(0.5,(recent.length-1-i)/RATE_HALF);num+=k*value(recent[i],s);den+=k*recent[i].minutes;}
   const rate=(num+RATE_PRIOR_MIN*league[s])/(den+RATE_PRIOR_MIN);
   const proj=minutes*rate*(opponent?.[s]??1);
   // Game-to-game spread around expectation (per-minute rate x minutes played), with a floor.
   const resid=recent.slice(-20).map(r=>value(r,s)-r.minutes*rate);
   const mean=resid.reduce((a,x)=>a+x,0)/(resid.length||1);
   const emp=Math.sqrt(resid.reduce((a,x)=>a+(x-mean)**2,0)/Math.max(1,resid.length-1));
   const sd=Math.max(emp,Math.sqrt(Math.max(proj,0.5))*1.1);
   res.push({playerId:p.id,name:p.name,teamId,stat:s,minutes:Number(minutes.toFixed(1)),projection:Number(proj.toFixed(2)),sd:Number(sd.toFixed(2)),games:p.rows.length});
  }
 }
 return res;
}
/** Probability the stat goes over `line` (half-point lines never push; whole lines exclude the push). */
export function overProbability(projection:number,sd:number,line:number):number{
 const s=Math.max(sd,0.5);
 // Counts are whole numbers: over a 22.5 line means 23+, i.e. above 22.5 on the continuous scale.
 if(!Number.isInteger(line))return Number((1-normalCdf((line-projection)/s)).toFixed(4));
 const over=1-normalCdf((line+0.5-projection)/s),under=normalCdf((line-0.5-projection)/s);
 return over+under>0?Number((over/(over+under)).toFixed(4)):0.5;
}
