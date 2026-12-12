import {scoutReport,type ScoutResult} from "./scout";
import styles from "./draft.module.css";
const fmt=(n:number)=>n.toFixed(1);
export default function ScoutReport({result,seed}:{result:ScoutResult;seed:number}){
 const r=scoutReport(result,seed);
 const points=r.attributes.map((m,i)=>{const a=i*2*Math.PI/5;return [110+Math.sin(a)*66*m.value/100,87-Math.cos(a)*66*m.value/100].join(",")}).join(" ");
 return <section className={styles.scoutReport} aria-label="Rounders scouting report">
  <div className={styles.scoutReportHead}><div><p>ROUNDERS / SCOUT</p><h3>{r.identity}</h3></div><div><strong>{result.overall}</strong><small>TEAM GRADE</small></div></div>
  <div className={styles.scoutChart}><svg viewBox="0 0 220 175" aria-hidden="true">
   {[.25,.5,.75,1].map(scale=><polygon key={scale} points={r.attributes.map((_,i)=>{const a=i*2*Math.PI/5;return [110+Math.sin(a)*66*scale,87-Math.cos(a)*66*scale].join(",")}).join(" ")} fill="none" stroke="#53677e" strokeWidth="1"/>)}
   {r.attributes.map((m,i)=>{const a=i*2*Math.PI/5;return <line key={m.key} x1="110" y1="87" x2={110+Math.sin(a)*66} y2={87-Math.cos(a)*66} stroke="#53677e"/>})}
   <polygon points={points} fill="#d9b66f" fillOpacity=".23" stroke="#e5c385" strokeWidth="2"/>
  </svg><div className={styles.scoutLegend}>{r.attributes.map(m=><div key={m.key}><span>{m.label}</span><b>{m.value}</b><small>{Math.round(m.weight*100)}% weight</small></div>)}</div></div>
  <div className={styles.scoutExpectation}><div><small>EXPECTED WINS</small><strong>{fmt(r.expected)}</strong></div><div><small>ACTUAL WINS</small><strong>{result.wins}</strong></div><div><small>DIFFERENCE</small><strong>{r.delta>=0?"+":""}{fmt(r.delta)}</strong></div></div>
  <div className={styles.scoutFinding}><small>STRONGEST ATTRIBUTE</small><strong>{r.strongest.label} · {r.strongest.value}</strong><p>Your highest rated team attribute in this simulation.</p></div>
  <div className={styles.scoutFinding}><small>LOWEST ATTRIBUTE</small><strong>{r.weakest.label} · {r.weakest.value}</strong><p>{r.weakest.tip}</p></div>
  {r.improve.increase>0&&<div className={styles.scoutWhatIf}><small>FRONT OFFICE / WHAT IF</small><strong>+{r.improve.increase} {r.improve.label.toLowerCase()} points</strong><p>With other ratings unchanged, team grade {result.overall} → {r.improve.grade}; expected wins {fmt(r.expected)} → {fmt(r.improve.expected)}.</p></div>}
  <p className={styles.hint}>Expected wins sum the model&apos;s win probabilities for this exact generated schedule. The what-if is a model estimate, not an actual roster change, a guaranteed result or a real-world forecast.</p>
 </section>
}
