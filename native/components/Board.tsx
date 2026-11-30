"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {SLATE,SPORT_LABEL,OFFSEASON,kickoff,pct,signed,type ProductSport} from "../lib/clientTypes";
import {authHeaders} from "../lib/clientAuth";
import {nickname,onColor,team} from "../lib/teams";

export type Picks={
 moneyline:{side:"home"|"away";prob:number;model:string}|null;
 spread:{side:"home"|"away";line:number;prob:number;ourLine:number;edge:number;play:boolean}|null;
 total:{side:"over"|"under";line:number;prob:number;ourTotal:number;edge:number;play:boolean}|null;
 strong:boolean;play:boolean;
};
export type BoardGame={eventId:string;startsAt:string;home:string;away:string;neutral:boolean;status:"pending"|"graded"|"void";
 final:{home:number;away:number}|null;lockedAt:string;picks:Picks;
 market:{spreadHome:number|null;total:number|null;homeProb:number|null;source:string;capturedAt:string}|null;
 outs:{home:string[];away:string[]};locked:string[]};
type BoardData={ready:boolean;reason?:string;championLabel?:string;games:BoardGame[];notes?:string[];plan?:string};

export function Badge({sport,name,size}:{sport:string;name:string;size?:"sm"}){
 const t=team(sport,name);
 return <span className={"teamBadge"+(size?" "+size:"")} style={{background:t.color,color:onColor(t.color)}} aria-hidden="true">{t.abbr}</span>;
}
/** Spread for one side, from the home line. */
export const sideLine=(homeLine:number,side:"home"|"away")=>side==="home"?homeLine:-homeLine;
/** Win/loss/push of a market pick once the final is in. */
export function outcome(g:BoardGame,market:"moneyline"|"spread"|"total"):"win"|"loss"|"push"|null{
 if(!g.final)return null;const m=g.final.home-g.final.away,t=g.final.home+g.final.away;
 if(market==="moneyline"){const p=g.picks.moneyline;if(!p||m===0)return null;return (m>0)===(p.side==="home")?"win":"loss";}
 if(market==="spread"){const p=g.picks.spread;if(!p)return null;const c=m+p.line;if(c===0)return "push";return (c>0)===(p.side==="home")?"win":"loss";}
 const p=g.picks.total;if(!p)return null;if(t===p.line)return "push";return (t>p.line)===(p.side==="over")?"win":"loss";
}
function Mark({r}:{r:ReturnType<typeof outcome>}){
 return r?<span className={"pickMark "+r} aria-label={r}>{r==="win"?"W":r==="loss"?"L":"P"}</span>:null;
}
function Cell({label,main,sub,prob,play,r,lockedTo}:{label:string;main:string;sub?:string;prob?:number;play?:boolean;r?:ReturnType<typeof outcome>;lockedTo?:boolean}){
 return <div className={"pickCell"+(play?" play":"")}>
  <small>{label}{play?<i className="playDot" title="Play: past the edge threshold"/>:null}</small>
  {lockedTo?<a href="/pricing" className="proTag">PRO</a>:<b>{main}</b>}
  {!lockedTo&&prob!==undefined?<span className="cellProb">{pct(prob,0)}{sub?<em> · {sub}</em>:null}</span>:!lockedTo&&sub?<span className="cellProb"><em>{sub}</em></span>:null}
  {r?<Mark r={r}/>:null}
 </div>;
}
export function GameRow({sport,g}:{sport:ProductSport;g:BoardGame}){
 const p=g.picks,ml=p.moneyline;
 const pickTeam=ml?(ml.side==="home"?g.home:g.away):null;
 const lockedLines=g.locked.includes("spread");
 const done=g.status==="graded"&&g.final;
 return <Link className={"boardRow"+(p.play?" isPlay":"")} href={`/game/${sport.toLowerCase()}/${g.eventId}`}>
  <div className="brHead">
   <span>{done?"Final":kickoff(g.startsAt)}</span>
   <span className="brTags">{p.strong?<span className="chip">STRONG</span>:null}{p.spread?.play||p.total?.play?<span className="chip warnChip">EDGE</span>:null}
    {g.outs.home.length+g.outs.away.length?<span className="chip outChip" title={[...g.outs.away,...g.outs.home].join(", ")}>{g.outs.home.length+g.outs.away.length} OUT</span>:null}</span>
  </div>
  <div className="brTeams">
   <span className={"brTeam"+(ml?.side==="away"?" fav":"")}><Badge sport={sport} name={g.away} size="sm"/>{nickname(g.away,sport)}{done?<b>{g.final!.away}</b>:null}</span>
   <span className={"brTeam"+(ml?.side==="home"?" fav":"")}><Badge sport={sport} name={g.home} size="sm"/>{nickname(g.home,sport)}{done?<b>{g.final!.home}</b>:null}</span>
  </div>
  <div className="brPicks">
   <Cell label="Moneyline" main={pickTeam?team(sport,pickTeam).abbr:"—"} prob={ml?.prob} play={p.strong} r={outcome(g,"moneyline")}/>
   <Cell label="Spread" lockedTo={lockedLines} main={p.spread?`${team(sport,p.spread.side==="home"?g.home:g.away).abbr} ${signed(sideLine(p.spread.line,p.spread.side))}`:"—"}
    prob={p.spread?.prob} sub={p.spread?`ours ${signed(sideLine(p.spread.ourLine,p.spread.side))}`:undefined} play={p.spread?.play} r={outcome(g,"spread")}/>
   <Cell label="Total" lockedTo={lockedLines} main={p.total?`${p.total.side==="over"?"O":"U"} ${p.total.line}`:"—"}
    prob={p.total?.prob} sub={p.total?`ours ${p.total.ourTotal}`:undefined} play={p.total?.play} r={outcome(g,"total")}/>
  </div>
 </Link>;
}
export default function Board({sport}:{sport:ProductSport}){
 const [d,setD]=useState<BoardData|null>(null),[error,setError]=useState(""),[playsOnly,setPlaysOnly]=useState(false);
 useEffect(()=>{
  const c=new AbortController();setD(null);setError("");
  fetch("/api/board?sport="+sport,{signal:c.signal,headers:authHeaders(),cache:"no-store"})
   .then(async r=>{const x=await r.json() as BoardData;if(!c.signal.aborted)setD(x)})
   .catch(()=>{if(!c.signal.aborted)setError("The board is unavailable right now.")});
  return()=>c.abort();
 },[sport]);
 const now=Date.now();
 const games=useMemo(()=>(d?.games||[]).filter(g=>!playsOnly||g.picks.play),[d,playsOnly]);
 const top=useMemo(()=>(d?.games||[]).filter(g=>g.status==="pending"&&Date.parse(g.startsAt)>now&&g.picks.play)
  .sort((a,b)=>(b.picks.moneyline?.prob??0)-(a.picks.moneyline?.prob??0)).slice(0,6),[d,now]);
 const locked=d?.games.some(g=>g.locked.includes("spread"));
 return <section className="block" id="predictions">
  <div className="blockHead"><h2>{SLATE[sport]==="daily"?"Today's board":"This week's board"}</h2>
   <div className="headTools">
    <button className={"toggle"+(playsOnly?" on":"")} aria-pressed={playsOnly} onClick={()=>setPlaysOnly(!playsOnly)}>Plays only</button>
    <a className="toolLink" href={`/sheet/${sport.toLowerCase()}`}>Picks sheet</a>
   </div></div>
  {top.length?<div className="topPlays" aria-label="Top plays">{top.map(g=>{const ml=g.picks.moneyline!;const t=ml.side==="home"?g.home:g.away;
   return <Link key={g.eventId} className="playCard" href={`/game/${sport.toLowerCase()}/${g.eventId}`}>
    <small>{kickoff(g.startsAt)}</small>
    <b>{nickname(t,sport)} ML</b>
    <span className="muted">{nickname(g.away,sport)} @ {nickname(g.home,sport)}</span>
    <div className="probTrack"><i style={{width:ml.prob*100+"%",background:"var(--accent)"}}/></div>
    <span className="playFoot"><strong>{pct(ml.prob,0)}</strong>{g.picks.spread?.play?` · spread edge ${g.picks.spread.edge}`:g.picks.total?.play?` · total edge ${g.picks.total.edge}`:""}</span>
   </Link>;})}</div>:null}
  {error?<p className="empty">{error}</p>:!d?<div className="boardList">{[0,1,2,3].map(i=><div key={i} className="boardRow skeleton"/>)}</div>:
   !d.ready?<p className="empty">{d.reason||"The board is not available yet."}</p>:
   !d.games.length?<p className="empty">No {SPORT_LABEL[sport]} games locked yet. {SLATE[sport]==="weekly"?"The week's slate locks on Tuesday morning.":OFFSEASON[sport]??"Picks lock up to a day before each game, checked every hour."}</p>:
   !games.length?<p className="empty">No plays on this slate yet. Turn off “Plays only” to see every pick.</p>:
   <div className="boardList">{games.map(g=><GameRow key={g.eventId} sport={sport} g={g}/>)}</div>}
  {locked?<a className="upsell" href="/pricing"><b>See every spread and total pick with its probability</b><span>Rounders Pro · $19.99/mo ›</span></a>:null}
  <p className="fine">{d?.notes?.join(" ")??"Picks are locked before each game and never edited."}{d?.championLabel?` Live model: ${d.championLabel}.`:""}</p>
 </section>;
}
