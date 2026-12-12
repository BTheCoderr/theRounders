"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {dynastyHallKey,parseDynastyHall,serializeDynastyHall} from "../hall";
import {historicalLocation,independentNotice} from "../identity";
import {dynastyRewards,dynastySeasonReward,parseProgress,progressionKey} from "../progression";
import {positions,randomSeed,playerRating,grade,type Position} from "../engine";
import {createDynasty,playYear,sign,market,payroll,legacy,careerLeaders,strategies,strategyInfo,strategyFit,type Strategy,activePlayer,salary,salaryCap,seasons,maxMoves,dynastyKey,parseDynasty,serializeDynasty,type Dynasty} from "../dynasty";
import styles from "../draft.module.css";
import dStyles from "./dynasty.module.css";
function archiveCareer(d:Dynasty){if(d.history.length===10){const old=parseDynastyHall(window.localStorage.getItem(dynastyHallKey));window.localStorage.setItem(dynastyHallKey,serializeDynastyHall([...old,d]))}}
function syncRewards(d:Dynasty){const old=parseProgress(window.localStorage.getItem(progressionKey));const next=dynastyRewards(old,d);if(next!==old)window.localStorage.setItem(progressionKey,JSON.stringify(next));return next}
export default function DynastyPage(){
 const [game,setGame]=useState<Dynasty|null>(null);
 const [ready,setReady]=useState(false);
 const [strategy,setStrategy]=useState<Strategy>("balanced");
 const [position,setPosition]=useState<Position>("PG");
 const [message,setMessage]=useState("");
 const [confirm,setConfirm]=useState(false);
 useEffect(()=>{
  try{const raw=window.localStorage.getItem(dynastyKey);const saved=parseDynasty(raw);setGame(saved);if(saved){syncRewards(saved);archiveCareer(saved)}if(raw&&!saved)setMessage("Saved career could not be loaded. Start a new one.")}
  catch{setMessage("Browser storage unavailable; progress will last for this session only.")}
  setReady(true);
 },[]);
 function commit(next:Dynasty){setGame(next);setConfirm(false);try{window.localStorage.setItem(dynastyKey,serializeDynasty(next));try{syncRewards(next);archiveCareer(next);setMessage("Career and rewards saved.")}catch{setMessage("Career saved. Rewards could not be saved; they will be retried when you reopen the career or lobby.")}}catch{setMessage("Save unavailable; progress lasts for this session only.")}}
 const stats=game?legacy(game):null;
 const latest=game?.history.at(-1);
 const reward=latest?dynastySeasonReward(latest.wins,latest.champion):null;
 const complete=!!game&&game.year>seasons;
 const total=game?payroll(game):0;
 const lineup=game?.roster.map(activePlayer)??[];
 const current=game?.roster[positions.indexOf(position)];
 const rating=game?grade(lineup).overall:0;
 return <main className={styles.shell}>
  <Link href="/draft" className={styles.back}>← Game room</Link>
  <header className={styles.hero}><div><p className={styles.kicker}>ROUNDERS DRAFT / FRANCHISE MODE</p><h1>BUILD A<br/><em>DYNASTY.</em></h1><p>Ten seasons. Five roster slots. Earn XP and coins each season.</p></div><div className={styles.heroNumber} aria-hidden="true">10<span>SEASONS</span></div></header>
  {!ready?<p>Loading career…</p>:!game?<section className={styles.mode}><h2>Take the front office</h2><p>Start with five historical players at simulated ages, manage a $120M fantasy cap and chase a decade of championships.</p><button className={styles.primary} onClick={()=>commit(createDynasty(randomSeed()))}>Start dynasty <span>→</span></button></section>:<>
   <div className={dStyles.summary}>
    <div><small>SEASON</small><strong>{complete?"10 / 10":game.year+" / 10"}</strong></div><div><small>TITLES</small><strong>{stats?.titles}</strong></div><div><small>LEGACY</small><strong>{stats?.score}</strong></div><div><small>TEAM OVR</small><strong>{rating}</strong></div>
   </div>
   <section className={styles.career}><div className={styles.panelHead}><h2>{complete?"Career complete":"Roster management"}</h2><span>{complete?"FINAL ROSTER":maxMoves-game.moves+" MOVES LEFT"}</span></div>
    <div className={dStyles.cap}><span>Payroll <b>${total}M / ${salaryCap}M</b></span><span>Cap room <b>${salaryCap-total}M</b></span></div>
    <div className={dStyles.track} role="progressbar" aria-label="Salary cap used" aria-valuemin={0} aria-valuemax={salaryCap} aria-valuenow={total}><i style={{width:total/salaryCap*100+"%"}}/></div>
    <div className={dStyles.roster}>{game.roster.map((c,i)=><div className={dStyles.rosterRow} key={c.playerId}><span className={dStyles.pos}>{positions[i]}</span><div><strong>{lineup[i].name}</strong><small>Age {c.age} · {c.tenure} completed seasons · {historicalLocation(lineup[i].team)}</small></div><b>{playerRating(lineup[i])} <small>OVR</small></b><b>${c.salary}M</b></div>)}</div>
    {!complete&&<><h3>Free agent market</h3><p className={styles.hint}>Replace a player in the same position. Up to two signings per season, within the cap. The outgoing contract is released.</p>
     <div className={dStyles.positionTabs} aria-label="Free agent position">{positions.map(p=><button key={p} type="button" aria-pressed={position===p} className={position===p?dStyles.selected:""} onClick={()=>setPosition(p)}>{p}</button>)}</div>
     {market(game,position).map(p=>{const cost=salary(p);const disabled=game.moves>=maxMoves||total-(current?.salary??0)+cost>salaryCap;return <div className={dStyles.rosterRow} key={p.id}><div><strong>{p.name}</strong><small>{historicalLocation(p.team)} · {playerRating(p)} base OVR</small></div><b>${cost}M</b><button className={dStyles.sign} disabled={disabled} onClick={()=>{const next=sign(game,position,p.id);if(next!==game)commit(next)}}>{disabled?"Unavailable":"Sign"}</button></div>})}
     <section className={styles.statPanel}><h3>Coaching game plan</h3><div className={styles.quizAnswers}>{strategies.map(s=><button type="button" key={s} aria-pressed={strategy===s} className={styles.secondary+" "+(strategy===s?styles.answerSelected:"")} onClick={()=>setStrategy(s)}>{strategyInfo[s].label}</button>)}</div><p>{strategyInfo[strategy].description}</p><p>Lineup fit: {strategyFit(game,strategy).boost.toFixed(1)} strength adjustment · Availability risk ×{strategyFit(game,strategy).risk.toFixed(2)}</p></section>
     <button className={styles.primary} onClick={()=>commit(playYear(game,strategy))}>Simulate season {game.year} <span>→</span></button>
    </>}
   </section>
   {latest&&<section className={styles.career} aria-live="polite"><div className={styles.panelHead}><h2>Season {latest.year} recap</h2><span>{latest.champion?"CHAMPIONS":latest.wins>=42?"PLAYOFFS":"MISSED PLAYOFFS"}</span></div><div className={dStyles.score}>{latest.wins}–{latest.losses}</div><p>Game plan: {strategyInfo[latest.strategy??"balanced"].label}</p><p>Playoff series won: {latest.playoffRounds}/4 · Team OVR: {latest.overall}</p>{reward&&<p className={styles.hint}>Season reward: {reward.xp} XP · {reward.coins} coins (once per career seed and season). {complete?"Career completion: +150 XP and 75 coins.":""}</p>}<h3>Simulated player availability</h3>{latest.missed.every(m=>m.games===0)?<p className={styles.hint}>No simulated absences this season.</p>:latest.missed.filter(m=>m.games>0).map(m=><p className={styles.hint} key={m.playerId}>{m.playerId.replaceAll("-"," ")} — {m.games} simulated games missed</p>)}</section>}
   <section className={styles.career}><div className={styles.panelHead}><h2>Franchise history</h2><span>{stats?.wins} WINS</span></div><p className={styles.hint}>Longest title streak: {stats?.bestStreak} · Legacy = wins + 100 per title + 25 per longest title streak season.</p>{game.history.length===0?<p className={styles.hint}>Your first season is ahead of you.</p>:[...game.history].reverse().map(y=><div key={y.year} className={styles.historyRow}><span>Season {y.year}</span><b>{y.wins}–{y.losses} {y.champion?"· Champion":""}</b></div>)}</section>
   {game.history.length>0&&<section className={styles.statPanel}><h3>Franchise career leaders</h3><table className={styles.statTable}><thead><tr>{["Player","GP","PTS","REB","AST","MVP"].map(x=><th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{careerLeaders(game).map(p=><tr key={p.id}><th scope="row">{p.name}</th><td>{p.games}</td><td>{p.points}</td><td>{p.rebounds}</td><td>{p.assists}</td><td>{p.mvpAwards}</td></tr>)}</tbody></table><p>Career totals include completed regular seasons, including players who left the roster.</p></section>}
   <section className={styles.career}>{confirm?<><p>Replace your saved career? This cannot be undone.</p><button className={styles.primary} onClick={()=>commit(createDynasty(randomSeed()))}>Confirm new dynasty</button><button className={styles.secondary} onClick={()=>setConfirm(false)}>Cancel</button></>:<button className={styles.secondary} onClick={()=>setConfirm(true)}>Start a new dynasty</button>}</section>
  </>}
  <p role="status" className={styles.hint}>{message}</p><footer className={styles.note}>{independentNotice} Ages, salaries and player absences are fictional gameplay values, not actual contract or medical information. Saves stay in this browser. No wagering.</footer>
 </main>
}
