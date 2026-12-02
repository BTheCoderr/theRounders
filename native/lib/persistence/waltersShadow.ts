import {getVerifiedResearchGames,rest} from "./history";
import {championFor} from "../engine/promotion";
import {compareModels,type OddsRow} from "../engine/walters/compare";
import {WALTERS_VERSION} from "../engine/walters/config";
import type {EngineSport} from "../engine/models";

/**
 * Weekly shadow run: champion vs Walters-inspired vs hybrid, walk-forward, stored for the internal
 * dashboard. Nothing here touches locked picks, public pages or API contracts.
 */
async function capturedLines(sport:EngineSport):Promise<OddsRow[]>{
 const r=await rest(`rounders_odds_open_close?select=starts_at,open_spread_home,close_spread_home,provider,odds_event_id&sport=eq.${sport}&limit=5000`);
 const oc=await r.json() as Array<{starts_at:string;open_spread_home:number|null;close_spread_home:number|null;provider:string;odds_event_id:string}>;
 const meta=await (await rest(`rounders_odds_snapshots?select=odds_event_id,provider,home,away&sport=eq.${sport}&limit=20000`)).json() as Array<{odds_event_id:string;provider:string;home:string;away:string}>;
 const names=new Map(meta.map(m=>[m.provider+"|"+m.odds_event_id,m]));
 return oc.flatMap(o=>{const m=names.get(o.provider+"|"+o.odds_event_id);if(!m)return [];
  return [{date:o.starts_at,home:m.home,away:m.away,openSpreadHome:o.open_spread_home===null?null:Number(o.open_spread_home),
   closeSpreadHome:o.close_spread_home===null?null:Number(o.close_spread_home),closeHomeMoneyline:null,closeAwayMoneyline:null}];});
}
export async function runWaltersShadow(sport:EngineSport,now=new Date()){
 const started=Date.now();
 const archive=await getVerifiedResearchGames(sport);
 // Same window as the production backtest: the evaluation weeks plus two seasons of warm-up.
 const weeks=sport==="NFL"?60:40,since=now.getTime()-(weeks*7+730)*86400000;
 const games=archive.games.filter(g=>Date.parse(g.date)>=since);
 const champion=championFor(sport);
 const odds=await capturedLines(sport).catch(()=>[]);
 const rep=compareModels(games,sport,now,champion,{maxWeeks:weeks,odds,diagnostic:sport==="NFL",budgetMs:Math.max(5000,22000-(Date.now()-started))});
 await rest("rounders_shadow_comparisons",{method:"POST",headers:{Prefer:"return=minimal"},
  body:JSON.stringify({sport,engine_version:WALTERS_VERSION,champion,evaluated_games:rep.evaluatedGames,report:rep})});
 return {sport,evaluated:rep.evaluatedGames,truncated:rep.truncated};
}
export async function latestComparisons(){
 const r=await rest("rounders_shadow_comparisons?select=sport,run_at,engine_version,champion,evaluated_games,report&order=run_at.desc&limit=12");
 return await r.json() as Array<{sport:string;run_at:string;engine_version:string;champion:string;evaluated_games:number;report:unknown}>;
}
