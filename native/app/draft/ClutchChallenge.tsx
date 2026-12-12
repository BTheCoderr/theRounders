"use client";
import {useState} from "react";
import {calls,callInfo,coverageFor,coverageInfo,shotChance,createClutch,playPossession,clutchOutcome,type Call} from "./clutch";
import type {simulate} from "./engine";
import styles from "./draft.module.css";
export default function ClutchChallenge({result,seed}:{result:ReturnType<typeof simulate>;seed:number}){
 const [game,setGame]=useState(()=>createClutch(seed));
 const outcome=clutchOutcome(game),turn=game.history.length;
 const coverage=coverageFor(seed,turn);
 function call(action:Call){setGame(g=>playPossession(g,result,action))}
 return <details className={styles.clutchPanel}><summary>Clutch challenge · Coach your lineup</summary>
 <p className={styles.hint}>A separate coaching scrimmage. Three possessions each, down two. Your choices matter here but never change saved season records, rewards or friend scores.</p>
 <div className={styles.clutchScore}><div><small>YOUR FIVE</small><strong>{game.score}</strong></div><div><small>POSSESSIONS</small><b>{3-turn}</b></div><div><small>OPPONENT</small><strong>{game.opponentScore}</strong></div></div>
 {outcome==="live"?<><p className={styles.clutchCoverage}>Defense: <strong>{coverageInfo[coverage]}</strong></p><div className={styles.clutchCalls}>{calls.map(c=><button type="button" key={c} onClick={()=>call(c)}><span><strong>{callInfo[c].title}</strong><small>{callInfo[c].description}</small></span><b>{Math.round(shotChance(result,c,coverage)*100)}%<small>make chance</small></b></button>)}</div></>:<div role="status" className={styles.clutchCoverage}><strong>{outcome==="win"?"Clutch win":outcome==="loss"?"Tough loss":"Scrimmage tied"}</strong> · {game.score}–{game.opponentScore}<button className={styles.secondary} onClick={()=>setGame(createClutch(seed))}>Replay same scenario</button></div>}
 <div aria-live="polite">{game.history.map((h,i)=><p key={i} className={styles.hint}>Possession {i+1}: {callInfo[h.call].title} · {h.points?"+ "+h.points+" points":"Miss"} · opponent {h.opponentPoints?"scored 2":"missed"}.</p>)}</div>
 <p className={styles.hint}>Shot chances use fictional team ratings, defensive coverage and chemistry. This is not a real-world forecast.</p></details>
}
