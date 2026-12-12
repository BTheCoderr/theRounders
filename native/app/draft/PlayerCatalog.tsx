"use client";
import {useMemo,useState} from "react";
import {players,playerRating,franchiseNames} from "./engine";
import {catalogPlayers,catalogFilters,discoveredPlayers,emptyFilter,rarity,signature} from "./catalog";
import styles from "./draft.module.css";
export default function PlayerCatalog({records,collection=[]}:{records:readonly {players:string[]}[];collection?:string[]}){
 const [filter,setFilter]=useState(emptyFilter),[limit,setLimit]=useState(24);
 const found=useMemo(()=>new Set([...discoveredPlayers(records),...collection]),[records,collection]);
 const rows=useMemo(()=>catalogPlayers(filter,found),[filter,found]);
 return <section className={styles.statPanel}><h3>Player encyclopedia</h3><p>{found.size} / {players.length} discovered in your collection</p><div className={styles.catalogFilters}><input aria-label="Search athletes" placeholder="Search players or clubs" value={filter.query} onChange={e=>{setFilter({...filter,query:e.target.value});setLimit(24)}}/>{catalogFilters.map(f=><label key={f.key}>{f.label}<select value={filter[f.key]} onChange={e=>{setFilter({...filter,[f.key]:e.target.value});setLimit(24)}}><option value="">All</option>{f.options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>)}</div><label><input type="checkbox" checked={!!filter.discoveredOnly} onChange={e=>{setFilter({...filter,discoveredOnly:e.target.checked});setLimit(24)}}/> Discovered only</label><p>{rows.length} matching player-season roles</p>{rows.slice(0,limit).map(p=><div className={styles.catalogRow} key={p.id}><div><strong>{p.name}</strong><small>{franchiseNames[p.team]} · {p.season??p.era} · {p.position}</small><small>{rarity(p)} · {signature(p)} · {found.has(p.id)?"Discovered":"Undiscovered"}</small></div><b>{playerRating(p)}</b></div>)}{limit<rows.length&&<button className={styles.secondary} onClick={()=>setLimit(n=>n+24)}>Show more</button>}</section>
}
