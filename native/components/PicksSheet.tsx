"use client";
import {useEffect,useState} from "react";
import {SPORT_NAME,kickoff,pct,signed,type ProductSport} from "../lib/clientTypes";
import {authHeaders} from "../lib/clientAuth";
import {nickname} from "../lib/teams";
import {sideLine,type BoardGame} from "./Board";

/** Printable one-sport pick sheet: who we pick in every market, our line next to the market's. */
export default function PicksSheet({sport}:{sport:ProductSport}){
 const [games,setGames]=useState<BoardGame[]|null>(null),[error,setError]=useState("");
 useEffect(()=>{
  fetch("/api/board?sport="+sport,{headers:authHeaders(),cache:"no-store"}).then(r=>r.json())
   .then(x=>{if(!x.ready)setError(x.reason||"Unavailable");else setGames((x.games as BoardGame[]).filter(g=>g.status==="pending"&&Date.parse(g.startsAt)>Date.now()))})
   .catch(()=>setError("The picks sheet is unavailable right now."));
 },[sport]);
 const nm=(n:string)=>nickname(n,sport);
 return <section className="sheet">
  <div className="sheetHead">
   <div><p className="eyebrow">THE ROUNDERS · PICKS SHEET</p><h1>{SPORT_NAME[sport]}</h1><p className="muted">{new Date().toLocaleDateString([],{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</p></div>
   <button className="printBtn" onClick={()=>window.print()}>Save as PDF</button>
  </div>
  {error?<p className="empty">{error}</p>:!games?<p className="muted">Loading…</p>:!games.length?<p className="empty">No upcoming locked games.</p>:
  <table className="sheetTable">
   <thead><tr><th>Game</th><th>Moneyline</th><th>Spread (ours · market)</th><th>Total (ours · market)</th></tr></thead>
   <tbody>{games.map(g=>{const p=g.picks;const ml=p.moneyline;
    return <tr key={g.eventId} className={p.play?"play":""}>
     <td><b>{nm(g.away)} @ {nm(g.home)}</b><small>{kickoff(g.startsAt)}</small></td>
     <td>{ml?<><b>{nm(ml.side==="home"?g.home:g.away)}</b> {pct(ml.prob,0)}{p.strong?<em> STRONG</em>:null}</>:"—"}</td>
     <td>{p.spread?<><b>{nm(p.spread.side==="home"?g.home:g.away)} {signed(sideLine(p.spread.line,p.spread.side))}</b> {pct(p.spread.prob,0)}<small>ours {signed(sideLine(p.spread.ourLine,p.spread.side))} · mkt {signed(sideLine(p.spread.line,p.spread.side))}{p.spread.play?" · EDGE":""}</small></>:g.locked.includes("spread")?"Pro":"—"}</td>
     <td>{p.total?<><b>{p.total.side==="over"?"Over":"Under"} {p.total.line}</b> {pct(p.total.prob,0)}<small>ours {p.total.ourTotal} · mkt {p.total.line}{p.total.play?" · EDGE":""}</small></>:g.locked.includes("total")?"Pro":"—"}</td>
    </tr>;})}</tbody>
  </table>}
  <p className="fine">Picks are locked before each game and never edited; the market line is the one captured when the pick locked. Highlighted rows are plays: a 70%+ moneyline, or a spread or total where our number is past a threshold fixed in advance. Probabilities are estimates, not guarantees.</p>
 </section>;
}
