"use client";
import {useState,useEffect,useMemo,useRef} from "react";
import Link from "next/link";
import {positions,randomSeed,playerRating} from "../engine";
import {collegePlayers,collegeDraw,collegePick,collegeReroll,collegeLineup,collegeTournament,parseCollege,finishCollege,newCollege,collegeVersion,collegeKey,type CollegeSave,type CollegeRun} from "./engine";
import styles from "../draft.module.css";
import c from "./college.module.css";
export default function CollegePage(){
 const [save,setSave]=useState<CollegeSave>({run:null,history:[]});
 const ref=useRef(save);
 const [ready,setReady]=useState(false);
 const [message,setMessage]=useState("");
 const [showBracket,setShowBracket]=useState(false);
 useEffect(()=>{try{const loaded=parseCollege(window.localStorage.getItem(collegeKey));ref.current=loaded;setSave(loaded)}catch{setMessage("Browser storage unavailable.")}setReady(true)},[]);
 function commit(next:CollegeSave){ref.current=next;setSave(next);try{window.localStorage.setItem(collegeKey,JSON.stringify({version:collegeVersion,...next}))}catch{setMessage("Save unavailable; progress lasts for this session only.")}}
 function start(mode:CollegeRun["mode"]){const day=new Date().toISOString().slice(0,10);setShowBracket(false);commit({...ref.current,run:newCollege(mode==="daily"?Number(day.replaceAll("-","")):randomSeed(),mode,day)})}
 function pick(id:string){const prev=ref.current;if(!prev.run)return;const next=collegePick(prev.run,id);if(next!==prev.run)commit({run:next,history:finishCollege(prev.history,next)})}
 function reroll(){const prev=ref.current;if(prev.run)commit({...prev,run:collegeReroll(prev.run)})}
 const run=save.run;
 const roster=run?collegeLineup(run):[];
 const draw=run?collegeDraw(run.seed,run.ids.length,run.reroll===run.ids.length):null;
 const result=useMemo(()=>run?.ids.length===5?collegeTournament(run):null,[run]);
 const history=useMemo(()=>save.history.map(collegeTournament),[save.history]);
 async function share(){if(!result)return;const url=new URL(window.location.href);url.search="";url.hash="";const text="ROUNDERS COLLEGE • #"+result.yourSeed+" seed | "+(result.champion?"CHAMPIONS":result.path.filter(g=>g.won).length+" tournament wins")+"\n"+roster.map(p=>p.name+" · "+p.team).join("\n")+"\n"+url.toString();try{if(navigator.share)await navigator.share({title:"Rounders College",text});else if(navigator.clipboard){await navigator.clipboard.writeText(text);setMessage("Lineup copied.")}else setMessage("Sharing unavailable.")}catch{setMessage("Share canceled or unavailable.")}}
 return <main className={styles.shell}><Link className={styles.back} href="/draft">← Game room</Link>
 <header className={styles.hero}><div><p className={styles.kicker}>THE ROUNDERS / COLLEGE</p><h1>CHASE THE<br/><em>CHAMPIONSHIP.</em></h1><p>Draft five college legends. Survive a 64-team knockout tournament.</p></div><div className={styles.heroNumber} aria-hidden="true">64<span>TEAMS</span></div></header>
 {!ready?<p>Loading tournament…</p>:<>
 {!run?<section className={styles.launch}><div className={styles.mode}><span>01 / CLASSIC</span><h2>Tournament run</h2><p>Three eras, three choices per position, one reroll.</p><button className={styles.primary} onClick={()=>start("classic")}>Start draft <span>→</span></button></div><div className={styles.mode}><span>02 / DAILY</span><h2>Daily bracket</h2><p>Same draft seed for everyone each UTC day.</p><button className={styles.secondary} onClick={()=>start("daily")}>Play daily <span>→</span></button></div></section>:<>
 <section className={styles.career}><div className={styles.panelHead}><h2>Starting five</h2><span>{roster.length}/5 · {run.mode.toUpperCase()}</span></div><div className={c.roster}>{positions.map((pos,i)=><div key={pos}><small>{pos}</small><strong>{roster[i]?.name??"Open"}</strong><small>{roster[i]?.team??"—"}</small></div>)}</div></section>
 {draw&&!result&&<section className={styles.career}><div className={styles.panelHead}><h2>Draft a {positions[roster.length]}</h2><button className={styles.reroll} disabled={run.reroll!==null} onClick={reroll}>{run.reroll===null?"Reroll draw":"Reroll used"}</button></div><div className={c.draw}><small>{draw.era}</small><strong>{draw.school}</strong><small>FEATURED SCHOOL · +3 CHEMISTRY</small></div>{draw.choices.map(p=><button key={p.id} className={c.player+(p.team===draw.school?" "+c.featured:"")} onClick={()=>pick(p.id)}><div><small>{p.team} · {p.team===draw.school?"FEATURED":"WILDCARD"}</small><strong>{p.name}</strong><small>OFF {p.offense} · DEF {p.defense} · SPC {p.spacing} · CRE {p.creation}</small></div><b>{playerRating(p)}<small>OVR</small></b><span>+</span></button>)}</section>}
 {result&&<section className={styles.career}><div className={styles.panelHead}><h2>Your tournament</h2><span>{result.champion?"CHAMPIONS":"ELIMINATED"}</span></div><div className={styles.record}><small>{result.region.toUpperCase()} REGION · SEED {result.yourSeed}</small><strong>{result.path.filter(g=>g.won).length}<em>–</em>{result.champion?0:1}</strong><span>{result.champion?"National champions":"Tournament winner: "+result.winner}</span></div>
 <div className={c.path}>{result.path.map(g=><div className={g.won?c.won:c.lost} key={g.round}><div><small>{g.round}</small><strong>#{g.opponentSeed} {g.opponent}</strong><small>{g.upset?"UPSET WIN":g.won?"ADVANCED":"ELIMINATED"}</small></div><b>{g.points}–{g.against}</b></div>)}</div>
 <p className={styles.hint}>Team OVR {result.overall} · Chemistry {result.chemistry} · Featured school picks {result.matches}/5</p>
 <button className={styles.secondary} aria-expanded={showBracket} onClick={()=>setShowBracket(v=>!v)}>{showBracket?"Hide full bracket":"View all 63 tournament games"}</button>
 {showBracket&&<div className={c.bracket}>{result.bracket.map(games=><section key={games[0].round}><h3>{games[0].round}</h3>{games.map(g=><div className={c.match} key={g.a.id+"-"+g.b.id}><div className={g.winner.id===g.a.id?c.advanced:""}><span>#{g.a.seed} {g.a.name}</span><b>{g.aScore}</b></div><div className={g.winner.id===g.b.id?c.advanced:""}><span>#{g.b.seed} {g.b.name}</span><b>{g.bScore}</b></div></div>)}</section>)}</div>}
 <button className={styles.primary} onClick={share}>Share lineup <span>↗</span></button><button className={styles.secondary} onClick={()=>start(run.mode)}>Draft again</button></section>}
 <button className={styles.back} onClick={()=>{if(result||window.confirm("Abandon this unfinished draft?")){setShowBracket(false);commit({...ref.current,run:null})}}}>← Return to college lobby</button></>}
 <section className={styles.career}><div className={styles.panelHead}><h2>College career</h2><span>LOCAL RECORDS</span></div><div className={styles.careerGrid}><div><small>TOURNAMENTS</small><strong>{history.length}</strong></div><div><small>TITLES</small><strong>{history.filter(h=>h.champion).length}</strong></div><div><small>UPSETS</small><strong>{history.reduce((sum,h)=>sum+h.path.filter(g=>g.upset).length,0)}</strong></div><div><small>LEGENDS</small><strong>{collegePlayers.length}</strong></div></div><p className={styles.hint}>Up to 100 distinct completed drafts stored in this browser.</p></section>
 </>}
 <p role="status" className={styles.hint}>{message}</p><footer className={styles.note}>Independent collegiate fantasy game. Historical school associations, original estimated gameplay ratings, fictional opponent teams, seeds and scores. Not affiliated with the NCAA or any school. No wagering.</footer></main>
}
