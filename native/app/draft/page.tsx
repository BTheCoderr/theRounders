"use client";
import {useState,useEffect,useRef,useMemo,useCallback} from "react";
import Link from "next/link";
import SeasonResults from "./SeasonResults";
import PlayerCard from "./PlayerCard";
import DraftRoulette from "./DraftRoulette";
import ProgressionPanel from "./ProgressionPanel";
import LobbyNav from "./LobbyNav";
import {historicalLocation,independentNotice} from "./identity";
import {utcDay} from "./clock";
import {dynastyKey,parseDynasty} from "./dynasty";
import {launchModes,type LobbyTab} from "./launch";
import {freshProgress,parseProgress,progressionKey,draftReward,quizReward,buyBooster,levelInfo,dynastyRewards,dynastyAchievements,type Progress} from "./progression";
import type {Difficulty} from "./quiz";
import {career,mergeRecord,parseRecords,recordKey,streaks,achievements,type DraftRecord} from "./records";
import {positions, offer, draftRound, draftRulesVersion, franchiseMatches, randomSeed, simulate, type Player} from "./engine";
import {decodeChallenge,encodeChallenge,type Challenge} from "./challenge";
import styles from "./draft.module.css";

type Run={seed:number;roster:Player[];rerollRound:number|null;day:string;mode:"classic"|"daily"|"challenge";attempt:number};
const courtPositions=[["PG",50,77],["SG",19,49],["SF",81,49],["PF",31,22],["C",69,22]] as const;
function initials(name:string){return name.split(" ").map(n=>n[0]).slice(0,2).join("")}
export default function Draft(){
 const [run,setRun]=useState<Run|null>(null);
 const [tab,setTab]=useState<LobbyTab>("play");
 const [friendCode,setFriendCode]=useState("");
 const [friendError,setFriendError]=useState("");
 const [copied,setCopied]=useState("");
 const [challenge,setChallenge]=useState<Challenge|null>(null);
 const [linkError,setLinkError]=useState("");
 const [history,setHistory]=useState<DraftRecord[]>([]);
 const [storageStatus,setStorageStatus]=useState("");
 const [today,setToday]=useState("");
 const [progress,setProgress]=useState<Progress>(freshProgress);
 const progressRef=useRef<Progress>(freshProgress());
 const historyRef=useRef<DraftRecord[]>([]);
 const attempts=useRef(0);
 useEffect(()=>{
  const day=utcDay();
  setToday(day);
  const code=new URL(window.location.href).searchParams.get("challenge");
  if(code!==null){const decoded=decodeChallenge(code);setChallenge(decoded);if(!decoded)setLinkError("Invalid challenge or older game version. Start a new draft instead.");}
  try{historyRef.current=parseRecords(window.localStorage.getItem(recordKey));setHistory(historyRef.current);progressRef.current=parseProgress(window.localStorage.getItem(progressionKey));const savedDynasty=parseDynasty(window.localStorage.getItem(dynastyKey));if(savedDynasty){const reconciled=dynastyRewards(progressRef.current,savedDynasty);if(reconciled!==progressRef.current){window.localStorage.setItem(progressionKey,JSON.stringify(reconciled));progressRef.current=reconciled}}setProgress(progressRef.current)}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
  const refreshDay=()=>setToday(utcDay());
  const clock=window.setInterval(refreshDay,15000);
  window.addEventListener("focus",refreshDay);
  document.addEventListener("visibilitychange",refreshDay);
  return ()=>{window.clearInterval(clock);window.removeEventListener("focus",refreshDay);document.removeEventListener("visibilitychange",refreshDay)};
 },[]);
 const updateProgress=useCallback((change:(p:Progress)=>Progress)=>{
  const next=change(progressRef.current);
  if(next===progressRef.current)return;
  progressRef.current=next;setProgress(next);
  try{window.localStorage.setItem(progressionKey,JSON.stringify(next))}
  catch{setStorageStatus("Browser storage unavailable; rewards last for this session only.")}
 },[]);
 function completeQuiz(day:string,difficulty:Difficulty,score:number){updateProgress(p=>quizReward(p,day,difficulty,score))}
 const level=levelInfo(progress.xp);
 const stats=career(history,today);
 const dailyStreak=streaks(history,today);
 const badges=[...achievements(history,today),...dynastyAchievements(progress)];
 const opponent=useMemo(()=>challenge?simulate(challenge.roster,challenge.seed,challenge.reroll):null,[challenge]);
 const round=run?.roster.length??0;
 const done=!!run&&round===5;
 const draw=run&&!done?draftRound(run.seed,round,run.rerollRound===round):null;
 const options=draw?.choices??[];
 const matches=run?franchiseMatches(run.roster,run.seed,run.rerollRound):0;
 const result=useMemo(()=>run&&done?simulate(run.roster,run.seed,run.rerollRound):null,[run,done]);
 const saveResult=useCallback(()=>{
  if(!run||!result)return;
  const record:DraftRecord={id:[draftRulesVersion,run.mode,run.seed,run.rerollRound,...run.roster.map(p=>p.id)].join(":"),mode:run.mode,day:run.day,wins:result.wins,overall:result.overall,champion:result.postseason.champion,defense:result.defense,players:run.roster.map(p=>p.name)};
  updateProgress(p=>draftReward(p,record));
  const updated=mergeRecord(historyRef.current,record);
  historyRef.current=updated;setHistory(updated);
  try{window.localStorage.setItem(recordKey,JSON.stringify(updated))}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
 },[run,result,updateProgress]);
 // Persist the completed lineup independently of the optional reveal animation.
 useEffect(()=>{if(done)saveResult()},[done,saveResult]);
 function start(mode:Run["mode"]="classic"){
  if(mode==="challenge"&&!challenge)return;
  setCopied("");
  const day=utcDay();setToday(day);
  const seed=mode==="challenge"?challenge!.seed:mode==="daily"?Number(day.replaceAll("-","")):randomSeed();
  setRun({seed,roster:[],rerollRound:null,day,mode,attempt:++attempts.current});
 }
 function openFriend(){
  const value=friendCode.trim();
  let code=value;
  try{const url=new URL(value);code=url.searchParams.get("challenge")??""}catch{/* Also accept raw challenge codes. */}
  const next=decodeChallenge(code);
  if(!next){setFriendError("That challenge link is invalid or from an older version.");return}
  setChallenge(next);setFriendError("");setLinkError("");setFriendCode("");
 }
 function pick(player:Player){
  setRun(prev=>{
   if(!prev||prev.roster.length>=5||!offer(prev.seed,prev.roster.length,prev.rerollRound===prev.roster.length).some(p=>p.id===player.id))return prev;
   return {...prev,roster:[...prev.roster,player]};
  });
 }
 function reroll(){setRun(prev=>prev&&prev.rerollRound===null&&prev.roster.length<5?{...prev,rerollRound:prev.roster.length}:prev)}
 async function share(asChallenge=false){
  if(!run||!result)return;
  const url=new URL(window.location.href);url.search="";url.hash="";
  if(asChallenge)url.searchParams.set("challenge",encodeChallenge(run.seed,run.rerollRound,run.roster));
  const text="ROUNDERS DRAFT • "+(asChallenge?"Beat my lineup!":run.mode==="daily"?"Daily":run.mode==="challenge"?"Friend challenge":"Classic")+"\n"+result.wins+"–"+result.losses+" | Team rating "+result.overall+(result.postseason.champion?" | CHAMPIONS":"")+"\n"+run.roster.map(p=>p.position+" · "+p.name).join("\n")+"\n"+url.toString();
  try{
   if(navigator.share){await navigator.share({title:"Rounders Draft",text});setCopied("Shared");}
   else if(navigator.clipboard){await navigator.clipboard.writeText(text);setCopied("Copied to clipboard");}
   else setCopied("Sharing unavailable on this browser.");
  }catch{setCopied("Share canceled or unavailable.")}
 }
 return <main className={styles.shell}>
  <div className={styles.top}><span className={styles.kicker}>THE ROUNDERS / BASKETBALL</span><span className={styles.pill}>FREE TO PLAY</span></div>
  {!run?<div className={styles.gameLobby}>
   <header className={styles.lobbyHeader}><div><p className={styles.kicker}>THE GAME ROOM</p><h1>Make your <em>starting five.</em></h1><p>Draft basketball history. Chase championships.</p></div><button className={styles.profileShortcut} onClick={()=>setTab("profile")} aria-label="Open profile"><span>LV {level.level} · {level.rank}</span><strong>{progress.coins} <small>coins</small></strong><i aria-hidden="true"><b style={{width:level.into/250*100+"%"}}/></i></button></header>
   <LobbyNav active={tab} onChange={setTab}/>
   {storageStatus&&<p role="status" className={styles.hint}>{storageStatus}</p>}
   <div hidden={tab!=="play"} className={styles.lobbyContent}>
    {linkError&&<p role="alert" className={styles.hint}>{linkError}</p>}{challenge&&opponent&&<section className={styles.challengePanel}><div className={styles.panelHead}><h2>Friend challenge</h2><span>ASYNC 1V1</span></div><p>Beat this lineup using the same draft seed. One reroll each.</p><strong className={styles.challengeScore}>{opponent.wins}–{82-opponent.wins}{opponent.postseason.champion?" · Champions":""}</strong><p className={styles.hint}>{challenge.roster.map(p=>p.name).join(" · ")}</p><button className={styles.primary} onClick={()=>start("challenge")}>Accept challenge <span>→</span></button></section>}
    <section className={styles.featureModes} aria-label="Main game modes">
     <div className={styles.classicFeature}><div className={styles.modeCopy}><span className={styles.featureEyebrow}>QUICK PLAY · 5 PICKS</span><h2>Can you go<br/><em>82–0?</em></h2><p>Choose five legends, simulate an 82-game season, and see how far you go.</p><button className={styles.primary} onClick={()=>start()}>Start draft <span>→</span></button></div><svg className={styles.ballArt} viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="72"/><path d="M8 80h144M80 8v144M23 38c78 7 90 79 114 84M137 38c-78 7-90 79-114 84"/></svg></div>
     {launchModes.dynasty&&<div className={styles.dynastyFeature}><div className={styles.modeCopy}><span className={styles.featureEyebrow}>FRANCHISE · 10 SEASONS</span><h2>Build a<br/><em>dynasty.</em></h2><p>Sign players, manage your budget and chase a decade of titles.</p><Link className={styles.dynastyAction} href="/draft/dynasty">Enter dynasty <span>→</span></Link></div><svg className={styles.trophyArt} viewBox="0 0 120 140" aria-hidden="true"><path d="M35 12h50v44c0 19-12 29-25 29S35 75 35 56z M35 22H13v14c0 15 7 25 24 28 M85 22h22v14c0 15-7 25-24 28 M60 85v29 M40 114h40v12H40z M28 126h64v9H28z"/></svg></div>}
    </section>
    <section className={styles.quickModes} aria-label="More ways to play">
     <button className={styles.quickMode} onClick={()=>start("daily")}><span className={styles.quickIcon} aria-hidden="true">▦</span><span><strong>Daily draft</strong><small>Same challenge for everyone</small></span><span aria-hidden="true">→</span></button>
     <button className={styles.quickMode} onClick={()=>setTab("quiz")}><span className={styles.quickIcon} aria-hidden="true">?</span><span><strong>Hoop IQ</strong><small>Test your basketball knowledge</small></span><span aria-hidden="true">→</span></button>
    </section>
    <section className={styles.friendEntry}><div><h2>Play with friends</h2><p>Finish a draft to share your challenge, or paste a link from a friend.</p></div><form onSubmit={e=>{e.preventDefault();openFriend()}}><label className={styles.srOnly} htmlFor="challenge-link">Challenge link or code</label><input id="challenge-link" value={friendCode} maxLength={2048} onChange={e=>{setFriendCode(e.target.value);setFriendError("")}} placeholder="Paste challenge link" autoComplete="off"/><button type="submit" className={styles.secondary} disabled={!friendCode.trim()}>Join</button></form>{friendError&&<p role="alert" className={styles.hint}>{friendError}</p>}</section>
    {(launchModes.football||launchModes.college)&&<section className={styles.quickModes}>{launchModes.football&&<Link className={styles.secondary} href="/draft/football">Football draft →</Link>}{launchModes.college&&<Link className={styles.secondary} href="/draft/college">College tournament →</Link>}</section>}
    <details className={styles.howTo}><summary>How to play</summary><p>Choose a player for each of the five positions. Each draw has three choices and a featured franchise. Featured picks boost chemistry. You can reroll one draw per game. After your fifth pick, watch the season and playoffs unfold.</p></details>
   </div>
   <div hidden={tab!=="quiz"} className={styles.lobbyContent}><ProgressionPanel view="quiz" progress={progress} day={today} onQuiz={completeQuiz} onBuy={()=>updateProgress(buyBooster)}/></div>
   <div hidden={tab!=="rewards"} className={styles.lobbyContent}><ProgressionPanel view="rewards" progress={progress} day={today} onQuiz={completeQuiz} onBuy={()=>updateProgress(buyBooster)}/><section className={styles.career}><div className={styles.panelHead}><h2>Achievements</h2><span>{badges.filter(b=>b.earned).length}/{badges.length} EARNED</span></div><p className={styles.streakLine}>Daily streak: <b>{dailyStreak.current}</b> · Best: <b>{dailyStreak.best}</b> days (UTC)</p><div className={styles.badgeGrid}>{badges.map(b=><div key={b.id} className={styles.achievement+" "+(b.earned?styles.earned:"")}><span aria-hidden="true">{b.earned?"★":"◇"}</span><div><strong>{b.title}</strong><small>{b.description}</small></div><small>{b.earned?"Earned":"Locked"}</small></div>)}</div><p className={styles.hint}>Draft milestones use your most recent 200 lineups. Dynasty milestones use your saved reward history.</p></section></div>
   <div hidden={tab!=="profile"} className={styles.lobbyContent}><section className={styles.career}><div className={styles.panelHead}><h2>Your profile</h2><span>THIS BROWSER</span></div><div className={styles.profileBand}><div><small>LEVEL {level.level}</small><strong>{level.rank}</strong></div><div><small>XP</small><strong>{progress.xp}</strong></div><div><small>COINS</small><strong>{progress.coins}</strong></div></div><p className={styles.hint}>Your career and rewards stay in this browser. No account needed.</p></section><section className={styles.career}><div className={styles.panelHead}><h2>Your career</h2><span>THIS BROWSER</span></div><div className={styles.careerGrid}><div><small>LINEUPS</small><strong>{stats.played}</strong></div><div><small>BEST WINS</small><strong>{stats.best??"—"}</strong></div><div><small>TITLES</small><strong>{stats.championships}</strong></div><div><small>DAILY BEST</small><strong>{stats.dailyBest??"—"}</strong></div></div><p className={styles.hint}>{storageStatus||"Saved on this browser, not synced. Up to 200 distinct completed lineups."}</p>{history.slice(0,5).map(r=><div className={styles.historyRow} key={r.id}><span>{r.mode==="daily"?"Daily":r.mode==="challenge"?"Challenge":"Classic"} · {r.day}</span><strong>{r.wins}–{82-r.wins}{r.champion?" · Champion":""}</strong></div>)}</section></div>
  </div>:<>
  <header className={styles.inGameHeader}><div><p className={styles.kicker}>BASKETBALL DRAFT</p><h1>{done?"Your season":"Build your starting five"}</h1></div><button className={styles.back} onClick={()=>{if(done||window.confirm("Leave this unfinished draft?")){setRun(null);setCopied("");setTab("play")}}}>Exit draft</button></header>
   <div className={styles.progress}><span>{run.mode==="daily"?"DAILY DRAFT":run.mode==="challenge"?"FRIEND CHALLENGE":"CLASSIC DRAFT"} / {done?"COMPLETE":"ROUND "+(round+1)+" OF 5"}</span><div aria-label={round+" of five players picked"}>{positions.map((pos,i)=><i key={pos} className={i<round?styles.filled:""}/>)}</div></div>
   <div className={styles.arena}>
    <section className={styles.courtPanel} aria-label="Starting five"><div className={styles.panelHead}><h2>Your starting five</h2><span>{round}/5</span></div>
     <div className={styles.court}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><rect x="8" y="8" width="384" height="284" rx="5"/><path d="M8 280 H392 M200 280 a45 45 0 0 0 -45 0 M150 8 V105 H250 V8 M150 105 A50 50 0 0 0 250 105 M52 8 V57 A148 148 0 0 0 348 57 V8 M178 24 H222 M200 24 V36"/><circle cx="200" cy="42" r="9"/></svg>
      {courtPositions.map(([pos,x,y])=>{const player=run.roster.find(p=>p.position===pos);return <div key={pos} className={styles.slot} style={{left:x+"%",top:y+"%"}}><div className={player?styles.jersey:styles.emptyJersey}>{player?initials(player.name):pos}</div><strong>{player?player.name:pos}</strong><small>{player?historicalLocation(player.team):"OPEN"}</small></div>})}
     </div>
    </section>
    {!done?<section className={styles.selection}><div className={styles.panelHead}><h2>Draft a {positions[round]}</h2><button className={styles.reroll} disabled={run.rerollRound!==null} onClick={reroll}>{run.rerollRound===null?"↻ Reroll draw":"Reroll used"}</button></div>
     {draw&&<DraftRoulette key={round+":"+run.rerollRound} era={draw.era} franchise={draw.franchise} seed={run.seed+round+(run.rerollRound===round?97:0)}/>}
     <p className={styles.hint}>Pick the featured franchise for +3 chemistry (max 100), or choose any wildcard. Matches: {matches}/5.</p>
     <div className={styles.cards}>{options.map(p=><PlayerCard key={p.id} player={p} featured={p.team===draw?.franchise} onPick={()=>pick(p)}/>)}</div><p className={styles.hint}>Choose a player. Offense alone won’t win every game.</p>
    </section>:result&&<SeasonResults key={run.attempt} roster={run.roster} seed={run.seed} mode={run.mode} result={result} onFinish={saveResult} onShare={()=>share()} onChallenge={()=>share(true)} opponent={run.mode==="challenge"?opponent:null} onReplay={()=>start(run.mode)} copied={copied}/>} 

   </div><button className={styles.back} onClick={()=>{if(done||window.confirm("Leave this unfinished draft?")){setRun(null);setCopied("");setTab("play")}}}>← Return to game room</button>
  </>}
  <footer className={styles.note}>{independentNotice} No wagering.</footer>
 </main>
}
