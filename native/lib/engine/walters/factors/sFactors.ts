import {before,easternClock,nflSeason,type TeamLogs} from "./context.ts";
import {LOCAL_GROUPS,SUPER_BOWLS,ZONE_INDEX,miles,nflTeam,venueOf,type NflTeam} from "./nflTeams.ts";

/**
 * S-factors (special situations) for one NFL game, from the Chapter 22 table. Each hit names the
 * book row, the team in the situation and the side that receives the factor. Values are not
 * applied here: the coefficient set (book or fitted) turns hits into points.
 *
 * Inactive for lack of data (reported, never guessed): turf (no surface history), overtime (the
 * archive has no overtime flag), playoff byes (regular season only), matchups ("variable").
 */
export type Side="home"|"away";
export type FactorHit={key:string;situation:Side;receiver:Side|null};
export type Tier="below"|"average"|"great";
export type SContext={logs:TeamLogs;tier:(team:string,t:number)=>Tier|null};
const DAY=86400000;
const other=(s:Side):Side=>s==="home"?"away":"home";

export function sFactors(ctx:SContext,home:string,away:string,t:number,neutral:boolean):FactorHit[]{
 const H=nflTeam(home),A=nflTeam(away);if(!H||!A)return [];
 const hits:FactorHit[]=[];
 const hit=(key:string,situation:Side,receiver:Side|null)=>hits.push({key,situation,receiver});
 const season=nflSeason(t),clock=easternClock(t);
 const hv=venueOf(H,season),av=venueOf(A,season);
 const prev={home:before(ctx.logs,home,t),away:before(ctx.logs,away,t)};
 const thisSeason=(s:Side)=>prev[s].filter(g=>g.season===season);
 const last=(s:Side)=>{const l=thisSeason(s);return l.length?l[l.length-1]:null;};

 // Division and conference.
 if(H.conf===A.conf&&H.div===A.div)hit("division_same","away","away");
 if(H.conf!==A.conf)hit("conference_different","home","home");

 // Prime-time home spots (need a real kickoff time).
 if(!neutral&&clock.timeKnown&&clock.hour>=19){
  if(clock.dow===4)hit("home_thursday_night","home","home");
  if(clock.dow===0)hit("home_sunday_night","home","home");
  if(clock.dow===6)hit("home_saturday_night","home","home");
 }
 if(!neutral&&clock.timeKnown&&clock.dow===1)hit("home_monday_night","home","home");

 // Coming off a Monday-night game (previous game on a Monday, within 8 days).
 for(const s of ["home","away"] as Side[]){
  const g=last(s);if(!g||!g.timeKnown||g.dow!==1||t-g.t>8*DAY)continue;
  const now=s==="home"?"home":"away",then=g.home?"home":"away";
  hit(`${now}_off_mnf_${then}`,s,other(s));
 }

 // Third road game in four (visitor).
 if(!neutral){const l=thisSeason("away").slice(-3);if(l.length===3&&l.filter(g=>!g.home&&!g.neutral).length>=2)hit("third_away_in_four","away","home");}

 // Byes: previous game 13+ days earlier in the same season. Tier from pre-game ratings.
 for(const s of ["home","away"] as Side[]){
  const g=last(s);if(!g||t-g.t<13*DAY)continue;
  const tier=ctx.tier(s==="home"?home:away,t);if(!tier)continue;
  const k=tier==="below"?"bye_below_average":tier==="average"?"bye_average":"bye_great";
  hit(s==="away"&&!neutral?k+"_away":k,s,s);
 }

 // Super Bowl hangover / carry-over: previous season's winner and loser, first four games.
 const sb=SUPER_BOWLS[season-1];
 if(sb)for(const s of ["home","away"] as Side[]){
  const team=s==="home"?H:A,n=thisSeason(s).length+1;if(n>4)continue;
  if(team.key===sb.winner)hit(n===1?"sb_winner_first_game":"sb_winner_first_four",s,s);
  if(team.key===sb.loser)hit(n===1?"sb_loser_first_game":"sb_loser_first_four",s,other(s));
 }

 if(!neutral){
  // Travel distance and local opponents.
  const d=miles(av,hv);
  if(d>=2000)hit("travel_2000_miles","away","home");
  const local=localKey(H,A);if(local)hit(local,"away","away");
  // Time zones.
  const vz=ZONE_INDEX[hv.zone],az=ZONE_INDEX[av.zone];
  if(clock.timeKnown&&clock.hour===13&&clock.minute<30&&hv.zone==="ET"){
   if(av.zone==="PT")hit("tz_10am_west","away","home");
   if(av.zone==="MT")hit("tz_10am_mountain","away","home");
  }
  if(clock.timeKnown&&clock.hour>=20&&hv.zone==="PT"){
   if(av.zone==="ET")hit("tz_night_east","away","home");
   if(av.zone==="CT")hit("tz_night_central","away","home");
   if(av.zone==="MT")hit("tz_night_mountain","away","home");
  }
  // Second consecutive road game at least two time zones from home.
  const g=last("away");
  if(g&&!g.home&&!g.neutral&&Math.abs(vz-az)>=2){
   const o=nflTeam(g.opponent);if(o&&Math.abs(ZONE_INDEX[venueOf(o,g.season).zone]-az)>=2)hit("second_road_2tz","away","home");
  }
 }

 // Bounce back after a big loss (previous game this season; the larger row only).
 for(const s of ["home","away"] as Side[]){
  const g=last(s);if(!g)continue;
  if(g.margin<=-29)hit("bounce_29",s,s);else if(g.margin<=-19)hit("bounce_19",s,s);
 }
 return hits;
}
function localKey(H:NflTeam,A:NflTeam):string|null{
 const pair=new Set([H.key,A.key]);
 for(const g of LOCAL_GROUPS){
  if(!g.teams.includes(H.key)||!g.teams.includes(A.key))continue;
  if(g.key==="local_lv_la"&&!pair.has("LV"))continue;
  return g.key;
 }
 return null;
}
