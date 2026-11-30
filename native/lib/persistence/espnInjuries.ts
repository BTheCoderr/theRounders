import {rest} from "./history";
import {fetchEspnInjuries} from "../results/espnInjuries";
import type {Sport} from "../sports";

/** Log ESPN's current injury report (first seen / last seen per status change). Internal use only. */
export async function saveEspnInjuries(sport:Sport,now=new Date()){
 const list=await fetchEspnInjuries(sport);
 const seen=now.toISOString();
 const rows=list.map(i=>({sport,provider:"espn",player_id:i.playerId,player_name:i.name,team:i.team,position:i.position,
  status:i.status,description:i.description,return_date:i.returnDate,reported_at:i.reportedAt,report_hash:i.hash,last_seen_at:seen}));
 for(let k=0;k<rows.length;k+=200)
  await rest("rounders_injury_reports?on_conflict=sport,provider,player_id,report_hash",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(rows.slice(k,k+200))});
 return rows.length;
}
/** Players listed out or doubtful for a team right now (latest report within 6 hours). */
export async function currentOuts(sport:Sport,now=new Date()):Promise<Map<string,string[]>>{
 const since=new Date(now.getTime()-6*3600000).toISOString();
 const r=await rest(`rounders_injury_reports?select=player_name,team,status&sport=eq.${sport}&provider=eq.espn&last_seen_at=gte.${encodeURIComponent(since)}&limit=3000`);
 const out=new Map<string,string[]>();
 for(const x of await r.json() as Array<{player_name:string;team:string|null;status:string}>){
  if(!x.team||!/^(out|doubtful)/i.test(x.status))continue;
  const l=out.get(x.team)||[];if(!l.includes(x.player_name))l.push(x.player_name);out.set(x.team,l);
 }
 return out;
}
