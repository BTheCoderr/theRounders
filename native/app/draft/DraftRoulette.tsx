import {eras,reelSequence} from "./engine";
import {players} from "./engine";
import styles from "./draft.module.css";
import {ArenaScene} from "./ArenaVisuals";
import {arenaFloor,ballDetail} from "./approvedArt";
function Reel({value,frames,label,art}:{value:string;frames:string[];label:string;art:string}){
 return <div className={styles.spinColumn+" "+styles.artReel} style={{backgroundImage:`linear-gradient(180deg,#061429 0%,#061429 45%,#06142944 73%,#06142900),url("${art}")`}}><small>{label}</small><div className={styles.spinWindow}><span className={styles.srOnly}>{value}</span><div aria-hidden="true" className={styles.spinTrack}>{frames.map((v,i)=><div className={styles.spinFrame} key={i}>{v}</div>)}</div></div></div>
}
export default function DraftRoulette({era,franchise,seed}:{era:string;franchise:string;seed:number}){
 const teams=[...new Set(players.filter(p=>p.era===era).map(p=>p.team))];
 const label=franchise;
 return <div className={styles.spinPanel+" "+styles.arenaReveal} aria-live="polite"><ArenaScene/><div className={styles.arenaShade} aria-hidden="true"/><div className={styles.spinHeader}><span>DRAFT REVEAL</span><span>HISTORICAL PLAYER POOL</span></div><div className={styles.spinGrid}><Reel value={era} frames={reelSequence(era,eras,seed)} label="ERA" art={ballDetail}/><Reel value={label} frames={reelSequence(label,teams,seed^12345)} label="TEAM" art={arenaFloor}/></div></div>
}
