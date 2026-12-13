"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {dynastyHallKey,parseDynastyHall,serializeDynastyHall} from "../hall";
import {historicalLocation,independentNotice} from "../identity";
import jerseyArt from "../arena-jersey";
import {dynastyRewards,dynastySeasonReward,pointBreakdown,parseProgress,progressionKey} from "../progression";
import {positions,eras,randomSeed,playerRating,grade,type Position} from "../engine";
import {createHistoricalDynasty,dynastySetups,dynastyCap,playYear,sign,scoutMarket,payroll,legacy,careerLeaders,strategies,strategyInfo,strategyFit,type Strategy,activePlayer,seasons,maxMoves,dynastyKey,parseDynasty,serializeDynasty,type Dynasty} from "../dynasty";
import styles from "../draft.module.css";
import dStyles from "./dynasty.module.css";
import TrophyRoom from "./TrophyRoom";
import {development} from "../careerMilestones";
function archiveCareer(d:Dynasty){if(d.history.length===10){const old=parseDynastyHall(window.localStorage.getItem(dynastyHallKey));window.localStorage.setItem(dynastyHallKey,serializeDynastyHall([...old,d]))}}
function syncRewards(d:Dynasty){const old=parseProgress(window.localStorage.getItem(progressionKey));const next=dynastyRewards(old,d);if(next!==old)window.localStorage.setItem(progressionKey,JSON.stringify(next));return next}
export default function DynastyPage(){
 const [game,setGame]=useState<Dynasty|null>(null);
 const [ready,setReady]=useState(false);
 const [strategy,setStrategy]=useState<Strategy>("balanced");
 const [position,setPosition]=useState<Position>("PG");
 const [message,setMessage]=useState("");
 const [confirm,setConfirm]=useState(false);
 const setups=useMemo(()=>dynastySetups(),[]);
 const [era,setEra]=useState<string>(eras[4]);
 const teamOptions=useMemo(()=>[...new Set(setups.filter(s=>s.era===era).map(s=>s.team))],[setups,era]);
 const [teamChoice,setTeamChoice]=useState("Chicago Bulls");
 const team=teamOptions.includes(teamChoice)?teamChoice:teamOptions[0];
 const yearOptions=useMemo(()=>setups.filter(s=>s.era===era&&s.team===team).map(s=>s.season),[setups,era,team]);
 const [seasonChoice,setSeasonChoice]=useState(1996);
 const season=yearOptions.includes(seasonChoice)?seasonChoice:yearOptions.at(-1);
 function startHistorical(){if(team&&season)commit(createHistoricalDynasty(randomSeed(),{era,team,season}))}
 const setupPanel=<section className={dStyles.setup}><p className={dStyles.eyebrow}>FRANCHISE SELECT</p><h2>Rewrite basketball history.</h2><p>Choose a real team and starting season. Build from its historical roster and compete for ten simulated seasons.</p><div className={dStyles.setupFields}><label>ERA<select value={era} onChange={e=>setEra(e.target.value)}>{eras.map(v=><option key={v}>{v}</option>)}</select></label><label>TEAM<select value={team??""} onChange={e=>setTeamChoice(e.target.value)}>{teamOptions.map(v=><option key={v}>{v}</option>)}</select></label><label>STARTING SEASON<select value={season??""} onChange={e=>setSeasonChoice(Number(e.target.value))}>{yearOptions.map(v=><option key={v} value={v}>{v-1}–{String(v).slice(-2)}</option>)}</select></label></div><button className={styles.primary} disabled={!team||!season} onClick={startHistorical}>Take over {team??"franchise"} <span>→</span></button><small>Alternate history · Era-wide fantasy free agency · Simulated contracts</small></section>;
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
 const cap=game?dynastyCap(game):145;
 const lineup=game?.roster.map(activePlayer)??[];
 const scouting=useMemo(()=>game&&game.year<=seasons?scoutMarket(game,position):null,[game,position]);
 const rating=game?grade(lineup).overall:0;
 return <main className={styles.shell}>
  <Link href="/draft" className={styles.back}>← Game room</Link>
  <header className={styles.hero}><div><p className={styles.kicker}>ROUNDERS DRAFT / FRANCHISE MODE</p><h1>BUILD A<br/><em>DYNASTY.</em></h1><p>Ten seasons. Five roster slots. Earn RP, XP and coins.</p></div><div className={styles.heroNumber} aria-hidden="true">10<span>SEASONS</span></div></header>
  {!ready?<p>Loading career…</p>:!game?setupPanel:<>
   {game.setup&&<div className={dStyles.franchiseBanner} style={{backgroundImage:`linear-gradient(90deg,#060d19ef,#060d1977),url("${jerseyArt}")`,backgroundSize:"cover",backgroundPosition:"center right"}}><div><p className={dStyles.eyebrow}>{game.setup.era} · ALTERNATE HISTORY</p><h2>{game.setup.team}</h2><span>Origin: {game.setup.season-1}–{String(game.setup.season).slice(-2)}</span></div><strong>{Math.min(game.year,10)}<small> / 10</small></strong></div>}
   <div className={dStyles.summary}>
    <div><small>SEASON</small><strong>{complete?"10 / 10":game.year+" / 10"}</strong></div><div><small>TITLES</small><strong>{stats?.titles}</strong></div><div><small>LEGACY</small><strong>{stats?.score}</strong></div><div><small>TEAM OVR</small><strong>{rating}</strong></div>
   </div>
   <TrophyRoom career={game}/>
   <section className={styles.career}><div className={styles.panelHead}><h2>{complete?"Career complete":"Roster management"}</h2><span>{complete?"FINAL ROSTER":maxMoves-game.moves+" MOVES LEFT"}</span></div>
    <p className={styles.hint}>Salary and age are simulated. A higher individual OVR does not guarantee a better lineup fit. The 2026–27 archive contains partial-season records.</p><div className={dStyles.cap}><span>Payroll <b>${total}M / ${cap}M</b></span><span>Cap room <b>${cap-total}M</b></span></div>
    <div className={dStyles.track} role="progressbar" aria-label="Salary cap used" aria-valuemin={0} aria-valuemax={cap} aria-valuenow={total}><i style={{width:total/cap*100+"%"}}/></div>
    <div className={dStyles.roster}>{game.roster.map((c,i)=><div className={dStyles.rosterRow} key={c.playerId}><span className={dStyles.pos}>{positions[i]}</span><div><strong>{lineup[i].name}</strong><small>Age {c.age} · {c.tenure} completed seasons · {historicalLocation(lineup[i].team)}</small></div><b>{playerRating(lineup[i])} <small>OVR</small>{development(c).change!==0&&<small className={dStyles.development} data-up={development(c).change>0}>{development(c).change>0?"+":""}{development(c).change} this year</small>}</b><b>${c.salary}M</b></div>)}</div>
    {!complete&&<><h3>Free agent market</h3><p className={styles.hint}>{game.setup?`Scouting ${game.setup.era} · best affordable talent, marquee players and rotating value picks.`:"Replace a player in the same position."} Two moves per season. Outgoing contracts are released.</p>
     <div className={dStyles.positionTabs} aria-label="Free agent position">{positions.map(p=><button key={p} type="button" aria-pressed={position===p} className={position===p?dStyles.selected:""} onClick={()=>setPosition(p)}>{p}</button>)}</div>
     {scouting&&<><div className={dStyles.marketBudget}><div><small>CURRENT {position}</small><strong>{scouting.current.name} · {playerRating(scouting.current)} OVR</strong></div><div><small>AVAILABLE FOR REPLACEMENT</small><strong>${scouting.budget}M</strong></div></div>
     <div className={dStyles.marketGrid}>{scouting.offers.map(o=>{const player=o.player;return <article key={player.id} className={dStyles.marketCard} data-featured={o.tag==="Best upgrade"||o.tag==="Legend"}><div className={dStyles.marketTop}><span className={dStyles.marketRating}>{playerRating(player)}<small>OVR</small></span><div><span className={dStyles.marketTag}>{o.tag.toUpperCase()}</span><h4>{player.name}</h4><small>{historicalLocation(player.team)} · {player.season?player.season-1+"–"+String(player.season).slice(-2):player.era}</small></div><b className={o.delta>0?dStyles.upgrade:dStyles.marketDelta}>{o.delta>0?"+":""}{o.delta} OVR</b></div><div className={dStyles.offerStats}><span>Salary <b>${o.cost}M</b></span><span>Cap room after <b>${o.capRoom}M</b></span></div><button className={dStyles.sign} disabled={!!o.reason} onClick={()=>{const next=sign(game,position,player.id);if(next!==game)commit(next)}}>{o.reason??"Sign player"}{!o.reason&&" →"}</button></article>})}</div></>}
     <details className={dStyles.coaching}><summary>Coaching game plan · {strategyInfo[strategy].label}</summary><section className={styles.statPanel}><div className={styles.quizAnswers}>{strategies.map(s=><button type="button" key={s} aria-pressed={strategy===s} className={styles.secondary+" "+(strategy===s?styles.answerSelected:"")} onClick={()=>setStrategy(s)}>{strategyInfo[s].label}</button>)}</div><p>{strategyInfo[strategy].description}</p><p>Lineup fit: {strategyFit(game,strategy).boost.toFixed(1)} strength adjustment · Availability risk ×{strategyFit(game,strategy).risk.toFixed(2)}</p></section></details>
     <button className={styles.primary} onClick={()=>commit(playYear(game,strategy))}>Simulate season {game.year} <span>→</span></button>
    </>}
   </section>
   {latest&&<section className={styles.career} aria-live="polite"><div className={styles.panelHead}><h2>Season {latest.year} recap</h2><span>{latest.champion?"CHAMPIONS":latest.wins>=42?"PLAYOFFS":"MISSED PLAYOFFS"}</span></div><div className={dStyles.score}>{latest.wins}–{latest.losses}</div><p>Game plan: {strategyInfo[latest.strategy??"balanced"].label}</p><p>Playoff series won: {latest.playoffRounds}/4 · Team OVR: {latest.overall}</p>{reward&&<p className={styles.hint}>Season reward: {pointBreakdown(latest).total.toLocaleString()} RP · {reward.xp} XP · {reward.coins} coins (once per career seed and season). {complete?"Career completion: +500 RP, 150 XP and 75 coins.":""}</p>}<h3>Simulated player availability</h3>{latest.missed.every(m=>m.games===0)?<p className={styles.hint}>No simulated absences this season.</p>:latest.missed.filter(m=>m.games>0).map(m=><p className={styles.hint} key={m.playerId}>{latest.stats.find(p=>p.id===m.playerId)?.name??m.playerId} — {m.games} simulated games missed</p>)}</section>}
   <section className={styles.career}><div className={styles.panelHead}><h2>Franchise history</h2><span>{stats?.wins} WINS</span></div><p className={styles.hint}>Longest title streak: {stats?.bestStreak} · Legacy = wins + 100 per title + 25 per longest title streak season.</p>{game.history.length===0?<p className={styles.hint}>Your first season is ahead of you.</p>:[...game.history].reverse().map(y=><div key={y.year} className={styles.historyRow}><span>Season {y.year}</span><b>{y.wins}–{y.losses} {y.champion?"· Champion":""}</b></div>)}</section>
   {game.history.length>0&&<section className={styles.statPanel}><h3>Franchise career leaders</h3><table className={styles.statTable}><thead><tr>{["Player","GP","PTS","REB","AST","MVP"].map(x=><th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{careerLeaders(game).map(p=><tr key={p.id}><th scope="row">{p.name}</th><td>{p.games}</td><td>{p.points}</td><td>{p.rebounds}</td><td>{p.assists}</td><td>{p.mvpAwards}</td></tr>)}</tbody></table><p>Career totals include completed regular seasons, including players who left the roster.</p></section>}
   <section className={styles.career}>{confirm?<><p>Replace your saved career? This cannot be undone.</p><button className={styles.primary} onClick={()=>{setGame(null);setConfirm(false);try{window.localStorage.removeItem(dynastyKey)}catch{/* session only */}}}>Choose new franchise</button><button className={styles.secondary} onClick={()=>setConfirm(false)}>Cancel</button></>:<button className={styles.secondary} onClick={()=>setConfirm(true)}>Start a new dynasty</button>}</section>
  </>}
  <p role="status" className={styles.hint}>{message}</p><footer className={styles.note}>{independentNotice} Ages, salaries and player absences are fictional gameplay values, not actual contract or medical information. Saves stay in this browser. No wagering.</footer>
 </main>
}
