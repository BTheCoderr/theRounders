"use client";
import {useState} from "react";
import {ringCollection,modeRecords,recordModes,modeLabels} from "./museumRecords";
import type {DraftRecord} from "./records";
import type {Progress} from "./progression";
import styles from "./draft.module.css";
function Ring({count,accent="#FFD47B"}:{count:number;accent?:string}){
 return <svg viewBox="0 0 100 100" aria-hidden="true" className={styles.ringArt}><path d="M24 47Q12 82 50 90Q88 82 76 47L65 48Q72 72 50 77Q28 72 35 48Z" fill="#896026" stroke={accent} strokeWidth="2"/><path d="M20 30L35 13H65L80 30L74 55L50 68L26 55Z" fill={count?"#D2A041":"#263B50"} stroke={count?accent:"#5A7085"} strokeWidth="2.5"/><path d="M28 32L39 21H61L72 32L65 49L50 57L35 49Z" fill={count?"#112842":"#101E30"} stroke={count?accent:"#536A82"} strokeWidth="1.8"/><path d="M50 27L54 36L64 37L56 44L58 54L50 49L42 54L44 44L36 37L46 36Z" fill={count?accent:"#51677C"}/></svg>
}
export default function CareerMuseum({progress,records}:{progress:Progress;records:DraftRecord[]}){
 const rings=ringCollection(progress.events),boards=modeRecords(records);
 const [mode,setMode]=useState<typeof recordModes[number]>("classic");
 const board=boards.find(b=>b.mode===mode)!;
 return <section className={styles.museum}><header className={styles.museumHeader}><div><small>THE TROPHY CABINET</small><h2>Championship rings</h2><p>Every ring represents a completed championship run.</p></div><strong>{rings.total}<small> RINGS</small></strong></header><div className={styles.ringGrid}>{rings.groups.map(g=><div key={g.id} className={styles.ringTile} data-earned={g.count>0}><Ring count={g.count}/><b>{g.count} ×</b><span>{g.label}</span></div>)}</div><p className={styles.hint}>Draft: {rings.draft} · Dynasty: {rings.dynasty}. Rings cannot be bought.</p><div className={styles.panelHead}><h2>Personal leaderboards</h2><span>LOCAL RECORDS</span></div><div className={styles.museumTabs}>{recordModes.map(m=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{modeLabels[m]}</button>)}</div><div className={styles.museumStats}><span>BEST WINS <b>{board.bestWins??"—"}</b></span><span>SAVED RUNS <b>{board.played}</b></span><span>TITLES <b>{board.titles}</b></span></div>{board.top.length?board.top.map((r,i)=><div className={styles.museumRun} key={r.id}><strong>#{i+1} · {r.wins}–{82-r.wins}</strong><span>{r.champion?"CHAMPION · ":""}{r.overall} OVR</span><small>{r.players.join(" · ")}</small></div>):<p className={styles.hint}>Complete a {board.label} run to set your first record.</p>}<p className={styles.hint}>Titles rank first, then wins and team rating. Based on retained draft history and Hall of Fame; not an online leaderboard.</p></section>
}
