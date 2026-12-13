"use client";
import {useEffect,useState,useRef} from "react";
import {newFranchise,buyUpgrade,projectWallet,type FranchiseState} from "./franchiseManagementV2";
import {costs,upgradeCost,type Upgrade} from "./franchiseProgressionV2";
import catalog from "./historical.generated";
import {createDraftV16,draftOffersV16,selectDraftV16,parseDraftV16,type DraftSaveV16} from "./savedDraftV16";
import {settleLocalSeason,type CompletedSeasonV16} from "./localCareerV16";
import styles from "./draft.module.css";
const key="rounders.experimental.frontoffice.v2";
const labels:Record<Upgrade,string>={training:"Training center",recovery:"Medical center",scouting:"Scouting department",chemistry:"Chemistry camp",coaching:"Coaching staff",facility:"Facilities"};
export default function FrontOfficeV2(){
 const [state,setState]=useState<FranchiseState>(newFranchise);
 const ref=useRef(state);
 const [ready,setReady]=useState(false),[notice,setNotice]=useState("");
 const completedRef=useRef<CompletedSeasonV16[]>([]);
 const [draft,setDraft]=useState<DraftSaveV16|null>(null);
 const [result,setResult]=useState<CompletedSeasonV16|null>(null);
 const available=catalog.players.some(p=>p.ratingVersion===2);
 function saveDraft(next:DraftSaveV16){localStorage.setItem(key+".draft",JSON.stringify(next));setDraft(next);setResult(null)}
 function play(){if(!draft||!ready||result)return;try{
 const completed=settleLocalSeason(catalog,draft,{franchise:ref.current,completed:completedRef.current},new Date().toISOString().slice(0,10));
 localStorage.setItem(key,JSON.stringify(completed.career));completedRef.current=completed.career.completed;ref.current=completed.career.franchise;setState(ref.current);setResult(completed.summary);setNotice(completed.replayed?"Previously completed season.":"Season complete: +"+completed.summary.coinsEarned+" coins.");
 }catch{setNotice("Season could not be completed.")}}
 useEffect(()=>{try{
  const raw=localStorage.getItem(key);
  if(raw){const stored=JSON.parse(raw);const parsed=(stored.franchise??stored) as FranchiseState;completedRef.current=stored.completed??[];projectWallet(parsed.ledger);
   for(const k of Object.keys(costs) as Upgrade[])if(!Number.isInteger(parsed.levels[k])||parsed.levels[k]<0||parsed.levels[k]>5)throw Error("Invalid level");
   ref.current=parsed;setState(parsed);}
  if(available)setDraft(parseDraftV16(localStorage.getItem(key+".draft"),catalog));
  setReady(true);
 }catch{setNotice("Saved front office could not be loaded. Purchases disabled.");}},[]);
 const coins=projectWallet(state.ledger).coins;
 function purchase(kind:Upgrade){if(!ready)return;try{
  const next=buyUpgrade(ref.current,kind,crypto.randomUUID());
  localStorage.setItem(key,JSON.stringify({franchise:next,completed:completedRef.current}));ref.current=next;setState(next);setNotice(labels[kind]+" upgraded.");
 }catch{setNotice("Purchase could not be completed. Your balance is unchanged.");}}
 return <section className={styles.career}><div className={styles.panelHead}><h2>Front office</h2><span>{coins.toLocaleString()} TEST COINS</span></div>
 <p className={styles.hint}>Experimental local wallet. Separate from career coins. Upgrades are not active in classic drafts or ranked play.</p>
 { (Object.keys(costs) as Upgrade[]).map(kind=>{const level=state.levels[kind],price=level<5?upgradeCost(kind,level):null;return <div className={styles.historyRow} key={kind}><div><strong>{labels[kind]}</strong><div>Level {level} / 5</div></div><button type="button" disabled={!ready||price===null||coins<price||kind==="scouting"} onClick={()=>purchase(kind)}>{kind==="scouting"?"Coming soon":price===null?"Max level":price+" coins"}</button></div>})}
 <div><h3>V16 season lab</h3>{!available?<p>Validated V2 catalog required.</p>:<><button disabled={!ready} onClick={()=>{try{saveDraft(createDraftV16(crypto.getRandomValues(new Uint32Array(1))[0]))}catch{setNotice("Draft could not be saved.")}}}>New draft</button>{draft&&<><p>{draft.selections.length} / 5 selected</p>{draftOffersV16(catalog,draft).map(p=><button key={p.id} onClick={()=>{try{saveDraft(selectDraftV16(catalog,draft,p.id))}catch{setNotice("Selection could not be saved.")}}}>{p.name} · {p.season-1}–{p.season} · {p.overall} OVR</button>)}{draft.selections.length===5&&<button disabled={!!result||!ready} onClick={play}>Simulate season</button>}{result&&<p>{result.wins}–{result.losses} · {result.champion?"Champion":result.qualified?"Playoffs":"Missed playoffs"}</p>}</>}</>}</div>
 <p role="status" className={styles.hint}>{notice}</p></section>;
}
