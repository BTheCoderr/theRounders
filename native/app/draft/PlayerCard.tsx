import {playerRating,type Player} from "./engine";
import styles from "./draft.module.css";
import {cardTier,tierLabel,statLabel} from "./draftBoard";
import {Jersey} from "./ArenaVisuals";
export default function PlayerCard({player:p,onPick}:{player:Player;featured:boolean;onPick:()=>void}){
 const rating=playerRating(p),initials=p.name.split(/\s+/).filter(Boolean).map(n=>n[0]).slice(0,2).join("");
 const hue=[...p.team].reduce((n,c)=>n+c.charCodeAt(0),0)%360;
 return <button type="button" className={styles.collectibleCard} data-tier={cardTier(rating)} onClick={onPick} aria-label={"Draft "+p.name+", "+p.position+", "+p.team+", game rating "+rating}>
 <div className={styles.collectibleTop}><span><b>{rating}</b><small>OVR</small></span><strong>{p.position}</strong></div><span className={styles.cardTierLabel}>{tierLabel(rating).toUpperCase()} SEASON</span>
 <div className={styles.cardJerseyStage}><Jersey initials={initials} tone={"hsl("+hue+" 48% 35%)"}/></div>
 <div className={styles.collectibleName}><strong>{p.name}</strong><small>{p.season?`${p.season-1}–${String(p.season).slice(-2)}`:p.era} · {p.league}</small><small>{p.positionEstimated?"Assigned role":"Historical season"}</small></div>
 <div className={styles.collectibleStats}>{([["PPG",statLabel(p,"points")],["RPG",statLabel(p,"rebounds")],["APG",statLabel(p,"assists")]] as const).map(([label,v])=><span key={label}><small>{label}</small><b>{v}</b></span>)}</div>
 <span className={styles.collectiblePick}>DRAFT PLAYER <span aria-hidden="true">+</span></span></button>
}
