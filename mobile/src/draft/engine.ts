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
const additional:Record<Era,Record<Position,Entry[]>> = {
  "1980s–90s": {
    "PG": [
      [
        "Gary Payton",
        "SEA",
        88,
        97,
        76,
        90
      ],
      [
        "Mark Price",
        "CLE",
        89,
        70,
        95,
        90
      ],
      [
        "Kevin Johnson",
        "PHX",
        91,
        75,
        69,
        94
      ]
    ],
    "SG": [
      [
        "Joe Dumars",
        "DET",
        87,
        91,
        87,
        79
      ],
      [
        "Mitch Richmond",
        "SAC",
        92,
        77,
        88,
        75
      ],
      [
        "Drazen Petrovic",
        "NJN",
        90,
        66,
        96,
        72
      ]
    ],
    "SF": [
      [
        "James Worthy",
        "LAL",
        89,
        80,
        59,
        70
      ],
      [
        "Chris Mullin",
        "GSW",
        91,
        71,
        94,
        77
      ],
      [
        "Bernard King",
        "NYK",
        95,
        69,
        55,
        70
      ]
    ],
    "PF": [
      [
        "Kevin McHale",
        "BOS",
        94,
        93,
        56,
        61
      ],
      [
        "Shawn Kemp",
        "SEA",
        88,
        85,
        49,
        57
      ],
      [
        "Buck Williams",
        "NJN",
        79,
        90,
        40,
        50
      ]
    ],
    "C": [
      [
        "Robert Parish",
        "BOS",
        86,
        90,
        45,
        53
      ],
      [
        "Moses Malone",
        "PHI",
        95,
        86,
        35,
        57
      ],
      [
        "Alonzo Mourning",
        "MIA",
        87,
        97,
        47,
        53
      ]
    ]
  },
  "2000s": {
    "PG": [
      [
        "Tony Parker",
        "SAS",
        91,
        72,
        65,
        89
      ],
      [
        "Baron Davis",
        "GSW",
        89,
        79,
        79,
        90
      ],
      [
        "Gilbert Arenas",
        "WAS",
        94,
        68,
        91,
        87
      ]
    ],
    "SG": [
      [
        "Allen Iverson",
        "PHI",
        97,
        73,
        76,
        89
      ],
      [
        "Vince Carter",
        "TOR",
        96,
        77,
        86,
        80
      ],
      [
        "Manu Ginobili",
        "SAS",
        90,
        83,
        87,
        87
      ]
    ],
    "SF": [
      [
        "Shawn Marion",
        "PHX",
        86,
        93,
        74,
        58
      ],
      [
        "Peja Stojakovic",
        "SAC",
        88,
        64,
        98,
        58
      ],
      [
        "Richard Jefferson",
        "NJN",
        85,
        78,
        76,
        69
      ]
    ],
    "PF": [
      [
        "Pau Gasol",
        "LAL",
        90,
        84,
        65,
        77
      ],
      [
        "Chris Webber",
        "SAC",
        93,
        80,
        65,
        84
      ],
      [
        "Amare Stoudemire",
        "PHX",
        95,
        70,
        54,
        56
      ]
    ],
    "C": [
      [
        "Ben Wallace",
        "DET",
        52,
        99,
        25,
        43
      ],
      [
        "Marcus Camby",
        "DEN",
        72,
        95,
        42,
        57
      ],
      [
        "Brad Miller",
        "SAC",
        84,
        76,
        76,
        78
      ]
    ]
  },
  "2010s–20s": {
    "PG": [
      [
        "Russell Westbrook",
        "OKC",
        96,
        75,
        63,
        97
      ],
      [
        "Luka Doncic",
        "DAL",
        98,
        70,
        88,
        99
      ],
      [
        "Kyrie Irving",
        "CLE",
        96,
        69,
        95,
        90
      ]
    ],
    "SG": [
      [
        "Devin Booker",
        "PHX",
        96,
        73,
        90,
        86
      ],
      [
        "Donovan Mitchell",
        "UTA",
        95,
        75,
        88,
        86
      ],
      [
        "Bradley Beal",
        "WAS",
        94,
        70,
        87,
        79
      ]
    ],
    "SF": [
      [
        "Paul George",
        "IND",
        93,
        94,
        90,
        82
      ],
      [
        "Jayson Tatum",
        "BOS",
        96,
        90,
        89,
        84
      ],
      [
        "Khris Middleton",
        "MIL",
        88,
        81,
        92,
        76
      ]
    ],
    "PF": [
      [
        "Blake Griffin",
        "LAC",
        94,
        74,
        65,
        85
      ],
      [
        "LaMarcus Aldridge",
        "POR",
        92,
        79,
        70,
        62
      ],
      [
        "Pascal Siakam",
        "TOR",
        89,
        87,
        75,
        81
      ]
    ],
    "C": [
      [
        "Marc Gasol",
        "MEM",
        85,
        96,
        77,
        84
      ],
      [
        "DeMarcus Cousins",
        "SAC",
        94,
        77,
        74,
        78
      ],
      [
        "Bam Adebayo",
        "MIA",
        86,
        96,
        45,
        79
      ]
    ]
  }
};
const expansion:Record<Era,Record<Position,Entry[]>> = {
  "1980s–90s": {
    "PG": [
      [
        "Tim Hardaway",
        "GSW",
        91,
        76,
        83,
        93
      ],
      [
        "Terry Porter",
        "POR",
        85,
        80,
        89,
        86
      ],
      [
        "Mookie Blaylock",
        "ATL",
        79,
        93,
        84,
        86
      ],
      [
        "Rod Strickland",
        "WAS",
        88,
        75,
        54,
        94
      ]
    ],
    "SG": [
      [
        "Jeff Hornacek",
        "UTA",
        85,
        75,
        95,
        77
      ],
      [
        "Rolando Blackman",
        "DAL",
        88,
        78,
        81,
        69
      ],
      [
        "Latrell Sprewell",
        "GSW",
        90,
        85,
        76,
        77
      ],
      [
        "Hersey Hawkins",
        "PHI",
        86,
        83,
        90,
        73
      ]
    ],
    "SF": [
      [
        "Alex English",
        "DEN",
        94,
        67,
        61,
        74
      ],
      [
        "Adrian Dantley",
        "UTA",
        95,
        65,
        53,
        72
      ],
      [
        "Mark Aguirre",
        "DAL",
        92,
        70,
        68,
        74
      ],
      [
        "Detlef Schrempf",
        "SEA",
        87,
        73,
        89,
        82
      ]
    ],
    "PF": [
      [
        "Larry Johnson",
        "CHH",
        90,
        77,
        70,
        76
      ],
      [
        "Horace Grant",
        "CHI",
        80,
        90,
        57,
        55
      ],
      [
        "Otis Thorpe",
        "HOU",
        83,
        86,
        40,
        51
      ],
      [
        "Charles Oakley",
        "NYK",
        74,
        91,
        49,
        55
      ]
    ],
    "C": [
      [
        "Dikembe Mutombo",
        "DEN",
        70,
        99,
        25,
        41
      ],
      [
        "Brad Daugherty",
        "CLE",
        89,
        79,
        49,
        76
      ],
      [
        "Rik Smits",
        "IND",
        88,
        79,
        60,
        53
      ],
      [
        "Vlade Divac",
        "SAC",
        84,
        83,
        60,
        85
      ]
    ]
  },
  "2000s": {
    "PG": [
      [
        "Mike Bibby",
        "SAC",
        86,
        68,
        89,
        83
      ],
      [
        "Andre Miller",
        "PHI",
        83,
        74,
        49,
        91
      ],
      [
        "Sam Cassell",
        "MIN",
        88,
        71,
        80,
        90
      ],
      [
        "Stephon Marbury",
        "PHX",
        94,
        68,
        80,
        92
      ]
    ],
    "SG": [
      [
        "Michael Redd",
        "MIL",
        93,
        68,
        96,
        72
      ],
      [
        "Jason Richardson",
        "GSW",
        88,
        72,
        87,
        67
      ],
      [
        "Richard Hamilton",
        "DET",
        89,
        77,
        82,
        65
      ],
      [
        "Joe Johnson",
        "ATL",
        91,
        76,
        86,
        86
      ]
    ],
    "SF": [
      [
        "Ron Artest",
        "IND",
        85,
        98,
        77,
        70
      ],
      [
        "Tayshaun Prince",
        "DET",
        79,
        94,
        76,
        66
      ],
      [
        "Gerald Wallace",
        "CHA",
        85,
        91,
        63,
        64
      ],
      [
        "Luol Deng",
        "CHI",
        85,
        90,
        77,
        62
      ]
    ],
    "PF": [
      [
        "Rasheed Wallace",
        "DET",
        85,
        95,
        85,
        68
      ],
      [
        "Elton Brand",
        "LAC",
        93,
        89,
        48,
        63
      ],
      [
        "Antawn Jamison",
        "WAS",
        89,
        65,
        79,
        62
      ],
      [
        "Carlos Boozer",
        "UTA",
        90,
        70,
        48,
        61
      ]
    ],
    "C": [
      [
        "Zydrunas Ilgauskas",
        "CLE",
        85,
        81,
        64,
        51
      ],
      [
        "Mehmet Okur",
        "UTA",
        85,
        72,
        92,
        57
      ],
      [
        "Tyson Chandler",
        "NOH",
        77,
        94,
        26,
        45
      ],
      [
        "Jermaine O'Neal",
        "IND",
        93,
        94,
        45,
        58
      ]
    ]
  },
  "2010s–20s": {
    "PG": [
      [
        "John Wall",
        "WAS",
        91,
        81,
        67,
        96
      ],
      [
        "Kyle Lowry",
        "TOR",
        88,
        85,
        90,
        90
      ],
      [
        "Kemba Walker",
        "CHA",
        92,
        64,
        88,
        86
      ],
      [
        "Jrue Holiday",
        "MIL",
        85,
        97,
        87,
        85
      ]
    ],
    "SG": [
      [
        "CJ McCollum",
        "POR",
        91,
        68,
        93,
        83
      ],
      [
        "DeMar DeRozan",
        "TOR",
        96,
        70,
        53,
        88
      ],
      [
        "Zach LaVine",
        "CHI",
        94,
        66,
        88,
        80
      ],
      [
        "Anthony Edwards",
        "MIN",
        96,
        84,
        87,
        82
      ]
    ],
    "SF": [
      [
        "Gordon Hayward",
        "UTA",
        91,
        79,
        88,
        83
      ],
      [
        "Rudy Gay",
        "MEM",
        87,
        76,
        75,
        69
      ],
      [
        "Mikal Bridges",
        "PHX",
        83,
        92,
        87,
        67
      ],
      [
        "Brandon Ingram",
        "NOP",
        93,
        72,
        84,
        86
      ]
    ],
    "PF": [
      [
        "Kevin Love",
        "MIN",
        94,
        70,
        92,
        76
      ],
      [
        "Paul Millsap",
        "ATL",
        86,
        91,
        76,
        74
      ],
      [
        "Serge Ibaka",
        "OKC",
        79,
        93,
        72,
        51
      ],
      [
        "Jaren Jackson Jr.",
        "MEM",
        87,
        97,
        84,
        54
      ]
    ],
    "C": [
      [
        "Brook Lopez",
        "MIL",
        85,
        94,
        89,
        52
      ],
      [
        "Al Horford",
        "ATL",
        85,
        89,
        77,
        81
      ],
      [
        "Andre Drummond",
        "DET",
        81,
        84,
        20,
        44
      ],
      [
        "DeAndre Jordan",
        "LAC",
        78,
        91,
        20,
        42
      ]
    ]
  }
};
export const draftRulesVersion=4;
export const players:Player[] = eras.flatMap(era=>positions.flatMap(position=>[...pool[era][position],...additional[era][position],...expansion[era][position]].map(([name,team,offense,defense,spacing,creation])=>({id:name.toLowerCase().replace(/[^a-z]+/g,"-"),name,team,position,era,offense,defense,spacing,creation}))));
export function randomSeed(){return Math.floor(Math.random()*4294967296)>>>0}
export function rng(seed:number){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
export const franchiseNames:Record<string,string>={LAL:"Los Angeles Lakers",UTA:"Utah Jazz",DET:"Detroit Pistons",CHI:"Chicago Bulls",POR:"Portland Trail Blazers",IND:"Indiana Pacers",BOS:"Boston Celtics",ATL:"Atlanta Hawks",PHX:"Phoenix Suns",HOU:"Houston Rockets",SAS:"San Antonio Spurs",NYK:"New York Knicks",NJN:"New Jersey Nets",MIA:"Miami Heat",SEA:"Seattle SuperSonics",ORL:"Orlando Magic",DEN:"Denver Nuggets",MIN:"Minnesota Timberwolves",DAL:"Dallas Mavericks",GSW:"Golden State Warriors",LAC:"Los Angeles Clippers",CLE:"Cleveland Cavaliers",OKC:"Oklahoma City Thunder",TOR:"Toronto Raptors",MIL:"Milwaukee Bucks",PHI:"Philadelphia 76ers",SAC:"Sacramento Kings",WAS:"Washington Wizards",MEM:"Memphis Grizzlies",CHH:"Charlotte Hornets (1988–2002)",CHA:"Charlotte Bobcats / Hornets",NOH:"New Orleans Hornets",NOP:"New Orleans Pelicans"};
export function draftRound(seed:number,round:number,rerolled=false){
 const position=positions[round];if(!position)return null;
 const random=rng((seed+Math.imul(round+1,2654435761))>>>0);
 const era=eras[(Math.floor(random()*eras.length)+(rerolled?1:0))%eras.length];
 const candidates=players.filter(p=>p.position===position&&p.era===era);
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
