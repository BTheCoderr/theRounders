import {eras,reelSequence} from "./engine";
import {players} from "./engine";
import styles from "./draft.module.css";
function Reel({value,frames,label}:{value:string;frames:string[];label:string}){
 return <div className={styles.spinColumn}><small>{label}</small><div className={styles.spinWindow}><span className={styles.srOnly}>{value}</span><div aria-hidden="true" className={styles.spinTrack}>{frames.map((v,i)=><div className={styles.spinFrame} key={i}>{v}</div>)}</div></div></div>
}
export default function DraftRoulette({era,franchise,seed}:{era:string;franchise:string;seed:number}){
 const teams=[...new Set(players.filter(p=>p.era===era).map(p=>p.team))];
 const label=franchise;
 return <div className={styles.spinPanel} aria-live="polite"><div className={styles.spinHeader}><span>THE DRAW</span><span>ERA / HISTORICAL REFERENCE</span></div><div className={styles.spinGrid}><Reel value={era} frames={reelSequence(era,eras,seed)} label="ERA"/><Reel value={label} frames={reelSequence(label,teams,seed^12345)} label="HISTORICAL TEAM"/></div><p>{label}</p><p className={styles.hint}>Historical player seasons · independent simulation.</p></div>
}
