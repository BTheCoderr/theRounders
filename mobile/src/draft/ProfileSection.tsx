import React,{useState,type ReactNode} from "react";
import {View,Text,Pressable,StyleSheet} from "react-native";
import {Ionicons} from "@expo/vector-icons";
export default function ProfileSection({title,description,children}:{title:string;description:string;children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <View style={s.card}><Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(v=>!v)} style={s.header}><View style={{flex:1,gap:5}}><Text style={s.title}>{title}</Text><Text style={s.copy}>{description}</Text></View><Ionicons name={open?"chevron-up":"chevron-down"} color="#FFD47B" size={21}/></Pressable>{open&&<View style={s.body}>{children}</View>}</View>
}
const s=StyleSheet.create({card:{backgroundColor:"#102238",borderWidth:1,borderColor:"#3C5873",borderRadius:10},header:{minHeight:64,padding:12,flexDirection:"row",alignItems:"center",gap:10},title:{fontSize:16,fontWeight:"900",color:"#F5F4EE"},copy:{fontSize:12,color:"#B3C8DD",lineHeight:16},body:{padding:7,gap:8,borderTopWidth:1,borderTopColor:"#3C5873"}});
