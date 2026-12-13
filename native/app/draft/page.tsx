"use client";
import {useState,useEffect,useRef,useMemo,useCallback} from "react";
import Link from "next/link";
import {setSoundEnabled,soundEnabled,playCue,unlockSound} from "./audio";
import SeasonResults from "./SeasonResults";
import {classicLobbyArt,dynastyLobbyArt,dailyLobbyArt,hoopLobbyArt} from "./lobbyArt";
import {BrandCrest,Jersey} from "./ArenaVisuals";
import DraftBoard from "./DraftBoard";
import CollectiblesShop from "./CollectiblesShop";
import {equippedFinish,creditDraftFinishes} from "./cosmetics";
import MyFranchise,{FranchiseCrest} from "./MyFranchise";
import {franchiseOf,paletteFor} from "./franchiseIdentity";
import DraftRoulette from "./DraftRoulette";
import ProgressionPanel from "./ProgressionPanel";
import RestrictedChallenges from "./RestrictedChallenges";
import {collectionKey,parseCollection,mergeCollection,discoveredPlayers} from "./catalog";
import PlayerCatalog from "./PlayerCatalog";
import LobbyNav from "./LobbyNav";
import HallOfFame from "./HallOfFame";
import CareerMuseum from "./CareerMuseum";
import {creditRings} from "./museumRecords";
import {savedDraftKey,parseDraft,serializeDraft,type SavedDraft} from "./savedDraft";
import {hallKey,dynastyHallKey,rankLineups,parseHall,parseDynastyHall,rankDynasties,serializeDynastyHall} from "./hall";
import type {Dynasty} from "./dynasty";

import {utcDay} from "./clock";
import {weeklyChallenge,weeklyStatus,weeklyRewards} from "./weekly";
import {dynastyKey,parseDynasty} from "./dynasty";
import {launchModes,type LobbyTab} from "./launch";
import {freshProgress,parseProgress,progressionKey,draftReward,quizReward,buyBooster,levelInfo,rankInfo,dynastyRewards,dynastyAchievements,type Progress} from "./progression";
import type {Difficulty} from "./quiz";
import {career,mergeRecord,parseRecords,recordKey,streaks,achievements,type DraftRecord} from "./records";
import {positions, offer, draftRound, draftPool, draftModeName, draftRulesVersion, randomSeed, simulate, type Player} from "./engine";
import {decodeChallenge,encodeChallenge,type Challenge} from "./challenge";
import {challengeCodeFromText,creditRivalry,rivalLabel} from "./rivalries";
import RivalryRoom from "./RivalryRoom";
import GoatCollection from "./GoatCollection";
import ProfileSection from "./ProfileSection";
import FrontOfficeV2 from "./FrontOfficeV2";
import styles from "./draft.module.css";

type Run=SavedDraft&{attempt:number};


export default function Draft(){
 const [collection,setCollection]=useState<string[]>([]);const collectionRef=useRef<string[]>([]);
 const discover=useCallback((ids:string[])=>{const next=mergeCollection(collectionRef.current,ids);collectionRef.current=next;setCollection(next);try{localStorage.setItem(collectionKey,JSON.stringify(next))}catch{/* session only */}},[]);
 const [audio,setAudio]=useState(false);
 useEffect(()=>{setAudio(soundEnabled())},[]);
 const [run,setRun]=useState<Run|null>(null);
 const [paused,setPaused]=useState<SavedDraft|null>(null);
 const [ready,setReady]=useState(false);
 const [hall,setHall]=useState<DraftRecord[]>([]);
 const hallRef=useRef<DraftRecord[]>([]);
 const [dynastyHall,setDynastyHall]=useState<Dynasty[]>([]);
 const [tab,setTab]=useState<LobbyTab>("play");
 const [friendCode,setFriendCode]=useState("");
 const [rivalName,setRivalName]=useState("");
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
  try{historyRef.current=parseRecords(window.localStorage.getItem(recordKey));setHistory(historyRef.current);progressRef.current=creditRings(creditDraftFinishes(parseProgress(window.localStorage.getItem(progressionKey)),[...historyRef.current,...parseHall(window.localStorage.getItem(hallKey))]),[...historyRef.current,...parseHall(window.localStorage.getItem(hallKey))]);window.localStorage.setItem(progressionKey,JSON.stringify(progressRef.current));const savedDynasty=parseDynasty(window.localStorage.getItem(dynastyKey));if(savedDynasty){const reconciled=dynastyRewards(progressRef.current,savedDynasty);if(reconciled!==progressRef.current){window.localStorage.setItem(progressionKey,JSON.stringify(reconciled));progressRef.current=reconciled}}setProgress(progressRef.current)}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
  try{
   const stored=parseDraft(window.localStorage.getItem(savedDraftKey));setPaused(stored);
   hallRef.current=rankLineups([...parseHall(window.localStorage.getItem(hallKey)),...historyRef.current]);setHall(hallRef.current);window.localStorage.setItem(hallKey,JSON.stringify(hallRef.current));
   collectionRef.current=parseCollection(localStorage.getItem(collectionKey));discover([...discoveredPlayers([...historyRef.current,...hallRef.current])]);
   const saved=parseDynasty(window.localStorage.getItem(dynastyKey));
   const careers=rankDynasties([...parseDynastyHall(window.localStorage.getItem(dynastyHallKey)),...(saved?[saved]:[])]);setDynastyHall(careers);window.localStorage.setItem(dynastyHallKey,serializeDynastyHall(careers));
  }catch{setStorageStatus("Browser storage unavailable; saved drafts or Hall of Fame may not persist.")}
  setReady(true);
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
 function completeQuiz(day:string,difficulty:Difficulty,score:number,units:number){updateProgress(p=>quizReward(p,day,difficulty,score,units))}
 const level=levelInfo(progress.xp),rank=rankInfo(progress.rp);
 const stats=career(history,today);
 const dailyStreak=streaks(history,today);
 const badges=[...achievements(history,today),...dynastyAchievements(progress)];
 const activeOpponent=run?.mode==="challenge"?run.opponent:challenge;
 const opponent=useMemo(()=>activeOpponent?simulate(activeOpponent.roster,activeOpponent.seed,activeOpponent.reroll,activeOpponent.pool,activeOpponent.rulesVersion):null,[activeOpponent]);
 const round=run?.roster.length??0;
 const done=!!run&&round===5;
 const draw=useMemo(()=>run&&!done?draftRound(run.seed,round,run.rerollRound===round,run.roster,draftPool(run.mode,run.opponent),run.rulesVersion):null,[run,done,round]);
 const options=draw?.choices??[];

 const result=useMemo(()=>run&&done?simulate(run.roster,run.seed,run.rerollRound,draftPool(run.mode,run.opponent),run.rulesVersion):null,[run,done]);
 const saveResult=useCallback(()=>{
  if(!run||!result)return;
  const record:DraftRecord={id:[run.rulesVersion??draftRulesVersion,run.mode,run.seed,run.rerollRound,...run.roster.map(p=>p.id)].join(":"),mode:run.mode,pool:draftPool(run.mode,run.opponent),day:run.day,wins:result.wins,overall:result.overall,champion:result.postseason.champion,qualified:result.postseason.qualified,playoffRounds:result.postseason.series.filter(s=>s.wins===4).length,defense:result.defense,players:run.roster.map(p=>p.name)};
  discover(run.roster.map(p=>p.id));
  updateProgress(p=>{const next=draftReward(p,record);return run.mode==="challenge"&&run.opponent&&opponent?creditRivalry(next,record,encodeChallenge(run.opponent.seed,run.opponent.reroll,run.opponent.roster,run.opponent.pool,run.opponent.rulesVersion),run.opponent.rivalName??"",{wins:opponent.wins,overall:opponent.overall,champion:opponent.postseason.champion}):next});
  const updated=mergeRecord(historyRef.current,record);
  historyRef.current=updated;setHistory(updated);
  hallRef.current=rankLineups([...hallRef.current,record]);setHall(hallRef.current);
  try{window.localStorage.setItem(recordKey,JSON.stringify(updated));window.localStorage.setItem(hallKey,JSON.stringify(hallRef.current))}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
 },[run,result,opponent,updateProgress,discover]);
 // Persist the completed lineup independently of the optional reveal animation.
 useEffect(()=>{if(done)saveResult()},[done,saveResult]);
 const persistDraft=useCallback((value:SavedDraft|null)=>{
  setPaused(value);
  try{if(value)window.localStorage.setItem(savedDraftKey,serializeDraft(value));else window.localStorage.removeItem(savedDraftKey)}
  catch{setStorageStatus("Browser storage unavailable; draft progress may not persist.")}
 },[]);
 useEffect(()=>{if(!ready||!run)return;if(run.roster.length===5){persistDraft(null)}else{persistDraft(run)}},[run,ready,persistDraft]);
 function resume(){if(!paused)return;setCopied("");setRun({...paused,attempt:++attempts.current})}
 function exitDraft(){if(run&&run.roster.length<5)persistDraft(run);setRun(null);setCopied("");setTab("play")}
 function start(mode:Run["mode"]="classic"){
  unlockSound();playCue("start");
  if(!ready)return;
  const target=mode==="challenge"?(run?.opponent??challenge):null;
  if(mode==="challenge"&&!target)return;
  if(!run&&paused&&!window.confirm("Replace your saved draft? Your completed records will remain."))return;
  setCopied("");
  const day=utcDay();setToday(day);
  const seed=mode==="challenge"?target!.seed:mode==="daily"?Number(day.replaceAll("-","")):mode==="weekly"?weeklyChallenge(day)!.seed:randomSeed();
  const next={rulesVersion:target?.rulesVersion??draftRulesVersion,seed,roster:[],rerollRound:null,day,mode,opponent:target?{...target,rivalName:rivalLabel(target.rivalName||rivalName)}:null,attempt:++attempts.current};persistDraft(next);setRun(next);
 }
 function openFriend(){
  const value=friendCode.trim();
  const code=challengeCodeFromText(value);
  const next=decodeChallenge(code);
  if(!next){setFriendError("That challenge link is invalid or from an older version.");return}
  setChallenge({...next,rivalName:rivalLabel(rivalName)});setFriendError("");setLinkError("");setFriendCode("");
 }
 function pick(player:Player){
  unlockSound();playCue("pick");
  setRun(prev=>{
   if(!prev||prev.roster.length>=5||!offer(prev.seed,prev.roster.length,prev.rerollRound===prev.roster.length,prev.roster,draftPool(prev.mode,prev.opponent),prev.rulesVersion).some(p=>p.id===player.id))return prev;
   return {...prev,roster:[...prev.roster,player]};
  });
 }
 function reroll(){setRun(prev=>prev&&prev.rerollRound===null&&prev.roster.length<5?{...prev,rerollRound:prev.roster.length}:prev)}
 async function share(asChallenge=false){
  if(!run||!result)return;
  const url=new URL(window.location.href);url.search="";url.hash="";
  if(asChallenge)url.searchParams.set("challenge",encodeChallenge(run.seed,run.rerollRound,run.roster,draftPool(run.mode,run.opponent),run.rulesVersion));
  const text="ROUNDERS DRAFT • "+(asChallenge?"Beat my lineup!":draftModeName(run.mode))+"\n"+result.wins+"–"+result.losses+" | Team rating "+result.overall+(result.postseason.champion?" | CHAMPIONS":"")+"\n"+run.roster.map(p=>p.position+" · "+p.name).join("\n")+"\n"+url.toString();
  try{
   if(navigator.share){await navigator.share({title:"Rounders Draft",text});setCopied("Shared");}
   else if(navigator.clipboard){await navigator.clipboard.writeText(text);setCopied("Copied to clipboard");}
   else setCopied("Sharing unavailable on this browser.");
  }catch{setCopied("Share canceled or unavailable.")}
 }
 return <main className={styles.shell}>
  <div className={styles.top+" "+styles.gameBrand}><span className={styles.brandMark} aria-label="Rounders"><BrandCrest/><strong>ROUNDERS</strong></span><span className={styles.walletPill}>{progress.rp.toLocaleString()} RP · {progress.coins.toLocaleString()} C</span></div>
  {!run?<div className={styles.gameLobby}>
   <header className={styles.lobbyHeader}><div><p className={styles.kicker}>THE GAME ROOM</p><h1>Own the <em>court.</em></h1><p>BUILD · MANAGE · SIMULATE · WIN</p>{progress.franchise&&<button className={styles.franchiseLink} onClick={()=>setTab("profile")}><FranchiseCrest team={franchiseOf(progress)}/><span>{franchiseOf(progress).name}</span></button>}</div><button className={styles.profileShortcut} onClick={()=>setTab("profile")} aria-label="Open profile"><span>LV {level.level} · {rank.rank}</span><strong>{progress.rp.toLocaleString()} <small>RP</small></strong><i aria-hidden="true"><b style={{width:rank.percent+"%"}}/></i></button></header>
   <button type="button" className={styles.lobbySound} aria-pressed={audio} onClick={()=>{setSoundEnabled(!audio);setAudio(!audio)}}>Sound {audio?"on":"off"}</button>
   {storageStatus&&<p role="status" className={styles.hint}>{storageStatus}</p>}
   <div hidden={tab!=="play"} className={styles.lobbyContent}>
    {linkError&&<p role="alert" className={styles.hint}>{linkError}</p>}{challenge&&opponent&&<section className={styles.challengePanel}><div className={styles.panelHead}><h2>{challenge.rivalName||rivalLabel(rivalName)||"Friend challenge"}</h2><span>ASYNC 1V1</span></div><p>Beat this lineup using the same draft seed. One reroll each.</p><strong className={styles.challengeScore}>{opponent.wins}–{82-opponent.wins}{opponent.postseason.champion?" · Champions":""}</strong><p className={styles.hint}>{challenge.roster.map(p=>p.name).join(" · ")}</p><label className={styles.franchiseInput}>Rival nickname (optional)<input maxLength={32} value={challenge.rivalName||rivalName} onChange={e=>{setRivalName(e.target.value);setChallenge(old=>old?{...old,rivalName:e.target.value}:old)}} placeholder="e.g. My friend"/></label><button className={styles.primary} disabled={!ready} onClick={()=>start("challenge")}>Accept challenge <span>→</span></button></section>}
    {!ready&&<p role="status" className={styles.hint}>Loading saved draft…</p>}{paused&&<section className={styles.resumeDraft}><div><small>SAVED DRAFT</small><h2>Pick up where you left off.</h2><p>{draftModeName(paused.mode)} · {paused.roster.length}/5 players · {paused.day}{paused.rerollRound!==null?" · Reroll used":""}</p></div><button className={styles.primary} onClick={resume}>Resume draft <span>→</span></button></section>}
    <section className={styles.featureModes} aria-label="Main game modes">
     <div className={styles.classicFeature+" "+styles.lobbyTileNew}><img className={styles.lobbyModeArtwork} alt="" src={classicLobbyArt}/><div className={styles.lobbyArtFade}/><div className={styles.modeCopy}><span className={styles.featureEyebrow}>QUICK PLAY · 5 PICKS</span><h2>CLASSIC<br/>DRAFT</h2><p>Draft from 1980 to today. Build your five. Chase 82–0.</p><button className={styles.primary} disabled={!ready} onClick={()=>start()}>Start draft <span>→</span></button></div></div>
     {launchModes.dynasty&&<div className={styles.dynastyFeature+" "+styles.lobbyTileNew}><img className={styles.lobbyModeArtwork} alt="" src={dynastyLobbyArt}/><div className={styles.lobbyArtFade}/><div className={styles.modeCopy}><span className={styles.featureEyebrow}>FRANCHISE · 10 SEASONS</span><h2>DYNASTY</h2><p>Sign players, manage your budget and chase a decade of titles.</p><Link className={styles.dynastyAction} href="/draft/dynasty">Enter dynasty <span>→</span></Link></div></div>}
    </section>
    <section className={styles.quickModes} aria-label="More ways to play"><button className={styles.quickMode} disabled={!ready} onClick={()=>start("alltime")}><span className={styles.quickIcon} aria-hidden="true">∞</span><span><strong>All-Time Draft</strong><small>Every era · 1946–present</small></span><span aria-hidden="true">→</span></button><button className={styles.quickMode} disabled={!ready} onClick={()=>start("oldschool")}><span className={styles.quickIcon} aria-hidden="true">★</span><span><strong>Old School</strong><small>1946–1979 · +25% RP</small></span><span aria-hidden="true">→</span></button>
     <button className={styles.quickMode+" "+styles.dailyTileNew} disabled={!ready} onClick={()=>start("daily")}><img className={styles.lobbyModeArtwork} alt="" src={dailyLobbyArt}/><div className={styles.lobbyArtFade}/><span className={styles.quickIcon} aria-hidden="true">▦</span><span className={styles.quickCopy}><strong>DAILY CHALLENGE</strong><small>Same teams today · new draw tomorrow</small></span><span aria-hidden="true">→</span></button>
     <button className={styles.quickMode+" "+styles.hoopTileNew} onClick={()=>setTab("quiz")}><img className={styles.lobbyModeArtwork} alt="" src={hoopLobbyArt}/><div className={styles.lobbyArtFade}/><span className={styles.quickIcon} aria-hidden="true">?</span><span className={styles.quickCopy}><strong>Hoop IQ</strong><small>Four quarters of basketball trivia</small></span><span aria-hidden="true">→</span></button>
    </section>
    {weeklyStatus(today,progress.events)&&(()=>{const w=weeklyStatus(today,progress.events)!;return <section className={styles.weeklyCard}><div><small>WEEKLY CHALLENGE · {w.challenge.start}</small><h2>{w.challenge.goal.name}</h2><p>{w.challenge.goal.description} · Classic player pool</p><span>{w.credited?"Reward earned · practice available":weeklyRewards.rp+" RP · "+weeklyRewards.xp+" XP · "+weeklyRewards.coins+" coins"}</span></div><button className={styles.primary} disabled={!ready} onClick={()=>start("weekly")}>{w.credited?"Practice":"Play weekly"} <span>→</span></button></section>})()}
    <details className={styles.friendEntry+" "+styles.lobbyDisclosure}><summary><span>Play with friends</span><small>Join a challenge</small></summary><div><p>Finish a draft to share your challenge, or paste a link from a friend.</p></div><form onSubmit={e=>{e.preventDefault();openFriend()}}><label className={styles.franchiseInput}>Rival nickname (optional)<input maxLength={32} value={rivalName} onChange={e=>setRivalName(e.target.value)} placeholder="Same nickname for each rival"/></label><label className={styles.srOnly} htmlFor="challenge-link">Challenge link or code</label><input id="challenge-link" value={friendCode} maxLength={2048} onChange={e=>{setFriendCode(e.target.value);setFriendError("")}} placeholder="Paste challenge link" autoComplete="off"/><button type="submit" className={styles.secondary} disabled={!friendCode.trim()}>Join</button></form>{friendError&&<p role="alert" className={styles.hint}>{friendError}</p>}</details>
    {(launchModes.football||launchModes.college)&&<section className={styles.quickModes}>{launchModes.football&&<Link className={styles.secondary} href="/draft/football">Football draft →</Link>}{launchModes.college&&<Link className={styles.secondary} href="/draft/college">College tournament →</Link>}</section>}
    <details className={styles.howTo}><summary>How to play</summary><p>Choose a player for each of the five positions. Each draw opens the full eligible team-and-era roster. Search, sort and choose a season and open position. You can reroll one draw per game. After your fifth pick, watch the season and playoffs unfold.</p></details>
   </div>
   {tab==="play"&&<details className={styles.lobbyDisclosure+" "+styles.advancedModes}><summary><span>Era &amp; franchise challenges</span><small>Advanced modes</small></summary><RestrictedChallenges onDiscover={discover}/></details>}
   <div hidden={tab!=="quiz"} className={styles.lobbyContent}><ProgressionPanel view="quiz" progress={progress} day={today} onQuiz={completeQuiz} onBuy={()=>updateProgress(buyBooster)}/></div>
   <div hidden={tab!=="rewards"} className={styles.lobbyContent}><CollectiblesShop progress={progress} onChange={updateProgress}/><ProgressionPanel view="rewards" progress={progress} day={today} onQuiz={completeQuiz} onBuy={()=>updateProgress(buyBooster)}/><section className={styles.career}><div className={styles.panelHead}><h2>Achievements</h2><span>{badges.filter(b=>b.earned).length}/{badges.length} EARNED</span></div><p className={styles.streakLine}>Daily streak: <b>{dailyStreak.current}</b> · Best: <b>{dailyStreak.best}</b> days (UTC)</p><div className={styles.badgeGrid}>{badges.map(b=><div key={b.id} className={styles.achievement+" "+(b.earned?styles.earned:"")}><span aria-hidden="true">{b.earned?"★":"◇"}</span><div><strong>{b.title}</strong><small>{b.description}</small></div><small>{b.earned?"Earned":"Locked"}</small></div>)}</div><p className={styles.hint}>Draft milestones use your most recent 200 lineups. Dynasty milestones use your saved reward history.</p></section></div>
   <div hidden={tab!=="profile"} className={styles.lobbyContent}>{tab==="profile"&&<><section className={styles.career}><div className={styles.panelHead}><h2>Your profile</h2><span>THIS BROWSER</span></div><div className={styles.profileBand}><div><small>LEVEL {level.level}</small><strong>{rank.rank}</strong></div><div><small>XP</small><strong>{progress.xp}</strong></div><div><small>COINS</small><strong>{progress.coins}</strong></div></div><p className={styles.hint}>Your career and rewards stay in this browser. No account needed.</p></section><section className={styles.career}><div className={styles.panelHead}><h2>Your career</h2><span>THIS BROWSER</span></div><div className={styles.careerGrid}><div><small>LINEUPS</small><strong>{stats.played}</strong></div><div><small>BEST WINS</small><strong>{stats.best??"—"}</strong></div><div><small>TITLES</small><strong>{stats.championships}</strong></div><div><small>DAILY BEST</small><strong>{stats.dailyBest??"—"}</strong></div></div><p className={styles.hint}>{storageStatus||"Saved on this browser, not synced. Up to 200 distinct completed lineups."}</p>{history.slice(0,5).map(r=><div className={styles.historyRow} key={r.id}><span>{draftModeName(r.mode)} · {r.day}</span><strong>{r.wins}–{82-r.wins}{r.champion?" · Champion":""}</strong></div>)}</section><ProfileSection title="My Franchise" description="Name, colors and home & away uniforms"><MyFranchise progress={progress} onChange={updateProgress} titles={stats.championships} best={stats.best}/></ProfileSection><ProfileSection title="Front Office (experimental)" description="Manage development facilities"><FrontOfficeV2/></ProfileSection><ProfileSection title="Career Museum" description="Championship rings and your best records"><CareerMuseum progress={progress} records={[...history,...hall]}/><HallOfFame records={hall} careers={dynastyHall}/></ProfileSection><ProfileSection title="Rivalry Room" description="Your head-to-head history"><RivalryRoom matches={progress.rivalries??[]}/></ProfileSection><ProfileSection title="Player collection" description="GOAT albums and historical player encyclopedia"><GoatCollection collection={collection}/><PlayerCatalog records={[...history,...hall]} collection={collection}/></ProfileSection></>}</div>
   <div className={styles.lobbyNavDock}><LobbyNav active={tab} onChange={setTab}/></div>
  </div>:<>
  <header className={styles.inGameHeader}><div><p className={styles.kicker}>BASKETBALL DRAFT</p><h1>{done?"Your season":<>Build your <em>starting five</em></>}</h1></div><button className={styles.back} onClick={exitDraft}>{done?"Exit draft":"Save & exit"}</button></header>
   {!done&&run.mode==="daily"&&<p className={styles.hint}>Daily challenge: same draw sequence for everyone today. For fresh random teams, choose Classic Draft in the game room.</p>}<div className={styles.progress}><span>{draftModeName(run.mode).toUpperCase()} / {done?"COMPLETE":"ROUND "+(round+1)+" OF 5"}</span><div aria-label={round+" of five players picked"}>{positions.map((pos,i)=><i key={pos} className={i<round?styles.filled:""}/>)}</div></div>
   <div className={styles.draftStage+" "+(!done?styles.approvedDraft:"")}>
    {!done&&<section className={styles.lineupStrip} aria-label="Starting five"><div className={styles.lineupHeading}><strong>{progress.franchise?franchiseOf(progress).name:"STARTING FIVE"}</strong><span>{round} / 5</span></div><div className={styles.lineupSlots}>{positions.map(pos=>{const player=run.roster.find(p=>p.position===pos);return <div key={pos} className={styles.shieldSlot} data-finish={equippedFinish(progress).id} data-filled={!!player}><div className={styles.shieldInner}><div className={styles.shieldJersey}><Jersey initials={pos} tone={progress.franchise&&equippedFinish(progress).id==="original"?paletteFor(franchiseOf(progress).palette).home:equippedFinish(progress).base} trim={progress.franchise&&equippedFinish(progress).id==="original"?paletteFor(franchiseOf(progress).palette).accent:equippedFinish(progress).accent}/></div><strong>{player?player.name:"OPEN"}</strong><span aria-hidden="true">◈</span></div></div>})}</div></section>}
    {!done?<section className={styles.selection}><div className={styles.panelHead}><h2>DRAFT BOARD</h2><button className={styles.reroll} disabled={run.rerollRound!==null} onClick={reroll}>{run.rerollRound===null?"↻ Reroll draw":"Reroll used"}</button></div>
     {draw&&<DraftRoulette key={round+":"+run.rerollRound} era={draw.era} franchise={draw.franchise} choices={options} seed={run.seed+round+(run.rerollRound===round?97:0)}/>}
     <p className={styles.hint}>Any open position. Every player is from the drawn team and era.</p>
     <DraftBoard key={round+":"+run.rerollRound} choices={options} roster={run.roster} finish={equippedFinish(progress).id} onPick={pick}/><p className={styles.hint}>Picking a player locks their position for this draft.</p>
    </section>:result&&<SeasonResults key={run.attempt} history={history} pool={draftPool(run.mode,run.opponent)} roster={run.roster} seed={run.seed} mode={run.mode} result={result} progress={progress} day={run.day} recordId={[run.rulesVersion??draftRulesVersion,run.mode,run.seed,run.rerollRound,...run.roster.map(p=>p.id)].join(":")} onFinish={saveResult} onShare={()=>share()} onChallenge={()=>share(true)} opponent={run.mode==="challenge"?opponent:null} onReplay={()=>start(run.mode)} onFreshDraft={()=>start("classic")} copied={copied}/>} 

   </div><button className={styles.back} onClick={exitDraft}>← Return to game room</button>
  </>}
  <footer className={styles.note}><span>ARENA EDITION · R2</span> · Independent basketball game. Historical players and team names are factual references; ratings and outcomes are simulated. No league, team or athlete endorsement. No wagering.</footer>
 </main>
}
