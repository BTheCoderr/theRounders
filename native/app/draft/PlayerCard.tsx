import {playerRating,type Player} from "./engine";
import styles from "./draft.module.css";
import jerseyArt from "./arena-jersey";
export default function PlayerCard({player:p,onPick}:{player:Player;featured:boolean;onPick:()=>void}){
 const rating=playerRating(p),initials=p.name.split(/\s+/).filter(Boolean).map(n=>n[0]).slice(0,2).join("");
 const hue=[...p.team].reduce((n,c)=>n+c.charCodeAt(0),0)%360;
 return <button type="button" className={styles.collectibleCard} onClick={onPick} aria-label={"Draft "+p.name+", "+p.position+", "+p.team+", game rating "+rating}>
 <div className={styles.collectibleTop}><span><b>{rating}</b><small>OVR</small></span><strong>{p.position}</strong></div>
 <div className={styles.jerseyArt+" "+styles.artCard} style={{backgroundImage:`linear-gradient(90deg,#060d1977,#060d1933),url("${jerseyArt}")`}} aria-hidden="true"><svg viewBox="0 0 160 136"><circle cx="80" cy="65" r="56" fill="#ffffff08"/><circle cx="80" cy="65" r="47" fill="none" stroke="#ffffff17" strokeWidth="1"/><path d="M55 12 32 23 12 57 39 67 45 51 45 124 115 124 115 51 121 67 148 57 128 23 105 12Q80 39 55 12Z" fill={"hsl("+hue+" 39% 36%)"} stroke="#d9d7d2" strokeWidth="1.5"/><path d="M55 12Q80 39 105 12M45 112H115" fill="none" stroke="#ffffff80" strokeWidth="2"/><text x="80" y="83" textAnchor="middle" fill="#f8f5ed" fontSize="32" fontWeight="900">{initials}</text></svg></div>
 <div className={styles.collectibleName}><strong>{p.name}</strong><small>{p.season?`${p.season-1}–${String(p.season).slice(-2)}`:p.era} · {p.league}</small><small>{p.positionEstimated?"Assigned role":"Historical season"}</small></div>
 <div className={styles.collectibleStats}>{([["OFF",p.offense],["DEF",p.defense],["SPC",p.spacing],["CRE",p.creation]] as const).map(([label,v])=><span key={label}><small>{label}</small><b>{v}</b></span>)}</div>
 <span className={styles.collectiblePick}>DRAFT <span aria-hidden="true">+</span></span></button>
}
