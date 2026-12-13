"use client";
import {useMemo,useState} from "react";
import {lineupPoster,posterWidth,posterHeight,type PosterMode} from "./poster";
import type {Player,simulate} from "./engine";
import styles from "./draft.module.css";
export default function LineupPoster({roster,result,mode}:{roster:Player[];result:ReturnType<typeof simulate>;mode:PosterMode}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const svg=useMemo(()=>lineupPoster(roster,result,mode),[roster,result,mode]);
 const source="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
 async function exportPoster(){
  if(busy)return;setBusy(true);setMessage("");
  try{
   const image=new Image();image.src=source;await image.decode();
   const canvas=document.createElement("canvas");canvas.width=posterWidth;canvas.height=posterHeight;
   const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");ctx.drawImage(image,0,0);
   const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG unavailable")),"image/png"));
   const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="rounders-"+result.wins+"-"+result.losses+".png";document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
   setMessage("PNG export requested. Check your downloads or share the saved image.");
  }catch{setMessage("Image export unavailable in this browser. You can still share your text lineup.")}
  finally{setBusy(false)}
 }
 return <details className={styles.posterPanel}><summary>Shareable lineup poster</summary><p className={styles.hint}>Save your original Rounders graphic for social sharing. No photos, official logos or external artwork.</p><div className={styles.posterPreview}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={source} width={posterWidth} height={posterHeight} alt={"Rounders lineup poster, "+result.wins+" wins and "+result.losses+" losses"}/></div><button type="button" className={styles.secondary} onClick={exportPoster} disabled={busy}>{busy?"Preparing image…":"Save lineup PNG"}<span>↓</span></button><p className={styles.hint} role="status">{message}</p></details>
}
