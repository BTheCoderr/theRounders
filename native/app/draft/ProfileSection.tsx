"use client";
import {useState,type ReactNode} from "react";
import styles from "./draft.module.css";
export default function ProfileSection({title,description,children}:{title:string;description:string;children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <section className={styles.profileSection}><button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><div><strong>{title}</strong><small>{description}</small></div><span aria-hidden="true">{open?"−":"+"}</span></button>{open&&<div className={styles.profileSectionBody}>{children}</div>}</section>
}
