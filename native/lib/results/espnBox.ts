/**
 * Player box scores from ESPN's public game summary (unofficial; internal modeling only).
 * One request per game: /apis/site/v2/sports/{kind}/{league}/summary?event={id}.
 * Stats are read by column key (or label as a fallback), so a reordered table cannot shift values.
 */
export type PlayerLine={playerId:string;name:string;position:string|null;teamId:string;team:string;starter:boolean;
 minutes:number;pts:number;reb:number;ast:number;fg3m:number;stl:number;blk:number;tov:number};
type Athlete={athlete?:{id?:string;displayName?:string;position?:{abbreviation?:string}};starter?:boolean;didNotPlay?:boolean;stats?:string[]};
type StatBlock={keys?:string[];names?:string[];labels?:string[];athletes?:Athlete[]};
export type EspnSummary={boxscore?:{players?:Array<{team?:{id?:string;displayName?:string};statistics?:StatBlock[]}>}};

const KEY:Record<string,string[]>={minutes:["minutes","MIN"],pts:["points","PTS"],reb:["rebounds","totalRebounds","REB"],ast:["assists","AST"],
 fg3:["threePointFieldGoalsMade-threePointFieldGoalsAttempted","3PT"],stl:["steals","STL"],blk:["blocks","BLK"],tov:["turnovers","TO"]};
const num=(v:string|undefined)=>{if(v===undefined)return null;const t=v.trim();if(!/^-?\d+(\.\d+)?$/.test(t))return null;return Number(t);};
/** "MM:SS" or plain minutes. */
const minutes=(v:string|undefined)=>{if(!v)return null;const m=/^(\d+):(\d{2})$/.exec(v.trim());return m?Number(m[1])+Number(m[2])/60:num(v);};
export function parsePlayerBox(summary:EspnSummary):PlayerLine[]{
 const out:PlayerLine[]=[];
 for(const side of summary.boxscore?.players||[]){
  const teamId=String(side.team?.id||"").trim(),team=(side.team?.displayName||"").trim();
  const block=side.statistics?.[0];if(!teamId||!block)continue;
  const cols=(block.keys&&block.keys.length?block.keys:block.labels||block.names||[]);
  const labels=block.labels||block.names||[];
  const idx=(k:string)=>{for(const name of KEY[k]){let i=cols.indexOf(name);if(i<0)i=labels.indexOf(name);if(i>=0)return i;}return -1;};
  const at={minutes:idx("minutes"),pts:idx("pts"),reb:idx("reb"),ast:idx("ast"),fg3:idx("fg3"),stl:idx("stl"),blk:idx("blk"),tov:idx("tov")};
  if(at.minutes<0||at.pts<0)continue;
  for(const a of block.athletes||[]){
   const id=String(a.athlete?.id||"").trim();const s=a.stats||[];
   if(!id||a.didNotPlay||!s.length)continue;
   const min=minutes(s[at.minutes]);if(min===null||min<=0)continue;
   const g=(i:number)=>i<0?0:num(s[i])??0;
   const fg3=at.fg3<0?0:Number((s[at.fg3]||"").split("-")[0])||0;
   out.push({playerId:id,name:(a.athlete?.displayName||"").trim(),position:a.athlete?.position?.abbreviation||null,teamId,team,starter:Boolean(a.starter),
    minutes:Number(min.toFixed(2)),pts:g(at.pts),reb:g(at.reb),ast:g(at.ast),fg3m:fg3,stl:g(at.stl),blk:g(at.blk),tov:g(at.tov)});
  }
 }
 return out;
}
export const summaryUrl=(eventId:string)=>`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=${encodeURIComponent(eventId)}`;
export async function fetchPlayerBox(eventId:string):Promise<PlayerLine[]>{
 if(!/^\d{1,20}$/.test(eventId))throw new Error("Invalid event id");
 const res=await fetch(summaryUrl(eventId),{cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw new Error("Summary HTTP "+res.status);
 return parsePlayerBox(await res.json() as EspnSummary);
}
