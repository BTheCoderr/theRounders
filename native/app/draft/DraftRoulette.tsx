import {eras,franchiseNames,reelSequence} from "./engine";
import styles from "./draft.module.css";
function Reel({value,frames,label}:{value:string;frames:string[];label:string}){
 return <div className={styles.spinColumn}><small>{label}</small><div className={styles.spinWindow}><span className={styles.srOnly}>{value}</span><div aria-hidden="true" className={styles.spinTrack}>{frames.map((v,i)=><div className={styles.spinFrame} key={i}>{v}</div>)}</div></div></div>
}
export default function DraftRoulette({era,franchise,seed}:{era:string;franchise:string;seed:number}){
 return <div className={styles.spinPanel} aria-live="polite"><div className={styles.spinHeader}><span>THE DRAW</span><span>01 ERA / 01 FRANCHISE</span></div><div className={styles.spinGrid}><Reel value={era} frames={reelSequence(era,eras,seed)} label="ERA"/><Reel value={franchise} frames={reelSequence(franchise,Object.keys(franchiseNames),seed^12345)} label="FRANCHISE"/></div><p>{franchiseNames[franchise]}</p></div>
}
