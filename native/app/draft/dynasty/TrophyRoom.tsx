import type {Dynasty} from "../dynasty";
import {trophyRoom,newMilestones} from "../careerMilestones";
import css from "./dynasty.module.css";
export default function TrophyRoom({career}:{career:Dynasty}){
 const room=trophyRoom(career),latest=career.history.at(-1),unlocked=newMilestones(career.history);
 return <section className={css.trophyRoom} aria-label="Dynasty trophy room">
 <header className={css.trophyHeader}><div><small>FRANCHISE LEGACY</small><h2>Hang your banners.</h2></div><strong>{room.banners.length}<small> TITLES</small></strong></header>
 {latest&&<div className={css.careerRecap} data-champion={latest.champion}><span>{latest.champion?"★ CHAMPIONS":"SEASON "+latest.year+" COMPLETE"}</span><strong>{latest.wins}–{latest.losses}</strong><small>{latest.playoffRounds}/4 playoff series won</small></div>}
 <div className={css.bannerWall} aria-label="Ten-season timeline">{room.seasons.map(y=><div key={y.year} className={css.seasonBanner} data-state={y.status} aria-label={"Season "+y.year+": "+y.status+(y.record?", "+y.record:"")}><small>Y{y.year}</small><b aria-hidden="true">{y.status==="champion"?"★":y.status==="playoffs"?"◇":y.status==="regular"?"·":"—"}</b><span>{y.record??"NEXT"}</span></div>)}</div>
 {unlocked.length>0&&<div className={css.unlocked} role="status">★ Milestone unlocked: {unlocked.map(m=>m.name).join(" · ")}</div>}
 <details className={css.milestoneDetails}><summary>Career milestones · {room.milestones.filter(m=>m.earned).length}/{room.milestones.length}</summary><div className={css.milestoneGrid}>{room.milestones.map(m=><div key={m.id} className={css.milestone} data-earned={m.earned}><div><strong>{m.name}</strong><b>{m.earned?"✓":Math.min(m.current,m.target)+"/"+m.target}</b></div><small>{m.description}</small><div className={css.milestoneTrack}><i style={{width:m.progress*100+"%"}}/></div></div>)}</div></details>
 </section>
}
