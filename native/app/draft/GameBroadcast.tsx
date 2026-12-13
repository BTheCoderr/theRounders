"use client";
import {useEffect,useState} from "react";
import {replayFrames,type CoachingRatings,type Tactic} from "./broadcast";
import {simulatePossessions,type GameStats} from "./possessions";
import styles from "./draft.module.css";
export default function GameBroadcast({points,opponentPoints,seed,number,onClose,ratings,opponentRating=85,recordedFrames,opponentName="RIVAL FIVE"}:{points:number;opponentPoints:number;seed:number;number:number;onClose:()=>void;ratings?:CoachingRatings;opponentRating?:number;recordedFrames?:{quarter:number;home:GameStats;away:GameStats}[];opponentName?:string}){
 const [quarter,setQuarter]=useState(0);
 const [auto,setAuto]=useState(false);
 const [tactic,setTactic]=useState<Tactic>("balanced");
 const simulation=ratings?simulatePossessions(ratings,{offense:opponentRating,defense:opponentRating,spacing:opponentRating,creation:opponentRating},seed,tactic):null;
 const actual=simulation?.frames??recordedFrames;
 const frames=actual?actual.map((frame,i)=>({quarter:i,points:frame.home.points,opponentPoints:frame.away.points,quarters:actual.slice(1,i+1).map((v,j)=>v.home.points-actual[j].home.points),opponentQuarters:actual.slice(1,i+1).map((v,j)=>v.away.points-actual[j].away.points)})):replayFrames(points,opponentPoints,seed);
 const last=frames.length-1;
 const stat=actual?.[quarter];
 const f=frames[quarter];
 useEffect(()=>{if(!auto||quarter===last||(ratings&&quarter===2))return;const timer=window.setTimeout(()=>setQuarter(q=>Math.min(last,q+1)),quarter===2?2500:1400);return()=>window.clearTimeout(timer)},[auto,quarter,ratings,last]);
 const label=quarter===last?"FINAL":quarter>=4?"END "+(quarter===4?"Q4":"OT "+(quarter-4)):["PREGAME","END Q1","HALFTIME","END Q3"][quarter];
 const margin=f.points-f.opponentPoints;
 return <section aria-label={ratings?"Coaching exhibition":"Game broadcast replay"} className={styles.liveBroadcast}>
 <div className={styles.broadcastHead}><span>{ratings?"COACH MODE":"ROUNDERS"} / GAME {number}</span><span className={styles.broadcastEvent}>{label}</span></div>
 <div className={styles.broadcastScore}><div><small>YOUR FIVE</small><strong>{f.points}</strong></div><b>VS</b><div><small>{opponentName}</small><strong>{f.opponentPoints}</strong></div></div>
 <table className={styles.statTable} style={{color:"#fff",background:"#182331"}}><thead><tr><th scope="col">TEAM</th>{Array.from({length:last},(_,i)=>i+1).map(q=><th scope="col" key={q}>{q<=4?"Q"+q:"OT"+(q-4)}</th>)}<th scope="col">TOTAL</th></tr></thead><tbody><tr><th scope="row">YOU</th>{Array.from({length:last},(_,i)=>i).map(q=><td key={q}>{f.quarters[q]??"—"}</td>)}<td>{f.points}</td></tr><tr><th scope="row">RIVAL</th>{Array.from({length:last},(_,i)=>i).map(q=><td key={q}>{f.opponentQuarters[q]??"—"}</td>)}<td>{f.opponentPoints}</td></tr></tbody></table>
 <p role="status" style={{color:"#fff"}}>{quarter===0?"Starting five ready.":quarter===last?(margin===0?"Draw":margin>0?"Victory!":"Defeat."):(margin===0?"All tied up.":Math.abs(margin)<=3?"Clutch watch: one possession separates the teams.":margin>0?"Your team leads by "+margin+".":"Rival leads by "+Math.abs(margin)+".")}</p>
 {quarter===2&&<div style={{background:"#202b3a",padding:10,color:"#fff"}}><strong>HALFTIME REPORT</strong><p>First-quarter scoring: {f.quarters[0]}–{f.opponentQuarters[0]}</p><p>Second-quarter scoring: {f.quarters[1]}–{f.opponentQuarters[1]}</p><p>Scoring margin: {margin>0?"+":""}{margin}</p></div>}
 {stat&&quarter>0&&<div style={{background:"#202b3a",padding:10,color:"#fff"}}><strong>GAME STATS</strong>{([["FG%",stat.home.fga?Math.round(stat.home.fgm/stat.home.fga*100):0,stat.away.fga?Math.round(stat.away.fgm/stat.away.fga*100):0],["3PM",stat.home.threeM,stat.away.threeM],["REB",stat.home.oreb+stat.home.dreb,stat.away.oreb+stat.away.dreb],["TO",stat.home.turnovers,stat.away.turnovers]] as const).map(([label,a,b])=><div key={label} style={{display:"grid",gridTemplateColumns:"1fr 2fr 1fr",textAlign:"center",padding:4}}><strong>{a}</strong><small>{label}</small><strong>{b}</strong></div>)}</div>}
 {ratings&&quarter===2&&<div style={{display:"grid",gap:8,color:"#fff"}}><strong>HALFTIME · CHOOSE YOUR STRATEGY</strong>{([["balanced","Balanced","Keep the original game plan."],["defense","Lockdown defense","Trade scoring for stops; defensive rating matters."],["tempo","Push the pace","Creation helps scoring, but rivals get more chances."],["threes","Let it fly","Spacing helps; higher scoring volatility."]] as const).map(([id,title,description])=><button key={id} type="button" className={styles.secondary} aria-pressed={tactic===id} style={{borderColor:tactic===id?"#f4b76e":undefined,textAlign:"left"}} onClick={()=>setTactic(id)}><strong>{title}</strong><small style={{display:"block"}}>{description}</small></button>)}</div>}
 {ratings&&quarter===last&&<p style={{color:"#fff"}}>Legacy season result: {points}–{opponentPoints}. Coaching result: {f.points}–{f.opponentPoints}.</p>}
 <div className={styles.speedBar}><button type="button" disabled={quarter===last} onClick={()=>setQuarter(q=>Math.min(last,q+1))}>{quarter===0?"Tip-off":"Next quarter"}</button><button type="button" disabled={quarter===last} aria-pressed={auto} onClick={()=>setAuto(a=>!a)}>{auto?"Pause replay":"Auto replay"}</button><button type="button" disabled={quarter===last||!!ratings&&quarter<2} onClick={()=>setQuarter(last)}>Skip to final</button></div>
 <button type="button" className={styles.secondary} onClick={onClose}>Return to season</button>
 <p className={styles.hint}>{ratings?"Unranked coaching exhibition. Your decisions change this game, not your saved season or rewards.":"Actual simulated quarter results. Replay does not change your season result."}</p>
 </section>
}
