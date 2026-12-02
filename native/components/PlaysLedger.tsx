"use client";
import {useEffect,useState} from "react";

type Sum={graded:number;wins:number;losses:number;pushes:number;winRate:number|null;unitsStaked?:number;unitsWon?:number;roi?:number|null;clvGames:number;avgClv:number|null;beatClose:number|null};
type Play={sport:string;event_id:string;starts_at:string;home:string;away:string;method:string;projected_margin:number;line_spread_home:number;side:"home"|"away";edge:number;
 stars:number|null;units:number;close_spread_home:number|null;clv_points:number|null;final_home:number|null;final_away:number|null;ats_result:string|null;units_won:number|null};
type Data={ready:boolean;reason?:string;record:{overall:{allPicks:Sum;plays:Sum};bySport:Record<string,{allPicks:Sum;plays:Sum}>};plays:Play[];notes:string[]};
const pct=(x:number|null)=>x===null?"—":(x*100).toFixed(1)+"%";
const sgn=(x:number|null|undefined,d=2)=>x===null||x===undefined?"—":(x>0?"+":"")+Number(x).toFixed(d);
const line=(p:Play)=>{const s=Number(p.line_spread_home);const team=p.side==="home"?p.home:p.away;const v=p.side==="home"?s:-s;return `${team} ${v>0?"+":""}${v}`;};

/** Walters-style plays: only games where our number beat the line by enough, in units. */
export default function PlaysLedger(){
 const [d,setD]=useState<Data|null>(null);
 useEffect(()=>{const c=new AbortController();fetch("/api/plays",{signal:c.signal}).then(r=>r.json()).then(x=>{if(!c.signal.aborted)setD(x)}).catch(()=>{});return ()=>c.abort();},[]);
 if(!d)return <section className="block"><div className="statStrip skeleton"/></section>;
 if(!d.ready)return null;
 const {plays,allPicks}=d.record.overall;
 return <section className="block">
  <div className="blockHead"><h2>Plays vs the line</h2><span className="chip free">FREE</span></div>
  {!allPicks.graded?<div className="emptyRecord"><b>The plays ledger starts with the next graded slate.</b><span>Every official pick is checked against the line shortly before the start and graded against that line.</span></div>:<>
  <div className="statStrip">
   <div><small>Plays</small><strong>{plays.wins}-{plays.losses}{plays.pushes?`-${plays.pushes}`:""}</strong><span>{pct(plays.winRate)} · 52.4% breaks even</span></div>
   <div><small>Units</small><strong>{sgn(plays.unitsWon)}</strong><span>{plays.unitsStaked??0} staked · ROI {plays.roi===null||plays.roi===undefined?"—":sgn((plays.roi??0)*100,1)+"%"}</span></div>
   <div><small>Closing line value</small><strong>{sgn(plays.avgClv)}</strong><span>pts per play · beat the close {pct(plays.beatClose)}</span></div>
   <div><small>Every official pick</small><strong>{allPicks.wins}-{allPicks.losses}{allPicks.pushes?`-${allPicks.pushes}`:""}</strong><span>against the spread · {pct(allPicks.winRate)}</span></div>
   {(Object.entries(d.record.bySport) as Array<[string,{allPicks:Sum;plays:Sum}]>).map(([s,v])=><div key={s}><small>{s} plays</small><strong>{v.plays.wins}-{v.plays.losses}</strong><span>{sgn(v.plays.unitsWon)}u</span></div>)}
  </div>
  {d.plays.length?<ul className="ledger">{d.plays.slice(0,25).map((p:Play)=><li key={p.sport+p.event_id}>
   <div className="lgMain"><span className="lgGame">{p.away} @ {p.home}</span><span className="lgMeta">{p.sport} · {new Date(p.starts_at).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</span></div>
   <div className="lgPick"><small>Play</small><b>{line(p)}</b><span>{p.stars!==null?`${p.stars}★`:`${p.units}u`} · gap {sgn(Math.abs(p.edge),1)} pts{p.clv_points!==null?` · CLV ${sgn(p.clv_points,1)}`:""}</span></div>
   <div className="lgFinal"><small>Final</small><b>{p.final_away===null?"—":`${p.final_away}-${p.final_home}`}</b></div>
   <span className={"lgMark "+(p.ats_result==="win"?"pos":p.ats_result==="loss"?"neg":"")}>{p.ats_result==="win"?"✓":p.ats_result==="loss"?"✗":p.ats_result==="push"?"P":"…"}</span>
  </li>)}</ul>:<p className="empty">No plays have cleared the threshold yet.</p>}
  </>}
  <p className="fine">{d.notes.join(" ")}</p>
 </section>;
}
