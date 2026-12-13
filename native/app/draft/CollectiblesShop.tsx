"use client";
import {finishes,equippedFinish,ownsFinish,buyFinish,equipFinish,exclusiveRequirements} from "./cosmetics";
import type {Progress} from "./progression";
import styles from "./draft.module.css";
import {Jersey} from "./ArenaVisuals";
export default function CollectiblesShop({progress,onChange}:{progress:Progress;onChange:(change:(p:Progress)=>Progress)=>void}){
 const active=equippedFinish(progress);
 return <section className={styles.career}><div className={styles.panelHead}><h2>Collectibles shop</h2><span>{progress.coins.toLocaleString()} COINS</span></div><p className={styles.hint}>Make your lineup yours. Earn coins by playing. Finishes change jersey and card styling only.</p>
 <div className={styles.finishGrid}>{finishes.map(f=>{const owned=ownsFinish(progress,f.id),equipped=active.id===f.id,requirement=exclusiveRequirements[f.id];return <article key={f.id} className={styles.finishCard} style={{borderColor:f.accent,backgroundColor:f.base}}><div className={styles.finishPreview} style={{borderColor:f.accent}}><Jersey initials="R" tone={f.base}/><span style={{color:f.accent}}>ROUNDERS</span></div><strong>{f.name}</strong><small>{requirement?"ACHIEVEMENT ONLY · "+requirement:f.description}</small><button type="button" className={styles.secondary} disabled={equipped||!owned&&(!!requirement||progress.coins<f.cost)} onClick={()=>onChange(p=>owned?equipFinish(p,f.id):buyFinish(p,f.id))}>{equipped?"Equipped":owned?"Equip":requirement?"Earn through play":progress.coins<f.cost?f.cost+" coins · Locked":"Unlock · "+f.cost+" coins"}</button></article>})}</div></section>
}
