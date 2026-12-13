import {useEffect,useRef,useState} from "react";
import {View,Text,Pressable,StyleSheet} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {newFranchise,buyUpgrade,projectWallet,type FranchiseState} from "./franchiseManagementV2";
import {costs,upgradeCost,type Upgrade} from "./franchiseProgressionV2";
const key="rounders.experimental.frontoffice.v2";
const labels:Record<Upgrade,string>={training:"Training center",recovery:"Medical center",scouting:"Scouting department",chemistry:"Chemistry camp",coaching:"Coaching staff",facility:"Facilities"};
export default function FrontOfficeV2(){
 const [state,setState]=useState(newFranchise),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const ref=useRef<FranchiseState>(state),lock=useRef(false);
 useEffect(()=>{let live=true;AsyncStorage.getItem(key).then(raw=>{if(!live)return;if(raw){const parsed=JSON.parse(raw) as FranchiseState;projectWallet(parsed.ledger);for(const k of Object.keys(costs) as Upgrade[])if(!Number.isInteger(parsed.levels[k])||parsed.levels[k]<0||parsed.levels[k]>5)throw Error("Invalid level");ref.current=parsed;setState(parsed)}setReady(true)}).catch(()=>{if(live)setNotice("Saved front office unavailable. Purchases disabled.")});return()=>{live=false}},[]);
 const coins=projectWallet(state.ledger).coins;
 async function purchase(kind:Upgrade){if(!ready||lock.current)return;lock.current=true;setBusy(true);try{
 const next=buyUpgrade(ref.current,kind,kind+":"+ref.current.levels[kind]);await AsyncStorage.setItem(key,JSON.stringify(next));ref.current=next;setState(next);setNotice(labels[kind]+" upgraded.");
 }catch{setNotice("Purchase failed. Balance unchanged.")}finally{lock.current=false;setBusy(false)}}
 return <View style={s.panel}><Text style={s.heading}>FRONT OFFICE</Text><Text style={s.gold}>{coins.toLocaleString()} TEST COINS</Text><Text style={s.muted}>Experimental local wallet. Upgrades are not active in classic or ranked drafts.</Text>{(Object.keys(costs) as Upgrade[]).map(kind=>{const level=state.levels[kind],price=level<5?upgradeCost(kind,level):null,disabled=!ready||busy||price===null||coins<price||kind==="scouting";return <View key={kind} style={s.row}><View style={{flex:1}}><Text style={s.label}>{labels[kind]}</Text><Text style={s.muted}>Level {level} / 5</Text></View><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={()=>void purchase(kind)} style={[s.button,disabled&&{opacity:.45}]}><Text style={s.gold}>{kind==="scouting"?"Coming soon":price===null?"Max level":price+" coins"}</Text></Pressable></View>})}<Text accessibilityLiveRegion="polite" style={s.muted}>{notice}</Text></View>;
}
const s=StyleSheet.create({panel:{backgroundColor:"#142438",padding:14,borderRadius:12,gap:12},heading:{color:"#f5f0e5",fontSize:17,fontWeight:"700"},gold:{color:"#e6c779",fontWeight:"700"},muted:{color:"#b1bfce",fontSize:12},label:{color:"#f5f0e5",fontWeight:"600"},row:{flexDirection:"row",alignItems:"center",gap:8,borderTopWidth:1,borderTopColor:"#354353",paddingTop:12},button:{padding:12,borderWidth:1,borderColor:"#a28b51",borderRadius:8}});
