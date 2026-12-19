import {useEffect,useRef,useState} from "react";
import {AppState} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useAudioPlayer} from "expo-audio";
type Cue="pick"|"win"|"loss"|"close"|"champion";
export function useDraftAudio(active:boolean){
 const [enabled,setEnabled]=useState(false);
 const pick=useAudioPlayer(require("./sounds/pick.wav")),win=useAudioPlayer(require("./sounds/win.wav")),loss=useAudioPlayer(require("./sounds/loss.wav")),close=useAudioPlayer(require("./sounds/close.wav")),champion=useAudioPlayer(require("./sounds/champion.wav")),crowd=useAudioPlayer(require("./sounds/crowd.wav"));
 const players={pick,win,loss,close,champion};
 const allowed=useRef(false),last=useRef(0);
 const [foreground,setForeground]=useState(AppState.currentState==="active");
 useEffect(()=>{let live=true;void AsyncStorage.getItem("rounders-draft-sound").then(v=>{if(live)setEnabled(v==="on")}).catch(()=>{});const sub=AppState.addEventListener("change",s=>setForeground(s==="active"));return()=>{live=false;sub.remove()}},[]);
 useEffect(()=>{allowed.current=enabled&&foreground; if(!allowed.current){for(const p of [pick,win,loss,close,champion])p.pause()} crowd.loop=true;crowd.volume=.22;if(allowed.current&&active)crowd.play();else crowd.pause();return()=>{crowd.pause()}},[enabled,foreground,active,pick,win,loss,close,champion,crowd]);
 function toggle(){const next=!enabled;allowed.current=next&&foreground;setEnabled(next);void AsyncStorage.setItem("rounders-draft-sound",next?"on":"off").catch(()=>{})}
 function cue(name:Cue){if(!allowed.current)return;const now=Date.now();if(name!=="champion"&&now-last.current<150)return;last.current=now;const p=players[name];p.volume=.65;void p.seekTo(0).then(()=>{if(allowed.current)p.play()}).catch(()=>{})}
 return {enabled,toggle,cue};
}
