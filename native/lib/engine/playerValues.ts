/**
 * NBA player values for injuries (free ESPN box scores; no paid feed).
 *
 *  value = minutes per game x (player's production per minute - replacement production per minute)
 *  production = points + rebounds + assists + steals + blocks - turnovers (box composite)
 *  - The per-minute rate is shrunk toward replacement with a 200-minute prior, so a hot week from a
 *    bench player does not dominate.
 *  - Replacement = 80% of the league's per-minute rate among rotation players (assumption).
 *  - Only "regulars" count when missing: players who played in at least 3 of their team's last 5 games
 *    with 15+ minutes a game. A player out for weeks is already reflected in the team's recent form,
 *    so counting him again would double-count (the Walters rating includes injuries for the same reason).
 *  - Box units are converted to points of margin by a factor fitted walk-forward (`fitInjuryModel`),
 *    and the adjustment is used only if it beats the unadjusted number on later games.
 * Everything uses games strictly before the game being evaluated.
 */
export type BoxLine={eventId:string;gameAt:string;teamId:string;team:string;playerId:string;name:string;
 minutes:number;pts:number;reb:number;ast:number;stl:number;blk:number;tov:number};
export type GameResult={eventId:string;gameAt:string;homeTeamId:string;awayTeamId:string;homeScore:number;awayScore:number;neutral?:boolean};
export type PlayerValue={playerId:string;name:string;teamId:string;value:number;mpg:number;regular:boolean;games:number};

export const INJURY_VALUE_METHOD="nba-box-value-v1";
const PRIOR_MIN=200,REPL_SHARE=0.8,REG_GAMES=5,REG_MIN_APPEAR=3,REG_MPG=15;
const comp=(r:BoxLine)=>r.pts+r.reb+r.ast+r.stl+r.blk-r.tov;

/** Group box lines by team game, chronological. */
function teamGames(lines:readonly BoxLine[]){
 const by=new Map<string,Map<string,{t:number;lines:BoxLine[]}>>();   // team -> event -> lines
 for(const l of lines){let m=by.get(l.teamId);if(!m){m=new Map();by.set(l.teamId,m);}
  const g=m.get(l.eventId)??{t:Date.parse(l.gameAt),lines:[]};g.lines.push(l);m.set(l.eventId,g);}
 const out=new Map<string,Array<{eventId:string;t:number;lines:BoxLine[]}>>();
 for(const [team,m] of by)out.set(team,[...m].map(([eventId,g])=>({eventId,...g})).sort((a,b)=>a.t-b.t));
 return out;
}
/** Values for every player as of time t (only games before t). */
export function playerValuesAt(lines:readonly BoxLine[],t:number,games=teamGames(lines)):Map<string,PlayerValue>{
 const prior=lines.filter(l=>Date.parse(l.gameAt)<t&&l.minutes>0);
 let lm=0,lc=0;for(const l of prior)if(l.minutes>=REG_MPG){lm+=l.minutes;lc+=comp(l);}
 const repl=lm?REPL_SHARE*lc/lm:0;
 const by=new Map<string,BoxLine[]>();for(const l of prior){const x=by.get(l.playerId)||[];x.push(l);by.set(l.playerId,x);}
 const out=new Map<string,PlayerValue>();
 for(const [id,xs] of by){
  xs.sort((a,b)=>Date.parse(a.gameAt)-Date.parse(b.gameAt));
  const last=xs[xs.length-1],recent=xs.slice(-15);
  const min=recent.reduce((a,r)=>a+r.minutes,0),c=recent.reduce((a,r)=>a+comp(r),0);
  const rate=(c+PRIOR_MIN*repl)/(min+PRIOR_MIN);
  // Regular: appeared in 3+ of the team's last 5 games before t, averaging 15+ minutes in them.
  const tg=(games.get(last.teamId)||[]).filter(g=>g.t<t).slice(-REG_GAMES);
  const apps=tg.map(g=>g.lines.find(l=>l.playerId===id)).filter((l):l is BoxLine=>Boolean(l));
  const mpg=apps.length?apps.reduce((a,r)=>a+r.minutes,0)/apps.length:0;
  const regular=apps.length>=REG_MIN_APPEAR&&mpg>=REG_MPG;
  out.set(id,{playerId:id,name:last.name,teamId:last.teamId,value:Number((Math.max(0,rate-repl)*mpg).toFixed(3)),mpg:Number(mpg.toFixed(1)),regular,games:xs.length});
 }
 return out;
}
/** Regulars of a team missing from a game's box score, and their summed value (box units). */
export function missingRegulars(values:ReadonlyMap<string,PlayerValue>,teamId:string,played:ReadonlySet<string>){
 const miss=[...values.values()].filter(v=>v.teamId===teamId&&v.regular&&!played.has(v.playerId));
 return {value:miss.reduce((a,v)=>a+v.value,0),players:miss};
}
export type InjuryModel={method:string;k:number;games:number;testGames:number;maeBase:number;maeAdjusted:number;improves:boolean;fittedAt:string};
/**
 * Walk-forward test on past games: base = each team's prior average margin (shrunk) + home edge;
 * x = away missing value - home missing value (box units). k is refit on all earlier games before each
 * test game (least squares through the origin); the adjustment counts only if it lowers the error.
 */
export function fitInjuryModel(lines:readonly BoxLine[],results:readonly GameResult[],now=new Date(),minTrain=120):InjuryModel{
 const games=teamGames(lines),sorted=[...results].sort((a,b)=>Date.parse(a.gameAt)-Date.parse(b.gameAt));
 const box=new Map<string,Set<string>>();for(const l of lines){const s=box.get(l.eventId)||new Set();s.add(l.playerId);box.set(l.eventId,s);}
 const hist=new Map<string,number[]>();let hfaSum=0,hfaN=0;
 let sxy=0,sxx=0,n=0,test=0,eb=0,ea=0;
 for(const g of sorted){
  const t=Date.parse(g.gameAt),played=box.get(g.eventId);
  const hh=hist.get(g.homeTeamId)||[],ah=hist.get(g.awayTeamId)||[];
  const margin=g.homeScore-g.awayScore;
  if(played&&hh.length>=8&&ah.length>=8){
   const avg=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/(xs.length+5);   // shrunk toward 0
   const hfa=hfaN?hfaSum/hfaN:2.5;
   const base=avg(hh)-avg(ah)+(g.neutral?0:hfa);
   const vals=playerValuesAt(lines,t,games);
   const x=missingRegulars(vals,g.awayTeamId,played).value-missingRegulars(vals,g.homeTeamId,played).value;
   const y=margin-base;
   if(n>=minTrain&&sxx>0){const k=sxy/sxx;test++;eb+=Math.abs(y);ea+=Math.abs(y-k*x);}
   sxy+=x*y;sxx+=x*x;n++;
  }
  // Update team histories (home-edge-neutral margins) after the game.
  const hfaNow=hfaN?hfaSum/hfaN:2.5;
  if(!g.neutral){hfaSum+=margin;hfaN++;}
  hh.push(margin-(g.neutral?0:hfaNow));ah.push(-(margin-(g.neutral?0:hfaNow)));
  hist.set(g.homeTeamId,hh);hist.set(g.awayTeamId,ah);
 }
 const k=sxx>0?sxy/sxx:0;
 const maeBase=test?eb/test:0,maeAdjusted=test?ea/test:0;
 return {method:INJURY_VALUE_METHOD,k:Number(k.toFixed(4)),games:n,testGames:test,maeBase:Number(maeBase.toFixed(3)),maeAdjusted:Number(maeAdjusted.toFixed(3)),
  improves:test>=100&&k>0&&maeAdjusted<maeBase,fittedAt:now.toISOString()};
}
/** Chance a listed player misses the game, by ESPN status. Out/suspension = 1; day-to-day = 0.35 (assumption). */
export function missChance(status:string):number{
 const s=status.toLowerCase();
 if(/^out|suspen|injured reserve/.test(s))return 1;
 if(/doubtful/.test(s))return 0.75;
 if(/questionable/.test(s))return 0.5;
 if(/day-to-day/.test(s))return 0.35;
 return 0;
}
export type ListedPlayer={name:string;team:string;status:string};
/**
 * Live adjustment (points of home margin) for listed players, using values as of now and only
 * regulars. Positive = good for the home team.
 */
export function liveInjuryAdjustment(values:ReadonlyMap<string,PlayerValue>,homeTeamId:string,awayTeamId:string,listed:readonly ListedPlayer[],k:number){
 const byName=new Map<string,PlayerValue>();for(const v of values.values())byName.set(v.teamId+"|"+v.name.toLowerCase(),v);
 const players:Array<{name:string;teamId:string;status:string;value:number;chance:number;points:number}>=[];
 let home=0,away=0;
 for(const l of listed){
  for(const teamId of [homeTeamId,awayTeamId]){
   const v=byName.get(teamId+"|"+l.name.toLowerCase());if(!v||!v.regular)continue;
   const c=missChance(l.status);if(!c)continue;
   const pts=k*v.value*c;
   if(teamId===homeTeamId)home+=pts;else away+=pts;
   players.push({name:v.name,teamId,status:l.status,value:v.value,chance:c,points:Number(pts.toFixed(2))});
  }
 }
 return {net:Number((away-home).toFixed(2)),home:Number(home.toFixed(2)),away:Number(away.toFixed(2)),players};
}
