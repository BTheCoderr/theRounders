import React,{useCallback,useEffect,useState} from "react";
import {RefreshControl,ScrollView,StyleSheet,Text,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {fetchTrackAll,fetchTrackSport,pct,SPORT_LABEL,type Rec,type TrackAll,type TrackSport} from "../../src/board";
import type {Sport} from "../../src/markets";
import {nickname} from "../../src/teams";
import {theme} from "../../src/theme";
import {Card,Disclaimer,Empty,ErrorBox,Loading,SportChips,ui} from "../../src/ui";

function Stat({label,rec,note}:{label:string;rec?:Rec|null;note?:string}){
 if(!rec||rec.wins+rec.losses===0)return null;
 return <View style={s.stat}><Text style={s.statLabel}>{label}</Text><Text style={s.statVal}>{rec.wins}-{rec.losses}</Text><Text style={ui.muted}>{pct(rec.winRate,1)}{note?` · ${note}`:""}</Text></View>;
}
export default function RecordScreen(){
 const [sport,setSport]=useState<Sport>("NBA"),[all,setAll]=useState<TrackAll|null>(null),[one,setOne]=useState<TrackSport|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const load=useCallback(async(sp:Sport)=>{setLoading(true);setError("");try{const [a,o]=await Promise.all([fetchTrackAll(),fetchTrackSport(sp)]);setAll(a);setOne(o);}catch(e){setError(e instanceof Error?e.message:"The record is unavailable.");}finally{setLoading(false);}},[]);
 useEffect(()=>{setOne(null);void load(sport);},[sport,load]);
 const sum=one?.summary;
 return <SafeAreaView style={ui.screen} edges={["top"]}>
  <ScrollView contentContainerStyle={ui.content} refreshControl={<RefreshControl refreshing={loading&&!!one} onRefresh={()=>void load(sport)} tintColor={theme.accent}/>}>
   <Text style={ui.h1}>Record</Text>
   <Text style={ui.muted}>Every pick locked before the game, graded after the final, right or wrong.</Text>
   {error?<ErrorBox message={error} onRetry={()=>void load(sport)}/>:null}
   {all?.ready&&all.wins+all.losses>0?<Card><Text style={ui.h2}>All sports</Text><View style={s.grid}>
    <Stat label="MONEYLINE" rec={all}/><Stat label="STRONG (70%+)" rec={all.strong}/><Stat label="SPREAD" rec={all.ats} note="52.4% breaks even"/><Stat label="OVER/UNDER" rec={all.ou} note="52.4% breaks even"/>
   </View></Card>:null}
   <SportChips sport={sport} onChange={setSport}/>
   {!one&&!error?<Loading label="Loading record…"/>:one&&!one.ready?<Empty>{one.reason||"The record is not available yet."}</Empty>:one&&sum?<>
    <Card><Text style={ui.h2}>{SPORT_LABEL[sport]}</Text><View style={s.grid}>
     <Stat label="MONEYLINE" rec={{wins:one.picks?.filter(p=>p.correct===true).length??0,losses:one.picks?.filter(p=>p.correct===false).length??0,winRate:sum.winnerAccuracy}}/>
     <Stat label="SPREAD" rec={sum.againstSpread}/><Stat label="OVER/UNDER" rec={sum.againstTotal}/>
    </View>{one.modelLabel?<Text style={ui.fine}>Model: {one.modelLabel}</Text>:null}</Card>
    {(one.picks||[]).slice(0,60).map(p=><View key={p.eventId} style={s.line} accessible accessibilityLabel={`${p.away} at ${p.home}, picked ${p.winner}, ${p.correct?"correct":p.correct===false?"wrong":"tie"}`}>
     <View style={{flex:1}}><Text style={s.bold} numberOfLines={1}>{nickname(p.away,sport)} @ {nickname(p.home,sport)}</Text>
      <Text style={ui.muted}>{nickname(p.winner,sport)} {pct(p.probability)} · Final {p.final.away}-{p.final.home}</Text></View>
     <Text style={[s.mark,p.correct?s.win:p.correct===false?s.loss:s.push]}>{p.correct?"✓":p.correct===false?"✗":"–"}</Text></View>)}
    {one.picks&&!one.picks.length?<Empty>The ledger starts with the first graded games.</Empty>:null}
   </>:null}
   <Disclaimer/>
  </ScrollView>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 grid:{flexDirection:"row",flexWrap:"wrap",gap:8},stat:{flexGrow:1,minWidth:140,backgroundColor:theme.surface2,borderRadius:12,padding:12,gap:2},
 statLabel:{color:theme.muted,fontSize:10,fontWeight:"900",letterSpacing:1},statVal:{color:theme.text,fontSize:24,fontWeight:"900"},
 line:{flexDirection:"row",alignItems:"center",gap:10,backgroundColor:theme.surface,borderRadius:12,padding:12,borderWidth:1,borderColor:theme.border},
 bold:{color:theme.text,fontWeight:"800"},mark:{width:30,height:30,borderRadius:15,textAlign:"center",lineHeight:30,fontWeight:"900",overflow:"hidden"},
 win:{backgroundColor:theme.success,color:"#062016"},loss:{backgroundColor:theme.danger,color:"#2a0710"},push:{backgroundColor:theme.border,color:theme.text},
});
