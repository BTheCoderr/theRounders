/**
 * Closing lines from CollegeFootballData (CFBD) and CollegeBasketballData (CBBD): one key, one
 * shared quota. One call returns every game of a season with each listed sportsbook's line.
 * Parsing is defensive: a book's spread is used only when its sign agrees with the book's own
 * "Team -x" text or moneylines; the game line is the median across books that pass.
 */
export type CollegeSport="NCAAF"|"NCAAM";
export const COLLEGE_API:Record<CollegeSport,{base:string;provider:"cfbd"|"cbbd";seasonParam:string}>={
 NCAAF:{base:"https://api.collegefootballdata.com",provider:"cfbd",seasonParam:"year"},
 NCAAM:{base:"https://api.collegebasketballdata.com",provider:"cbbd",seasonParam:"season"}
};
type RawLine={provider?:string;spread?:number|string|null;formattedSpread?:string|null;spreadOpen?:number|string|null;
 overUnder?:number|string|null;overUnderOpen?:number|string|null;homeMoneyline?:number|string|null;awayMoneyline?:number|string|null};
export type RawGameLines={id?:number|string;gameId?:number|string;season?:number;startDate?:string;startTime?:string;
 homeTeam?:string;awayTeam?:string;homeScore?:number|null;awayScore?:number|null;homePoints?:number|null;awayPoints?:number|null;lines?:RawLine[]};
export type CollegeLine={sourceId:string;startsAt:string;home:string;away:string;homeScore:number|null;awayScore:number|null;
 books:number;spreadHome:number|null;total:number|null;homeMoneyline:number|null;awayMoneyline:number|null;spreadOpen:number|null;totalOpen:number|null};

const num=(v:unknown)=>{if(v===null||v===undefined||v==="")return null;const n=Number(v);return Number.isFinite(n)?n:null;};
const median=(xs:number[])=>{if(!xs.length)return null;const s=[...xs].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
const SPREAD_CAP:Record<CollegeSport,number>={NCAAF:70,NCAAM:50};
const TOTAL_RANGE:Record<CollegeSport,[number,number]>={NCAAF:[20,100],NCAAM:[90,200]};

/** Home spread of one book, or null when its sign cannot be confirmed. */
export function bookSpread(l:RawLine,home:string,away:string,sport:CollegeSport):number|null{
 const s=num(l.spread);if(s===null||Math.abs(s)>SPREAD_CAP[sport])return null;
 if(s===0)return 0;
 const f=(l.formattedSpread||"").trim();
 const m=/^(.*?)\s*-\s*\d+(?:\.\d+)?\s*$/.exec(f);
 if(m){const fav=norm(m[1]);
  if(fav===norm(home))return s<0?s:null;      // home favored: home spread must be negative
  if(fav===norm(away))return s>0?s:null;      // away favored: home spread must be positive
 }
 const hm=num(l.homeMoneyline),am=num(l.awayMoneyline);
 if(hm!==null&&am!==null&&hm!==am){const homeFav=hm<am;return (s<0)===homeFav?s:null;}
 return m?null:s;   // no text and no moneylines: the documented convention (home line)
}
export function parseCollegeLines(raw:unknown,sport:CollegeSport):CollegeLine[]{
 if(!Array.isArray(raw))return [];
 const [lo,hi]=TOTAL_RANGE[sport];
 const out:CollegeLine[]=[];
 for(const g of raw as RawGameLines[]){
  const id=String(g.id??g.gameId??"").trim(),start=g.startDate??g.startTime??"";
  const home=(g.homeTeam||"").trim(),away=(g.awayTeam||"").trim();
  if(!id||!home||!away||!Number.isFinite(Date.parse(start)))continue;
  const lines=(g.lines||[]).filter(Boolean);
  const spreads:number[]=[],totals:number[]=[],opens:number[]=[],topens:number[]=[],hml:number[]=[],aml:number[]=[];
  let books=0;
  for(const l of lines){
   let used=false;
   const s=bookSpread(l,home,away,sport);if(s!==null){spreads.push(s);used=true;}
   const t=num(l.overUnder);if(t!==null&&t>=lo&&t<=hi){totals.push(t);used=true;}
   const so=num(l.spreadOpen);if(so!==null&&s!==null&&Math.abs(so)<=SPREAD_CAP[sport]&&(so===0||Math.sign(so)===Math.sign(s)||Math.abs(so)<=3))opens.push(so);
   const to=num(l.overUnderOpen);if(to!==null&&to>=lo&&to<=hi)topens.push(to);
   const h=num(l.homeMoneyline),a=num(l.awayMoneyline);
   if(h!==null&&a!==null&&Math.abs(h)>=100&&Math.abs(a)>=100){hml.push(h);aml.push(a);used=true;}
   if(used)books++;
  }
  if(!books)continue;
  const r=(x:number|null,d=1)=>x===null?null:Number(x.toFixed(d));
  out.push({sourceId:id,startsAt:new Date(start).toISOString(),home,away,
   homeScore:num(g.homeScore??g.homePoints),awayScore:num(g.awayScore??g.awayPoints),books,
   spreadHome:r(median(spreads)),total:r(median(totals)),homeMoneyline:hml.length?Math.round(median(hml)!):null,awayMoneyline:aml.length?Math.round(median(aml)!):null,
   spreadOpen:r(median(opens)),totalOpen:r(median(topens))});
 }
 return out;
}
/** Archive game (canonical names) for a provider game: same day (±1) and both teams' names match. */
export type ArchiveGame={occurredAt:string;eventId:string;home:string;away:string;espnHome:string;espnAway:string};
export function matchArchive(l:CollegeLine,games:readonly ArchiveGame[]):{game:ArchiveGame;swapped:boolean}|null{
 const t=Date.parse(l.startsAt),h=norm(l.home),a=norm(l.away);
 const near=games.filter(g=>Math.abs(Date.parse(g.occurredAt)-t)<36*3600000);
 // ESPN names are "School Mascot"; providers use "School". Prefix on the normalized name.
 const is=(espn:string,name:string)=>{const e=norm(espn);return e===name||e.startsWith(name);};
 const hits:Array<{game:ArchiveGame;swapped:boolean;len:number}>=[];
 for(const g of near){
  if(is(g.espnHome,h)&&is(g.espnAway,a))hits.push({game:g,swapped:false,len:norm(g.espnHome).length+norm(g.espnAway).length});
  else if(is(g.espnHome,a)&&is(g.espnAway,h))hits.push({game:g,swapped:true,len:norm(g.espnHome).length+norm(g.espnAway).length});
 }
 if(!hits.length)return null;
 // "Miami" prefixes both Miami (FL) and Miami (OH): the shortest full names are the exact school.
 hits.sort((x,y)=>x.len-y.len);
 if(hits.length>1&&hits[0].len===hits[1].len)return null;
 return {game:hits[0].game,swapped:hits[0].swapped};
}
