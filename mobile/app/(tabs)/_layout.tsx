import React from "react";
import {Tabs} from "expo-router";
import {Ionicons} from "@expo/vector-icons";
import {theme} from "../../src/theme";

type Icon=React.ComponentProps<typeof Ionicons>["name"];
const icon=(name:Icon)=>({color,size}:{color:string;size:number})=><Ionicons name={name} color={color} size={size}/>;
export default function TabsLayout(){
 return <Tabs screenOptions={{headerShown:false,tabBarActiveTintColor:theme.accent,tabBarInactiveTintColor:theme.muted,
  tabBarStyle:{backgroundColor:theme.bg,borderTopColor:theme.border}}}>
  <Tabs.Screen name="index" options={{title:"Board",tabBarIcon:icon("home-outline")}}/>
  <Tabs.Screen name="draft" options={{title:"Draft",tabBarIcon:icon("basketball-outline"),tabBarStyle:{display:"none"}}}/>
  <Tabs.Screen name="record" options={{title:"Record",tabBarIcon:icon("stats-chart-outline")}}/>
  <Tabs.Screen name="ratings" options={{title:"Ratings",tabBarIcon:icon("list-outline")}}/>
  <Tabs.Screen name="markets" options={{title:"Markets",tabBarIcon:icon("swap-horizontal-outline")}}/>
  <Tabs.Screen name="account" options={{title:"Account",tabBarIcon:icon("person-circle-outline")}}/>
 </Tabs>;
}
