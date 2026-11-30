import React,{useState} from "react";
import {Pressable,ScrollView,Text,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import type {Sport} from "../../src/markets";
import {ParityPanel} from "../../src/components/ParityPanel";
import {Disclaimer,SportChips,ui} from "../../src/ui";

/** Team power ratings and past seasons, all six sports. */
export default function RatingsScreen(){
 const [sport,setSport]=useState<Sport>("NBA"),[view,setView]=useState<"rankings"|"history">("rankings");
 return <SafeAreaView style={ui.screen} edges={["top"]}>
  <ScrollView contentContainerStyle={ui.content}>
   <Text style={ui.h1}>Ratings</Text>
   <SportChips sport={sport} onChange={setSport}/>
   <View style={ui.row}>{(["rankings","history"] as const).map(v=><Pressable key={v} accessibilityRole="tab" accessibilityState={{selected:view===v}} onPress={()=>setView(v)}
    style={[ui.chip,view===v&&ui.chipOn]}><Text style={[ui.chipText,view===v&&ui.chipTextOn]}>{v==="rankings"?"Power index":"Past seasons"}</Text></Pressable>)}</View>
   <ParityPanel key={sport+view} sport={sport} tab={view}/>
   <Disclaimer/>
  </ScrollView>
 </SafeAreaView>;
}
