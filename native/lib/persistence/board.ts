import {listUpcomingPredictions,latestBacktest,type StoredPrediction} from "./predictions";
import {latestLines,openCloseLines,storedQuotes} from "./odds";
import {currentOuts} from "./espnInjuries";
import {championFor} from "../engine/promotion";
import {MODEL_LABELS,SPORT_SETTINGS,type EngineSport,type ModelId} from "../engine/models";
import {marketPicks,type LockedPick,type MarketPick} from "../engine/marketPicks";
import {hasFeature,type PlanId} from "../billing/plans";
import type {MarketQuote} from "../contracts";

/** Models shown side by side on the game page ("what each model says"). */
const COMPARE:ModelId[]=["power-v3","power-v4","ensemble","power-v2","blend-v1","gametime-v1"];
const num=(v:unknown)=>v===null||v===undefined||v===""?null:Number.isFinite(Number(v))?Number(v):null;
const lineSource=(p:string|undefined,books:number)=>p==="espn"?"DraftKings":p==="espn-multi"?`Consensus of ${books} book${books===1?"":"s"}`:`Consensus of ${books} books`;

export type BoardGame={
 eventId:string;startsAt:string;home:string;away:string;neutral:boolean;
 status:"pending"|"graded"|"void";final:{home:number;away:number}|null;lockedAt:string;
 picks:MarketPick;
 market:{spreadHome:number|null;total:number|null;homeProb:number|null;source:string;capturedAt:string}|null;
 outs:{home:string[];away:string[]};
 locked:string[];
};
export type BoardDetail=BoardGame&{
 models:Array<{model:string;label:string;spreadHome:number;total:number;homeProb:number;pick:string}>;
 open:{spreadHome:number|null}|null;
 shop:Array<{book:string;spreadHome:number|null;spreadPrice:number|null;total:number|null;overPrice:number|null;underPrice:number|null;homeMl:number|null;awayMl:number|null}>;
};
function locked(p:StoredPrediction|undefined):LockedPick|null{
 if(!p)return null;
 return {model:p.model_id,margin:p.projected_margin,total:p.projected_total,homeProb:p.home_win_probability,spreadHome:num(p.market_spread_home),marketTotal:num(p.market_total)};
}
/** Strip what the plan does not include, server side. */
function gate(g:BoardGame,plan:PlanId):BoardGame{
 const out={...g,picks:{...g.picks},locked:[] as string[]};
 if(!hasFeature(plan,"predictions.lines")){out.picks.spread=null;out.picks.total=null;out.locked.push("spread","total");}
 if(!hasFeature(plan,"predictions.market")){out.market=null;out.locked.push("market");}
 return out;
}
async function load(sport:EngineSport){
 const champion=championFor(sport);
 const [champ,blend,game,backtest]=await Promise.all([listUpcomingPredictions(sport,champion),listUpcomingPredictions(sport,"blend-v1"),
  listUpcomingPredictions(sport,"gametime-v1"),latestBacktest(sport).catch(()=>null)]);
 const sigmaRow=backtest?.models.find(m=>m.model===champion);
 const sigma=typeof sigmaRow?.sigma==="number"&&sigmaRow.sigma>0?sigmaRow.sigma:SPORT_SETTINGS[sport].marginSigma;
 const ids=champ.map(p=>p.provider_event_id);
 const [lines,outs]=await Promise.all([latestLines(sport,ids).catch(()=>new Map()),currentOuts(sport).catch(()=>new Map<string,string[]>())]);
 const byId=(rows:StoredPrediction[])=>new Map(rows.map(r=>[r.provider_event_id,r]));
 return {champion,champ,blend:byId(blend),game:byId(game),lines,outs,sigma};
}
function build(sport:EngineSport,d:Awaited<ReturnType<typeof load>>,p:StoredPrediction):BoardGame{
 const l=d.lines.get(p.provider_event_id);
 const picks=marketPicks(sport,d.sigma,{champion:locked(p),blend:locked(d.blend.get(p.provider_event_id)),gametime:locked(d.game.get(p.provider_event_id)),
  marketHomeProb:l?num(l.home_win_prob):null});
 return {eventId:p.provider_event_id,startsAt:p.starts_at,home:p.home,away:p.away,neutral:p.neutral,
  status:p.grade_status,final:p.final_home===null||p.final_away===null?null:{home:p.final_home,away:p.final_away},lockedAt:p.predicted_at,
  picks,
  market:l?{spreadHome:num(l.spread_home),total:num(l.total),homeProb:num(l.home_win_prob),source:lineSource(l.provider,l.books),capturedAt:l.captured_at}:null,
  outs:{home:d.outs.get(p.home)||[],away:d.outs.get(p.away)||[]},locked:[]};
}
/** Today's board: every locked game with a pick and a probability in all three markets. */
export async function boardFor(sport:EngineSport,plan:PlanId){
 const d=await load(sport);
 const games=d.champ.map(p=>gate(build(sport,d,p),plan));
 return {sport,champion:d.champion,championLabel:MODEL_LABELS[d.champion],games};
}
/** One game: the board row plus every model's number, the opening line and per-book prices. */
export async function boardGame(sport:EngineSport,eventId:string,plan:PlanId):Promise<BoardDetail|null>{
 const d=await load(sport);
 const p=d.champ.find(x=>x.provider_event_id===eventId);
 if(!p)return null;
 const base=gate(build(sport,d,p),plan);
 const showModels=hasFeature(plan,"predictions.challengers"),showMarket=hasFeature(plan,"predictions.market");
 const models=showModels?(await Promise.all(COMPARE.map(async m=>(await listUpcomingPredictions(sport,m)).find(x=>x.provider_event_id===eventId))))
  .filter((x):x is StoredPrediction=>Boolean(x)).map(x=>({model:x.model_id,label:MODEL_LABELS[x.model_id as ModelId]??x.model_id,
   spreadHome:Number((-x.projected_margin).toFixed(1)),total:Number(x.projected_total.toFixed(1)),homeProb:x.home_win_probability,
   pick:x.home_win_probability>=0.5?x.home:x.away})):[];
 let open:BoardDetail["open"]=null,shop:BoardDetail["shop"]=[];
 if(showMarket){
  try{const oc=(await openCloseLines(sport,[eventId],"espn")).get(eventId);if(oc)open={spreadHome:num(oc.open_spread_home)};}catch{/* optional */}
  // Line shop: licensed per-book prices only (the odds feed). Empty until that feed is switched on.
  try{shop=shopRows((await storedQuotes(sport)).quotes,p);}catch{/* optional */}
 }
 return {...base,models,open,shop};
}
/** Per-book rows for one game from licensed quotes, matched by team names. */
export function shopRows(quotes:readonly MarketQuote[],g:{home:string;away:string}){
 const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
 const same=(a:string,b:string)=>{const x=norm(a),y=norm(b);return x===y||x.endsWith(y)||y.endsWith(x);};
 const mine=quotes.filter(q=>same(q.home,g.home)&&same(q.away,g.away));
 const books=new Map<string,BoardDetail["shop"][number]>();
 for(const q of mine){
  const b=books.get(q.book)??{book:q.book,spreadHome:null,spreadPrice:null,total:null,overPrice:null,underPrice:null,homeMl:null,awayMl:null};
  const home=same(q.selection,q.home),sel=q.selection.toLowerCase();
  if(q.market==="spread"&&home&&q.line!==undefined){b.spreadHome=q.line;b.spreadPrice=q.price;}
  else if(q.market==="total"&&q.line!==undefined){b.total=q.line;if(sel.startsWith("over"))b.overPrice=q.price;else if(sel.startsWith("under"))b.underPrice=q.price;}
  else if(q.market==="moneyline"){if(home)b.homeMl=q.price;else b.awayMl=q.price;}
  books.set(q.book,b);
 }
 return [...books.values()].sort((a,b)=>a.book.localeCompare(b.book));
}
