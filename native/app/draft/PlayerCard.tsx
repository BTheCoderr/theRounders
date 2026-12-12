import {playerArchetype,playerRating,type Player} from "./engine";
import {rarity,signature} from "./catalog";
import styles from "./draft.module.css";
import {historicalName} from "./franchiseHistory";
export default function PlayerCard({player:p,featured,onPick}:{player:Player;featured:boolean;onPick:()=>void}){
 const rating=playerRating(p);

 return <button type="button" className={styles.scoutCard+" "+(featured?styles.featuredCard:"")} onClick={onPick} aria-label={"Draft "+p.name+", "+p.position+", "+historicalName(p.team,p.era)||"Historical reference unavailable"+", game rating "+rating+(featured?", featured franchise":"")}>
  <div className={styles.cardArt} aria-hidden="true">
   <span className={styles.cardRating}>{rating}<small>OVR</small></span>
   <span className={styles.cardPosition}>{p.position}</span>
   <span className={styles.artTeam}>ROUNDERS / SCOUT</span>
  </div>
  <div className={styles.scoutInfo}><span className={styles.scoutTag}>{featured?"FEATURED · +3 CHEM":"WILDCARD"}</span><strong>{p.name}</strong><small>{historicalName(p.team,p.era)||"Historical reference unavailable"} · {p.era}</small><small>{playerArchetype(p)} · {rarity(p)}</small><small>{signature(p)}</small>
   <div className={styles.scoutStats}>{([["OFF",p.offense],["DEF",p.defense],["SPC",p.spacing],["CRE",p.creation]] as const).map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b><i><em style={{width:value+"%"}}/></i></div>)}</div>
  </div><span className={styles.scoutPick} aria-hidden="true">+</span>
 </button>
}
