"use client";
import {useState,useEffect,useRef,useMemo,useCallback} from "react";
import Link from "next/link";
import SeasonResults from "./SeasonResults";
import PlayerCard from "./PlayerCard";
import DraftRoulette from "./DraftRoulette";
import ProgressionPanel from "./ProgressionPanel";
import {freshProgress,parseProgress,progressionKey,draftReward,quizReward,buyBooster,type Progress} from "./progression";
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
  const day=new Date().toISOString().slice(0,10);
  setToday(day);
  const code=new URL(window.location.href).searchParams.get("challenge");
  if(code!==null){const decoded=decodeChallenge(code);setChallenge(decoded);if(!decoded)setLinkError("Invalid challenge or older game version. Start a new draft instead.");}
  try{historyRef.current=parseRecords(window.localStorage.getItem(recordKey));setHistory(historyRef.current);progressRef.current=parseProgress(window.localStorage.getItem(progressionKey));setProgress(progressRef.current)}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
 },[]);
 const updateProgress=useCallback((change:(p:Progress)=>Progress)=>{
  const next=change(progressRef.current);
  if(next===progressRef.current)return;
  progressRef.current=next;setProgress(next);
  try{window.localStorage.setItem(progressionKey,JSON.stringify(next))}
  catch{setStorageStatus("Browser storage unavailable; rewards last for this session only.")}
 },[]);
 function completeQuiz(day:string,difficulty:Difficulty,score:number){updateProgress(p=>quizReward(p,day,difficulty,score))}
 const stats=career(history,today);
 const dailyStreak=streaks(history,today);
 const badges=achievements(history,today);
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
  if(!historyRef.current.some(r=>r.id===record.id))updateProgress(p=>draftReward(p,record));
  const updated=mergeRecord(historyRef.current,record);
  historyRef.current=updated;setHistory(updated);
  try{window.localStorage.setItem(recordKey,JSON.stringify(updated))}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
 },[run,result,updateProgress]);
 function start(mode:Run["mode"]="classic"){
  if(mode==="challenge"&&!challenge)return;
  setCopied("");
  const day=new Date().toISOString().slice(0,10);setToday(day);
  const seed=mode==="challenge"?challenge!.seed:mode==="daily"?Number(day.replaceAll("-","")):randomSeed();
  setRun({seed,roster:[],rerollRound:null,day,mode,attempt:++attempts.current});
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
  <div className={styles.top}><span className={styles.kicker}>THE ROUNDERS / GAME ROOM</span><span className={styles.pill}>BASKETBALL • BETA</span></div>
  <header className={styles.hero}><div><p className={styles.kicker}>THE ALL-TIME CHALLENGE</p><h1>BUILD YOUR<br/><em>STARTING FIVE.</em></h1><p>Five picks. Three eras. One 82-game season. How far can your team go?</p></div><div className={styles.heroNumber} aria-hidden="true">82<span>GAMES</span></div></header>
  {!run?<>{linkError&&<p role="alert" className={styles.hint}>{linkError}</p>}{challenge&&opponent&&<section className={styles.challengePanel}><div className={styles.panelHead}><h2>Friend challenge</h2><span>ASYNC 1V1</span></div><p>Beat this lineup using the same draft seed. One reroll each.</p><strong className={styles.challengeScore}>{opponent.wins}–{82-opponent.wins}{opponent.postseason.champion?" · Champions":""}</strong><p className={styles.hint}>{challenge.roster.map(p=>p.name).join(" · ")}</p><button className={styles.primary} onClick={()=>start("challenge")}>Accept challenge <span>→</span></button></section>}<section className={styles.launch}>
   <div className={styles.mode}><span>01 / CLASSIC</span><h2>Draft &amp; dominate</h2><p>Spin for an era and a featured franchise. Draft one of three players, with one reroll per run.</p><button className={styles.primary} onClick={()=>start()}>Start draft <span>→</span></button></div>
   <div className={styles.mode}><span>02 / DAILY</span><h2>Same odds. New day.</h2><p>Everyone gets the same draft conditions today. Share your record and compare lineups.</p><button className={styles.secondary} onClick={()=>start("daily")}>Play daily draft <span>→</span></button></div>
   <div className={styles.mode}><span>03 / DYNASTY</span><h2>Build a legacy</h2><p>Manage a franchise across ten seasons. Sign players, stay under the cap and chase championships.</p><Link className={styles.secondary} href="/draft/dynasty">Open dynasty <span>→</span></Link></div>
   <div className={styles.mode}><span>04 / FOOTBALL</span><h2>Draft the gridiron</h2><p>Eight positions, 72 legends and a seventeen-game season.</p><Link className={styles.secondary} href="/draft/football">Open football <span>→</span></Link></div>
   <div className={styles.mode}><span>05 / COLLEGE</span><h2>Chase the championship</h2><p>Draft college legends and survive a 64-team tournament.</p><Link className={styles.secondary} href="/draft/college">Open college <span>→</span></Link></div>
  </section><section className={styles.career}><div className={styles.panelHead}><h2>Your career</h2><span>THIS BROWSER</span></div><div className={styles.careerGrid}><div><small>LINEUPS</small><strong>{stats.played}</strong></div><div><small>BEST WINS</small><strong>{stats.best??"—"}</strong></div><div><small>TITLES</small><strong>{stats.championships}</strong></div><div><small>DAILY BEST</small><strong>{stats.dailyBest??"—"}</strong></div></div><p className={styles.hint}>{storageStatus||"Saved on this browser, not synced. Up to 200 distinct completed lineups."}</p>{history.slice(0,5).map(r=><div className={styles.historyRow} key={r.id}><span>{r.mode==="daily"?"Daily":r.mode==="challenge"?"Challenge":"Classic"} · {r.day}</span><strong>{r.wins}–{82-r.wins}{r.champion?" · Champion":""}</strong></div>)}</section><ProgressionPanel progress={progress} day={today} onQuiz={completeQuiz} onBuy={()=>updateProgress(buyBooster)}/><section className={styles.career}><div className={styles.panelHead}><h2>Achievements</h2><span>{badges.filter(b=>b.earned).length}/{badges.length} EARNED</span></div><p className={styles.streakLine}>Daily streak: <b>{dailyStreak.current}</b> · Best: <b>{dailyStreak.best}</b> days (UTC)</p><div className={styles.badgeGrid}>{badges.map(b=><div key={b.id} className={styles.achievement+" "+(b.earned?styles.earned:"")}><span aria-hidden="true">{b.earned?"★":"◇"}</span><div><strong>{b.title}</strong><small>{b.description}</small></div><small>{b.earned?"Earned":"Locked"}</small></div>)}</div><p className={styles.hint}>Milestones use your most recent 200 distinct lineups in this browser.</p></section></>:<>
   <div className={styles.progress}><span>{run.mode==="daily"?"DAILY DRAFT":run.mode==="challenge"?"FRIEND CHALLENGE":"CLASSIC DRAFT"} / {done?"COMPLETE":"ROUND "+(round+1)+" OF 5"}</span><div aria-label={round+" of five players picked"}>{positions.map((pos,i)=><i key={pos} className={i<round?styles.filled:""}/>)}</div></div>
   <div className={styles.arena}>
    <section className={styles.courtPanel} aria-label="Starting five"><div className={styles.panelHead}><h2>Your starting five</h2><span>{round}/5</span></div>
     <div className={styles.court}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><rect x="8" y="8" width="384" height="284" rx="5"/><path d="M8 280 H392 M200 280 a45 45 0 0 0 -45 0 M150 8 V105 H250 V8 M150 105 A50 50 0 0 0 250 105 M52 8 V57 A148 148 0 0 0 348 57 V8 M178 24 H222 M200 24 V36"/><circle cx="200" cy="42" r="9"/></svg>
      {courtPositions.map(([pos,x,y])=>{const player=run.roster.find(p=>p.position===pos);return <div key={pos} className={styles.slot} style={{left:x+"%",top:y+"%"}}><div className={player?styles.jersey:styles.emptyJersey}>{player?initials(player.name):pos}</div><strong>{player?player.name:pos}</strong><small>{player?player.team:"OPEN"}</small></div>})}
     </div>
    </section>
    {!done?<section className={styles.selection}><div className={styles.panelHead}><h2>Draft a {positions[round]}</h2><button className={styles.reroll} disabled={run.rerollRound!==null} onClick={reroll}>{run.rerollRound===null?"↻ Reroll draw":"Reroll used"}</button></div>
     {draw&&<DraftRoulette key={round+":"+run.rerollRound} era={draw.era} franchise={draw.franchise} seed={run.seed+round+(run.rerollRound===round?97:0)}/>}
     <p className={styles.hint}>Pick the featured franchise for +3 chemistry (max 100), or choose any wildcard. Matches: {matches}/5.</p>
     <div className={styles.cards}>{options.map(p=><PlayerCard key={p.id} player={p} featured={p.team===draw?.franchise} onPick={()=>pick(p)}/>)}</div><p className={styles.hint}>Choose a player. Offense alone won’t win every game.</p>
    </section>:result&&<SeasonResults key={run.attempt} result={result} onFinish={saveResult} onShare={()=>share()} onChallenge={()=>share(true)} opponent={run.mode==="challenge"?opponent:null} onReplay={()=>start(run.mode)} copied={copied}/>} 

   </div><button className={styles.back} onClick={()=>{setRun(null);setCopied("")}}>← Return to game room</button>
  </>}
  <footer className={styles.note}>Independent fan-made simulation. Ratings are original gameplay estimates, not official statistics or real-world predictions. Not affiliated with the NBA or its teams. No wagering.</footer>
 </main>
}
