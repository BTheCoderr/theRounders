import React from "react";
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,View,type StyleProp,type ViewStyle} from "react-native";
import {SPORTS,type Sport} from "./markets";
import {SPORT_LABEL} from "./board";
import {theme} from "./theme";
import {team,onColor} from "./teams";

export function SportChips({sport,onChange}:{sport:Sport;onChange:(s:Sport)=>void}){
 return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ui.chips} accessibilityRole="tablist">
  {SPORTS.map(s=><Pressable key={s} accessibilityRole="tab" accessibilityState={{selected:s===sport}} onPress={()=>onChange(s)} style={[ui.chip,s===sport&&ui.chipOn]}>
   <Text style={[ui.chipText,s===sport&&ui.chipTextOn]}>{SPORT_LABEL[s]}</Text></Pressable>)}
 </ScrollView>;
}
export function Badge({sport,name,small}:{sport:string;name:string;small?:boolean}){
 const t=team(sport,name);
 return <View style={[ui.badge,small&&ui.badgeSm,{backgroundColor:t.color}]} accessibilityElementsHidden importantForAccessibility="no">
  <Text style={[ui.badgeText,{color:onColor(t.color)}]}>{t.abbr}</Text></View>;
}
export function Loading({label="Loading…"}:{label?:string}){
 return <View style={ui.center} accessibilityLabel={label}><ActivityIndicator color={theme.accent} size="large"/><Text style={ui.muted}>{label}</Text></View>;
}
export function ErrorBox({message,onRetry}:{message:string;onRetry?:()=>void}){
 return <View style={ui.card}><Text style={ui.warn}>{message}</Text>
  {onRetry?<Pressable accessibilityRole="button" onPress={onRetry} style={ui.button}><Text style={ui.buttonText}>Try again</Text></Pressable>:null}</View>;
}
export function Empty({children}:{children:React.ReactNode}){return <Text style={ui.empty}>{children}</Text>;}
export function Card({children,style}:{children:React.ReactNode;style?:StyleProp<ViewStyle>}){return <View style={[ui.card,style]}>{children}</View>;}
export function Disclaimer(){
 return <Text style={ui.fine}>Sports analytics only. The Rounders does not take bets, hold funds or link to sportsbooks. Probabilities are model estimates, not guarantees. 18+. If gambling is a problem, call 1-800-GAMBLER.</Text>;
}
export const ui=StyleSheet.create({
 screen:{flex:1,backgroundColor:theme.bg},
 content:{padding:16,paddingBottom:40,gap:14},
 h1:{fontSize:28,fontWeight:"900",color:theme.text,letterSpacing:-0.5},
 h2:{fontSize:19,fontWeight:"800",color:theme.text},
 muted:{color:theme.muted,fontSize:13,lineHeight:19},
 fine:{color:theme.muted,fontSize:11,lineHeight:17,marginTop:8},
 warn:{color:theme.danger,fontSize:13,lineHeight:19},
 chips:{gap:8,paddingVertical:2},
 chip:{minHeight:40,paddingHorizontal:16,justifyContent:"center",borderRadius:20,borderWidth:1,borderColor:theme.border,backgroundColor:theme.surface},
 chipOn:{backgroundColor:theme.primary,borderColor:theme.primary},
 chipText:{color:theme.muted,fontWeight:"800",fontSize:14},chipTextOn:{color:theme.onPrimary},
 badge:{width:36,height:36,borderRadius:10,alignItems:"center",justifyContent:"center"},
 badgeSm:{width:28,height:28,borderRadius:8},
 badgeText:{fontWeight:"900",fontSize:11},
 center:{alignItems:"center",gap:10,paddingVertical:40},
 card:{backgroundColor:theme.surface,borderColor:theme.border,borderWidth:1,borderRadius:16,padding:14,gap:10},
 button:{alignSelf:"flex-start",minHeight:44,paddingHorizontal:16,justifyContent:"center",borderRadius:12,backgroundColor:theme.surface2},
 buttonText:{color:theme.text,fontWeight:"800"},
 primary:{minHeight:48,borderRadius:12,backgroundColor:theme.primary,alignItems:"center",justifyContent:"center",paddingHorizontal:16},
 primaryText:{color:theme.onPrimary,fontWeight:"900",fontSize:15},
 empty:{color:theme.muted,padding:20,backgroundColor:theme.surface,borderRadius:14,textAlign:"center",lineHeight:20},
 input:{backgroundColor:theme.surface2,color:theme.text,borderWidth:1,borderColor:theme.border,borderRadius:12,padding:13,fontSize:16,minHeight:48},
 row:{flexDirection:"row",alignItems:"center",gap:10},
});
