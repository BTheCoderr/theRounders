"use client";
import {useMemo,useState} from "react";
import {positions,playerRating,type Player,type Position} from "./engine";
import {draftBoard,boardSorts,statLabel,cardTier,teamSkillScore,type BoardSort} from "./draftBoard";
import PlayerCard from "./PlayerCard";
import type {FinishId} from "./cosmetics";
import styles from "./draft.module.css";
const labels={rating:"OVR",fit:"Team skills",points:"PPG",rebounds:"RPG",assists:"APG",steals:"SPG",blocks:"BPG"};
const seasonLabel=(p:Player)=>p.season?`${p.season-1}–${String(p.season).slice(-2)}`:p.era;
export default function DraftBoard({choices,roster,onPick,finish="original"}:{choices:Player[];roster:Player[];finish?:FinishId;onPick:(p:Player)=>void}){
 const [query,setQuery]=useState(""),[position,setPosition]=useState<Position|"all">("all"),[sort,setSort]=useState<BoardSort>("rating"),[expanded,setExpanded]=useState<string|null>(null),[selected,setSelected]=useState<string|null>(null);
 const rows=useMemo(()=>draftBoard(choices,query,position,sort),[choices,query,position,sort]);
 const open=positions.filter(p=>!roster.some(q=>q.position===p));
 const chosen=choices.find(p=>p.id===selected);
 return <div className={styles.board}>
 <div className={styles.boardTools}><input aria-label="Search eligible players" placeholder="Search player or season" value={query} onChange={e=>setQuery(e.target.value)}/><label><span>Sort</span><select value={sort} onChange={e=>setSort(e.target.value as BoardSort)}>{boardSorts.map(v=><option key={v} value={v}>{labels[v]}</option>)}</select></label></div>
 <div className={styles.boardTabs}><button type="button" aria-pressed={position==="all"} onClick={()=>setPosition("all")}>ALL</button>{positions.map(p=><button type="button" key={p} disabled={!open.includes(p)} aria-pressed={position===p} onClick={()=>setPosition(p)}>{p}{!open.includes(p)?" ✓":""}</button>)}</div>
 <p className={styles.hint}>Sort by Team skills to compare weighted offense, defense, spacing and creation. Individual OVR rates a player season; lineup chemistry and matchups still matter.</p><div className={styles.boardCount}><span>{rows.length} eligible athletes</span><span>Tap a player to scout & draft</span></div>
 <div className={styles.boardHead}><span>PLAYER / SEASON</span>{(["PPG","RPG","APG","SPG","BPG"] as const).map(x=><span key={x}>{x}</span>)}</div>
 <div className={styles.boardScroll}>{rows.length===0?<p className={styles.hint}>No matching players. Change the filter.</p>:rows.map(row=><div key={row.id} className={styles.boardGroup}>
 <button type="button" className={styles.boardRow} data-tier={cardTier(playerRating(row.player))} onClick={()=>{setExpanded(expanded===row.id?null:row.id);setSelected(row.player.id)}} aria-expanded={expanded===row.id}><span className={styles.boardIdentity}><span className={styles.boardRating} data-tier={cardTier(playerRating(row.player))}><b>{playerRating(row.player)}</b><small>OVR</small></span><span><strong>{row.player.name}</strong><small>{row.player.position} · {seasonLabel(row.player)}{row.versions.length>1?" · "+row.versions.length+" options":""}</small>{sort==="fit"&&<small className={styles.teamFitLabel}>{teamSkillScore(row.player).toFixed(1)} TEAM SKILLS</small>}{playerRating(row.player)>=97&&<span className={styles.legendLabel}>★ LEGEND</span>}</span></span>{(["points","rebounds","assists","steals","blocks"] as const).map(k=><b key={k}>{statLabel(row.player,k)}</b>)}</button>
 {expanded===row.id&&<div className={styles.boardDetail}><div><small>{row.versions.length>1?"SELECT SEASON & POSITION":"AVAILABLE SEASON"}</small><div className={styles.boardVersions}>{row.versions.map(p=><button key={p.id} type="button" aria-pressed={selected===p.id} onClick={()=>setSelected(p.id)}>{seasonLabel(p)} · {p.position} · {playerRating(p)} OVR{sort==="fit"?" · "+teamSkillScore(p).toFixed(1)+" skills":""}</button>)}</div></div>{chosen&&row.versions.some(p=>p.id===chosen.id)&&<PlayerCard player={chosen} finish={finish} featured={false} onPick={()=>onPick(chosen)}/>}</div>}
 </div>)}</div>
 </div>
}
