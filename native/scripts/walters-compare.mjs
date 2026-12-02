// Research run (read-only): three-way walk-forward comparison (champion vs Walters-inspired vs
// hybrid, plus the fitted-factor diagnostic for the NFL) and the NFL scoring-margin distribution
// by era vs Chapter 22. Reads public final scores and captured lines through temporary read-only
// RPCs; prints JSON. Writes nothing.
import {compareModels} from "../lib/engine/walters/compare.ts";
import {marginDistribution,compareWithBook} from "../lib/engine/walters/keyNumbers.ts";
import {runRatings} from "../lib/engine/walters/ratings.ts";
import {WALTERS_CONFIG} from "../lib/engine/walters/config.ts";
import {canonicalNflName} from "../lib/engine/walters/factors/nflTeams.ts";
const URL_=process.env.SUPABASE_URL,KEY=process.env.SUPABASE_PUBLISHABLE_KEY;
// The API returns at most 1,000 rows per request, so page until a short page comes back.
async function rpc(fn,args,order){
 const all=[];
 for(let offset=0;offset<200000;offset+=1000){
  const r=await fetch(`${URL_}/rest/v1/rpc/${fn}?order=${order}&limit=1000&offset=${offset}`,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json"},body:JSON.stringify(args)});
  if(!r.ok)throw new Error(fn+" HTTP "+r.status+" "+(await r.text()).slice(0,200));
  const page=await r.json();all.push(...page);
  if(page.length<1000)break;
 }
 return all;
}
const games=async(sport,since)=>(await rpc("rounders_tmp_export_games",{p_sport:sport,p_since:since},"occurred_at.asc,home.asc"))
 .map(g=>({date:new Date(g.occurred_at).toISOString(),home:g.home,away:g.away,homeScore:g.home_score,awayScore:g.away_score,neutral:g.neutral}));
const out={};

// 1. NFL margins by era. Favorite = pre-game Walters rating gap with an assumed 2.0 home edge
//    (the book's example value), walk-forward: each game sees only earlier results.
{
 const all=(await games("NFL","2003-01-01")).filter(g=>!(g.homeScore===0&&g.awayScore===0));
 const fav=new Map();
 runRatings(all,"NFL",WALTERS_CONFIG.NFL,0.10,2.0,undefined,st=>{const p=st.predicted;fav.set(st.game,p>0?1:p<0?-1:0);},undefined,canonicalNflName);
 const dist=marginDistribution(all,g=>fav.get(g)||null);
 out.nflMargins={favoriteDefinition:"pre-game Walters rating gap + assumed 2.0 home edge, walk-forward (no historical spreads stored)",
  eras:dist.map(d=>({...d,bookComparison:compareWithBook(d)}))};
}
// Point values for numbers the book's table (as recorded) does not show: modern favorite shares, labelled.
const modern=out.nflMargins.eras.filter(e=>!e.era.startsWith("2003"));
const fallback={};for(let n=1;n<=24;n++){const w=modern.reduce((a,e)=>a+e.favoriteGames,0);fallback[n]=Number((modern.reduce((a,e)=>a+(e.favorite?.[n]??0)*e.favoriteGames,0)/w).toFixed(2));}
out.pointValueFallback={source:"rounders-fitted: favorite margin share 2015-2026, used only where the book value is not in the recording",values:fallback};

// 2. Three-way walk-forward comparisons.
const PLAN={NFL:{since:"2019-07-01",champion:"ensemble",weeks:60,diagnostic:true},NBA:{since:"2022-10-01",champion:"power-v3",weeks:75,diagnostic:false}};
for(const [sport,p] of Object.entries(PLAN)){
 const g=await games(sport,p.since);
 const lines=await rpc("rounders_tmp_export_lines",{p_sport:sport},"starts_at.asc,home.asc");
 const rows=g.map(x=>({date:x.date,team:x.home,opponent:x.away,teamScore:x.homeScore,opponentScore:x.awayScore,location:x.neutral?"neutral":"home"}));
 const odds=lines.map(l=>({date:new Date(l.starts_at).toISOString(),home:l.home,away:l.away,
  openSpreadHome:l.open_spread_home===null?null:Number(l.open_spread_home),closeSpreadHome:l.close_spread_home===null?null:Number(l.close_spread_home),
  closeHomeMoneyline:l.close_home_ml===null?null:Math.round(Number(l.close_home_ml)),closeAwayMoneyline:l.close_away_ml===null?null:Math.round(Number(l.close_away_ml))}));
 const t=Date.now();
 const asOf=new Date(Date.parse(rows.at(-1).date)+86400000);
 const rep=compareModels(rows,sport,asOf,p.champion,{maxWeeks:p.weeks,odds,diagnostic:p.diagnostic,pointFallback:fallback});
 out[sport]={archiveGames:rows.length,linesRows:odds.length,seconds:Math.round((Date.now()-t)/1000),...rep};
 console.log(`=== ${sport}: ${rep.evaluatedGames} games, ${rep.evaluatedWeeks} weeks, ${rep.from} to ${rep.through}`);
}
console.log("RESULT_JSON_START");console.log(JSON.stringify(out));console.log("RESULT_JSON_END");
