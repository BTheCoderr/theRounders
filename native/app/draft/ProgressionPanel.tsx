"use client";
import {useState} from "react";
import {difficulties,quizFor,scoreQuiz,questionCount,questionsPerDifficulty,type Difficulty} from "./quiz";
import {boosterCost,levelInfo,rankInfo,rpRanks,missions,type Progress} from "./progression";
import styles from "./draft.module.css";
type Attempt={day:string;difficulty:Difficulty;answers:number[]};
export default function ProgressionPanel({progress,day,onQuiz,onBuy,view}:{progress:Progress;day:string;onQuiz:(day:string,difficulty:Difficulty,score:number)=>void;onBuy:()=>void;view:"quiz"|"rewards"}){
 const [attempt,setAttempt]=useState<Attempt|null>(null);
 const [choice,setChoice]=useState<number|null>(null);
 const [submitted,setSubmitted]=useState(false);
 const info=levelInfo(progress.xp),rank=rankInfo(progress.rp);
 const questions=attempt?quizFor(attempt.day,attempt.difficulty):[];
 const index=attempt?.answers.length??0;
 const complete=!!attempt&&index===questions.length;
 const q=questions[index];
 function next(){
  if(!attempt||choice===null||!submitted||complete)return;
  const answers=[...attempt.answers,choice];
  setAttempt({...attempt,answers});setChoice(null);setSubmitted(false);
  if(answers.length===questions.length){const score=scoreQuiz(questions,answers);if(score!==null)onQuiz(attempt.day,attempt.difficulty,score)}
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
  {view==="quiz"&&<div className={styles.quizBox}><div className={styles.panelHead}><h2>Hoop IQ</h2><span>4 QUESTIONS</span></div>
  {!attempt?<><p className={styles.hint}>Choose a difficulty from {questionCount} questions. Earn rewards once per difficulty per UTC day; replay for practice.</p><div className={styles.quizModes}>{difficulties.map(d=><button key={d} className={styles.secondary} disabled={!day} onClick={()=>{setAttempt({day,difficulty:d,answers:[]});setChoice(null);setSubmitted(false)}}>{d}<small>{questionsPerDifficulty[d]} questions</small><small>{progress.events.includes("quiz:"+day+":"+d)?"Practice":"Earn rewards"}</small></button>)}</div></>:complete?<><h3>{scoreQuiz(questions,attempt.answers)}/4 correct</h3><p className={styles.hint}>Rewards apply to the first completed attempt at this difficulty each UTC day.</p><button className={styles.secondary} onClick={()=>setAttempt(null)}>Choose another quiz</button></>:q&&<>
   <p className={styles.kicker}>{attempt.difficulty.toUpperCase()} / {index+1} OF {questions.length}</p><h3>{q.prompt}</h3><div className={styles.quizAnswers}>{q.choices.map((answer,i)=><button key={i} disabled={submitted} aria-pressed={choice===i} className={styles.secondary+" "+(submitted&&i===q.answer?styles.answerCorrect:choice===i?styles.answerSelected:"")} onClick={()=>setChoice(i)}>{answer}</button>)}</div>
   {submitted?<><p role="status" className={styles.hint}>{choice===q.answer?"Correct! ":"Not quite. "}{q.explanation}</p><button className={styles.primary} onClick={next}>{index===questions.length-1?"Finish quiz":"Next question"}</button></>:<button className={styles.primary} disabled={choice===null} onClick={()=>setSubmitted(true)}>Check answer</button>}
   <button className={styles.back} onClick={()=>{setAttempt(null);setChoice(null);setSubmitted(false)}}>Exit quiz</button>
  </>}
  </div>}
  <p className={styles.hint}>Local, unranked progression. Clearing browser storage resets rewards.</p>
 </section>
}
