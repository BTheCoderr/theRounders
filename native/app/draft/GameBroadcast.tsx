"use client";
import {useEffect,useState} from "react";
import {replayFrames,coachFrames,type CoachingRatings,type Tactic} from "./broadcast";
import styles from "./draft.module.css";
export default function GameBroadcast({points,opponentPoints,seed,number,onClose,ratings}:{points:number;opponentPoints:number;seed:number;number:number;onClose:()=>void;ratings?:CoachingRatings}){
 const [quarter,setQuarter]=useState(0);
 const [auto,setAuto]=useState(false);
 const [tactic,setTactic]=useState<Tactic>("balanced");
 const frames=ratings?coachFrames(points,opponentPoints,seed,ratings,tactic):replayFrames(points,opponentPoints,seed);
 const f=frames[quarter];
 useEffect(()=>{if(!auto||quarter===4||(ratings&&quarter===2))return;const timer=window.setTimeout(()=>setQuarter(q=>Math.min(4,q+1)),quarter===2?2500:1400);return()=>window.clearTimeout(timer)},[auto,quarter,ratings]);
 const label=["PREGAME","END Q1","HALFTIME","END Q3","FINAL"][quarter];
 const margin=f.points-f.opponentPoints;
 return <section aria-label={ratings?"Coaching exhibition":"Game broadcast replay"} className={styles.liveBroadcast}>
 <div className={styles.broadcastHead}><span>{ratings?"COACH MODE":"ROUNDERS"} / GAME {number}</span><span className={styles.broadcastEvent}>{label}</span></div>
 <div className={styles.broadcastScore}><div><small>YOUR FIVE</small><strong>{f.points}</strong></div><b>VS</b><div><small>RIVAL FIVE</small><strong>{f.opponentPoints}</strong></div></div>
 <table className={styles.statTable} style={{color:"#fff",background:"#182331"}}><thead><tr><th scope="col">TEAM</th>{[1,2,3,4].map(q=><th scope="col" key={q}>Q{q}</th>)}<th scope="col">TOTAL</th></tr></thead><tbody><tr><th scope="row">YOU</th>{[0,1,2,3].map(q=><td key={q}>{f.quarters[q]??"—"}</td>)}<td>{f.points}</td></tr><tr><th scope="row">RIVAL</th>{[0,1,2,3].map(q=><td key={q}>{f.opponentQuarters[q]??"—"}</td>)}<td>{f.opponentPoints}</td></tr></tbody></table>
 <p role="status" style={{color:"#fff"}}>{quarter===0?"Starting five ready.":quarter===4?(margin>0?"Victory!":"Defeat."):(margin===0?"All tied up.":Math.abs(margin)<=3?"Clutch watch: one possession separates the teams.":margin>0?"Your team leads by "+margin+".":"Rival leads by "+Math.abs(margin)+".")}</p>
 {quarter===2&&<div style={{background:"#202b3a",padding:10,color:"#fff"}}><strong>HALFTIME REPORT</strong><p>First-quarter scoring: {f.quarters[0]}–{f.opponentQuarters[0]}</p><p>Second-quarter scoring: {f.quarters[1]}–{f.opponentQuarters[1]}</p><p>Scoring margin: {margin>0?"+":""}{margin}</p></div>}
 {ratings&&quarter===2&&<div style={{display:"grid",gap:8,color:"#fff"}}><strong>HALFTIME · CHOOSE YOUR STRATEGY</strong>{([["balanced","Balanced","Keep the original game plan."],["defense","Lockdown defense","Trade scoring for stops; defensive rating matters."],["tempo","Push the pace","Creation helps scoring, but rivals get more chances."],["threes","Let it fly","Spacing helps; higher scoring volatility."]] as const).map(([id,title,description])=><button key={id} type="button" className={styles.secondary} aria-pressed={tactic===id} style={{borderColor:tactic===id?"#f4b76e":undefined,textAlign:"left"}} onClick={()=>setTactic(id)}><strong>{title}</strong><small style={{display:"block"}}>{description}</small></button>)}</div>}
 {ratings&&quarter===4&&<p style={{color:"#fff"}}>Original result: {points}–{opponentPoints}. Coaching result: {f.points}–{f.opponentPoints}.</p>}
 <div className={styles.speedBar}><button type="button" disabled={quarter===4} onClick={()=>setQuarter(q=>Math.min(4,q+1))}>{quarter===0?"Tip-off":"Next quarter"}</button><button type="button" disabled={quarter===4} aria-pressed={auto} onClick={()=>setAuto(a=>!a)}>{auto?"Pause replay":"Auto replay"}</button><button type="button" disabled={quarter===4||!!ratings&&quarter<2} onClick={()=>setQuarter(4)}>Skip to final</button></div>
 <button type="button" className={styles.secondary} onClick={onClose}>Return to season</button>
 <p className={styles.hint}>{ratings?"Unranked coaching exhibition. Your decisions change this game, not your saved season or rewards.":"Simulated quarter reconstruction. Replay does not change your season result."}</p>
 </section>
}
