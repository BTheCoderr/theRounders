import {playerArchetype,playerRating,type Player} from "./engine";
import styles from "./draft.module.css";
export default function PlayerCard({player:p,featured,onPick}:{player:Player;featured:boolean;onPick:()=>void}){
 const rating=playerRating(p);
 const initials=p.name.split(" ").map(n=>n[0]).slice(0,2).join("");
 return <button type="button" className={styles.scoutCard+" "+(featured?styles.featuredCard:"")} onClick={onPick} aria-label={"Draft "+p.name+", "+p.position+", "+p.team+", game rating "+rating+(featured?", featured franchise":"")}>
  <div className={styles.cardArt} aria-hidden="true">
   <span className={styles.cardRating}>{rating}<small>OVR</small></span>
   <svg viewBox="0 0 92 92" className={styles.cardJersey}><path d="M26 12 L36 7 Q46 23 56 7 L66 12 L84 26 L72 44 L66 40 L66 85 L26 85 L26 40 L20 44 L8 26 Z" fill="currentColor" stroke="#c4d9f7" strokeWidth="1.5"/><path d="M36 7 Q46 27 56 7 M26 40 V85 M66 40 V85" fill="none" stroke="#d1e4ff" strokeOpacity=".45" strokeWidth="2"/><text x="46" y="58" fill="#f4f7fd" fontSize="23" fontWeight="900" textAnchor="middle">{initials}</text></svg>
   <span className={styles.artTeam}>{p.team} / {p.position}</span>
  </div>
  <div className={styles.scoutInfo}><span className={styles.scoutTag}>{featured?"FEATURED · +3 CHEM":"WILDCARD"}</span><strong>{p.name}</strong><small>{playerArchetype(p)} · {p.era}</small>
   <div className={styles.scoutStats}>{([["OFF",p.offense],["DEF",p.defense],["SPC",p.spacing],["CRE",p.creation]] as const).map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b><i><em style={{width:value+"%"}}/></i></div>)}</div>
  </div><span className={styles.scoutPick} aria-hidden="true">+</span>
 </button>
}
