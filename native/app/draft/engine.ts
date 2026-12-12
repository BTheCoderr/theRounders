import {historicalTeamsForEra} from "./franchiseHistory.ts";
export const positions = ["PG","SG","SF","PF","C"] as const;
export const legacyEras = ["1980s–90s","2000s","2010s–20s"] as const;
export const eras = ["1946–1959","1960–1969","1970–1979","1980–1989","1990–1999","2000–2009","2010–2019","2020–2026"] as const;
export type Position = typeof positions[number];
export type Era = typeof eras[number];
export type LegacyEra=typeof legacyEras[number];
export type Player = {id:string; name:string; team:string; position:Position; era:Era|LegacyEra; offense:number; defense:number; spacing:number; creation:number};
type Entry = [string,string,number,number,number,number];
const pool: Record<LegacyEra, Record<Position, Entry[]>> = {
 "1980s–90s":{
 PG:[["Darian Vale","F01",98,78,55,99],["Marlon Cross","F02",88,88,84,98],["Kellan Bishop","F03",91,78,70,94]],
 SG:[["Jalen Knox","F04",99,96,74,89],["Devin Mercer","F05",94,86,73,85],["Tavian Redd","F06",90,72,99,69]],
 SF:[["Rylan Hawthorne","F07",98,83,96,91],["Cyrus Voss","F04",89,98,77,86],["Brennan Carver","F08",96,73,68,72]],
 PF:[["Quincy Sullivan","F09",97,77,61,82],["Lennox Holt","F02",96,86,63,74],["Dante Pierce","F04",60,99,42,56]],
 C:[["Zavier Stone","F10",95,99,53,70],["Nolan Maddox","F11",94,98,51,68],["Kieran West","F12",91,94,52,61]]
 },
 "2000s":{
 PG:[["Tobias Vale","F09",94,64,97,99],["Jovan Cross","F13",85,94,78,98],["Ellis Bishop","F03",88,88,91,88]],
 SG:[["Rafael Knox","F01",98,91,82,89],["Micah Mercer","F14",97,91,66,90],["Desmond Redd","F15",92,75,99,76]],
 SF:[["Malachi Hawthorne","F16",97,77,83,88],["Soren Voss","F07",93,80,88,82],["Dorian Carver","F17",96,68,81,74]],
 PF:[["Andre Sullivan","F11",93,99,50,73],["Cedric Holt","F18",92,99,65,81],["Terrell Pierce","F19",98,72,96,75]],
 C:[["Jasper Stone","F01",99,91,25,61],["Miles Maddox","F16",85,98,30,49],["Adrian West","F10",92,86,57,61]]
 },
 "2010s–20s":{
 PG:[["Darian Cross","F20",99,75,99,96],["Marlon Bishop","F21",92,91,89,99],["Kellan Knox","F05",96,65,97,92]],
 SG:[["Jalen Mercer","F10",98,72,91,96],["Devin Redd","F20",87,87,98,59],["Tavian Hawthorne","F14",92,93,72,86]],
 SF:[["Rylan Voss","F22",99,91,82,99],["Cyrus Carver","F23",99,82,96,84],["Brennan Sullivan","F24",94,99,87,76]],
 PF:[["Quincy Holt","F25",98,97,50,87],["Lennox Pierce","F01",94,98,68,65],["Dante Stone","F20",72,98,67,89]],
 C:[["Zavier Maddox","F17",99,78,87,99],["Nolan West","F26",98,94,76,72],["Kieran Vale","F02",76,98,20,49]]
 }
};
const additional:Record<LegacyEra,Record<Position,Entry[]>> = {
  "1980s–90s": {
    "PG": [
      ["Tobias Cross","F15",88,97,76,90],
      ["Jovan Bishop","F22",89,70,95,90],
      ["Ellis Knox","F09",91,75,69,94]
    ],
    "SG": [
      ["Rafael Mercer","F03",87,91,87,79],
      ["Micah Redd","F27",92,77,88,75],
      ["Desmond Hawthorne","F13",90,66,96,72]
    ],
    "SF": [
      ["Malachi Voss","F01",89,80,59,70],
      ["Soren Carver","F20",91,71,94,77],
      ["Dorian Sullivan","F12",95,69,55,70]
    ],
    "PF": [
      ["Andre Holt","F07",94,93,56,61],
      ["Cedric Pierce","F15",88,85,49,57],
      ["Terrell Stone","F13",79,90,40,50]
    ],
    "C": [
      ["Jasper Maddox","F07",86,90,45,53],
      ["Miles West","F26",95,86,35,57],
      ["Adrian Vale","F14",87,97,47,53]
    ]
  },
  "2000s": {
    "PG": [
      ["Darian Bishop","F11",91,72,65,89],
      ["Marlon Knox","F20",89,79,79,90],
      ["Kellan Mercer","F28",94,68,91,87]
    ],
    "SG": [
      ["Jalen Redd","F26",97,73,76,89],
      ["Devin Hawthorne","F24",96,77,86,80],
      ["Tavian Voss","F11",90,83,87,87]
    ],
    "SF": [
      ["Rylan Carver","F09",86,93,74,58],
      ["Cyrus Sullivan","F27",88,64,98,58],
      ["Brennan Holt","F13",85,78,76,69]
    ],
    "PF": [
      ["Quincy Pierce","F01",90,84,65,77],
      ["Lennox Stone","F27",93,80,65,84],
      ["Dante Maddox","F09",95,70,54,56]
    ],
    "C": [
      ["Zavier West","F03",52,99,25,43],
      ["Nolan Vale","F17",72,95,42,57],
      ["Kieran Cross","F27",84,76,76,78]
    ]
  },
  "2010s–20s": {
    "PG": [
      ["Tobias Bishop","F23",96,75,63,97],
      ["Jovan Knox","F19",98,70,88,99],
      ["Ellis Mercer","F22",96,69,95,90]
    ],
    "SG": [
      ["Rafael Redd","F09",96,73,90,86],
      ["Micah Hawthorne","F02",95,75,88,86],
      ["Desmond Voss","F28",94,70,87,79]
    ],
    "SF": [
      ["Malachi Carver","F06",93,94,90,82],
      ["Soren Sullivan","F07",96,90,89,84],
      ["Dorian Holt","F25",88,81,92,76]
    ],
    "PF": [
      ["Andre Pierce","F21",94,74,65,85],
      ["Cedric Stone","F05",92,79,70,62],
      ["Terrell Maddox","F24",89,87,75,81]
    ],
    "C": [
      ["Jasper West","F29",85,96,77,84],
      ["Miles Vale","F27",94,77,74,78],
      ["Adrian Cross","F14",86,96,45,79]
    ]
  }
};
const expansion:Record<LegacyEra,Record<Position,Entry[]>> = {
  "1980s–90s": {
    "PG": [
      ["Darian Knox","F20",91,76,83,93],
      ["Marlon Mercer","F05",85,80,89,86],
      ["Kellan Redd","F08",79,93,84,86],
      ["Jalen Hawthorne","F28",88,75,54,94]
    ],
    "SG": [
      ["Devin Voss","F02",85,75,95,77],
      ["Tavian Carver","F19",88,78,81,69],
      ["Rylan Sullivan","F20",90,85,76,77],
      ["Cyrus Holt","F26",86,83,90,73]
    ],
    "SF": [
      ["Brennan Pierce","F17",94,67,61,74],
      ["Quincy Stone","F02",95,65,53,72],
      ["Lennox Maddox","F19",92,70,68,74],
      ["Dante West","F15",87,73,89,82]
    ],
    "PF": [
      ["Zavier Vale","F30",90,77,70,76],
      ["Nolan Cross","F04",80,90,57,55],
      ["Kieran Bishop","F10",83,86,40,51],
      ["Tobias Knox","F12",74,91,49,55]
    ],
    "C": [
      ["Jovan Mercer","F17",70,99,25,41],
      ["Ellis Redd","F22",89,79,49,76],
      ["Rafael Hawthorne","F06",88,79,60,53],
      ["Micah Voss","F27",84,83,60,85]
    ]
  },
  "2000s": {
    "PG": [
      ["Desmond Carver","F27",86,68,89,83],
      ["Malachi Sullivan","F26",83,74,49,91],
      ["Soren Holt","F18",88,71,80,90],
      ["Dorian Pierce","F09",94,68,80,92]
    ],
    "SG": [
      ["Andre Stone","F25",93,68,96,72],
      ["Cedric Maddox","F20",88,72,87,67],
      ["Terrell West","F03",89,77,82,65],
      ["Jasper Vale","F08",91,76,86,86]
    ],
    "SF": [
      ["Miles Cross","F06",85,98,77,70],
      ["Adrian Bishop","F03",79,94,76,66],
      ["Darian Mercer","F31",85,91,63,64],
      ["Marlon Redd","F04",85,90,77,62]
    ],
    "PF": [
      ["Kellan Hawthorne","F03",85,95,85,68],
      ["Jalen Voss","F21",93,89,48,63],
      ["Devin Carver","F28",89,65,79,62],
      ["Tavian Sullivan","F02",90,70,48,61]
    ],
    "C": [
      ["Rylan Holt","F22",85,81,64,51],
      ["Cyrus Pierce","F02",85,72,92,57],
      ["Brennan Stone","F32",77,94,26,45],
      ["Quincy Maddox","F06",93,94,45,58]
    ]
  },
  "2010s–20s": {
    "PG": [
      ["Lennox West","F28",91,81,67,96],
      ["Dante Vale","F24",88,85,90,90],
      ["Zavier Cross","F31",92,64,88,86],
      ["Nolan Bishop","F25",85,97,87,85]
    ],
    "SG": [
      ["Kieran Knox","F05",91,68,93,83],
      ["Tobias Mercer","F24",96,70,53,88],
      ["Jovan Redd","F04",94,66,88,80],
      ["Ellis Hawthorne","F18",96,84,87,82]
    ],
    "SF": [
      ["Rafael Voss","F02",91,79,88,83],
      ["Micah Carver","F29",87,76,75,69],
      ["Desmond Sullivan","F09",83,92,87,67],
      ["Malachi Holt","F33",93,72,84,86]
    ],
    "PF": [
      ["Soren Pierce","F18",94,70,92,76],
      ["Dorian Stone","F08",86,91,76,74],
      ["Andre Maddox","F23",79,93,72,51],
      ["Cedric West","F29",87,97,84,54]
    ],
    "C": [
      ["Terrell Vale","F25",85,94,89,52],
      ["Jasper Cross","F08",85,89,77,81],
      ["Miles Bishop","F03",81,84,20,44],
      ["Adrian Knox","F21",78,91,20,42]
    ]
  }
};
export const draftRulesVersion=7;
export const legacyPlayers:Player[] = legacyEras.flatMap(era=>positions.flatMap(position=>[...pool[era][position],...additional[era][position],...expansion[era][position]].map(([name,team,offense,defense,spacing,creation])=>({id:name.toLowerCase().replace(/[^a-z]+/g,"-"),name,team,position,era,offense,defense,spacing,creation}))));
export function randomSeed(){return Math.floor(Math.random()*4294967296)>>>0}
export function rng(seed:number){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
export const franchiseNames:Record<string,string>={"F01":"Canyon Comets","F02":"Saltwind Forge","F03":"Motor Foundry","F04":"Lakefront Stampede","F05":"Pinecrest Flight","F06":"Crossroads Circuit","F07":"Harbor Sentinels","F08":"Peachtree Flight","F09":"Desert Ember","F10":"Gulf Orbit","F11":"Alamo Vanguards","F12":"Metro Monarchs","F13":"Turnpike Thunder","F14":"Coastal Current","F15":"Rain City Surge","F16":"Citrus Eclipse","F17":"Summit Peaks","F18":"Northwood Frost","F19":"Prairie Outriders","F20":"Pacific Breakers","F21":"West Coast Tide","F22":"Iron Coast Guard","F23":"Plains Tempest","F24":"Northstar Union","F25":"Brew City Stags","F26":"Liberty Foundry","F27":"River Crown","F28":"Capital Arrows","F29":"Bluff City Rhythm","F30":"Carolina Flight","F31":"Carolina Sparks","F32":"Delta Brass"};
// Stable original roster: two athletes per position, per club, per era.
export const eraIdentity:Record<Era,{label:string;spacing:number;creation:number;defense:number}>={
 "1946–1959":{label:"Pioneers",spacing:-9,creation:-2,defense:1},
 "1960–1969":{label:"Interior dominance",spacing:-8,creation:0,defense:2},
 "1970–1979":{label:"Creative expansion",spacing:-4,creation:2,defense:0},
 "1980–1989":{label:"Showtime",spacing:-2,creation:3,defense:0},
 "1990–1999":{label:"Physical defense",spacing:-2,creation:0,defense:3},
 "2000–2009":{label:"Isolation",spacing:0,creation:1,defense:1},
 "2010–2019":{label:"Three-point revolution",spacing:3,creation:0,defense:-1},
 "2020–2026":{label:"Positionless",spacing:4,creation:2,defense:0}
};
const givenNames=["Alden","Amari","Arlen","Asher","Avery","Bastian","Baylor","Bennett","Blaine","Bodie","Brady","Briar","Bryce","Calder","Callan","Camden","Cassian","Cato","Chandler","Clay","Colson","Conrad","Corbin","Crosby","Damon","Dashiell","Dax","Declan","Dempsey","Drew","Easton","Edison","Emery","Emmett","Evander","Ezra","Finley","Fletcher","Galen","Gannon","Gareth","Gideon","Grady","Grant","Griffin","Hayes","Holden","Hollis","Hudson","Ira","Isaac","Ives","Jace","Jalen","Jett","Jonah","Jude","Keaton","Kendrick","Kian","Lachlan","Landon","Lane","Leland","Levi","Linden","Lucian","Lyle","Madden","Makai","Marlow","Merrick","Nash","Orin","Paxton","Reed","Remy","Rhett","Rhys","Rowan"];
const familyNames=["Aster","Ashford","Baird","Barlow","Bellamy","Benton","Bexley","Blackwood","Bramwell","Briscoe","Brock","Cadwell","Calloway","Channing","Cobalt","Colter","Corbett","Crane","Darrow","Denton","Eastwood","Fairchild","Falk","Fenwick","Gable","Garrison","Gentry","Grafton","Halden","Harlow","Hartwell","Hensley"];
const bounded=(n:number)=>Math.max(20,Math.min(99,Math.round(n)));
export const players:Player[]=eras.flatMap((era,ei)=>Object.keys(franchiseNames).flatMap((team,ti)=>positions.flatMap((position,pi)=>[0,1].map(slot=>{
 const index=ei*320+ti*10+pi*2+slot;
 const random=rng(0x19ACED^Math.imul(index+1,0x9E3779B1));
 const profiles=legacyPlayers.filter(p=>p.position===position);
 const base=profiles[Math.floor(random()*profiles.length)];
 const style=eraIdentity[era];
 const variation=()=>Math.round(random()*8)-4;
 const name=givenNames[index%80]+" "+familyNames[Math.floor(index/80)];
 return {id:"rd-"+(index+1).toString(36),name,team,position,era,offense:bounded(base.offense+variation()),defense:bounded(base.defense+style.defense+variation()),spacing:bounded(base.spacing+style.spacing+variation()),creation:bounded(base.creation+style.creation+variation())};
}))));
const draftPools=new Map<string,Player[]>();
for(const p of players){const key=p.era+":"+p.position;const bucket=draftPools.get(key)??[];bucket.push(p);draftPools.set(key,bucket)}
export function draftRound(seed:number,round:number,rerolled=false){
 const position=positions[round];if(!position)return null;
 const random=rng((seed+Math.imul(round+1,2654435761))>>>0);
 const era=eras[(Math.floor(random()*eras.length)+(rerolled?1:0))%eras.length];
 const eligibleTeams=new Set(historicalTeamsForEra(era).map(t=>t.id));
 const candidates=draftPools.get(era+":"+position)!.filter(p=>eligibleTeams.has(p.team));
 const teams=[...new Set(candidates.map(p=>p.team))];
 const franchise=teams[Math.floor(random()*teams.length)];
 const eligible=candidates.filter(p=>p.team===franchise);
 const featured=eligible[Math.floor(random()*eligible.length)];
 const others=candidates.filter(p=>p.id!==featured.id);
 for(let i=others.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[others[i],others[j]]=[others[j],others[i]]}
 const choices=[featured,...others.slice(0,2)];
 for(let i=choices.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
 return {era,franchise,choices};
}
export function offer(seed:number,round:number,rerolled=false){return draftRound(seed,round,rerolled)?.choices??[]}
export function franchiseMatches(roster:Player[],seed:number,rerollRound:number|null){
 return roster.filter((p,i)=>p.team===draftRound(seed,i,rerollRound===i)?.franchise).length;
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
// Elite lineups gain a nonlinear regular-season advantage; playoffs and Dynasty
// intentionally retain their own harder simulation curves.
export function regularSeasonWinChance(overall:number,opponent:number,home:boolean){
 const eliteBonus=2*Math.max(0,overall-84);
 return 1/(1+Math.exp(-(overall-opponent+(home?2:-2)+eliteBonus)/5));
}
export function simulate(roster:Player[],seed:number,rerollRound:number|null=null){
 const base=grade(roster),matches=franchiseMatches(roster,seed,rerollRound);
 const chemistry=clamp(base.chemistry+matches*3,0,100);
 const ratings={...base,chemistry,overall:Math.round(.32*base.offense+.30*base.defense+.15*base.spacing+.13*base.creation+.10*chemistry)};
 const random=rng(seed^0x51C0FFEE);
 const fixtures=Array.from({length:82},(_,i)=>{
 const opponent=70+random()*24;
 const home=i%2===0;
 const probability=regularSeasonWinChance(ratings.overall,opponent,home);
 return {opponent,probability,won:random()<probability};
 });
 const results=fixtures.map(g=>g.won);
 // Separate random stream keeps existing seeded records and challenge codes stable.
 const scoreRandom=rng(seed^0x6A09E667);
 let streak=0;
 const games=results.map((won,i)=>{
  const pace=96+Math.floor(scoreRandom()*17);
  const margin=1+Math.floor(scoreRandom()*18);
  const points=pace+(won?margin:0),opponentPoints=pace+(won?0:margin);
  streak=won?Math.max(0,streak)+1:Math.min(0,streak)-1;
  const chance=fixtures[i].probability;
  const upset=won?chance<.35:chance>.65;
  const event=upset?(won?'UPSET WIN':'UPSET LOSS'):margin<=3?'CLOSE FINISH':streak===10?'TEN STRAIGHT':streak===-5?'FIVE STRAIGHT LOSSES':margin>=15?(won?'STATEMENT WIN':'TOUGH LOSS'):won?'WIN':'LOSS';
  return {number:i+1,home:i%2===0,won,points,opponentPoints,margin,streak,close:margin<=3,upset,event,opponentRating:Math.round(fixtures[i].opponent)};
 });
 // A separate stream keeps prior challenge outcomes and records compatible.
 const statRandom=rng(seed^0x243F6A88);
 const boxScores=games.map(g=>{
  const weights=roster.map(p=>Math.max(1,p.offense*.65+p.creation*.25+p.spacing*.10)*(.65+statRandom()*.7));
  const total=weights.reduce((a,b)=>a+b,0);
  const raw=weights.map(w=>g.points*w/total);
  const points=raw.map(Math.floor);
  const order=raw.map((v,i)=>({i,fraction:v-points[i]})).sort((a,b)=>b.fraction-a.fraction||a.i-b.i);
  const remainder=g.points-points.reduce((a,b)=>a+b,0);
  for(let i=0;i<remainder;i++)points[order[i].i]++;
  const lines=roster.map((p,i)=>({id:p.id,name:p.name,position:p.position,points:points[i],
   rebounds:Math.max(0,Math.round((p.position==="C"?10:p.position==="PF"?8:p.position==="SF"?5:3)*(p.defense/85)*(.45+statRandom()*1.1))),
   assists:Math.max(0,Math.round((p.position==="PG"?9:p.position==="SG"?5:3)*(p.creation/85)*(.4+statRandom()*1.2))),
   steals:Math.floor(statRandom()*p.defense/35),blocks:Math.floor(statRandom()*p.defense/(p.position==="C"||p.position==="PF"?27:70))}));
  const impact=(p:typeof lines[number])=>p.points+1.2*p.rebounds+1.5*p.assists+3*(p.steals+p.blocks);
  const mvp=[...lines].sort((a,b)=>impact(b)-impact(a))[0];
  return {number:g.number,lines,mvp};
 });
 const seasonStats=roster.map(p=>{
  const lines=boxScores.flatMap(g=>g.lines.filter(l=>l.id===p.id));
  const avg=(key:"points"|"rebounds"|"assists"|"steals"|"blocks")=>Math.round(lines.reduce((sum,l)=>sum+l[key],0)/82*10)/10;
  return {id:p.id,name:p.name,position:p.position,points:avg("points"),rebounds:avg("rebounds"),assists:avg("assists"),steals:avg("steals"),blocks:avg("blocks"),mvpGames:boxScores.filter(g=>g.mvp.id===p.id).length};
 });
 const awards=teamAwards(seasonStats);
 const wins=results.filter(Boolean).length;
 return {...ratings,matches,wins,losses:82-wins,results,games,boxScores,seasonStats,awards,postseason:playoffs(wins,ratings.overall,seed)};
}

export const playoffRounds=["First round","Conference semifinals","Conference finals","Finals"] as const;
export type Series={round:typeof playoffRounds[number];wins:number;losses:number;games:boolean[]};
export function playoffs(regularWins:number,overall:number,seed:number){
 const series:Series[]=[];
 if(regularWins<42)return {qualified:false,champion:false,series};
 const random=rng(seed^0xB451C0DE);
 const strengths=[82,86,89,92];
 for(let i=0;i<playoffRounds.length;i++){
  const opponent=strengths[i]+random()*4-2;
  const games:boolean[]=[];
  let wins=0,losses=0;
  while(wins<4&&losses<4){
   const home=[0,1,4,6].includes(games.length);
   const advantage=(regularWins>=52?1:-1)*(home?2:-2);
   const probability=1/(1+Math.exp(-(overall-opponent+advantage)/7));
   const won=random()<probability;
   games.push(won);if(won)wins++;else losses++;
  }
  series.push({round:playoffRounds[i],wins,losses,games});
  if(losses===4)break;
 }
 return {qualified:true,champion:series.length===4&&series[3].wins===4,series};
}

export function playerRating(p:Player){return Math.round(.36*p.offense+.30*p.defense+.18*p.spacing+.16*p.creation)}
export function playerArchetype(p:Player){
 if(p.offense>=90&&p.defense>=90)return "Two-way star";
 if(p.spacing>=92)return "Sharpshooter";
 if(p.creation>=91)return "Floor general";
 if(p.defense>=92)return "Defensive anchor";
 if(p.offense>=90)return "Scoring threat";
 return "Versatile rotation";
}
export function reelSequence(final:string,values:readonly string[],seed:number){
 const alternatives=values.filter(v=>v!==final);
 if(!alternatives.length)return [final];
 const random=rng(seed^0x5EED);
 const frames=Array.from({length:6},()=>alternatives[Math.floor(random()*alternatives.length)]);
 return [...frames,final];
}

export function teamAwards<T extends {points:number;rebounds:number;assists:number;steals:number;blocks:number}>(lines:T[]){
 const top=(score:(p:T)=>number)=>[...lines].sort((a,b)=>score(b)-score(a))[0];
 return {mvp:top(p=>p.points+1.2*p.rebounds+1.5*p.assists+3*(p.steals+p.blocks)),defender:top(p=>p.steals*2+p.blocks*2+p.rebounds*.35),scorer:top(p=>p.points),playmaker:top(p=>p.assists)};
}
