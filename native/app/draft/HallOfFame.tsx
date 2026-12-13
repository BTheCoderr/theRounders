"use client";
import {useState} from "react";
import {restoreLineup} from "./hall";
import {legacy,type Dynasty} from "./dynasty";
import type {DraftRecord} from "./records";
import LineupPoster from "./LineupPoster";
import styles from "./draft.module.css";
export default function HallOfFame({records,careers}:{records:DraftRecord[];careers:Dynasty[]}){
 const [filter,setFilter]=useState<"all"|"perfect"|"champions">("all");
 const visible=records.filter(r=>filter==="all"||filter==="perfect"&&r.wins===82||filter==="champions"&&r.champion);
 return <section className={styles.hall} aria-label="Hall of Fame"><header className={styles.hallHeader}><small>ROUNDERS DRAFT / LEGACY</small><h2>Hall of Fame</h2><p>Your greatest teams, preserved beyond recent history.</p></header>
 <div className={styles.hallFilters} aria-label="Filter saved lineups">{(["all","perfect","champions"] as const).map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==="all"?"All teams":f==="perfect"?"82–0":"Champions"}</button>)}</div>
 {visible.length===0&&<p className={styles.hint}>{records.length?"No teams in this category yet.":"Finish your first draft to enter the Hall of Fame."}</p>}
 {visible.map(r=>{const restored=restoreLineup(r);return <details key={r.id} className={styles.hallEntry}><summary><span><strong>{r.wins}–{82-r.wins}</strong><small>{r.day} · {r.mode}</small></span><span>{r.wins===82?"PERFECT":r.champion?"CHAMPION":r.overall+" OVR"}</span></summary><ol>{r.players.map((name,i)=><li key={i}>{name}</li>)}</ol>{restored?<LineupPoster roster={restored.roster} result={restored.result} mode={r.mode}/>:<p className={styles.hint}>Historical record retained; poster unavailable for this rules version.</p>}</details>})}
 <h3>Dynasty careers</h3>{careers.length===0?<p className={styles.hint}>Complete all ten seasons to preserve a franchise career here.</p>:careers.map(d=>{const s=legacy(d);return <details key={d.seed} className={styles.hallEntry}><summary><span><strong>{s.titles} titles</strong><small>{s.wins} wins · 10 seasons</small></span><span>{s.score} LEGACY</span></summary>{d.history.map(y=><div className={styles.historyRow} key={y.year}><span>Season {y.year}</span><b>{y.wins}–{y.losses}{y.champion?" · Champion":""}</b></div>)}</details>})}
 <p className={styles.hint}>Top 20 lineups (perfect seasons first, then championships, wins and grade) and top 10 completed careers. Saved locally, not a global leaderboard.</p></section>
}
