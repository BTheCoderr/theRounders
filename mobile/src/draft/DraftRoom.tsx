import {useDraftAudio} from "./audio";
import React,{useEffect,useMemo,useRef,useState} from "react";
import {AccessibilityInfo,Alert,Animated,Vibration,Pressable,ScrollView,Share,StyleSheet,Text,TextInput,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {positions,draftRound,randomSeed,simulate,playerRating,playerArchetype,draftRulesVersion,type Player} from "./engine";
import {decodeChallenge,encodeChallenge,compareScores,type Challenge} from "./challenge";
import {utcDay} from "./clock";
import {levelInfo,draftReward,quizReward,buyBooster,missions,dynastyRewards,dynastyAchievements} from "./progression";
import {quizFor,difficulties,scoreQuiz,type Difficulty} from "./quiz";
import {mergeRecord,achievements,streaks,type DraftRecord} from "./records";
import {rankLineups,rankDynasties} from "./hall";
import {createDynasty,playYear,sign,market,payroll,legacy,careerLeaders,strategies,strategyInfo,strategyFit,type Strategy,activePlayer,salary,salaryCap,maxMoves} from "./dynasty";
import {historicalLocation,independentNotice} from "./identity";
import {scoutReport} from "./scout";
import {createClutch,playPossession,clutchOutcome,calls,callInfo,coverageFor,coverageInfo,shotChance,type Clutch} from "./clutch";
import {emptySave,encodeSave,decodeSave,storageKey,type Save} from "./store";
type Tab="play"|"quiz"|"rewards"|"profile"|"draft"|"dynasty"|"result";
const palette={bg:"#111510",panel:"#20241f",line:"#505246",ink:"#f4ead8",muted:"#c3b9a9",gold:"#f4b76e",paper:"#e5d5b8",dark:"#211b14"};
const modeName=(mode:string)=>mode==="daily"?"Daily":mode==="challenge"?"Friend challenge":"Classic";
function Button({label,onPress,secondary=false,disabled=false}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={[s.button,secondary&&s.secondary,disabled&&{opacity:.45}]}><Text style={[s.buttonText,secondary&&{color:palette.ink}]}>{label}</Text></Pressable>}
function Label({children}:{children:React.ReactNode}){return <Text style={s.label}>{children}</Text>}
function Panel({children}:{children:React.ReactNode}){return <View style={s.panel}>{children}</View>}
function Reveal({children,reduceMotion,delay=0}:{children:React.ReactNode;reduceMotion:boolean;delay?:number}){
 const progress=useRef(new Animated.Value(1)).current;
 useEffect(()=>{if(reduceMotion){progress.setValue(1);return}progress.setValue(0);const animation=Animated.timing(progress,{toValue:1,duration:280,delay,useNativeDriver:true});animation.start();return()=>animation.stop()},[progress,reduceMotion,delay]);
 return <Animated.View style={{opacity:progress,transform:[{translateY:progress.interpolate({inputRange:[0,1],outputRange:[10,0]})}]}}>{children}</Animated.View>
}
export default function DraftRoom(){
 const [save,setSave]=useState<Save>(emptySave),ref=useRef<Save>(emptySave()),writes=useRef<Promise<void>>(Promise.resolve());
 const [ready,setReady]=useState(false),[status,setStatus]=useState(""),[tab,setTab]=useState<Tab>("play"),[day,setDay]=useState(utcDay());
 const [vibrate,setVibrate]=useState(false);
 const vibrationFrame=useRef(82);
 useEffect(()=>{let active=true;AsyncStorage.getItem('rounders-draft-vibration').then(v=>{if(active)setVibrate(v==='on')}).catch(()=>{});return()=>{active=false;Vibration.cancel()}},[]);
 function toggleVibration(){const next=!vibrate;setVibrate(next);if(!next)Vibration.cancel();void AsyncStorage.setItem('rounders-draft-vibration',next?'on':'off').catch(()=>{})}
 const [played,setPlayed]=useState(82),[speed,setSpeed]=useState(2),[reduceMotion,setReduceMotion]=useState(false);
 useEffect(()=>{let active=true;void AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(active)setReduceMotion(v)});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduceMotion);return()=>{active=false;sub.remove()}},[]);
 useEffect(()=>{if(tab!=="result"||played>=82||speed===0)return;const timer=setInterval(()=>setPlayed(n=>Math.min(82,n+(reduceMotion?82:1))),speed===1?600:speed===2?180:65);return()=>clearInterval(timer)},[tab,played,speed,reduceMotion]);
 const audio=useDraftAudio(tab==="result"&&played<82&&speed!==0);
 const audioFrame=useRef(82);
 const [strategy,setStrategy]=useState<Strategy>("balanced");
 const [friend,setFriend]=useState(""),[position,setPosition]=useState<(typeof positions)[number]>("PG");
 const [difficulty,setDifficulty]=useState<Difficulty|null>(null),[quizDay,setQuizDay]=useState(""),[answers,setAnswers]=useState<number[]>([]),[choice,setChoice]=useState<number|null>(null),[clutch,setClutch]=useState<Clutch|null>(null);
 useEffect(()=>{let live=true;AsyncStorage.getItem(storageKey).then(raw=>{if(live){const next=decodeSave(raw);ref.current=next;setSave(next);setReady(true)}}).catch(()=>{if(live){setStatus("Local storage unavailable.");setReady(true)}});const timer=setInterval(()=>setDay(utcDay()),15000);return()=>{live=false;clearInterval(timer)}},[]);
 function commit(fn:(old:Save)=>Save){const next=fn(ref.current);ref.current=next;setSave(next);const raw=encodeSave(next);writes.current=writes.current.catch(()=>{}).then(()=>AsyncStorage.setItem(storageKey,raw)).catch(()=>setStatus("Could not save locally. Keep the app open and retry."))}
 function start(mode:"classic"|"daily"|"challenge",opponent:Challenge|null=null){
  const begin=()=>{const date=utcDay();setDay(date);commit(old=>({...old,run:{seed:mode==="challenge"?opponent!.seed:mode==="daily"?Number(date.replaceAll("-","")):randomSeed(),roster:[],rerollRound:null,day:date,mode,opponent}}));setClutch(null);setTab("draft")};
  if(ref.current.run&&ref.current.run.roster.length<5)Alert.alert("Replace saved draft?","Your completed records will remain.",[{text:"Cancel",style:"cancel"},{text:"Replace",onPress:begin}]);else begin()
 }
 const run=save.run,round=run?.roster.length??0,done=round===5,draw=run&&!done?draftRound(run.seed,round,run.rerollRound===round):null,result=useMemo(()=>run&&done?simulate(run.roster,run.seed,run.rerollRound):null,[run,done]);
 function pick(p:Player){
  const old=ref.current.run;if(!old||old.roster.length>=5)return;
  const available=draftRound(old.seed,old.roster.length,old.rerollRound===old.roster.length)?.choices.find(c=>c.id===p.id);if(!available)return;
  audio.cue("pick");
  if(vibrate)Vibration.vibrate(35);
  const next={...old,roster:[...old.roster,available]};
  if(next.roster.length<5){commit(s=>({...s,run:next}));return}
  const r=simulate(next.roster,next.seed,next.rerollRound);
  const record:DraftRecord={id:[draftRulesVersion,next.mode,next.seed,next.rerollRound,...next.roster.map(p=>p.id)].join(":"),mode:next.mode,day:next.day,wins:r.wins,overall:r.overall,champion:r.postseason.champion,defense:r.defense,players:next.roster.map(p=>p.name)};
  commit(s=>({...s,run:next,history:mergeRecord(s.history,record),hall:rankLineups([...s.hall,record]),progress:draftReward(s.progress,record)}));setClutch(null);setPlayed(0);setSpeed(2);setTab("result")
 }
 function join(){let code=friend.trim();try{code=new URL(code).searchParams.get("challenge")??""}catch{}const c=decodeChallenge(code);if(!c){Alert.alert("Invalid challenge","Paste a current Rounders challenge code or link.");return}start("challenge",c)}
 async function share(challenge=false){if(!run||!result)return;try{await Share.share({message:["ROUNDERS DRAFT",result.wins+"–"+result.losses+" · "+result.overall+" team grade",result.postseason.champion?"CHAMPIONS":"",...run.roster.map(p=>p.position+" · "+p.name),challenge?"Challenge code: "+encodeChallenge(run.seed,run.rerollRound,run.roster):"Draft. Compete. Build your legacy."].filter(Boolean).join("\n")})}catch{setStatus("Sharing unavailable.")}}
 const info=levelInfo(save.progress.xp),d=save.dynasty,dstats=d?legacy(d):null,qs=difficulty?quizFor(quizDay,difficulty):[],q=qs[answers.length];
 function advanceQuiz(){if(!difficulty||choice===null||!q)return;const next=[...answers,choice];setAnswers(next);setChoice(null);if(next.length===qs.length){const score=scoreQuiz(qs,next);if(score!==null)commit(s=>({...s,progress:quizReward(s.progress,quizDay,difficulty,score)}))}}
 function updateDynasty(next:NonNullable<Save["dynasty"]>){commit(s=>({...s,dynasty:next,progress:dynastyRewards(s.progress,next),careers:rankDynasties([...s.careers,next])}))}
 useEffect(()=>{const previous=vibrationFrame.current;vibrationFrame.current=played;if(!vibrate||tab!=='result'||!result||played<=previous)return;if(played===82&&result.postseason.champion)Vibration.vibrate(100);else if(played-previous===1&&speed!==3&&result.games[played-1]?.close)Vibration.vibrate(35)},[played,tab,vibrate,result,speed]);
 useEffect(()=>{const previous=audioFrame.current;audioFrame.current=played;if(tab!=="result"||!result||played<=previous)return;if(played===82&&result.postseason.champion){audio.cue("champion");return}if(played-previous!==1||speed===3)return;const g=result.games[played-1];if(g)audio.cue(g.close?"close":g.won?"win":"loss")},[played,tab,result,speed,audio]);
 const scout=result&&run?scoutReport(result,run.seed):null;
 return <SafeAreaView style={s.screen} edges={["top"]}><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
 <Label>ROUNDERS DRAFT / BASKETBALL</Label><Text style={s.title}>{tab==="dynasty"?"Build a dynasty":tab==="draft"?"Your starting five":tab==="result"?"Season results":"Game room"}</Text>
 <Text style={s.muted}>LV {info.level} · {info.rank}  /  {save.progress.coins} coins</Text>
 <View style={s.nav}>{(["play","quiz","rewards","profile"] as const).map(t=><Pressable key={t} accessibilityRole="button" accessibilityState={{selected:t===tab}} onPress={()=>setTab(t)} style={[s.navItem,t===tab&&s.navSelected]}><Text style={[s.navText,t===tab&&{color:palette.dark}]}>{t==="quiz"?"Hoop IQ":t==="play"?"Play":t==="rewards"?"Rewards":"Profile"}</Text></Pressable>)}</View>
 {!ready?<Text style={s.muted}>Loading saved game…</Text>:<>
 {tab==="play"&&<>
 <Button secondary label={audio.enabled?"Sound on":"Sound off"} onPress={audio.toggle}/>
 <Button secondary label={vibrate?'Vibration on':'Vibration off'} onPress={toggleVibration}/>
 {run&&<Panel><Label>{done?"LAST RESULT":"SAVED DRAFT"}</Label><Text style={s.h2}>{modeName(run.mode)} · {round}/5 picks</Text><Button label={done?"View results":"Resume draft"} onPress={()=>setTab(done?"result":"draft")}/></Panel>}
 <View style={s.hero}><Label>QUICK PLAY / FIVE PICKS</Label><Text style={s.heroTitle}>Can you go 82–0?</Text><Text style={s.muted}>Draft five fictional basketball stars and simulate an 82-game season.</Text><Button label="Start draft" onPress={()=>start("classic")}/></View>
 <Panel><Label>FRANCHISE / TEN SEASONS</Label><Text style={s.h2}>Build a dynasty.</Text><Text style={s.muted}>Manage a fictional salary cap, sign players and chase championships.</Text><Button label={d?"Continue dynasty":"Enter dynasty"} onPress={()=>setTab("dynasty")}/></Panel>
 <Button label="Daily draft" onPress={()=>start("daily")} secondary/><Panel><Text style={s.h2}>Challenge a friend</Text><TextInput style={s.input} accessibilityLabel="Challenge code" value={friend} onChangeText={setFriend} autoCapitalize="none" autoCorrect={false} maxLength={2048} placeholder="Paste challenge code or link" placeholderTextColor={palette.muted}/><Button label="Join challenge" disabled={!friend.trim()} onPress={join}/></Panel>
 </>}
 {tab==="draft"&&run&&!done&&draw&&<>
 <Label>{modeName(run.mode)} · PICK {round+1}/5</Label><Panel>{positions.map((p,i)=><Text key={p} style={s.text}>{p}  {run.roster[i]?.name??"—"}</Text>)}</Panel><Panel><Label>FICTIONAL CLUB / ERA</Label><Text style={s.h2}>{historicalLocation(draw.franchise)} · {draw.era}</Text><Button label={run.rerollRound===null?"Reroll draw":"Reroll used"} disabled={run.rerollRound!==null} secondary onPress={()=>commit(old=>old.run?({...old,run:{...old.run,rerollRound:round}}):old)}/></Panel>
 {draw.choices.map((p,i)=><Reveal key={round+':'+run.rerollRound+':'+p.id} reduceMotion={reduceMotion} delay={i*85}><Pressable accessibilityRole="button" onPress={()=>pick(p)} style={s.player}><View style={s.rating}><Text style={s.ratingNum}>{playerRating(p)}</Text><Text style={s.ratingLabel}>{p.position}</Text></View><View style={{flex:1,gap:4}}><Label>{p.team===draw.franchise?"FEATURED / +3 CHEM":"WILDCARD"}</Label><Text style={s.h2}>{p.name}</Text><Text style={s.muted}>{playerArchetype(p)} · {historicalLocation(p.team)}</Text><Text style={s.text}>OFF {p.offense}  DEF {p.defense}  SPC {p.spacing}  CRE {p.creation}</Text></View></Pressable></Reveal>)}
 <Button label="Save and exit" onPress={()=>setTab("play")} secondary/>
 </>}
 {tab==="result"&&run&&result&&scout&&<>
 <Panel><Label>{played===82?"SEASON COMPLETE":"LIVE SIM"} · {played}/82</Label><Text style={s.record}>{result.results.slice(0,played).filter(Boolean).length}–{played-result.results.slice(0,played).filter(Boolean).length}</Text>{played>0&&<><View style={s.broadcast}><View style={s.scoreSide}><Label>YOUR TEAM</Label><Text style={s.scoreNumber}>{result.games[played-1].points}</Text></View><Text style={s.muted}>–</Text><View style={s.scoreSide}><Label>OPPONENT</Label><Text style={s.scoreNumber}>{result.games[played-1].opponentPoints}</Text></View></View><Text style={s.muted}>{result.games[played-1].home?"Home":"Away"} · {result.games[played-1].event} · {Math.abs(result.games[played-1].streak)} game streak · Opponent {result.games[played-1].opponentRating} OVR</Text></>}<View style={{flexDirection:"row",flexWrap:"wrap",gap:4}}>{result.games.map((g,i)=><View key={g.number} style={{width:13,height:13,borderRadius:2,backgroundColor:i>=played?palette.line:g.won?"#6db98a":"#d46d61"}}/>)}</View>{played<82?<><View style={s.nav}>{[0,1,2,3].map(v=><Pressable key={v} accessibilityRole="button" accessibilityState={{selected:speed===v}} onPress={()=>setSpeed(v)} style={[s.navItem,speed===v&&s.navSelected]}><Text style={[s.navText,speed===v&&{color:palette.dark}]}>{["Pause","1×","3×","9×"][v]}</Text></Pressable>)}</View><Button label="Quick sim / skip" onPress={()=>setPlayed(82)}/></>:<Button secondary label="Replay live simulation" onPress={()=>{setPlayed(0);setSpeed(2)}}/>}</Panel>
 {played>0&&<Panel><Label>PLAYER OF THE GAME</Label><Text style={s.h2}>{result.boxScores[played-1].mvp.name}</Text><Text style={s.text}>{result.boxScores[played-1].mvp.points} PTS · {result.boxScores[played-1].mvp.rebounds} REB · {result.boxScores[played-1].mvp.assists} AST</Text>{played===82&&result.boxScores[played-1].lines.map(p=><Text key={p.id} style={s.text}>{p.name} · {p.points} PTS / {p.rebounds} REB / {p.assists} AST</Text>)}</Panel>}
 {played===82&&<>
 <Panel><Label>TEAM SEASON AWARDS</Label>{([["Team MVP",result.awards.mvp],["Best defender",result.awards.defender],["Scoring leader",result.awards.scorer],["Playmaker",result.awards.playmaker]] as const).map(([label,p])=><View key={label}><Label>{label}</Label><Text style={s.h2}>{p.name}</Text></View>)}</Panel>
 <Panel><Label>SEASON AVERAGES</Label>{result.seasonStats.map(p=><View key={p.id}><Text style={s.h2}>{p.name}</Text><Text style={s.muted}>{p.points} PPG · {p.rebounds} RPG · {p.assists} APG · {p.mvpGames} game MVPs</Text></View>)}</Panel>
 <Panel><Label>{result.postseason.champion?"CHAMPIONS":result.wins===82?"PERFECT SEASON":"FINAL RECORD"}</Label><Text style={s.record}>{result.wins}–{result.losses}</Text><Text style={s.h2}>{result.overall} team grade</Text>{run.roster.map(p=><Text key={p.id} style={s.text}>{p.position} · {p.name}</Text>)}{run.opponent&&<Text style={s.text}>Friend result: {compareScores(result,simulate(run.opponent.roster,run.opponent.seed,run.opponent.reroll))}</Text>}</Panel>
 <Panel>{result.postseason.champion&&<Reveal reduceMotion={reduceMotion}><View style={s.champion}><Text style={s.trophyMark} accessibilityElementsHidden>★</Text><Label>LEAGUE CHAMPIONS</Label><Text style={s.h2}>Four series. One legacy.</Text></View></Reveal>}<Text style={s.h2}>Playoff run</Text>{result.postseason.series.length?result.postseason.series.map(series=><Text key={series.round} style={s.text}>{series.round} · {series.wins}–{series.losses}</Text>):<Text style={s.muted}>Missed playoffs · 42 wins required</Text>}</Panel>
 <Panel><Label>ROUNDERS / SCOUT</Label><Text style={s.h2}>{scout.identity}</Text>{scout.attributes.map(a=><Text key={a.key} style={s.text}>{a.label} {a.value} · {Math.round(a.weight*100)}% weight</Text>)}<Text style={s.muted}>Expected {scout.expected.toFixed(1)} wins · actual {result.wins}. {scout.weakest.tip}</Text></Panel>
 <Panel><Text style={s.h2}>Clutch challenge</Text><Text style={s.muted}>Separate scrimmage · three possessions each · no effect on your record.</Text>{!clutch?<Button label="Coach your lineup" onPress={()=>setClutch(createClutch(run.seed))}/>:<><Text style={s.record}>{clutch.score}–{clutch.opponentScore}</Text>{clutchOutcome(clutch)==="live"?<><Text style={s.text}>{coverageInfo[coverageFor(run.seed,clutch.history.length)]}</Text>{calls.map(c=><Button key={c} secondary label={callInfo[c].title+" · "+Math.round(shotChance(result,c,coverageFor(run.seed,clutch.history.length))*100)+"%"} onPress={()=>setClutch(g=>g?playPossession(g,result,c):g)}/>)}</>:<><Text style={s.text}>{clutchOutcome(clutch).toUpperCase()}</Text><Button label="Replay scrimmage" onPress={()=>setClutch(createClutch(run.seed))}/></>}</>}</Panel>
 <Button label="Challenge a friend" onPress={()=>void share(true)}/><Button label="Share lineup" secondary onPress={()=>void share()}/><Button label="Draft again" onPress={()=>start("classic")} secondary/>
 </>}
 </>}
 {tab==="dynasty"&&<>{!d?<Button label="Start ten-season career" onPress={()=>updateDynasty(createDynasty(randomSeed()))}/>:<>
 <Panel><Label>SEASON {Math.min(10,d.year)}/10</Label><Text style={s.h2}>{dstats?.titles} titles · {dstats?.score} legacy</Text><Text style={s.muted}>Payroll ${payroll(d)}M / ${salaryCap}M · {maxMoves-d.moves} moves left</Text>{d.roster.map(c=>{const p=activePlayer(c);return <Text key={c.playerId} style={s.text}>{p.position} · {p.name} · ${c.salary}M</Text>})}</Panel>
 {d.year<=10&&<Panel><Text style={s.h2}>Free agent market</Text><View style={s.nav}>{positions.map(p=><Pressable key={p} accessibilityRole="button" accessibilityState={{selected:p===position}} onPress={()=>setPosition(p)} style={[s.navItem,p===position&&s.navSelected]}><Text style={[s.navText,p===position&&{color:palette.dark}]}>{p}</Text></Pressable>)}</View>{market(d,position).map(p=><Button key={p.id} secondary label={p.name+" · $"+salary(p)+"M"} disabled={d.moves>=maxMoves||payroll(d)-d.roster[positions.indexOf(position)].salary+salary(p)>salaryCap} onPress={()=>updateDynasty(sign(ref.current.dynasty!,position,p.id))}/>)}<Label>COACHING GAME PLAN</Label>{strategies.map(plan=><Button key={plan} label={strategyInfo[plan].label+(strategy===plan?" ✓":"")} secondary={strategy!==plan} onPress={()=>setStrategy(plan)}/>)}<Text style={s.muted}>{strategyInfo[strategy].description}</Text><Text style={s.text}>Lineup fit {strategyFit(d,strategy).boost.toFixed(1)} · Availability risk ×{strategyFit(d,strategy).risk.toFixed(2)}</Text><Button label={"Simulate season "+d.year} onPress={()=>updateDynasty(playYear(ref.current.dynasty!,strategy))}/></Panel>}
 {d.history.length>0&&<Panel><Label>FRANCHISE CAREER LEADERS</Label>{careerLeaders(d).map(p=><View key={p.id}><Text style={s.h2}>{p.name}</Text><Text style={s.muted}>{p.games} GP · {p.points} PTS · {p.rebounds} REB · {p.assists} AST · {p.mvpAwards} MVPs</Text></View>)}</Panel>}
 <Panel><Text style={s.h2}>Franchise history</Text>{d.history.map(y=><Text key={y.year} style={s.text}>Season {y.year} · {y.wins}–{y.losses}{y.champion?" · Champion":""} · {strategyInfo[y.strategy??"balanced"].label}</Text>)}</Panel>
 <Button label="Start new career" secondary onPress={()=>Alert.alert("Replace career?","Completed careers stay in your Hall of Fame.",[{text:"Cancel",style:"cancel"},{text:"Replace",onPress:()=>updateDynasty(createDynasty(randomSeed()))}])}/>
 </>}</>}
 {tab==="quiz"&&<Panel><Text style={s.h2}>Hoop IQ</Text>{!difficulty?<>{difficulties.map(d=><Button key={d} label={d+" · 4 questions"} onPress={()=>{setDifficulty(d);setQuizDay(utcDay());setAnswers([]);setChoice(null)}}/>)}</>:q?<><Label>QUESTION {answers.length+1}/4</Label><Text style={s.h2}>{q.prompt}</Text>{q.choices.map((a,i)=><Button key={i} secondary label={a+(choice!==null&&i===q.answer?" ✓":"")} disabled={choice!==null} onPress={()=>setChoice(i)}/>)}{choice!==null&&<><Text style={s.muted}>{choice===q.answer?"Correct. ":"Not quite. "}{q.explanation}</Text><Button label="Continue" onPress={advanceQuiz}/></>}</>:<><Text style={s.h2}>{scoreQuiz(qs,answers)}/4 correct</Text><Text style={s.muted}>Rewards once per difficulty per UTC day.</Text><Button label="Choose another quiz" onPress={()=>setDifficulty(null)}/></>}</Panel>}
 {tab==="rewards"&&<><Panel><Text style={s.h2}>{save.progress.xp} XP · {save.progress.coins} coins</Text><Text style={s.muted}>{250-info.into} XP to next level</Text>{missions(day).map(m=><Text key={m.id} style={s.text}>{m.title} · {save.progress.events.includes("mission:"+day+":"+m.id)?"Claimed":m.xp+" XP / "+m.coins+" coins"}{"\n"}{m.description}</Text>)}<Button label={save.progress.boost?"Booster armed":"Double XP booster · 100 coins"} disabled={save.progress.boost||save.progress.coins<100} onPress={()=>commit(s=>({...s,progress:buyBooster(s.progress)}))}/></Panel><Panel><Text style={s.h2}>Achievements</Text>{[...achievements(save.history,day),...dynastyAchievements(save.progress)].map(a=><Text key={a.id} style={s.text}>{a.earned?"✓":"○"} {a.title} · {a.description}</Text>)}<Text style={s.muted}>Daily streak: {streaks(save.history,day).current}</Text></Panel></>}
 {tab==="profile"&&<><Panel><Label>HALL OF FAME</Label><Text style={s.h2}>Your greatest teams</Text>{save.hall.length===0?<Text style={s.muted}>Complete your first draft.</Text>:save.hall.map(r=><View key={r.id} style={s.history}><Text style={s.h2}>{r.wins}–{82-r.wins} {r.champion?"· Champion":""}</Text><Text style={s.muted}>{r.players.join(" · ")}</Text></View>)}</Panel><Panel><Text style={s.h2}>Dynasty careers</Text>{save.careers.map(c=><Text key={c.seed} style={s.text}>{legacy(c).titles} titles · {legacy(c).score} legacy</Text>)}<Text style={s.muted}>Saves stay on this device; no online rankings.</Text></Panel></>}
 </>}
 {status!==""&&<Text accessibilityLiveRegion="polite" style={s.muted}>{status}</Text>}<Text style={s.fine}>{independentNotice} Fictional Dynasty ages, salaries and availability. No wagering or cash value in Draft.</Text>
 </ScrollView></SafeAreaView>
}
const s=StyleSheet.create({
 trophyMark:{fontSize:48,color:palette.gold,fontWeight:"900"},
 champion:{padding:18,borderWidth:1,borderColor:palette.gold,backgroundColor:"#332a1b",borderRadius:8,alignItems:"center",gap:6},
 broadcast:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",backgroundColor:"#101410",borderColor:palette.line,borderWidth:1,borderRadius:6,padding:12,gap:8},scoreSide:{flex:1,alignItems:"center",gap:6},scoreNumber:{color:palette.ink,fontSize:42,fontWeight:"900",fontVariant:["tabular-nums"]},
 screen:{flex:1,backgroundColor:palette.bg},content:{padding:16,paddingBottom:32,gap:12},
 title:{fontSize:32,fontWeight:"900",letterSpacing:-1,color:palette.ink},h2:{fontSize:19,fontWeight:"800",color:palette.ink},
 label:{color:palette.gold,fontSize:11,fontWeight:"800",letterSpacing:1},text:{color:palette.ink,fontSize:14,lineHeight:21},muted:{color:palette.muted,fontSize:13,lineHeight:20},fine:{color:palette.muted,fontSize:11,lineHeight:17},
 nav:{flexDirection:"row",gap:4},navItem:{flex:1,minHeight:44,justifyContent:"center",alignItems:"center",backgroundColor:palette.panel,borderRadius:5},navSelected:{backgroundColor:palette.gold},navText:{color:palette.ink,fontSize:12,fontWeight:"800"},
 hero:{padding:18,gap:9,backgroundColor:"#282d24",borderWidth:1,borderColor:palette.line,borderRadius:8},heroTitle:{fontSize:38,lineHeight:43,fontWeight:"900",color:palette.ink,letterSpacing:-1.8},
 panel:{backgroundColor:palette.panel,borderWidth:1,borderColor:palette.line,borderRadius:8,padding:14,gap:10},
 button:{minHeight:48,padding:12,backgroundColor:palette.gold,borderRadius:6,justifyContent:"center",alignItems:"center"},secondary:{backgroundColor:"#30362d",borderWidth:1,borderColor:palette.line},buttonText:{color:palette.dark,fontWeight:"800",fontSize:15,textAlign:"center"},
 input:{borderWidth:1,borderColor:palette.line,borderRadius:6,padding:12,color:palette.ink,fontSize:16,minHeight:48},
 player:{flexDirection:"row",gap:12,alignItems:"center",padding:12,borderWidth:1,borderColor:palette.line,borderRadius:8,backgroundColor:palette.panel},rating:{width:64,minHeight:78,backgroundColor:palette.paper,borderRadius:4,alignItems:"center",justifyContent:"center"},ratingNum:{fontSize:28,fontWeight:"900",color:palette.dark},ratingLabel:{fontSize:12,fontWeight:"800",color:palette.dark},record:{fontSize:44,fontWeight:"900",color:palette.ink,letterSpacing:-2},history:{paddingVertical:8,borderTopWidth:1,borderColor:palette.line,gap:3}
});
