import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {waltersEnabled} from "../../../lib/engine/walters/flag";
import {latestComparisons} from "../../../lib/persistence/waltersShadow";
import {archiveConfigured} from "../../../lib/persistence/history";
import type {ComparisonReport} from "../../../lib/engine/walters/compare";

export const metadata:Metadata={title:"Model comparison (internal) · The Rounders",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
const pct=(x:number|null)=>x===null?"—":(x*100).toFixed(1)+"%";
const n=(x:number|null,d=2)=>x===null?"—":x.toFixed(d);
/** Internal shadow dashboard: champion vs Walters-inspired vs hybrid, walk-forward. Not linked publicly. */
export default async function InternalModels(){
 if(!waltersEnabled())notFound();
 const rows=archiveConfigured()?await latestComparisons().catch(()=>[]):[];
 const latest=new Map<string,(typeof rows)[number]>();for(const r of rows)if(!latest.has(r.sport))latest.set(r.sport,r);
 return <main className="home">
  <section className="hero compact"><p className="eyebrow">INTERNAL · SHADOW MODE</p><h1>Model comparison</h1>
   <p className="heroSub">Weekly walk-forward results. The Walters-inspired engine and the hybrid are experimental and do not affect published picks.</p></section>
  {!latest.size?<p className="empty">No shadow runs stored yet.</p>:[...latest.values()].map(r=>{const rep=r.report as ComparisonReport;
   return <section className="block" key={r.sport}>
    <div className="blockHead"><h2>{r.sport}</h2><span className="chip">{new Date(r.run_at).toLocaleDateString()}</span></div>
    <p className="fine">{rep.evaluatedGames} games, {rep.evaluatedWeeks} weeks ({rep.from?.slice(0,10)} to {rep.through?.slice(0,10)}){rep.truncated?" · time budget reached":""}. Lines on {rep.oddsGames.spreads} games, open and close on {rep.oddsGames.openAndClose}. {r.engine_version}</p>
    <div className="tableWrap"><table className="scoreTable"><thead><tr><th>Model</th><th>Straight up</th><th>MAE</th><th>RMSE</th><th>Brier</th><th>ATS (close)</th><th>Star plays</th><th>CLV pts</th><th>ROI</th></tr></thead>
     <tbody>{rep.models.map(m=><tr key={m.model}><td>{m.model}{m.model===r.champion?" (champion)":""}</td><td>{pct(m.straightUp)}</td><td>{n(m.mae)}</td><td>{n(m.rmse)}</td><td>{n(m.brier,4)}</td>
      <td>{m.ats.games?`${m.ats.wins}-${m.ats.losses}-${m.ats.pushes} ${pct(m.ats.winRate)}`:"no lines"}</td>
      <td>{m.stars?(m.stars.plays?`${m.stars.wins}-${m.stars.losses}-${m.stars.pushes}, ${n(m.stars.units)}u`:"none"):"—"}</td><td>{m.clv.games?n(m.clv.avgPoints,2):"—"}</td><td>{m.roi.bets?pct(m.roi.roi):"no prices"}</td></tr>)}</tbody></table></div>
    {rep.waltersFit?<p className="fine">Walters fit: update weight {rep.waltersFit.alpha}, home edge {n(rep.waltersFit.homeEdge)}, factors {rep.waltersFit.factorMode}
     {rep.waltersFit.fittedCoefficients?` · fitted factor scales (1 = book): ${Object.entries(rep.waltersFit.fittedCoefficients).map(([k,v])=>`${k.replace("factor:","")} ${n(v)}`).join(", ")}`:""}</p>:null}
    <p className="fine">Paired vs champion (negative = better): {Object.entries(rep.pairedVsChampion).map(([k,v])=>`${k}: MAE ${n(v.maeDifference,3)} ± ${n(v.maeStdError??null,3)}, Brier ${n(v.brierDifference,4)} ± ${n(v.brierStdError??null,4)} on ${v.games}`).join(" · ")}</p>
   </section>;})}
 </main>;
}
