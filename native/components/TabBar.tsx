"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";

/** Phone-width bottom tabs (hidden on wider screens, where the top bar has the same links). */
const TABS=[
 {href:"/",label:"Board",match:(p:string)=>p==="/"||p.startsWith("/game"),icon:<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>},
 {href:"/record",label:"Record",match:(p:string)=>p.startsWith("/record"),icon:<path d="M5 20V11M11 20V5M17 20v-7M3 20h18"/>},
 {href:"/ratings/nba",label:"Ratings",match:(p:string)=>p.startsWith("/ratings")||p.startsWith("/teams"),icon:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/></>},
 {href:"/draft",label:"Draft",match:(p:string)=>p.startsWith("/draft"),icon:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c7 3 9.8 7 12.8 12.8M18.4 5.6c-7 3-9.8 7-12.8 12.8"/></>},
 {href:"/account",label:"Account",match:(p:string)=>p.startsWith("/account")||p.startsWith("/pricing"),icon:<><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></>}
];
export default function TabBar(){
 const path=usePathname()||"/";
 return <nav className="tabBar" aria-label="Main">
  {TABS.map(t=><Link key={t.href} href={t.href} className={t.match(path)?"on":""} aria-current={t.match(path)?"page":undefined}>
   <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{t.icon}</svg>{t.label}</Link>)}
 </nav>;
}
