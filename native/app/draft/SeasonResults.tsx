"use client";
import {useEffect,useState,useRef} from "react";
import {type simulate,type Player} from "./engine";
import {playCue} from "./audio";
import ScoutReport from "./ScoutReport";
import GameBroadcast from "./GameBroadcast";
import ClutchChallenge from "./ClutchChallenge";
import LineupPoster from "./LineupPoster";
import type {PosterMode} from "./poster";
import {pointBreakdown,rankInfo,dailyRankEligible,type Progress} from "./progression";
import {compareScores} from "./challenge";
import styles from "./draft.module.css";
import ballArt from "./arena-ball";
import trophyArt from "./arena-trophy";
type Result=ReturnType<typeof simulate>;
export default function SeasonResults({result,onFinish,onShare,onChallenge,onReplay,copied,opponent,roster,seed,mode,progress,day,recordId}:{roster:Player[];seed:number;mode:PosterMode;result:Result;onFinish:()=>void;onShare:()=>void;onChallenge:()=>void;onReplay:()=>void;copied:string;opponent:Result|null;progress:Progress;day:string;recordId:string}){
 const [played,setPlayed]=useState(82);
 const [replay,setReplay]=useState<number|null>(null);
 const [coaching,setCoaching]=useState(false);
 const [speed,setSpeed]=useState(0);
 const [started,setStarted]=useState(true);
 const complete=played===82;
 const ranked=mode!=="daily"||dailyRankEligible(progress,day,recordId);
 const dailyBonus=mode==="daily"&&ranked;
 const points=pointBreakdown({wins:result.wins,champion:result.postseason.champion,qualified:result.postseason.qualified,playoffRounds:result.postseason.series.filter(s=>s.wins===4).length},dailyBonus);
 const rank=rankInfo(progress.rp);
 const lastPlayed=useRef(0);
 useEffect(()=>{const previous=lastPlayed.current;lastPlayed.current=played;if(played<=previous)return;if(played===82&&result.postseason.champion){playCue("champion");return}if(played-previous!==1||speed===3)return;const g=result.games[played-1];if(g)playCue(g.close?"close":g.won?"win":"loss")},[played,result,speed]);
 const game=played>0?result.games[played-1]:null;
 const box=played>0?result.boxScores[played-1]:null;
 useEffect(()=>{
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!started||complete||speed===0||replay!==null)return;
  const timer=window.setInterval(()=>setPlayed(n=>Math.min(82,n+(reduced?82:1))),speed===1?600:speed===2?180:65);
  return ()=>window.clearInterval(timer);
 },[speed,complete,replay,started]);
 useEffect(()=>{if(complete)onFinish()},[complete,onFinish]);
 const wins=result.results.slice(0,played).filter(Boolean).length;
 const losses=played-wins;
 if(!started)return <section className={styles.selection} aria-label="Choose how to play your season">
  <div className={styles.panelHead}><h2>Your lineup is ready</h2><span>5/5 PICKS</span></div>
  <p className={styles.hint}>Choose how you want to play. You can switch to quick simulation at any time.</p>
  <div className={styles.record}><small>TEAM RATING</small><strong>{result.overall}</strong><span>82 games await</span></div>
  <div style={{display:"grid",gap:12}}>
   <button type="button" className={styles.primary} onClick={()=>{setStarted(true);setPlayed(82)}}>Quick simulate season <span>→</span></button>
   <p className={styles.hint}>Instant regular-season and playoff results. No coaching required.</p>
   <button type="button" className={styles.secondary} onClick={()=>{setStarted(true);setSpeed(2)}}>Watch season simulation <span>→</span></button>
   <p className={styles.hint}>Follow each game, adjust speed or pause whenever you like.</p>
   <button type="button" className={styles.secondary} onClick={()=>{setStarted(true);setPlayed(1);setCoaching(true);setReplay(0)}}>Coach a game <span>→</span></button>
   <p className={styles.hint}>Make halftime decisions in an exhibition, then simulate the rest of your season. Exhibition scores do not alter saved records.</p>
  </div>
 </section>;
 return <section className={styles.selection} aria-label="Season results">
  <div className={styles.panelHead}><h2>{complete?"Season complete":"Simulating season"}</h2><span>{played}/82 GAMES</span></div>
  <div className={styles.record+" "+styles.artResult} style={{backgroundImage:`linear-gradient(90deg,#060d19eb,#060d1977),url("${complete&&result.postseason.champion?trophyArt:ballArt}")`}}><small>{complete?"FINAL RECORD":"LIVE RECORD"}</small><strong>{wins}<em>–</em>{losses}</strong><span>{complete?(wins===82?"Perfect season · 82–0":wins>=70?"Historic season":wins>=55?"Title contender":wins>=42?"Playoff season":"Missed playoffs"):"Your team is on the court"}</span></div>
  {game&&<div className={styles.liveBroadcast} aria-label={"Game "+game.number+" final score"}>
   <div className={styles.broadcastHead}><span>ROUNDERS / GAME {game.number} · {game.home?"HOME":"AWAY"}</span><span className={styles.broadcastEvent}>FINAL</span></div>
   <div className={styles.broadcastScore}><div><small>YOUR FIVE</small><strong>{game.points}</strong></div><b>VS</b><div><small>{game.opponent}</small><strong>{game.opponentPoints}</strong></div></div>
   <div style={{display:"grid",gap:3}}>{([["POINTS",game.points,game.opponentPoints],["TEAM RATING",result.overall,game.opponentRating]] as const).map(([label,a,b])=><div key={label} style={{display:"grid",gridTemplateColumns:"1fr 2fr 1fr",textAlign:"center",alignItems:"center",background:"#202b3a",border:"1px solid #ffffff24",padding:"6px 8px",color:"#f5f7fb",fontVariantNumeric:"tabular-nums"}}><strong>{a}</strong><small>{label}</small><strong>{b}</strong></div>)}</div>
   <p className={styles.hint}>{game.event} · {Math.abs(game.streak)} game {game.streak>0?"winning":"losing"} streak · Simulated final</p>
  </div>}
  {game&&replay===null&&<button type="button" className={styles.secondary} onClick={()=>{setCoaching(false);setReplay(game.number-1)}}>Watch game replay →</button>}
  {game&&replay===null&&<button type="button" className={styles.primary} onClick={()=>{setCoaching(true);setReplay(game.number-1)}}>Coach this matchup →</button>}
  {replay!==null&&<GameBroadcast key={replay} number={result.games[replay].number} points={result.games[replay].points} opponentPoints={result.games[replay].opponentPoints} seed={seed+replay} opponentRating={result.games[replay].opponentRating} opponentName={result.games[replay].opponent} recordedFrames={result.games[replay].frames} ratings={coaching?{offense:result.offense,defense:result.defense,spacing:roster.reduce((sum,p)=>sum+p.spacing,0)/roster.length,creation:roster.reduce((sum,p)=>sum+p.creation,0)/roster.length}:undefined} onClose={()=>setReplay(null)}/>}
  {box&&<div className={styles.statPanel}><h3>Player of the game</h3><strong>{box.mvp.name}</strong><p>{box.mvp.points} PTS · {box.mvp.rebounds} REB · {box.mvp.assists} AST</p><details><summary>Game {box.number} box score</summary><table className={styles.statTable}><thead><tr>{["Player","PTS","REB","AST","STL","BLK"].map(x=><th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{box.lines.map(p=><tr key={p.id}><th scope="row">{p.name}</th><td>{p.points}</td><td>{p.rebounds}</td><td>{p.assists}</td><td>{p.steals}</td><td>{p.blocks}</td></tr>)}</tbody></table></details></div>}
  {!complete&&<div className={styles.speedBar} role="group" aria-label="Simulation speed">{[0,1,2,3].map((v)=><button key={v} type="button" aria-pressed={speed===v} onClick={()=>setSpeed(v)}>{["Pause","1×","3×","9×"][v]}</button>)}</div>}
  {complete&&<button className={styles.secondary} onClick={()=>{setReplay(null);setPlayed(0);setSpeed(2)}}>Watch season simulation <span>▶</span></button>}
  {complete&&wins===82&&<div className={styles.perfectBanner} role="status"><strong>82–0. Perfection.</strong><span>Not a single regular-season loss. Share your legendary lineup.</span></div>}
  <div className={styles.gameGrid} aria-label={wins+" wins and "+losses+" losses"}>{result.results.map((won,i)=><i key={i} title={i<played?"Game "+(i+1)+": "+(won?"Win":"Loss"):"Game "+(i+1)+": Pending"} className={i>=played?styles.pending:won?styles.win:styles.loss}/>)}</div>
  {!complete?<button className={styles.secondary} onClick={()=>{setReplay(null);setPlayed(82)}}>Quick sim · Finish season <span>→</span></button>:<>
   {opponent&&<div className={styles.challengePanel}><div className={styles.panelHead}><h2>Head-to-head</h2><span>{compareScores(result,opponent)==="win"?"YOU WIN":compareScores(result,opponent)==="loss"?"FRIEND WINS":"TIE"}</span></div><div className={styles.versus}><div><small>YOU</small><strong>{result.wins}–{result.losses}</strong><small>{result.postseason.champion?"Champion":"No title"} · {result.overall} OVR</small></div><b>VS</b><div><small>FRIEND</small><strong>{opponent.wins}–{opponent.losses}</strong><small>{opponent.postseason.champion?"Champion":"No title"} · {opponent.overall} OVR</small></div></div><p className={styles.hint}>Titles rank first, then wins, then overall. This is an unranked asynchronous challenge.</p></div>}
   <div className={styles.postseason} aria-live="polite">
    <div className={styles.panelHead}><h2>Playoff run</h2><span>{result.postseason.champion?"CHAMPIONS":result.postseason.qualified?"ELIMINATED":"NOT QUALIFIED"}</span></div>
    {result.postseason.champion&&<div className={styles.trophy+" "+styles.championshipReveal+" "+styles.artResult} style={{backgroundImage:`linear-gradient(90deg,#060d19cc,#060d1966),url("${trophyArt}")`}} role="status"><span aria-hidden="true">★</span><strong>LEAGUE CHAMPIONS</strong><small>Four series. One legacy.</small></div>}
    {!result.postseason.qualified?<p className={styles.hint}>The fantasy playoff cutoff is 42 wins. Try another lineup.</p>:result.postseason.series.map(s=><div key={s.round} className={styles.series}><div><strong>{s.round}</strong><small>{s.wins===4?"ADVANCED":"ELIMINATED"}</small></div><div className={styles.seriesGames} aria-label={s.wins+" wins, "+s.losses+" losses"}>{s.games.map((w,i)=><i key={i} className={w?styles.win:styles.loss}>{w?"W":"L"}</i>)}</div><b>{s.wins}–{s.losses}</b></div>)}
   </div>
   <p className={styles.hint}>Lineup chemistry: {result.chemistry}/100 · Actual simulated regular-season scores.</p>
   <section className={styles.rpReward}><p className={styles.kicker}>ROUNDERS POINTS · RUN SCORE</p><strong className={styles.rpTotal}>{points.total.toLocaleString()} RP</strong>{points.items.map(i=><div key={i.label} className={styles.rpLine}><span>{i.label}</span><b>+{i.points.toLocaleString()}</b></div>)}<div className={styles.rpLine}><strong>{rank.rank}</strong><span>{progress.rp.toLocaleString()} lifetime RP</span></div><div className={styles.rpTrack}><i style={{width:rank.percent+"%"}}/></div><p className={styles.hint}>{rank.next?rank.remaining.toLocaleString()+" RP until "+rank.next:"Maximum rank reached"} · {ranked?"Rewards credited once per completed lineup.":"Daily practice replay · no additional RP."}</p></section>
   <ClutchChallenge result={result} seed={seed}/>
   <div className={styles.statPanel}><h3>Team season awards</h3>{([["Team MVP",result.awards.mvp],["Best defender",result.awards.defender],["Scoring leader",result.awards.scorer],["Playmaker",result.awards.playmaker]] as const).map(([label,p])=><p key={label}><strong>{label}</strong> · {p.name}</p>)}<h3>Season averages</h3><table className={styles.statTable}><thead><tr>{["Player","PTS","REB","AST","MVP"].map(x=><th key={x} scope="col">{x}</th>)}</tr></thead><tbody>{result.seasonStats.map(p=><tr key={p.id}><th scope="row">{p.name}</th><td>{p.points}</td><td>{p.rebounds}</td><td>{p.assists}</td><td>{p.mvpGames}</td></tr>)}</tbody></table></div>
   <ScoutReport result={result} seed={seed}/>
   <LineupPoster roster={roster} result={result} mode={mode}/>
   <button className={styles.primary} onClick={onChallenge}>Challenge a friend <span>↗</span></button><button className={styles.secondary} onClick={onShare}>Share my lineup <span>↗</span></button><div role="status" className={styles.hint}>{copied}</div><button className={styles.secondary} onClick={onReplay}>Draft again <span>↻</span></button>
  </>}
 </section>
}
