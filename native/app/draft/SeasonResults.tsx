"use client";
import {useEffect,useState} from "react";
import {type simulate} from "./engine";
import styles from "./draft.module.css";
type Result=ReturnType<typeof simulate>;
export default function SeasonResults({result,onFinish,onShare,onReplay,copied}:{result:Result;onFinish:()=>void;onShare:()=>void;onReplay:()=>void;copied:string}){
 const [played,setPlayed]=useState(0);
 const complete=played===82;
 useEffect(()=>{
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timer=window.setInterval(()=>setPlayed(n=>Math.min(82,n+(reduced?82:2))),70);
  return ()=>window.clearInterval(timer);
 },[]);
 useEffect(()=>{if(complete)onFinish()},[complete,onFinish]);
 const wins=result.results.slice(0,played).filter(Boolean).length;
 const losses=played-wins;
 return <section className={styles.selection} aria-label="Season results">
  <div className={styles.panelHead}><h2>{complete?"Season complete":"Simulating season"}</h2><span>{played}/82 GAMES</span></div>
  <div className={styles.record}><small>{complete?"FINAL RECORD":"LIVE RECORD"}</small><strong>{wins}<em>–</em>{losses}</strong><span>{complete?(wins>=70?"Historic season":wins>=55?"Title contender":wins>=42?"Playoff season":"Missed playoffs"):"Your team is on the court"}</span></div>
  <div className={styles.gameGrid} aria-label={wins+" wins and "+losses+" losses"}>{result.results.map((won,i)=><i key={i} title={i<played?"Game "+(i+1)+": "+(won?"Win":"Loss"):"Game "+(i+1)+": Pending"} className={i>=played?styles.pending:won?styles.win:styles.loss}/>)}</div>
  {!complete?<button className={styles.secondary} onClick={()=>setPlayed(82)}>Skip animation <span>→</span></button>:<>
   <div className={styles.postseason} aria-live="polite">
    <div className={styles.panelHead}><h2>Playoff run</h2><span>{result.postseason.champion?"CHAMPIONS":result.postseason.qualified?"ELIMINATED":"NOT QUALIFIED"}</span></div>
    {result.postseason.champion&&<div className={styles.trophy}>★ LEAGUE CHAMPIONS ★</div>}
    {!result.postseason.qualified?<p className={styles.hint}>The fantasy playoff cutoff is 42 wins. Try another lineup.</p>:result.postseason.series.map(s=><div key={s.round} className={styles.series}><div><strong>{s.round}</strong><small>{s.wins===4?"ADVANCED":"ELIMINATED"}</small></div><div className={styles.seriesGames} aria-label={s.wins+" wins, "+s.losses+" losses"}>{s.games.map((w,i)=><i key={i} className={w?styles.win:styles.loss}>{w?"W":"L"}</i>)}</div><b>{s.wins}–{s.losses}</b></div>)}
   </div>
   <p className={styles.hint}>Featured franchise picks: {result.matches}/5. Chemistry bonus: up to {result.matches*3} points before the cap.</p>
   <div className={styles.metrics}>{(["offense","defense","spacing","creation","chemistry","overall"] as const).map(k=><div key={k}><span>{k}</span><strong>{result[k]}</strong><div><i style={{width:result[k]+"%"}}/></div></div>)}</div>
   <button className={styles.primary} onClick={onShare}>Share my lineup <span>↗</span></button><div role="status" className={styles.hint}>{copied}</div><button className={styles.secondary} onClick={onReplay}>Draft again <span>↻</span></button>
  </>}
 </section>
}
