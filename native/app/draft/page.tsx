"use client";
import {useState,useEffect,useRef,useMemo,useCallback} from "react";
import SeasonResults from "./SeasonResults";
import {career,mergeRecord,parseRecords,recordKey,type DraftRecord} from "./records";
import {positions, offer, draftRound, franchiseNames, franchiseMatches, randomSeed, simulate, type Player} from "./engine";
import styles from "./draft.module.css";

type Run={seed:number;roster:Player[];rerollRound:number|null;day:string;mode:"classic"|"daily";attempt:number};
const courtPositions=[["PG",50,77],["SG",19,49],["SF",81,49],["PF",31,22],["C",69,22]] as const;
function initials(name:string){return name.split(" ").map(n=>n[0]).slice(0,2).join("")}
export default function Draft(){
 const [run,setRun]=useState<Run|null>(null);
 const [copied,setCopied]=useState("");
 const [daily,setDaily]=useState(false);
 const [history,setHistory]=useState<DraftRecord[]>([]);
 const [storageStatus,setStorageStatus]=useState("");
 const [today,setToday]=useState("");
 const historyRef=useRef<DraftRecord[]>([]);
 const attempts=useRef(0);
 useEffect(()=>{
  const day=new Date().toISOString().slice(0,10);
  setToday(day);
  try{historyRef.current=parseRecords(window.localStorage.getItem(recordKey));setHistory(historyRef.current)}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
 },[]);
 const stats=career(history,today);
 const round=run?.roster.length??0;
 const done=!!run&&round===5;
 const draw=run&&!done?draftRound(run.seed,round,run.rerollRound===round):null;
 const options=draw?.choices??[];
 const matches=run?franchiseMatches(run.roster,run.seed,run.rerollRound):0;
 const result=useMemo(()=>run&&done?simulate(run.roster,run.seed,run.rerollRound):null,[run,done]);
 const saveResult=useCallback(()=>{
  if(!run||!result)return;
  const record:DraftRecord={id:[run.mode,run.seed,run.rerollRound,...run.roster.map(p=>p.id)].join(":"),mode:run.mode,day:run.day,wins:result.wins,overall:result.overall,champion:result.postseason.champion,players:run.roster.map(p=>p.name)};
  const updated=mergeRecord(historyRef.current,record);
  historyRef.current=updated;setHistory(updated);
  try{window.localStorage.setItem(recordKey,JSON.stringify(updated))}
  catch{setStorageStatus("Browser storage unavailable; records last for this session only.")}
 },[run,result]);
 function start(isDaily=false){
  setDaily(isDaily);setCopied("");
  const day=new Date().toISOString().slice(0,10);setToday(day);
  const seed=isDaily?Number(day.replaceAll("-","")):randomSeed();
  setRun({seed,roster:[],rerollRound:null,day,mode:isDaily?"daily":"classic",attempt:++attempts.current});
 }
 function pick(player:Player){
  setRun(prev=>{
   if(!prev||prev.roster.length>=5||!offer(prev.seed,prev.roster.length,prev.rerollRound===prev.roster.length).some(p=>p.id===player.id))return prev;
   return {...prev,roster:[...prev.roster,player]};
  });
 }
 function reroll(){setRun(prev=>prev&&prev.rerollRound===null&&prev.roster.length<5?{...prev,rerollRound:prev.roster.length}:prev)}
 async function share(){
  if(!run||!result)return;
  const text="ROUNDERS DRAFT • "+(daily?"Daily":"Classic")+"\n"+result.wins+"–"+result.losses+" | Team rating "+result.overall+(result.postseason.champion?" | CHAMPIONS":"")+"\n"+run.roster.map(p=>p.position+" · "+p.name).join("\n")+"\n"+window.location.href;
  try{
   if(navigator.share){await navigator.share({title:"Rounders Draft",text});setCopied("Shared");}
   else if(navigator.clipboard){await navigator.clipboard.writeText(text);setCopied("Copied to clipboard");}
   else setCopied("Sharing unavailable on this browser.");
  }catch{setCopied("Share canceled or unavailable.")}
 }
 return <main className={styles.shell}>
  <div className={styles.top}><span className={styles.kicker}>THE ROUNDERS / GAME ROOM</span><span className={styles.pill}>BASKETBALL • BETA</span></div>
  <header className={styles.hero}><div><p className={styles.kicker}>THE ALL-TIME CHALLENGE</p><h1>BUILD YOUR<br/><em>STARTING FIVE.</em></h1><p>Five picks. Three eras. One 82-game season. How far can your team go?</p></div><div className={styles.heroNumber} aria-hidden="true">82<span>GAMES</span></div></header>
  {!run?<><section className={styles.launch}>
   <div className={styles.mode}><span>01 / CLASSIC</span><h2>Draft &amp; dominate</h2><p>Spin for an era and a featured franchise. Draft one of three players, with one reroll per run.</p><button className={styles.primary} onClick={()=>start()}>Start draft <span>→</span></button></div>
   <div className={styles.mode}><span>02 / DAILY</span><h2>Same odds. New day.</h2><p>Everyone gets the same draft conditions today. Share your record and compare lineups.</p><button className={styles.secondary} onClick={()=>start(true)}>Play daily draft <span>→</span></button></div>
  </section><section className={styles.career}><div className={styles.panelHead}><h2>Your career</h2><span>THIS BROWSER</span></div><div className={styles.careerGrid}><div><small>LINEUPS</small><strong>{stats.played}</strong></div><div><small>BEST WINS</small><strong>{stats.best??"—"}</strong></div><div><small>TITLES</small><strong>{stats.championships}</strong></div><div><small>DAILY BEST</small><strong>{stats.dailyBest??"—"}</strong></div></div><p className={styles.hint}>{storageStatus||"Saved on this browser, not synced. Up to 200 distinct completed lineups."}</p>{history.slice(0,5).map(r=><div className={styles.historyRow} key={r.id}><span>{r.mode==="daily"?"Daily":"Classic"} · {r.day}</span><strong>{r.wins}–{82-r.wins}{r.champion?" · Champion":""}</strong></div>)}</section></>:<>
   <div className={styles.progress}><span>{daily?"DAILY DRAFT":"CLASSIC DRAFT"} / {done?"COMPLETE":"ROUND "+(round+1)+" OF 5"}</span><div aria-label={round+" of five players picked"}>{positions.map((pos,i)=><i key={pos} className={i<round?styles.filled:""}/>)}</div></div>
   <div className={styles.arena}>
    <section className={styles.courtPanel} aria-label="Starting five"><div className={styles.panelHead}><h2>Your starting five</h2><span>{round}/5</span></div>
     <div className={styles.court}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><rect x="8" y="8" width="384" height="284" rx="5"/><path d="M8 280 H392 M200 280 a45 45 0 0 0 -45 0 M150 8 V105 H250 V8 M150 105 A50 50 0 0 0 250 105 M52 8 V57 A148 148 0 0 0 348 57 V8 M178 24 H222 M200 24 V36"/><circle cx="200" cy="42" r="9"/></svg>
      {courtPositions.map(([pos,x,y])=>{const player=run.roster.find(p=>p.position===pos);return <div key={pos} className={styles.slot} style={{left:x+"%",top:y+"%"}}><div className={player?styles.jersey:styles.emptyJersey}>{player?initials(player.name):pos}</div><strong>{player?player.name:pos}</strong><small>{player?player.team:"OPEN"}</small></div>})}
     </div>
    </section>
    {!done?<section className={styles.selection}><div className={styles.panelHead}><h2>Draft a {positions[round]}</h2><button className={styles.reroll} disabled={run.rerollRound!==null} onClick={reroll}>{run.rerollRound===null?"↻ Reroll draw":"Reroll used"}</button></div>
     <div key={round+":"+run.rerollRound} className={styles.roulette} aria-live="polite"><div className={styles.era}><small>YOUR ERA</small><strong>{draw?.era}</strong></div><div className={styles.franchise}><div className={styles.reel} aria-hidden="true">{draw?.franchise}</div><div><small>FEATURED FRANCHISE</small><strong>{draw?franchiseNames[draw.franchise]:null}</strong></div></div></div><p className={styles.hint}>Pick the featured franchise for +3 chemistry (max 100), or choose any wildcard. Matches: {matches}/5.</p>
     <div className={styles.cards}>{options.map(p=><button key={p.id} className={styles.player} onClick={()=>pick(p)}><div className={styles.avatar}>{initials(p.name)}</div><div className={styles.playerInfo}><strong>{p.name}</strong><small>{p.team} / {p.position} · {p.team===draw?.franchise?"FEATURED":"WILDCARD"}</small><div className={styles.mini}>OFF {p.offense} <span>DEF {p.defense}</span> <span>SPC {p.spacing}</span></div></div><span className={styles.pick}>+</span></button>)}</div><p className={styles.hint}>Choose a player. Offense alone won’t win every game.</p>
    </section>:result&&<SeasonResults key={run.attempt} result={result} onFinish={saveResult} onShare={share} onReplay={()=>start(daily)} copied={copied}/>} 

   </div><button className={styles.back} onClick={()=>{setRun(null);setCopied("")}}>← Return to game room</button>
  </>}
  <footer className={styles.note}>Independent fan-made simulation. Ratings are original gameplay estimates, not official statistics or real-world predictions. Not affiliated with the NBA or its teams. No wagering.</footer>
 </main>
}
