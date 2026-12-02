// Three-way walk-forward comparison (champion vs Walters-inspired vs hybrid) on real archived games.
// Reads public final scores and captured lines through read-only RPCs; prints JSON. No writes.
import {compareModels} from "../lib/engine/walters/compare.ts";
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
const PLAN={NFL:{since:"2019-07-01",champion:"ensemble",weeks:60},NBA:{since:"2022-10-01",champion:"power-v3",weeks:75}};
const out={};
for(const [sport,p] of Object.entries(PLAN)){
 const games=await rpc("rounders_tmp_export_games",{p_sport:sport,p_since:p.since},"occurred_at.asc,home.asc");
 const lines=await rpc("rounders_tmp_export_lines",{p_sport:sport},"starts_at.asc,home.asc");
 const rows=games.map(g=>({date:new Date(g.occurred_at).toISOString(),team:g.home,opponent:g.away,teamScore:g.home_score,opponentScore:g.away_score,location:g.neutral?"neutral":"home"}));
 const odds=lines.map(l=>({date:new Date(l.starts_at).toISOString(),home:l.home,away:l.away,
  openSpreadHome:l.open_spread_home===null?null:Number(l.open_spread_home),closeSpreadHome:l.close_spread_home===null?null:Number(l.close_spread_home),
  closeHomeMoneyline:l.close_home_ml===null?null:Math.round(Number(l.close_home_ml)),closeAwayMoneyline:l.close_away_ml===null?null:Math.round(Number(l.close_away_ml))}));
 const t=Date.now();
 const asOf=new Date(Date.parse(rows.at(-1).date)+86400000);
 const rep=compareModels(rows,sport,asOf,p.champion,{maxWeeks:p.weeks,odds});
 out[sport]={archiveGames:rows.length,linesRows:odds.length,seconds:Math.round((Date.now()-t)/1000),...rep};
 console.log(`=== ${sport}: ${rep.evaluatedGames} games, ${rep.evaluatedWeeks} weeks, ${rep.from} to ${rep.through}`);
}
console.log("RESULT_JSON_START");console.log(JSON.stringify(out));console.log("RESULT_JSON_END");
