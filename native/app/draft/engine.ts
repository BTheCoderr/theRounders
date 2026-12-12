export const positions = ["PG","SG","SF","PF","C"] as const;
export const eras = ["1980s–90s","2000s","2010s–20s"] as const;
export type Position = typeof positions[number];
export type Era = typeof eras[number];
export type Player = {id:string; name:string; team:string; position:Position; era:Era; offense:number; defense:number; spacing:number; creation:number};
type Entry = [string,string,number,number,number,number];
const pool: Record<Era, Record<Position, Entry[]>> = {
 "1980s–90s":{
 PG:[["Magic Johnson","LAL",98,78,55,99],["John Stockton","UTA",88,88,84,98],["Isiah Thomas","DET",91,78,70,94]],
 SG:[["Michael Jordan","CHI",99,96,74,89],["Clyde Drexler","POR",94,86,73,85],["Reggie Miller","IND",90,72,99,69]],
 SF:[["Larry Bird","BOS",98,83,96,91],["Scottie Pippen","CHI",89,98,77,86],["Dominique Wilkins","ATL",96,73,68,72]],
 PF:[["Charles Barkley","PHX",97,77,61,82],["Karl Malone","UTA",96,86,63,74],["Dennis Rodman","CHI",60,99,42,56]],
 C:[["Hakeem Olajuwon","HOU",95,99,53,70],["David Robinson","SAS",94,98,51,68],["Patrick Ewing","NYK",91,94,52,61]]
 },
 "2000s":{
 PG:[["Steve Nash","PHX",94,64,97,99],["Jason Kidd","NJN",85,94,78,98],["Chauncey Billups","DET",88,88,91,88]],
 SG:[["Kobe Bryant","LAL",98,91,82,89],["Dwyane Wade","MIA",97,91,66,90],["Ray Allen","SEA",92,75,99,76]],
 SF:[["Tracy McGrady","ORL",97,77,83,88],["Paul Pierce","BOS",93,80,88,82],["Carmelo Anthony","DEN",96,68,81,74]],
 PF:[["Tim Duncan","SAS",93,99,50,73],["Kevin Garnett","MIN",92,99,65,81],["Dirk Nowitzki","DAL",98,72,96,75]],
 C:[["Shaquille O'Neal","LAL",99,91,25,61],["Dwight Howard","ORL",85,98,30,49],["Yao Ming","HOU",92,86,57,61]]
 },
 "2010s–20s":{
 PG:[["Stephen Curry","GSW",99,75,99,96],["Chris Paul","LAC",92,91,89,99],["Damian Lillard","POR",96,65,97,92]],
 SG:[["James Harden","HOU",98,72,91,96],["Klay Thompson","GSW",87,87,98,59],["Jimmy Butler","MIA",92,93,72,86]],
 SF:[["LeBron James","CLE",99,91,82,99],["Kevin Durant","OKC",99,82,96,84],["Kawhi Leonard","TOR",94,99,87,76]],
 PF:[["Giannis Antetokounmpo","MIL",98,97,50,87],["Anthony Davis","LAL",94,98,68,65],["Draymond Green","GSW",72,98,67,89]],
 C:[["Nikola Jokic","DEN",99,78,87,99],["Joel Embiid","PHI",98,94,76,72],["Rudy Gobert","UTA",76,98,20,49]]
 }
};
export const players:Player[] = eras.flatMap(era=>positions.flatMap(position=>pool[era][position].map(([name,team,offense,defense,spacing,creation])=>({id:name.toLowerCase().replace(/[^a-z]+/g,"-"),name,team,position,era,offense,defense,spacing,creation}))));
export function randomSeed(){return Math.floor(Math.random()*4294967296)>>>0}
export function rng(seed:number){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
export function offer(seed:number,round:number,rerolled=false){
 const position=positions[round];if(!position) return [];
 const random=rng((seed+Math.imul(round+1,2654435761))>>>0);
 const era=eras[(Math.floor(random()*eras.length)+(rerolled?1:0))%eras.length];
 return players.filter(p=>p.position===position&&p.era===era);
}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function grade(roster:Player[]){
 if(roster.length!==5||new Set(roster.map(p=>p.position)).size!==5||new Set(roster.map(p=>p.id)).size!==5) throw new Error("A complete five-position lineup is required.");
 const avg=(key:"offense"|"defense"|"spacing"|"creation")=>roster.reduce((s,p)=>s+p[key],0)/5;
 const offense=Math.round(avg("offense")),defense=Math.round(avg("defense")),spacing=Math.round(avg("spacing"));
 const creation=Math.round(avg("creation"));
 const shooters=roster.filter(p=>p.spacing>=85).length;
 const creators=roster.filter(p=>p.creation>=85).length;
 const chemistry=clamp(Math.round(65+shooters*5+Math.min(creators,3)*5-(shooters===0?12:0)),45,100);
 const overall=Math.round(.32*offense+.30*defense+.15*spacing+.13*creation+.10*chemistry);
 return {offense,defense,spacing,creation,chemistry,overall};
}
export function simulate(roster:Player[],seed:number){
 const ratings=grade(roster),random=rng(seed^0x51C0FFEE);
 const results=Array.from({length:82},(_,i)=>{
 const opponent=70+random()*24;
 const home=i%2===0;
 const probability=1/(1+Math.exp(-(ratings.overall-opponent+(home?2:-2))/7));
 return random()<probability;
 });
 const wins=results.filter(Boolean).length;
 return {...ratings,wins,losses:82-wins,results};
}
