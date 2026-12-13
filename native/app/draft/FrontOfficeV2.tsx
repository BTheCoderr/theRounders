"use client";
import {useEffect,useState,useRef} from "react";
import {newFranchise,buyUpgrade,projectWallet,type FranchiseState} from "./franchiseManagementV2";
import {costs,upgradeCost,type Upgrade} from "./franchiseProgressionV2";
import styles from "./draft.module.css";
const key="rounders.experimental.frontoffice.v2";
const labels:Record<Upgrade,string>={training:"Training center",recovery:"Medical center",scouting:"Scouting department",chemistry:"Chemistry camp",coaching:"Coaching staff",facility:"Facilities"};
export default function FrontOfficeV2(){
 const [state,setState]=useState<FranchiseState>(newFranchise);
 const ref=useRef(state);
 const [ready,setReady]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{try{
  const raw=localStorage.getItem(key);
  if(raw){const parsed=JSON.parse(raw) as FranchiseState;projectWallet(parsed.ledger);
   for(const k of Object.keys(costs) as Upgrade[])if(!Number.isInteger(parsed.levels[k])||parsed.levels[k]<0||parsed.levels[k]>5)throw Error("Invalid level");
   ref.current=parsed;setState(parsed);}
  setReady(true);
 }catch{setNotice("Saved front office could not be loaded. Purchases disabled.");}},[]);
 const coins=projectWallet(state.ledger).coins;
 function purchase(kind:Upgrade){if(!ready)return;try{
  const next=buyUpgrade(ref.current,kind,crypto.randomUUID());
  localStorage.setItem(key,JSON.stringify(next));ref.current=next;setState(next);setNotice(labels[kind]+" upgraded.");
 }catch{setNotice("Purchase could not be completed. Your balance is unchanged.");}}
 return <section className={styles.career}><div className={styles.panelHead}><h2>Front office</h2><span>{coins.toLocaleString()} TEST COINS</span></div>
 <p className={styles.hint}>Experimental local wallet. Separate from career coins. Upgrades are not active in classic drafts or ranked play.</p>
 { (Object.keys(costs) as Upgrade[]).map(kind=>{const level=state.levels[kind],price=level<5?upgradeCost(kind,level):null;return <div className={styles.historyRow} key={kind}><div><strong>{labels[kind]}</strong><div>Level {level} / 5</div></div><button type="button" disabled={!ready||price===null||coins<price||kind==="scouting"} onClick={()=>purchase(kind)}>{kind==="scouting"?"Coming soon":price===null?"Max level":price+" coins"}</button></div>})}
 <p role="status" className={styles.hint}>{notice}</p></section>;
}
