import React,{useCallback,useEffect,useMemo,useState} from "react";
import {Pressable,RefreshControl,ScrollView,Text,View,StyleSheet} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {Link} from "expo-router";
import {fetchBoard,kickoff,outcome,pct,sideLine,signed,type Board,type BoardGame} from "../../src/board";
import type {Sport} from "../../src/markets";
import {nickname,team} from "../../src/teams";
import {theme} from "../../src/theme";
import {Badge,Disclaimer,Empty,ErrorBox,Loading,SportChips,ui} from "../../src/ui";

function Cell({label,main,prob,sub,play,r}:{label:string;main:string;prob?:number;sub?:string;play?:boolean;r?:ReturnType<typeof outcome>}){
 return <View style={[s.cell,play&&s.cellPlay]}>
  <Text style={s.cellLabel}>{label}{play?" ·":""}</Text>
  <Text style={s.cellMain} numberOfLines={1}>{main}</Text>
  {prob!==undefined?<Text style={s.cellProb}>{pct(prob)}{sub?<Text style={s.cellSub}>  {sub}</Text>:null}</Text>:null}
  {r?<Text style={[s.mark,r==="win"?s.win:r==="loss"?s.loss:s.push]}>{r==="win"?"W":r==="loss"?"L":"P"}</Text>:null}
 </View>;
}
export function GameRow({sport,g}:{sport:Sport;g:BoardGame}){
 const p=g.picks,ml=p.moneyline,done=g.status==="graded"&&g.final;
 const pickName=ml?(ml.side==="home"?g.home:g.away):null;
 const outs=g.outs.home.length+g.outs.away.length;
 return <Link href={{pathname:"/game/[sport]/[id]",params:{sport,id:g.eventId}}} asChild>
  <Pressable accessibilityRole="button" accessibilityLabel={`${g.away} at ${g.home}. ${pickName?`Pick ${pickName}, ${pct(ml!.prob)}`:"No pick"}`} style={[ui.card,p.play&&s.isPlay]}>
   <View style={s.head}><Text style={ui.muted}>{done?"Final":kickoff(g.startsAt)}</Text>
    <View style={s.tags}>{p.strong?<Text style={s.tag}>STRONG</Text>:null}{p.spread?.play||p.total?.play?<Text style={[s.tag,s.tagEdge]}>EDGE</Text>:null}{outs?<Text style={[s.tag,s.tagOut]}>{outs} OUT</Text>:null}</View></View>
   {(["away","home"] as const).map(side=>{const name=side==="home"?g.home:g.away;return <View key={side} style={ui.row}>
    <Badge sport={sport} name={name} small/><Text style={[s.team,ml?.side===side&&s.fav]} numberOfLines={1}>{nickname(name,sport)}</Text>
    {done?<Text style={s.score}>{side==="home"?g.final!.home:g.final!.away}</Text>:null}</View>;})}
   <View style={s.cells}>
    <Cell label="MONEYLINE" main={pickName?team(sport,pickName).abbr:"—"} prob={ml?.prob} play={p.strong} r={outcome(g,"moneyline")}/>
    {p.spread?<Cell label="SPREAD" main={`${team(sport,p.spread.side==="home"?g.home:g.away).abbr} ${signed(sideLine(p.spread.line,p.spread.side))}`} prob={p.spread.prob} play={p.spread.play} r={outcome(g,"spread")}/>:null}
    {p.total?<Cell label="TOTAL" main={`${p.total.side==="over"?"O":"U"} ${p.total.line}`} prob={p.total.prob} play={p.total.play} r={outcome(g,"total")}/>:null}
   </View>
  </Pressable>
 </Link>;
}
export default function BoardScreen(){
 const [sport,setSport]=useState<Sport>("NBA"),[data,setData]=useState<Board|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(false),[playsOnly,setPlaysOnly]=useState(false);
 const load=useCallback(async(sp:Sport)=>{setLoading(true);setError("");try{const d=await fetchBoard(sp);setData(d.sport===sp||!d.sport?d:null);}catch(e){setError(e instanceof Error?e.message:"The board is unavailable.");}finally{setLoading(false);}},[]);
 useEffect(()=>{setData(null);void load(sport);},[sport,load]);
 const games=useMemo(()=>(data?.games||[]).filter(g=>!playsOnly||g.picks.play),[data,playsOnly]);
 return <SafeAreaView style={ui.screen} edges={["top"]}>
  <ScrollView contentContainerStyle={ui.content} refreshControl={<RefreshControl refreshing={loading&&!!data} onRefresh={()=>void load(sport)} tintColor={theme.accent}/>}>
   <View style={s.top}><Text style={ui.h1}>Board</Text>
    <Pressable accessibilityRole="switch" accessibilityState={{checked:playsOnly}} onPress={()=>setPlaysOnly(!playsOnly)} style={[s.toggle,playsOnly&&s.toggleOn]}><Text style={[s.toggleText,playsOnly&&{color:theme.onPrimary}]}>Plays only</Text></Pressable></View>
   <SportChips sport={sport} onChange={setSport}/>
   {error?<ErrorBox message={error} onRetry={()=>void load(sport)}/>:!data?<Loading label="Loading picks…"/>:
    !data.ready?<Empty>{data.reason||"Picks are not available yet."}</Empty>:
    !data.games.length?<Empty>No games locked yet. Picks lock up to a day before each game.</Empty>:
    !games.length?<Empty>No plays on this slate. Turn off “Plays only” to see every pick.</Empty>:
    games.map(g=><GameRow key={g.eventId} sport={sport} g={g}/>)}
   <Text style={ui.fine}>Every pick is locked before the game and never edited. A play is a 70%+ pick or a line well off the market, by thresholds set in advance.{data?.championLabel?` Model: ${data.championLabel}.`:""}</Text>
   <Disclaimer/>
  </ScrollView>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 top:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 toggle:{minHeight:40,paddingHorizontal:14,borderRadius:20,borderWidth:1,borderColor:theme.border,justifyContent:"center"},
 toggleOn:{backgroundColor:theme.primary,borderColor:theme.primary},toggleText:{color:theme.text,fontWeight:"800",fontSize:13},
 isPlay:{borderColor:"#F5C451"},head:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
 tags:{flexDirection:"row",gap:5},tag:{fontSize:10,fontWeight:"900",color:theme.accent,borderWidth:1,borderColor:theme.accent,borderRadius:8,paddingHorizontal:6,paddingVertical:2,overflow:"hidden"},
 tagEdge:{color:"#F5C451",borderColor:"#F5C451"},tagOut:{color:theme.danger,borderColor:theme.danger},
 team:{flex:1,color:theme.muted,fontSize:16,fontWeight:"600"},fav:{color:theme.text,fontWeight:"800"},score:{color:theme.text,fontWeight:"900",fontSize:17},
 cells:{flexDirection:"row",gap:6},
 cell:{flex:1,backgroundColor:theme.surface2,borderRadius:11,padding:9,gap:2,borderWidth:1,borderColor:theme.surface2},
 cellPlay:{borderColor:"#F5C451"},cellLabel:{color:theme.muted,fontSize:9,fontWeight:"900",letterSpacing:1},
 cellMain:{color:theme.text,fontSize:15,fontWeight:"900"},cellProb:{color:theme.text,fontSize:13,fontWeight:"800"},cellSub:{color:theme.muted,fontWeight:"600",fontSize:11},
 mark:{position:"absolute",top:6,right:7,fontSize:10,fontWeight:"900",paddingHorizontal:5,borderRadius:5,overflow:"hidden"},
 win:{backgroundColor:theme.success,color:"#062016"},loss:{backgroundColor:theme.danger,color:"#2a0710"},push:{backgroundColor:theme.border,color:theme.text},
});
