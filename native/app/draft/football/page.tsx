"use client";
import {useEffect,useState,useRef,useMemo} from "react";
import Link from "next/link";
import {randomSeed} from "../engine";
import {slots,footballPlayers,footballDraw,footballSim,newRun,pick,reroll,lineup,parseFootball,finishFootball,footballKey,footballVersion,teamNames,footballQuiz,type FootballSave,type FootballRun} from "./engine";
import styles from "../draft.module.css";
import f from "./football.module.css";
export default function FootballPage(){
 const [save,setSave]=useState<FootballSave>({run:null,history:[]});
 const saveRef=useRef(save);
 const [ready,setReady]=useState(false);
 const [message,setMessage]=useState("");
 const [quiz,setQuiz]=useState<{index:number;score:number;answer:number|null}>({index:0,score:0,answer:null});
 useEffect(()=>{try{const loaded=parseFootball(window.localStorage.getItem(footballKey));saveRef.current=loaded;setSave(loaded)}catch{setMessage("Browser storage unavailable.")}setReady(true)},[]);
 function commit(next:FootballSave){saveRef.current=next;setSave(next);try{window.localStorage.setItem(footballKey,JSON.stringify({version:footballVersion,...next}))}catch{setMessage("Save unavailable. Progress lasts for this session only.")}}
 function start(mode:FootballRun["mode"]){const day=new Date().toISOString().slice(0,10);commit({...saveRef.current,run:newRun(mode==="daily"?Number(day.replaceAll("-","")):randomSeed(),mode,day)})}
 function choose(id:string){const prev=saveRef.current;if(!prev.run)return;const next=pick(prev.run,id);if(next===prev.run)return;commit({run:next,history:finishFootball(prev.history,next)})}
 function spin(){const prev=saveRef.current;if(prev.run)commit({...prev,run:reroll(prev.run)})}
 const run=save.run;
 const result=useMemo(()=>run?.ids.length===slots.length?footballSim(run):null,[run]);
 const roster=run?lineup(run):[];
 const draw=run?footballDraw(run.seed,run.ids.length,run.reroll===run.ids.length):null;
 const stats=useMemo(()=>save.history.map(footballSim),[save.history]);
 const q=footballQuiz[quiz.index];
 async function share(){if(!result||!run)return;const url=new URL(window.location.href);url.search="";url.hash="";const text="ROUNDERS FOOTBALL • "+result.wins+"–"+result.losses+(result.champion?" | CHAMPIONS":"")+"\n"+roster.map(p=>p.slot+" · "+p.name).join("\n")+"\n"+url.toString();try{if(navigator.share)await navigator.share({title:"Rounders Football",text});else if(navigator.clipboard){await navigator.clipboard.writeText(text);setMessage("Lineup copied.")}else setMessage("Sharing unavailable.")}catch{setMessage("Share canceled or unavailable.")}}
 return <main className={styles.shell}>
 <Link href="/draft" className={styles.back}>← Game room</Link>
 <header className={styles.hero}><div><p className={styles.kicker}>THE ROUNDERS / FOOTBALL</p><h1>DRAFT YOUR<br/><em>GRIDIRON.</em></h1><p>Eight picks. Offense and defense. One seventeen-game season.</p></div><div className={styles.heroNumber} aria-hidden="true">17<span>GAMES</span></div></header>
 {!ready?<p>Loading draft…</p>:<>
 {!run?<section className={styles.launch}><div className={styles.mode}><span>01 / CLASSIC</span><h2>Build a contender</h2><p>Draft legends from three eras, with one reroll.</p><button className={styles.primary} onClick={()=>start("classic")}>Start football draft <span>→</span></button></div><div className={styles.mode}><span>02 / DAILY</span><h2>Daily gridiron</h2><p>Shared daily draft seed. Compare your best season.</p><button className={styles.secondary} onClick={()=>start("daily")}>Play daily <span>→</span></button></div></section>:<>
 <section className={styles.career}><div className={styles.panelHead}><h2>Your roster</h2><span>{roster.length}/8 · {run.mode.toUpperCase()}</span></div><div className={f.field}>{slots.map((slot,i)=><div key={slot}><span>{slot}</span><strong>{roster[i]?.name??"OPEN"}</strong><small>{roster[i]?.team??(i<5?"OFFENSE":"DEFENSE")}</small></div>)}</div></section>
 {draw&&!result&&<section className={styles.career}><div className={styles.panelHead}><h2>Draft a {slots[roster.length]}</h2><button className={styles.reroll} disabled={run.reroll!==null} onClick={spin}>{run.reroll===null?"Reroll draw":"Reroll used"}</button></div><div className={f.draw}><span>{draw.era}</span><strong>{teamNames[draw.franchise]}</strong><small>FEATURED FRANCHISE · +3 CHEMISTRY</small></div>{draw.choices.map(p=><button key={p.id} className={f.player+(p.team===draw.franchise?" "+f.featured:"")} onClick={()=>choose(p.id)}><div><small>{p.slot} · {p.team} · {p.team===draw.franchise?"FEATURED":"WILDCARD"}</small><strong>{p.name}</strong></div><div><small>SKILL</small><b>{p.skill}</b></div><div><small>REL</small><b>{p.reliability}</b></div><span>+</span></button>)}</section>}
 {result&&<section className={styles.career}><div className={styles.panelHead}><h2>Season complete</h2><span>{result.champion?"CHAMPIONS":"FINAL RECORD"}</span></div><div className={styles.record}><small>REGULAR SEASON</small><strong>{result.wins}<em>–</em>{result.losses}</strong><span>{result.champion?"League champions":result.wins>=10?"Playoff contender":"Missed playoffs"}</span></div><div className={f.gameGrid}>{result.games.map((g,i)=><div key={i} className={g.won?f.won:f.lost}><small>WEEK {i+1}</small><b>{g.for}–{g.against}</b><span>{g.won?"W":"L"}</span></div>)}</div>
 <div className={styles.metrics}>{(["offense","defense","chemistry","overall"] as const).map(k=><div key={k}><span>{k}</span><strong>{result[k]}</strong><div><i style={{width:result[k]+"%"}}/></div></div>)}</div><h3>Playoffs</h3>{result.bye&&<p className={styles.hint}>First-round bye earned.</p>}{result.postseason.length?result.postseason.map(g=><div key={g.round} className={styles.historyRow}><span>{g.round}</span><b>{g.for}–{g.against} · {g.won?"Win":"Loss"}</b></div>):<p className={styles.hint}>Win at least ten games to qualify in this fantasy format.</p>}<button className={styles.primary} onClick={share}>Share lineup <span>↗</span></button><button className={styles.secondary} onClick={()=>start(run.mode)}>Draft again</button></section>}
 <button className={styles.back} onClick={()=>{if(result||window.confirm("Abandon this unfinished draft?"))commit({...saveRef.current,run:null})}}>← Return to football lobby</button>
 </>}
 <section className={styles.career}><div className={styles.panelHead}><h2>Football career</h2><span>LOCAL RECORDS</span></div><div className={styles.careerGrid}><div><small>LINEUPS</small><strong>{stats.length}</strong></div><div><small>BEST WINS</small><strong>{stats.length?Math.max(...stats.map(s=>s.wins)):"—"}</strong></div><div><small>TITLES</small><strong>{stats.filter(s=>s.champion).length}</strong></div><div><small>PLAYER POOL</small><strong>{footballPlayers.length}</strong></div></div><p className={styles.hint}>Up to 100 distinct completed lineups, stored on this browser.</p></section>
 <section className={styles.career}><div className={styles.panelHead}><h2>Football IQ</h2><span>{Math.min(quiz.index+1,footballQuiz.length)}/{footballQuiz.length}</span></div>{q?<><h3>{q.q}</h3><div className={styles.quizAnswers}>{q.a.map((a,i)=><button key={a} className={styles.secondary+" "+(quiz.answer!==null&&i===q.correct?styles.answerCorrect:"")} disabled={quiz.answer!==null} onClick={()=>setQuiz({...quiz,answer:i,score:quiz.score+Number(i===q.correct)})}>{a}</button>)}</div>{quiz.answer!==null&&<><p role="status">{quiz.answer===q.correct?"Correct. ":"Not quite. "}{q.why}</p><button className={styles.primary} onClick={()=>setQuiz({...quiz,index:quiz.index+1,answer:null})}>{quiz.index===footballQuiz.length-1?"Finish":"Next question"}</button></>}</>:<><h3>{quiz.score}/{footballQuiz.length} correct</h3><button className={styles.secondary} onClick={()=>setQuiz({index:0,score:0,answer:null})}>Play again</button></>}</section>
 </>}
 <p role="status" className={styles.hint}>{message}</p><footer className={styles.note}>Independent football fantasy simulation. Eight representative positions, original estimated ratings, fictional scores and simplified playoff rules. Not affiliated with the NFL. No wagering.</footer>
 </main>
}
