import {rest} from "./history";
import {seasonStart} from "../engine/v3";
import {seasonFor} from "../sports";
import {fitInjuryModel,liveInjuryAdjustment,playerValuesAt,type BoxLine,type GameResult,type InjuryModel,type ListedPlayer} from "../engine/playerValues";

const HOUR=3600000;
type BoxDb={event_id:string;game_at:string;team_id:string;team:string;player_id:string;player_name:string;minutes:number|string;pts:number;reb:number;ast:number;stl:number|null;blk:number|null;tov:number|null};
async function seasonBox(now:Date):Promise<BoxLine[]>{
 const since=new Date(seasonStart(seasonFor("NBA",now.getTime()),"NBA")).toISOString(),out:BoxLine[]=[];
 for(let o=0;o<300000;o+=1000){
  const b=await (await rest(`rounders_player_box?select=event_id,game_at,team_id,team,player_id,player_name,minutes,pts,reb,ast,stl,blk,tov&sport=eq.NBA&game_at=gte.${encodeURIComponent(since)}&game_at=lt.${encodeURIComponent(now.toISOString())}&order=game_at.asc,event_id.asc,player_id.asc&limit=1000&offset=${o}`)).json() as BoxDb[];
  for(const x of b)out.push({eventId:x.event_id,gameAt:x.game_at,teamId:x.team_id,team:x.team,playerId:x.player_id,name:x.player_name,minutes:Number(x.minutes),
   pts:x.pts,reb:x.reb,ast:x.ast,stl:x.stl??0,blk:x.blk??0,tov:x.tov??0});
  if(b.length<1000)break;
 }
 return out;
}
async function seasonResults(eventIds:string[]):Promise<GameResult[]>{
 const out:GameResult[]=[];
 for(let i=0;i<eventIds.length;i+=150){
  const b=await (await rest(`rounders_games?select=provider_event_id,occurred_at,home_team_id,away_team_id,home_score,away_score,neutral&sport=eq.NBA&provider_event_id=in.(${eventIds.slice(i,i+150).join(",")})`)).json() as Array<{provider_event_id:string;occurred_at:string;home_team_id:string|null;away_team_id:string|null;home_score:number;away_score:number;neutral:boolean}>;
  for(const g of b)if(g.home_team_id&&g.away_team_id)out.push({eventId:g.provider_event_id,gameAt:g.occurred_at,homeTeamId:g.home_team_id,awayTeamId:g.away_team_id,homeScore:g.home_score,awayScore:g.away_score,neutral:g.neutral});
 }
 return out;
}
/** Daily: refit the NBA injury model walk-forward on this season's box scores and store the result. */
export async function refreshInjuryModel(now=new Date()){
 const lines=await seasonBox(now);
 if(lines.length<2000)return {skipped:"not enough box scores yet ("+lines.length+" lines)"};
 const results=await seasonResults([...new Set(lines.map(l=>l.eventId))]);
 const m=fitInjuryModel(lines,results,now);
 await rest("rounders_injury_model",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({sport:"NBA",method:m.method,k:m.k,games:m.games,test_games:m.testGames,mae_base:m.maeBase,mae_adjusted:m.maeAdjusted,improves:m.improves,fitted_at:m.fittedAt})});
 return m;
}
export async function latestInjuryModel():Promise<InjuryModel|null>{
 const r=await rest(`rounders_injury_model?select=method,k,games,test_games,mae_base,mae_adjusted,improves,fitted_at&sport=eq.NBA&order=fitted_at.desc&limit=1`);
 const x=(await r.json() as Array<{method:string;k:number;games:number;test_games:number;mae_base:number;mae_adjusted:number;improves:boolean;fitted_at:string}>)[0];
 return x?{method:x.method,k:Number(x.k),games:x.games,testGames:x.test_games,maeBase:Number(x.mae_base),maeAdjusted:Number(x.mae_adjusted),improves:x.improves,fittedAt:x.fitted_at}:null;
}
/**
 * Live NBA injury adjustments for upcoming games (home team id -> adjustment), from the latest
 * ESPN report (last 6 hours) and values as of now. Empty when the model has not proven itself.
 */
export async function liveNbaAdjustments(games:ReadonlyArray<{eventId:string;homeTeamId:string;awayTeamId:string}>,now=new Date()){
 let model=await latestInjuryModel();
 // First run (or a stale fit): fit now so injuries count without waiting for the daily job.
 if(!model||Date.now()-Date.parse(model.fittedAt)>36*HOUR){try{await refreshInjuryModel(now);model=await latestInjuryModel();}catch{/* decide without */}}
 const out=new Map<string,ReturnType<typeof liveInjuryAdjustment>&{model:string}>();
 // On by the owner's decision: applied whenever the fit gives a positive conversion, even before it has
 // beaten the unadjusted number. Each play records whether the model was proven at the time.
 if(!model||!(model.k>0)||!games.length)return {model,adjustments:out};
 const [lines,listedRaw]=await Promise.all([seasonBox(now),
  rest(`rounders_injury_reports?select=player_name,team,status&sport=eq.NBA&provider=eq.espn&last_seen_at=gte.${encodeURIComponent(new Date(now.getTime()-6*HOUR).toISOString())}&limit=3000`).then(r=>r.json() as Promise<Array<{player_name:string;team:string|null;status:string}>>)]);
 const values=playerValuesAt(lines,now.getTime());
 const listed:ListedPlayer[]=listedRaw.map(x=>({name:x.player_name,team:x.team||"",status:x.status}));
 for(const g of games)out.set(g.eventId,{...liveInjuryAdjustment(values,g.homeTeamId,g.awayTeamId,listed,model.k),model:`${model.method} k=${model.k} ${model.improves?"proven":"on by owner, not yet proven"} (adj ${model.maeAdjusted} vs base ${model.maeBase} on ${model.testGames})`});
 return {model,adjustments:out};
}
