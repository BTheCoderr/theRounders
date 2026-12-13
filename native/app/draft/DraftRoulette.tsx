import {eras,reelSequence} from "./engine";
import {players} from "./engine";
import styles from "./draft.module.css";
import {arenaFloor,ballDetail} from "./approvedArt";
function Reel({value,frames,label,art}:{value:string;frames:string[];label:string;art:string}){
 return <div className={styles.spinColumn+" "+styles.artReel} style={{backgroundImage:`linear-gradient(180deg,#061429a0 0%,#061429ed 34%,#061429df 64%,#06142920 100%),url("${art}")`}}><small>{label}</small><div className={styles.spinWindow}><span className={styles.srOnly}>{value}</span><div aria-hidden="true" className={styles.spinTrack}>{frames.map((v,i)=><div className={styles.spinFrame} key={i}>{v}</div>)}</div></div></div>
}
export default function DraftRoulette({era,franchise,seed}:{era:string;franchise:string;seed:number}){
 const teams=[...new Set(players.filter(p=>p.era===era).map(p=>p.team))];
 const label=franchise;
 return <div className={styles.spinPanel+" "+styles.arenaReveal} aria-live="polite"><div className={styles.spinHeader}><span>DRAFT REVEAL</span><span>HISTORICAL PLAYER POOL</span></div><div className={styles.spinGrid}><Reel value={era} frames={reelSequence(era,eras,seed)} label="ERA" art={ballDetail}/><Reel value={label} frames={reelSequence(label,teams,seed^12345)} label="TEAM" art={arenaFloor}/></div></div>
}
