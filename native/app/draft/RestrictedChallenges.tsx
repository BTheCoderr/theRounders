"use client";
import {useState,useEffect,useRef} from "react";
import {eras,franchiseNames,randomSeed,playerRating} from "./engine";
import {restrictedOffer,restrictedPick,restrictedResult,finishRestricted,parseRestricted,restrictedKey,type RestrictedRun,type RestrictedRecord,type Restriction} from "./restricted";
import styles from "./draft.module.css";
export default function RestrictedChallenges({onDiscover}:{onDiscover:(ids:string[])=>void}){
 const [kind,setKind]=useState<Restriction["kind"]>("era"),[value,setValue]=useState<string>(eras[0]),[run,setRun]=useState<RestrictedRun|null>(null),[records,setRecords]=useState<RestrictedRecord[]>([]),[notice,setNotice]=useState("");
 useEffect(()=>{try{setRecords(parseRestricted(localStorage.getItem(restrictedKey)))}catch{setNotice("Local storage unavailable.")}},[]);
 const [result,setResult]=useState<ReturnType<typeof restrictedResult>>(null),[busy,setBusy]=useState(false);
 const lock=useRef(false);
 function reset(){if(lock.current)return;setRun(null);setResult(null);setNotice("")}
 function start(){if(lock.current)return;setNotice("");setResult(null);const next:RestrictedRun={seed:randomSeed(),restriction:{kind,value},ids:[]};if(!restrictedOffer(next).length){setNotice("This pool does not have enough distinct players for five positions. Choose another pool.");return}setRun(next)}
 function complete(next:RestrictedRun){if(lock.current)return;lock.current=true;setBusy(true);setNotice("");
  // Yield to the browser so the final-pick status paints before simulation.
  setTimeout(()=>{try{
   const final=restrictedResult(next);if(!final)throw Error("Incomplete lineup");
   setResult(final);
   const updated=finishRestricted(records,next,final);setRecords(updated);
   try{localStorage.setItem(restrictedKey,JSON.stringify(updated))}catch{setNotice("Records saved for this session only.")}
   try{onDiscover(next.ids)}catch{setNotice("Season completed. Collection progress could not be saved.")}
  }catch{setNotice("Simulation could not finish. Retry or start a new challenge.")}
  finally{lock.current=false;setBusy(false)}},30);
 }
 function pick(id:string){if(!run||lock.current)return;const next=restrictedPick(run,id);if(next===run)return;setRun(next);if(next.ids.length===5)complete(next)}

 return <section className={styles.statPanel}><h3>Era & franchise challenges</h3><p>Build a restricted lineup. Separate best records, no Classic rewards.</p>{!run?<><div className={styles.catalogFilters}><label>Challenge<select value={kind} onChange={e=>{const k=e.target.value as Restriction["kind"];setKind(k);setValue(k==="era"?eras[0]:Object.keys(franchiseNames)[0])}}><option value="era">Era</option><option value="franchise">Franchise</option></select></label><label>Pool<select value={value} onChange={e=>setValue(e.target.value)}>{(kind==="era"?eras.map(e=>[e,e]):Object.entries(franchiseNames)).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></div><button className={styles.primary} onClick={start}>Start challenge</button></>:result?<><h3>{result.wins}–{result.losses} · {result.postseason.champion?"Champions":"Season complete"}</h3><button className={styles.secondary} onClick={reset}>New challenge</button></>:run.ids.length===5?<><p role="status">{busy?"Simulating your 82-game season…":"Your lineup is complete."}</p><button className={styles.primary} disabled={busy} onClick={()=>complete(run)}>Retry simulation</button><button className={styles.secondary} disabled={busy} onClick={reset}>Exit challenge</button></>:<><p>Pick {run.ids.length+1}/5 · {run.restriction.value}</p>{restrictedOffer(run).map(p=><button key={p.id} className={styles.secondary} onClick={()=>pick(p.id)}>{p.name} · {p.position} · {p.season??"Career"} · {playerRating(p)} OVR</button>)}<button className={styles.secondary} onClick={reset}>Exit challenge</button></>}<h3>Challenge records</h3>{records.map(r=><p key={r.key}>{r.key.startsWith("franchise:")?franchiseNames[r.key.slice(10)]:r.key.slice(4)} · {r.wins} wins {r.champion?"· Champion":""}</p>)}<p role="status">{notice}</p></section>
}
