"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {SPORT_LABEL,kickoff,pct,signed,type ProductSport} from "../lib/clientTypes";
import {authHeaders} from "../lib/clientAuth";
import {nickname,team} from "../lib/teams";
import {Badge,outcome,sideLine,type BoardGame} from "./Board";
import PlayerProps from "./PlayerProps";

type Detail=BoardGame&{
 models:Array<{model:string;label:string;spreadHome:number;total:number;homeProb:number;pick:string}>;
 open:{spreadHome:number|null}|null;
 shop:Array<{book:string;spreadHome:number|null;spreadPrice:number|null;total:number|null;overPrice:number|null;underPrice:number|null;homeMl:number|null;awayMl:number|null}>;
};
const price=(x:number|null)=>x===null?"—":x>0?"+"+x:String(x);
const best=(xs:Array<number|null>)=>{const v=xs.filter((x):x is number=>x!==null);return v.length?Math.max(...v):null;};
export default function GameDetail({sport,eventId}:{sport:ProductSport;eventId:string}){
 const [g,setG]=useState<Detail|null>(null),[error,setError]=useState("");
 useEffect(()=>{
  const c=new AbortController();
  fetch(`/api/board?sport=${sport}&event=${eventId}`,{signal:c.signal,headers:authHeaders(),cache:"no-store"})
   .then(async r=>{const x=await r.json();if(c.signal.aborted)return;if(!x.ready)setError(x.reason||"This game is unavailable.");else setG(x.game as Detail)})
   .catch(()=>{if(!c.signal.aborted)setError("This game is unavailable right now.")});
  return()=>c.abort();
 },[sport,eventId]);
 if(error)return <><Back sport={sport}/><p className="empty">{error}</p></>;
 if(!g)return <><Back sport={sport}/><div className="gameHero skeleton"/></>;
 const p=g.picks,ml=p.moneyline;
 const homeP=ml?(ml.side==="home"?ml.prob:1-ml.prob):0.5;
 const done=g.status==="graded"&&g.final;
 const lockedLines=g.locked.includes("spread"),lockedMarket=g.locked.includes("market");
 const tag=(r:ReturnType<typeof outcome>)=>r?<span className={"pickMark "+r}>{r==="win"?"Won":r==="loss"?"Lost":"Push"}</span>:null;
 const bestHomeMl=best(g.shop.map(s=>s.homeMl)),bestAwayMl=best(g.shop.map(s=>s.awayMl));
 return <>
  <Back sport={sport}/>
  <section className="gameHero">
   <p className="eyebrow">{SPORT_LABEL[sport]} · {done?"FINAL":kickoff(g.startsAt)}{g.neutral?" · NEUTRAL SITE":""}</p>
   <div className="ghTeams">
    {(["away","home"] as const).map(side=>{const name=side==="home"?g.home:g.away;const prob=side==="home"?homeP:1-homeP;
     return <div key={side} className={"ghTeam"+(ml?.side===side?" fav":"")}>
      <Badge sport={sport} name={name}/><b>{nickname(name,sport)}</b><small>{side==="home"&&!g.neutral?"Home":side==="away"&&!g.neutral?"Away":""}</small>
      <strong>{done?(side==="home"?g.final!.home:g.final!.away):pct(prob,0)}</strong>
     </div>;})}
   </div>
   <div className="probTrack big"><i style={{width:(1-homeP)*100+"%",background:team(sport,g.away).color}}/><i style={{width:homeP*100+"%",background:team(sport,g.home).color}}/></div>
   <p className="fine">Locked {new Date(g.lockedAt).toLocaleString()} and never edited.{g.market?` Market line: ${g.market.source}, ${new Date(g.market.capturedAt).toLocaleString([],{hour:"numeric",minute:"2-digit"})}.`:""}</p>
  </section>

  <section className="block">
   <div className="blockHead"><h2>Our picks</h2>{p.play?<span className="chip warnChip">PLAY</span>:null}</div>
   <div className="marketCards">
    <article className={"marketCard"+(p.strong?" play":"")}>
     <small>Moneyline</small>
     <b>{ml?`${nickname(ml.side==="home"?g.home:g.away,sport)}`:"—"}</b>
     <strong>{ml?pct(ml.prob,0):"—"}</strong>
     <span>{ml?`to win · ${ml.model==="gametime-v1"?"game-time pick":ml.model==="blend-v1"?"our number + market":"model"}`:""}</span>
     {tag(outcome(g,"moneyline"))}
    </article>
    <article className={"marketCard"+(p.spread?.play?" play":"")}>
     <small>Spread</small>
     {lockedLines?<a className="proTag" href="/pricing">PRO</a>:<>
     <b>{p.spread?`${nickname(p.spread.side==="home"?g.home:g.away,sport)} ${signed(sideLine(p.spread.line,p.spread.side))}`:"—"}</b>
     <strong>{p.spread?pct(p.spread.prob,0):"—"}</strong>
     <span>{p.spread?`to cover · our line ${signed(sideLine(p.spread.ourLine,p.spread.side))} · ${p.spread.edge} pt${p.spread.edge===1?"":"s"} off`:"No line captured"}</span></>}
     {tag(outcome(g,"spread"))}
    </article>
    <article className={"marketCard"+(p.total?.play?" play":"")}>
     <small>Total</small>
     {lockedLines?<a className="proTag" href="/pricing">PRO</a>:<>
     <b>{p.total?`${p.total.side==="over"?"Over":"Under"} ${p.total.line}`:"—"}</b>
     <strong>{p.total?pct(p.total.prob,0):"—"}</strong>
     <span>{p.total?`our total ${p.total.ourTotal} · ${p.total.edge} off`:"No line captured"}</span></>}
     {tag(outcome(g,"total"))}
    </article>
   </div>
  </section>

  {g.outs.home.length+g.outs.away.length?<section className="block">
   <div className="blockHead"><h2>Injuries</h2><span className="chip">OUT / DOUBTFUL</span></div>
   <div className="outList">{(["away","home"] as const).map(side=>{const list=g.outs[side];const name=side==="home"?g.home:g.away;
    return list.length?<div key={side}><b>{nickname(name,sport)}</b><span>{list.join(", ")}</span></div>:null;})}</div>
   <p className="fine">From the latest league injury report. The game-time pick (made 10-75 minutes before start) is locked after this news; the market line already reflects it.</p>
  </section>:null}

  {sport==="NBA"?<PlayerProps eventId={eventId}/>:null}

  {g.models.length?<section className="block">
   <div className="blockHead"><h2>What each model says</h2><span className="chip">{g.models.filter(m=>m.pick===(ml?.side==="home"?g.home:g.away)).length} OF {g.models.length} AGREE</span></div>
   <div className="tableWrap"><table className="scoreTable">
    <thead><tr><th>Model</th><th>Winner</th><th>Line</th><th>Total</th></tr></thead>
    <tbody>{g.models.map(m=><tr key={m.model}><td>{m.label}</td><td>{nickname(m.pick,sport)} <small>{pct(Math.max(m.homeProb,1-m.homeProb),0)}</small></td>
     <td>{team(sport,g.home).abbr} {signed(m.spreadHome)}</td><td>{m.total}</td></tr>)}</tbody>
   </table></div>
  </section>:null}

  <section className="block">
   <div className="blockHead"><h2>Line shop</h2>{lockedMarket?<a className="proTag" href="/pricing">EDGE</a>:null}</div>
   {lockedMarket?<p className="empty">Market lines and the line shop are part of Rounders Edge.</p>:<>
   <div className="statStrip">
    <div><small>Market spread</small><strong>{g.market?.spreadHome!=null?`${team(sport,g.home).abbr} ${signed(g.market.spreadHome)}`:"—"}</strong><span>{g.open?.spreadHome!=null?`opened ${signed(g.open.spreadHome)}`:g.market?.source??""}</span></div>
    <div><small>Market total</small><strong>{g.market?.total??"—"}</strong><span>{g.market?.source??""}</span></div>
    <div><small>Market win %</small><strong>{g.market?.homeProb!=null?pct(g.market.homeProb,0):"—"}</strong><span>{nickname(g.home,sport)}, no vig</span></div>
   </div>
   {g.shop.length?<div className="tableWrap"><table className="scoreTable shop">
    <thead><tr><th>Book</th><th>{team(sport,g.home).abbr} spread</th><th>Total</th><th>{team(sport,g.away).abbr} ML</th><th>{team(sport,g.home).abbr} ML</th></tr></thead>
    <tbody>{g.shop.map(s=><tr key={s.book}><td>{s.book}</td>
     <td>{s.spreadHome===null?"—":`${signed(s.spreadHome)} (${price(s.spreadPrice)})`}</td>
     <td>{s.total===null?"—":`${s.total} (o${price(s.overPrice)} / u${price(s.underPrice)})`}</td>
     <td className={s.awayMl!==null&&s.awayMl===bestAwayMl?"bestPrice":""}>{price(s.awayMl)}</td>
     <td className={s.homeMl!==null&&s.homeMl===bestHomeMl?"bestPrice":""}>{price(s.homeMl)}</td></tr>)}</tbody>
   </table></div>:<p className="fine">Per-book prices appear here once the multi-book odds feed is on. Until then the market line above is the one our pick was locked against.</p>}
   </>}
  </section>
 </>;
}
function Back({sport}:{sport:ProductSport}){
 return <p className="backLink"><Link href={`/?sport=${sport}`}>‹ {SPORT_LABEL[sport]} board</Link></p>;
}
