"use client";
import {useState,useRef,useEffect} from "react";
import {difficulties,quizFor,scoreQuiz,questionCount,questionsPerDifficulty,quizLength,quizBasePoints,quizUnits,randomQuizSeed,quizSeconds,quizTimeLeft,lockQuizAnswer,quizBroadcast,quizReview,type Question,type Difficulty} from "./quiz";
import {boosterCost,levelInfo,rankInfo,rpRanks,missions,type Progress} from "./progression";
import styles from "./draft.module.css";
type Attempt={day:string;difficulty:Difficulty;answers:number[];questions:Question[];timed:boolean};
export default function ProgressionPanel({progress,day,onQuiz,onBuy,view}:{progress:Progress;day:string;onQuiz:(day:string,difficulty:Difficulty,score:number,units:number)=>void;onBuy:()=>void;view:"quiz"|"rewards"}){
 const [attempt,setAttempt]=useState<Attempt|null>(null);
 const [choice,setChoice]=useState<number|null>(null);
 const [halftime,setHalftime]=useState(false);
 const [clock,setClock]=useState(0);
 const deadline=useRef<number|null>(null),locked=useRef(false),advanced=useRef(false);
 const [timed,setTimed]=useState(true);
 const [reviewOpen,setReviewOpen]=useState(false);
 const info=levelInfo(progress.xp),rank=rankInfo(progress.rp);
 const recent=useRef<Partial<Record<Difficulty,string[]>>>({});
 const questions=attempt?.questions??[];
 function beginClock(d:Difficulty,isTimed:boolean){
  locked.current=false;setChoice(null);setClock(quizSeconds[d]);
  deadline.current=isTimed?Date.now()+quizSeconds[d]*1000:null;
 }
 function start(d:Difficulty){
  const questions=quizFor(day,d,randomQuizSeed(),recent.current[d]);
  recent.current[d]=questions.map(q=>q.prompt);
  setAttempt({day,difficulty:d,answers:[],questions,timed});setReviewOpen(false);setHalftime(false);beginClock(d,timed);
 }
 const index=attempt?.answers.length??0;
 const complete=!!attempt&&index===questions.length;
 const q=questions[index];
 useEffect(()=>{advanced.current=false},[attempt?.questions,index,halftime]);
 const stats=attempt?quizBroadcast(questions,attempt.answers,attempt.difficulty):null;
 const reveal=attempt&&choice!==null?quizBroadcast(questions,[...attempt.answers,choice],attempt.difficulty):null;
 function answer(i:number){
  if(!attempt||!q||halftime||locked.current)return;
  locked.current=true;const now=Date.now();setClock(deadline.current===null?quizSeconds[attempt.difficulty]:quizTimeLeft(deadline.current,now));setChoice(lockQuizAnswer(i,deadline.current,now));
 }
 useEffect(()=>{
  if(!attempt?.timed||complete||halftime||choice!==null||deadline.current===null)return;
  const tick=()=>{if(deadline.current===null||locked.current)return;const left=quizTimeLeft(deadline.current,Date.now());setClock(left);if(left===0){locked.current=true;setChoice(-1)}};
  tick();const timer=setInterval(tick,100);return()=>clearInterval(timer);
 },[attempt,complete,halftime,choice]);
 function exit(){locked.current=true;deadline.current=null;setAttempt(null);setChoice(null);setHalftime(false)}
 function next(){
  if(!attempt||choice===null||complete||advanced.current)return;
  advanced.current=true;
  const answers=[...attempt.answers,choice];
  setAttempt({...attempt,answers});setChoice(null);
  if(answers.length===questions.length){
   deadline.current=null;const score=scoreQuiz(questions,answers),units=quizUnits(questions,answers);
   if(attempt.timed&&score!==null&&units!==null)onQuiz(attempt.day,attempt.difficulty,score,units);
  }else if(answers.length===4){deadline.current=null;setHalftime(true)}
  else beginClock(attempt.difficulty,attempt.timed);
 }
 return <section className={styles.career}>
  {view==="rewards"&&<><div className={styles.panelHead}><h2>Player progression</h2><span>LOCAL PROFILE</span></div>
  <div className={styles.profileBand}><div><small>LEVEL {info.level}</small><strong>{rank.rank}</strong></div><div><small>XP</small><strong>{progress.xp}</strong></div><div><small>COINS</small><strong>{progress.coins}</strong></div></div>
  <section className={styles.rpReward}><p className={styles.kicker}>PERFORMANCE RANK</p><strong className={styles.rpTotal}>{progress.rp.toLocaleString()} RP</strong><div className={styles.rpLine}><b>{rank.rank}</b><span>{rank.next?rank.remaining.toLocaleString()+" RP until "+rank.next:"Maximum rank"}</span></div><div className={styles.rpTrack}><i style={{width:rank.percent+"%"}}/></div><details><summary>Rank ladder</summary>{rpRanks.map(r=><div className={styles.rpLine} key={r.name}><span>{r.name}</span><b>{r.min.toLocaleString()} RP</b></div>)}</details></section>
  <div className={styles.xpTrack} role="progressbar" aria-label="XP toward next level" aria-valuemin={0} aria-valuemax={250} aria-valuenow={info.into}><i style={{width:info.into/250*100+"%"}}/></div><p className={styles.hint}>{250-info.into} XP to next level. Earn coins by playing; no real-money purchases.</p>
  <div className={styles.panelHead}><h2>Daily missions</h2><span>UTC · {day||"—"}</span></div>
  {missions(day).map(m=>{const earned=progress.events.includes("mission:"+day+":"+m.id);return <div className={styles.missionRow} key={m.id}><div><strong>{m.title}</strong><small>{m.description}</small></div><span>{earned?"CLAIMED":"+"+m.xp+" XP / "+m.coins+" C"}</span></div>})}
  <div className={styles.booster}><div><strong>Double XP booster</strong><p className={styles.hint}>Doubles XP on your next eligible completed classic lineup. No effect on draft choices, wins or competitive scores.</p></div><button className={styles.secondary} disabled={progress.boost||progress.coins<boosterCost} onClick={onBuy}>{progress.boost?"Armed":boosterCost+" coins"}</button></div>
  </>}
  {view==="quiz"&&<div className={styles.quizBox}><div className={styles.panelHead}><h2>Hoop IQ</h2><span>8 QUESTIONS · 4 QUARTERS</span></div>
  {!attempt?<><div className={styles.quizShowIntro}><p className={styles.kicker}>THE BASKETBALL KNOWLEDGE ARENA</p><h3>Beat the clock.</h3><p>Four quarters. Double points after halftime. Build a hot streak and finish with a clutch bonus.</p></div><p className={styles.hint}>{questionCount.toLocaleString()} questions across basketball history, stats and court IQ. The clock keeps running when you leave the quiz tab.</p><div className={styles.quizPlayMode}><button className={styles.secondary} aria-pressed={timed} onClick={()=>setTimed(true)}>Shot clock · Rewards</button><button className={styles.secondary} aria-pressed={!timed} onClick={()=>setTimed(false)}>Untimed practice</button></div><div className={styles.quizModes}>{difficulties.map(d=><button key={d} className={styles.secondary} disabled={!day} onClick={()=>start(d)}>{d}<small>{questionsPerDifficulty[d].toLocaleString()} questions</small><small>{quizBasePoints[d]} pts · {timed?quizSeconds[d]+"s":"No clock"}</small><small>{!timed||progress.events.includes("quiz:"+day+":"+d)?"Practice":"Earn rewards"}</small></button>)}</div></>:complete&&stats?<><div className={styles.quizShowIntro}><p className={styles.kicker}>FINAL SCORE · {attempt.difficulty.toUpperCase()}</p><h3>{stats.points.toLocaleString()} PTS</h3><p>{stats.correct}/{quizLength} correct · Best streak {stats.bestStreak} · {stats.timeouts} timeouts</p></div><div className={styles.quizQuarterGrid}>{stats.quarters.map((pts,i)=><div key={i}><small>Q{i+1}</small><strong>{pts.toLocaleString()}</strong></div>)}</div><p className={styles.hint}>Bonus points: {stats.bonus}. {attempt.timed?"XP and coins apply once per difficulty per UTC day.":"Untimed practice does not award XP or coins."}</p><button className={styles.primary} onClick={()=>start(attempt.difficulty)}>Play again</button><button className={styles.secondary} aria-expanded={reviewOpen} onClick={()=>setReviewOpen(v=>!v)}>{reviewOpen?"Hide answer review":"Review all 8 answers"}</button>{reviewOpen&&<div className={styles.quizReview}>{quizReview(questions,attempt.answers,attempt.difficulty)?.map((item,i)=><article key={i} data-outcome={item.outcome}><small>QUESTION {i+1} · {item.outcome.toUpperCase()} · +{item.points} PTS</small><strong>{item.prompt}</strong>{item.outcome!=="correct"&&<p>Your answer: {item.selected??"Time expired"}</p>}<p>Correct: {item.correct}</p><p className={styles.hint}>{item.explanation}</p></article>)}</div>}<button className={styles.secondary} onClick={exit}>Choose another quiz</button></>:halftime&&stats?<><div className={styles.quizShowIntro}><p className={styles.kicker}>HALFTIME</p><h3>{stats.points.toLocaleString()} PTS</h3><p>{stats.correct}/4 correct · The second half is worth double.</p></div><button className={styles.primary} onClick={()=>{setHalftime(false);beginClock(attempt.difficulty,attempt.timed)}}>Start third quarter</button><button className={styles.back} onClick={exit}>Exit quiz</button></>:q&&stats&&<>
  <div className={styles.quizScoreboard}><div><small>Q{Math.floor(index/2)+1} · {index+1}/8</small><strong>{(reveal??stats).points.toLocaleString()} PTS</strong></div><div><small>{attempt.timed?"SHOT CLOCK":"PRACTICE"}</small><strong data-low={attempt.timed&&clock<=5}>{attempt.timed?choice===-1?"00":String(clock).padStart(2,"0"):"∞"}</strong></div></div>
  {attempt.timed&&<div className={styles.quizClockTrack} role="progressbar" aria-label="Shot clock seconds remaining" aria-valuemin={0} aria-valuemax={quizSeconds[attempt.difficulty]} aria-valuenow={clock}><i data-low={clock<=5} style={{width:clock/quizSeconds[attempt.difficulty]*100+"%"}}/></div>}
  <div className={styles.quizQuarterGrid}>{[0,1,2,3].map(i=><div key={i} data-current={i===Math.floor(index/2)}><small>Q{i+1}</small><strong>{(reveal??stats).quarters[i].toLocaleString()}</strong></div>)}</div>
  <p className={styles.kicker}>{index===quizLength-1?"CLUTCH SHOT · ":q.weight===2?"DOUBLE POINTS · ":""}{q.weight*quizBasePoints[attempt.difficulty]} BASE PTS · {(reveal??stats).streak>=3?"HOT STREAK":"STREAK "+(reveal??stats).streak}</p><h3>{q.prompt}</h3>
  <div className={styles.quizAnswers}>{q.choices.map((a,i)=><button key={i} disabled={choice!==null} aria-pressed={choice===i} className={styles.secondary+" "+(choice!==null&&i===q.answer?styles.answerCorrect:choice===i?styles.quizAnswerWrong:"")} onClick={()=>answer(i)}><span>{String.fromCharCode(65+i)}.</span> {a}</button>)}</div>
  {choice!==null&&<><p role="status" className={styles.hint}>{choice===-1?"Shot clock violation. ":choice===q.answer?"Correct! +"+(reveal?.gains[index]??0)+" PTS. ":"Not quite. "}{q.explanation}</p><button className={styles.primary} onClick={next}>{index===7?"Final scoreboard":index===3?"Go to halftime":"Next question"}</button></>}
  <button className={styles.back} onClick={exit}>Exit quiz</button>
  </>}
  </div>}
  <p className={styles.hint}>Local, unranked progression. Clearing browser storage resets rewards.</p>
 </section>
}
