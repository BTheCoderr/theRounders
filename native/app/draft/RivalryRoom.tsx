"use client";
import {rivalryGroups,rivalryOutcome,type RivalryMatch} from "./rivalries";
import styles from "./draft.module.css";
export default function RivalryRoom({matches}:{matches:readonly RivalryMatch[]}){
 const groups=rivalryGroups(matches);
 return <section className={styles.rivalryRoom}><header><small>ROUNDERS / HEAD-TO-HEAD</small><h2>Rivalry room</h2><p>Play a friend's lineup on the same seed. Every distinct matchup is saved.</p></header>{groups.length===0?<p className={styles.hint}>Join a friend challenge and add a rival nickname to start your series.</p>:groups.map(g=><details key={g.key} className={styles.rivalryEntry}><summary><div><strong>{g.label}</strong><small>{g.matches.length} matchups</small></div><b>{g.wins}W · {g.losses}L · {g.ties}T</b></summary>{g.matches.map(m=><div key={m.runId+":"+m.opponentCode} className={styles.rivalryMatch}><span>{m.day}</span><strong>{m.you.wins}–{82-m.you.wins} vs {m.them.wins}–{82-m.them.wins}</strong><b data-win={rivalryOutcome(m)==="win"}>{rivalryOutcome(m).toUpperCase()}</b></div>)}</details>)}<p className={styles.hint}>Local, asynchronous records. Nicknames are self-assigned, not verified friend accounts. Reuse a nickname to group matches across different lineups. Titles rank first, then wins, then OVR.</p></section>
}
