import React,{useCallback,useEffect,useState} from "react";
import {RefreshControl,ScrollView,StyleSheet,Text,View} from "react-native";
import {Stack,useLocalSearchParams} from "expo-router";
import {SafeAreaView} from "react-native-safe-area-context";
import {fetchGame,kickoff,outcome,pct,sideLine,signed,SPORT_LABEL,type GameDetail} from "../../../src/board";
import {SPORTS,type Sport} from "../../../src/markets";
import {nickname,team} from "../../../src/teams";
import {theme} from "../../../src/theme";
import {Badge,Card,Disclaimer,ErrorBox,Loading,ui} from "../../../src/ui";

function Market({label,pick,prob,detail,play,r}:{label:string;pick:string;prob:string;detail:string;play?:boolean;r:ReturnType<typeof outcome>}){
 return <View style={[ui.card,play&&{borderColor:"#F5C451"}]} accessible accessibilityLabel={`${label}: ${pick}, ${prob}. ${detail}`}>
  <Text style={s.label}>{label}</Text>
  <View style={s.mrow}><Text style={s.pick}>{pick}</Text><Text style={s.prob}>{prob}</Text></View>
  <Text style={ui.muted}>{detail}</Text>
  {r?<Text style={[s.res,r==="win"?s.win:r==="loss"?s.loss:s.push]}>{r==="win"?"Won":r==="loss"?"Lost":"Push"}</Text>:null}
 </View>;
}
export default function GameScreen(){
 const params=useLocalSearchParams<{sport:string;id:string}>();
 const sport=(SPORTS as readonly string[]).includes(String(params.sport).toUpperCase())?String(params.sport).toUpperCase() as Sport:"NBA";
 const id=String(params.id||"");
 const [g,setG]=useState<GameDetail|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const load=useCallback(async()=>{setLoading(true);setError("");try{setG(await fetchGame(sport,id));}catch(e){setError(e instanceof Error?e.message:"This game is unavailable.");}finally{setLoading(false);}},[sport,id]);
 useEffect(()=>{void load();},[load]);
 const title=g?`${team(sport,g.away).abbr} @ ${team(sport,g.home).abbr}`:SPORT_LABEL[sport];
 return <SafeAreaView style={ui.screen} edges={["bottom"]}>
  <Stack.Screen options={{title,headerShown:true,headerStyle:{backgroundColor:theme.bg},headerTintColor:theme.text,headerBackTitle:"Board"}}/>
  <ScrollView contentContainerStyle={ui.content} refreshControl={<RefreshControl refreshing={loading&&!!g} onRefresh={()=>void load()} tintColor={theme.accent}/>}>
   {error?<ErrorBox message={error} onRetry={()=>void load()}/>:!g?<Loading label="Loading game…"/>:(()=>{
    const ml=g.picks.moneyline,homeP=ml?(ml.side==="home"?ml.prob:1-ml.prob):0.5,done=g.status==="graded"&&g.final;
    return <>
     <Card>
      <Text style={ui.muted}>{SPORT_LABEL[sport]} · {done?"Final":kickoff(g.startsAt)}{g.neutral?" · Neutral site":""}</Text>
      <View style={s.teams}>{(["away","home"] as const).map(side=>{const name=side==="home"?g.home:g.away;const p=side==="home"?homeP:1-homeP;
       return <View key={side} style={s.teamCol}><Badge sport={sport} name={name}/><Text style={[s.tname,ml?.side===side&&{color:theme.text}]} numberOfLines={2}>{nickname(name,sport)}</Text>
        <Text style={s.big}>{done?String(side==="home"?g.final!.home:g.final!.away):pct(p)}</Text></View>;})}</View>
      <View style={s.track}><View style={{flex:1-homeP,backgroundColor:team(sport,g.away).color}}/><View style={{flex:homeP,backgroundColor:team(sport,g.home).color}}/></View>
      <Text style={ui.fine}>Locked {new Date(g.lockedAt).toLocaleString()} and never edited.</Text>
     </Card>
     <Text style={ui.h2}>Our picks</Text>
     <Market label="MONEYLINE" pick={ml?nickname(ml.side==="home"?g.home:g.away,sport):"—"} prob={ml?pct(ml.prob):"—"} detail="to win" play={g.picks.strong} r={outcome(g,"moneyline")}/>
     {g.picks.spread?<Market label="SPREAD" pick={`${nickname(g.picks.spread.side==="home"?g.home:g.away,sport)} ${signed(sideLine(g.picks.spread.line,g.picks.spread.side))}`} prob={pct(g.picks.spread.prob)}
      detail={`to cover · our line ${signed(sideLine(g.picks.spread.ourLine,g.picks.spread.side))}`} play={g.picks.spread.play} r={outcome(g,"spread")}/>:null}
     {g.picks.total?<Market label="TOTAL" pick={`${g.picks.total.side==="over"?"Over":"Under"} ${g.picks.total.line}`} prob={pct(g.picks.total.prob)}
      detail={`our total ${g.picks.total.ourTotal}`} play={g.picks.total.play} r={outcome(g,"total")}/>:null}
     {g.outs.home.length+g.outs.away.length?<><Text style={ui.h2}>Injuries</Text><Card>
      {(["away","home"] as const).map(side=>g.outs[side].length?<View key={side}><Text style={s.bold}>{nickname(side==="home"?g.home:g.away,sport)}</Text><Text style={ui.muted}>Out or doubtful: {g.outs[side].join(", ")}</Text></View>:null)}
     </Card></>:null}
     {g.models.length?<><Text style={ui.h2}>What each model says</Text><Card>
      {g.models.map(m=><View key={m.model} style={s.mline}><Text style={[ui.muted,{flex:1}]} numberOfLines={1}>{m.label}</Text><Text style={s.bold}>{team(sport,m.pick).abbr} {pct(Math.max(m.homeProb,1-m.homeProb))}</Text></View>)}
     </Card></>:null}
     <Disclaimer/>
    </>;})()}
  </ScrollView>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 teams:{flexDirection:"row",gap:12},teamCol:{flex:1,alignItems:"center",gap:6},
 tname:{color:theme.muted,fontWeight:"800",fontSize:15,textAlign:"center"},big:{color:theme.text,fontSize:26,fontWeight:"900"},
 track:{flexDirection:"row",height:8,borderRadius:4,overflow:"hidden",backgroundColor:theme.surface2},
 label:{color:theme.muted,fontSize:10,fontWeight:"900",letterSpacing:1.2},mrow:{flexDirection:"row",justifyContent:"space-between",alignItems:"baseline",gap:8},
 pick:{flex:1,color:theme.text,fontSize:18,fontWeight:"900"},prob:{color:theme.text,fontSize:24,fontWeight:"900"},
 res:{alignSelf:"flex-start",fontSize:12,fontWeight:"900",paddingHorizontal:8,paddingVertical:2,borderRadius:6,overflow:"hidden"},
 win:{backgroundColor:theme.success,color:"#062016"},loss:{backgroundColor:theme.danger,color:"#2a0710"},push:{backgroundColor:theme.border,color:theme.text},
 bold:{color:theme.text,fontWeight:"800"},mline:{flexDirection:"row",alignItems:"center",gap:8},
});
