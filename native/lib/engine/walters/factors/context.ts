import type {CompletedGame} from "../../../powerRatings.ts";

/**
 * Per-team game logs for situational factors. Only games strictly before the game being evaluated
 * are visible to a factor (the log is searched by time), so no factor can see the future.
 */
export type LogGame={t:number;opponent:string;home:boolean;neutral:boolean;margin:number;dow:number;hour:number;minute:number;timeKnown:boolean;season:number};
export type TeamLogs=Map<string,LogGame[]>;

const etFmt=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const DOW:Record<string,number>={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
/** Day of week and clock time in US Eastern. Archive rows stored at midnight ET have no real kickoff time. */
export function easternClock(t:number):{dow:number;hour:number;minute:number;timeKnown:boolean}{
 const p=Object.fromEntries(etFmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));
 const hour=Number(p.hour)%24,minute=Number(p.minute);
 return {dow:DOW[p.weekday]??0,hour,minute,timeKnown:!(hour===0&&minute===0)};
}
/** NFL season label (start year): games before July belong to the previous season. */
export const nflSeason=(t:number)=>{const d=new Date(t);return d.getUTCMonth()<6?d.getUTCFullYear()-1:d.getUTCFullYear();};

export function buildTeamLogs(games:readonly CompletedGame[],canonical:(n:string)=>string=n=>n):TeamLogs{
 const m:TeamLogs=new Map();
 for(const g of games){
  const t=Date.parse(g.date);if(!Number.isFinite(t))continue;
  const c=easternClock(t),season=nflSeason(t),h=canonical(g.home),a=canonical(g.away);
  const add=(team:string,opp:string,home:boolean,margin:number)=>{const l=m.get(team)||[];l.push({t,opponent:opp,home,neutral:g.neutral,margin,season,...c});m.set(team,l);};
  add(h,a,true,g.homeScore-g.awayScore);add(a,h,false,g.awayScore-g.homeScore);
 }
 for(const l of m.values())l.sort((x,y)=>x.t-y.t);
 return m;
}
/** Games of `team` strictly before time t (latest last). */
export function before(logs:TeamLogs,team:string,t:number):LogGame[]{
 const l=logs.get(team);if(!l)return [];
 let lo=0,hi=l.length;while(lo<hi){const k=(lo+hi)>>1;if(l[k].t<t-60000)lo=k+1;else hi=k;}
 return l.slice(0,lo);
}
