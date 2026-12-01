"use client";
import {useEffect,useMemo,useState} from "react";
import {authHeaders} from "../lib/clientAuth";
import {pct,kickoff} from "../lib/clientTypes";
import {nickname} from "../lib/teams";

type Stat="pts"|"reb"|"ast"|"fg3m"|"pra";
type Prop={event_id:string;starts_at:string;home:string;away:string;team:string;player_id:string;player_name:string;stat:Stat;
 projected_minutes:number;projection:number;line:number|null;over_probability:number|null;actual:number|null;result:string|null};
type Rec={graded:number;mae:number|null;withLine:number;wins:number;losses:number;winRate:number|null};
type Data={ready:boolean;reason?:string;locked:boolean;players:number;props:Prop[];record:Record<Stat,Rec>;notes:string[]};
const STATS:Stat[]=["pts","reb","ast","fg3m","pra"];
const LABEL:Record<Stat,string>={pts:"PTS",reb:"REB",ast:"AST",fg3m:"3PM",pra:"PRA"};
const n=(x:number|string)=>Number(x).toFixed(1);

/** NBA player props: one row per player, a column per stat (projection, and line + over % when captured). */
export default function PlayerProps({eventId,showRecord=false}:{eventId?:string;showRecord?:boolean}){
 const [d,setD]=useState<Data|null>(null),[error,setError]=useState("");
 useEffect(()=>{const c=new AbortController();
  fetch("/api/props"+(eventId?"?event="+eventId:""),{signal:c.signal,headers:authHeaders(),cache:"no-store"}).then(r=>r.json())
   .then((x:Data)=>{if(c.signal.aborted)return;if(!x.ready)setError(x.reason||"Props are unavailable.");else setD(x);}).catch(()=>{if(!c.signal.aborted)setError("Props are unavailable right now.");});
  return()=>c.abort();},[eventId]);
 const games=useMemo(()=>{
  const by=new Map<string,{game:Prop;players:Map<string,{name:string;team:string;minutes:number;stats:Partial<Record<Stat,Prop>>}>}>();
  for(const p of d?.props||[]){
   let g=by.get(p.event_id);if(!g){g={game:p,players:new Map()};by.set(p.event_id,g);}
   let pl=g.players.get(p.player_id);if(!pl){pl={name:p.player_name,team:p.team,minutes:Number(p.projected_minutes),stats:{}};g.players.set(p.player_id,pl);}
   pl.stats[p.stat]=p;
  }
  return [...by.values()];
 },[d]);
 if(error)return eventId?null:<p className="empty">{error}</p>;
 if(!d)return eventId?null:<div className="boardRow skeleton"/>;
 const rec=STATS.filter(s=>d.record[s]?.graded);
 return <section className="block">
  <div className="blockHead"><h2>Player props</h2><span className="chip">NBA · BETA</span></div>
  {showRecord&&rec.length?<div className="statStrip">{rec.map(s=>{const r=d.record[s];return <div key={s}><small>{LABEL[s]}</small>
   <strong>{r.withLine?`${r.wins}-${r.losses}`:n(r.mae??0)}</strong><span>{r.withLine?`${pct(r.winRate,1)} vs lines`:`avg miss · ${r.graded} graded`}</span></div>;})}</div>:null}
  {d.locked?<a className="upsell" href="/pricing"><b>{d.players?`${d.players} player projections locked`:"NBA player props"}: points, rebounds, assists, threes and PRA</b><span>Rounders Pro ›</span></a>:
   !games.length?<p className="empty">No props locked yet. They lock up to a day before tip-off once enough box scores are in.</p>:
   games.map(({game,players})=><div key={game.event_id} className="tableWrap" style={{marginBottom:12}}>
    {!eventId?<p className="fine" style={{margin:"10px 12px 0"}}><b>{nickname(game.away,"NBA")} @ {nickname(game.home,"NBA")}</b> · {kickoff(game.starts_at)}</p>:null}
    <table className="scoreTable"><thead><tr><th>Player</th><th>MIN</th>{STATS.map(s=><th key={s}>{LABEL[s]}</th>)}</tr></thead>
     <tbody>{[...players.values()].sort((a,b)=>b.minutes-a.minutes).map(p=><tr key={p.name}><td>{p.name}<small> {nickname(p.team,"NBA")}</small></td><td>{n(p.minutes)}</td>
      {STATS.map(s=>{const x=p.stats[s];if(!x)return <td key={s}>—</td>;
       return <td key={s}><b>{n(x.projection)}</b>{x.line!==null&&x.over_probability!==null?<small> {Number(x.over_probability)>=0.5?"O":"U"}{x.line} {pct(Math.max(Number(x.over_probability),1-Number(x.over_probability)),0)}</small>:null}
        {x.actual!==null?<small className={x.result==="over"?"pos":x.result==="under"?"neg":""}> · {x.actual}</small>:null}</td>;})}</tr>)}</tbody></table></div>)}
  <p className="fine">{d.notes.join(" ")}</p>
 </section>;
}
