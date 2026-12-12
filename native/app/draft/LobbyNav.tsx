import type {LobbyTab} from "./launch";
import styles from "./draft.module.css";
const items=[{id:"play",label:"Play",path:"M4 8h16v8H4z M8 12h4 M10 10v4 M16 11h.01 M18 13h.01"},{id:"quiz",label:"Hoop IQ",path:"M9 8a3 3 0 1 1 5 2c-1.4 1-2 1.5-2 3 M12 17h.01 M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18"},{id:"rewards",label:"Rewards",path:"M8 3h8v7a4 4 0 0 1-8 0z M8 5H4v3a4 4 0 0 0 4 4 M16 5h4v3a4 4 0 0 1-4 4 M12 14v5 M8 21h8 M8 19h8v2"},{id:"profile",label:"Profile",path:"M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8 M5 21v-2a7 7 0 0 1 14 0v2"}] as const;
export default function LobbyNav({active,onChange}:{active:LobbyTab;onChange:(tab:LobbyTab)=>void}){
 return <nav className={styles.lobbyNav} aria-label="Game room navigation">{items.map(item=><button type="button" key={item.id} aria-current={active===item.id?"page":undefined} onClick={()=>onChange(item.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.path}/></svg><span>{item.label}</span></button>)}</nav>
}
