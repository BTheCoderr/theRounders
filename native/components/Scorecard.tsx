"use client";
import {useEffect,useState} from "react";
import {num,pct} from "../lib/clientTypes";
import type {Sport} from "../lib/sports";

type Rec={wins:number;losses:number;pushes:number;winRate:number|null};
type Score={label:string;games:number;su:{wins:number;losses:number;winRate:number|null};ats:Rec|null;ou:Rec|null;brier:number|null;mae:number|null};
type Data={ready:boolean;games:number;models:Score[];market:Score;gametime?:{games:number;models:Score[]}};
const rec=(r:Rec|null)=>r?<>{r.wins}-{r.losses}{r.pushes?`-${r.pushes}`:""} <small>{pct(r.winRate,1)}</small></>:"—";
function Table({rows}:{rows:Score[]}){
 return <div className="tableWrap"><table className="scoreTable">
  <thead><tr><th>Model</th><th>Moneyline</th><th>Spread</th><th>Over/under</th><th>Brier</th><th>Avg miss</th></tr></thead>
  <tbody>{rows.map(r=><tr key={r.label}><td>{r.label}</td>
   <td>{r.su.wins}-{r.su.losses} <small>{pct(r.su.winRate,1)}</small></td>
   <td>{rec(r.ats)}</td><td>{rec(r.ou)}</td>
   <td>{num(r.brier,3)}</td><td>{num(r.mae,1)}</td></tr>)}</tbody>
 </table></div>;
}
export default function Scorecard({sport}:{sport:Sport}){
 const [d,setD]=useState<Data|null>(null);
 useEffect(()=>{const c=new AbortController();setD(null);
  fetch("/api/scorecard?sport="+sport,{signal:c.signal}).then(r=>r.json()).then((x:Data)=>{if(!c.signal.aborted&&x.ready)setD(x)}).catch(()=>{});
  return()=>c.abort();},[sport]);
 if(!d)return null;
 return <section className="block">
  <div className="blockHead"><h2>{sport} model scorecard</h2><span className="chip free">SAME GAMES</span></div>
  {!d.games?<p className="empty">The head-to-head starts once games with both picks and a captured line are graded.</p>:<>
  <p className="fine">{d.games} graded games where every model locked a pick and a line was captured. Spread and over/under need 52.4% to break even at -110.</p>
  <Table rows={[...d.models,d.market]}/></>}
  {d.gametime&&d.gametime.games?<>
   <h3 className="subHead">Game-time picks vs the early pick</h3>
   <p className="fine">{d.gametime.games} graded games with a pick locked 10-75 minutes before start, after injury news.</p>
   <Table rows={d.gametime.models}/></>:null}
 </section>;
}
