"use client";
import {useEffect,useState,useRef} from "react";
import {newFranchise,buyUpgrade,projectWallet,type FranchiseState} from "./franchiseManagementV2";
import {costs,upgradeCost,type Upgrade} from "./franchiseProgressionV2";
import catalog from "./historical.generated";
import {createDraftV16,draftOffersV16,selectDraftV16,parseDraftV16,type DraftSaveV16} from "./savedDraftV16";
import {settleLocalSeason,type CompletedSeasonV16} from "./localCareerV16";
import {startDynasty,scoutDynasty,recruitDynasty,type DynastyV2} from "./dynastyV2";
import {settleDynastySeason} from "./dynastyCareerV2";
import {rosterSalary} from "./recruitmentV2";
import {difficulties,type Difficulty} from "./franchiseProgressionV2";
import styles from "./draft.module.css";
const key="rounders.experimental.frontoffice.v2";
const labels:Record<Upgrade,string>={training:"Training center",recovery:"Medical center",scouting:"Scouting department",chemistry:"Chemistry camp",coaching:"Coaching staff",facility:"Facilities"};
export default function FrontOfficeV2(){
 const [state,setState]=useState<FranchiseState>(newFranchise);
 const ref=useRef(state);
 const [ready,setReady]=useState(false),[notice,setNotice]=useState("");
 const completedRef=useRef<CompletedSeasonV16[]>([]);
 const [dynasty,setDynasty]=useState<DynastyV2|null>(null);
 const dynastyRef=useRef<DynastyV2|null>(null);
 const [difficulty,setDifficulty]=useState<Difficulty>("rookie");
 const [slot,setSlot]=useState(0);
 const [draft,setDraft]=useState<DraftSaveV16|null>(null);
 const [result,setResult]=useState<CompletedSeasonV16|null>(null);
 const available=catalog.players.some(p=>p.ratingVersion===2);
 function saveDraft(next:DraftSaveV16){localStorage.setItem(key+".draft",JSON.stringify(next));setDraft(next);setResult(null)}
 function play(){if(!draft||!ready||result)return;try{
 const completed=settleLocalSeason(catalog,draft,{franchise:ref.current,completed:completedRef.current},new Date().toISOString().slice(0,10));
 localStorage.setItem(key,JSON.stringify({...completed.career,dynasty:dynastyRef.current}));completedRef.current=completed.career.completed;ref.current=completed.career.franchise;setState(ref.current);setResult(completed.summary);setNotice(completed.replayed?"Previously completed season.":"Season complete: +"+completed.summary.coinsEarned+" coins.");
 }catch{setNotice("Season could not be completed.")}}
 useEffect(()=>{try{
  const raw=localStorage.getItem(key);
  if(raw){const stored=JSON.parse(raw);const parsed=(stored.franchise??stored) as FranchiseState;completedRef.current=stored.completed??[];dynastyRef.current=stored.dynasty??null;setDynasty(dynastyRef.current);projectWallet(parsed.ledger);
   for(const k of Object.keys(costs) as Upgrade[])if(!Number.isInteger(parsed.levels[k])||parsed.levels[k]<0||parsed.levels[k]>5)throw Error("Invalid level");
   ref.current=parsed;setState(parsed);}
  if(available)setDraft(parseDraftV16(localStorage.getItem(key+".draft"),catalog));
  setReady(true);
 }catch{setNotice("Saved front office could not be loaded. Purchases disabled.");}},[]);
 function saveDynasty(next:DynastyV2,franchise:FranchiseState){
 if(!ready)return;
 localStorage.setItem(key,JSON.stringify({franchise,completed:completedRef.current,dynasty:next}));dynastyRef.current=next;setDynasty(next);ref.current=franchise;setState(franchise);
 }
  const candidates=(()=>{try{return dynasty&&available?scoutDynasty(catalog,dynasty,slot,state.levels):[]}catch{return []}})();
 const salary=(()=>{try{return dynasty?rosterSalary(catalog,dynasty.team.roster):0}catch{return 0}})();
 function beginDynasty(){if(!draft||dynastyRef.current)return;try{saveDynasty(startDynasty(catalog,draft,difficulty),ref.current)}catch(e){setNotice(e instanceof Error?e.message:"Cannot start dynasty")}}
 function signPlayer(id:string){if(!dynastyRef.current)return;try{saveDynasty(recruitDynasty(catalog,dynastyRef.current,slot,id,ref.current.levels),ref.current)}catch(e){setNotice(e instanceof Error?e.message:"Recruitment failed")}}

 function advance(){if(!dynastyRef.current||!ready)return;try{const done=settleDynastySeason(catalog,{dynasty:dynastyRef.current,franchise:ref.current},new Date().toISOString().slice(0,10),dynastyRef.current.season);saveDynasty(done.career.dynasty,done.career.franchise);setNotice("Dynasty season complete: +"+done.coinsEarned+" coins.")}catch(e){setNotice(e instanceof Error?e.message:"Season failed")}}
 const coins=projectWallet(state.ledger).coins;
 function purchase(kind:Upgrade){if(!ready)return;try{
  const next=buyUpgrade(ref.current,kind,crypto.randomUUID());
  localStorage.setItem(key,JSON.stringify({franchise:next,completed:completedRef.current,dynasty:dynastyRef.current}));ref.current=next;setState(next);setNotice(labels[kind]+" upgraded.");
 }catch{setNotice("Purchase could not be completed. Your balance is unchanged.");}}
 return <section className={styles.career}><div className={styles.panelHead}><h2>Front office</h2><span>{coins.toLocaleString()} TEST COINS</span></div>
 <p className={styles.hint}>Experimental local wallet. Separate from career coins. Upgrades are not active in classic drafts or ranked play.</p>
 { (Object.keys(costs) as Upgrade[]).map(kind=>{const level=state.levels[kind],price=level<5?upgradeCost(kind,level):null;return <div className={styles.historyRow} key={kind}><div><strong>{labels[kind]}</strong><div>Level {level} / 5</div></div><button type="button" disabled={!ready||price===null||coins<price||(!available&&kind==="scouting")} onClick={()=>purchase(kind)}>{!available&&kind==="scouting"?"Catalog required":price===null?"Max level":price+" coins"}</button></div>})}
 <div><h3>V16 season lab</h3>{!available?<p>Validated V2 catalog required.</p>:<><button disabled={!ready} onClick={()=>{try{saveDraft(createDraftV16(crypto.getRandomValues(new Uint32Array(1))[0]))}catch{setNotice("Draft could not be saved.")}}}>New draft</button>{draft&&<><p>{draft.selections.length} / 5 selected</p>{draftOffersV16(catalog,draft).map(p=><button key={p.id} onClick={()=>{try{saveDraft(selectDraftV16(catalog,draft,p.id))}catch{setNotice("Selection could not be saved.")}}}>{p.name} · {p.season-1}–{p.season} · {p.overall} OVR</button>)}{draft.selections.length===5&&<button disabled={!!result||!ready} onClick={play}>Simulate season</button>}{result&&<p>{result.wins}–{result.losses} · {result.champion?"Champion":result.qualified?"Playoffs":"Missed playoffs"}</p>}</>}</>}</div>
 <div><h3>Dynasty</h3>{available&&(!dynasty?<><label>Difficulty <select value={difficulty} onChange={e=>setDifficulty(e.target.value as Difficulty)}>{(Object.keys(difficulties) as Difficulty[]).map(d=><option key={d} value={d}>{d}</option>)}</select></label><button disabled={!ready||draft?.selections.length!==5} onClick={beginDynasty}>Start dynasty with drafted roster</button></>:<><p>Season {dynasty.season} · Salary {salary}/{difficulties[dynasty.team.difficulty].salaryCap} · Moves {dynasty.team.moves}/{difficulties[dynasty.team.difficulty].maxMoves}</p>{dynasty.team.roster.map((p,i)=><button key={p.playerSeasonId} onClick={()=>setSlot(i)} aria-pressed={slot===i}>{p.position} · {catalog.players.find(x=>x.id===p.playerSeasonId)?.name??p.playerSeasonId}</button>)}<p>Recruitment candidates</p>{candidates.map(p=><button disabled={!ready} key={p.id} onClick={()=>signPlayer(p.id)}>{p.name} · {p.overall} OVR</button>)}<button disabled={!ready} onClick={advance}>Play next season</button>{dynasty.history.map(h=><p key={h.season}>Season {h.season}: {h.wins}–{h.losses}{h.champion?" · Champion":""}</p>)}</>)}</div>
 <p role="status" className={styles.hint}>{notice}</p></section>;
}
