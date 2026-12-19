import {positions,legacyEras as eras,rng,grade,type Player,type LegacyEra as Era,type Position} from "../engine.ts";
type Row=[string,string,number,number,number,number];
const pool:Record<Era,Record<Position,Row[]>>={
  "1980s–90s": {
    "PG": [
      [
        "Magic Johnson",
        "Michigan State",
        98,
        80,
        57,
        99
      ],
      [
        "Isiah Thomas",
        "Indiana",
        94,
        80,
        73,
        97
      ],
      [
        "Kenny Anderson",
        "Georgia Tech",
        93,
        68,
        80,
        94
      ],
      [
        "Bobby Hurley",
        "Duke",
        85,
        79,
        85,
        96
      ]
    ],
    "SG": [
      [
        "Michael Jordan",
        "North Carolina",
        96,
        96,
        68,
        88
      ],
      [
        "Reggie Miller",
        "UCLA",
        93,
        73,
        99,
        73
      ],
      [
        "Chris Mullin",
        "St. John's",
        95,
        77,
        93,
        79
      ],
      [
        "Richard Hamilton",
        "Connecticut",
        94,
        80,
        88,
        73
      ]
    ],
    "SF": [
      [
        "Larry Bird",
        "Indiana State",
        99,
        83,
        95,
        95
      ],
      [
        "Dominique Wilkins",
        "Georgia",
        96,
        74,
        63,
        75
      ],
      [
        "Grant Hill",
        "Duke",
        96,
        93,
        75,
        91
      ],
      [
        "Sean Elliott",
        "Arizona",
        95,
        83,
        87,
        76
      ]
    ],
    "PF": [
      [
        "Charles Barkley",
        "Auburn",
        97,
        88,
        47,
        83
      ],
      [
        "Tim Duncan",
        "Wake Forest",
        95,
        99,
        48,
        70
      ],
      [
        "Christian Laettner",
        "Duke",
        97,
        89,
        85,
        81
      ],
      [
        "Danny Manning",
        "Kansas",
        97,
        91,
        73,
        86
      ]
    ],
    "C": [
      [
        "Hakeem Olajuwon",
        "Houston",
        94,
        99,
        35,
        60
      ],
      [
        "Patrick Ewing",
        "Georgetown",
        94,
        99,
        43,
        60
      ],
      [
        "David Robinson",
        "Navy",
        98,
        99,
        48,
        67
      ],
      [
        "Shaquille O'Neal",
        "LSU",
        99,
        98,
        22,
        56
      ]
    ]
  },
  "2000s": {
    "PG": [
      [
        "Chris Paul",
        "Wake Forest",
        94,
        91,
        87,
        99
      ],
      [
        "Deron Williams",
        "Illinois",
        91,
        85,
        84,
        96
      ],
      [
        "Derrick Rose",
        "Memphis",
        96,
        82,
        67,
        96
      ],
      [
        "Stephen Curry",
        "Davidson",
        99,
        74,
        99,
        96
      ]
    ],
    "SG": [
      [
        "Dwyane Wade",
        "Marquette",
        97,
        92,
        63,
        91
      ],
      [
        "Ben Gordon",
        "Connecticut",
        94,
        74,
        97,
        82
      ],
      [
        "Brandon Roy",
        "Washington",
        96,
        85,
        86,
        90
      ],
      [
        "J.J. Redick",
        "Duke",
        96,
        68,
        99,
        72
      ]
    ],
    "SF": [
      [
        "Kevin Durant",
        "Texas",
        99,
        86,
        95,
        85
      ],
      [
        "Carmelo Anthony",
        "Syracuse",
        98,
        80,
        81,
        81
      ],
      [
        "Shane Battier",
        "Duke",
        91,
        98,
        92,
        68
      ],
      [
        "Josh Howard",
        "Wake Forest",
        94,
        92,
        76,
        70
      ]
    ],
    "PF": [
      [
        "Blake Griffin",
        "Oklahoma",
        99,
        84,
        40,
        76
      ],
      [
        "Tyler Hansbrough",
        "North Carolina",
        96,
        85,
        58,
        55
      ],
      [
        "Carlos Boozer",
        "Duke",
        92,
        83,
        45,
        60
      ],
      [
        "David West",
        "Xavier",
        95,
        88,
        65,
        69
      ]
    ],
    "C": [
      [
        "Emeka Okafor",
        "Connecticut",
        91,
        99,
        30,
        53
      ],
      [
        "Joakim Noah",
        "Florida",
        84,
        98,
        32,
        79
      ],
      [
        "Andrew Bogut",
        "Utah",
        97,
        96,
        53,
        83
      ],
      [
        "Greg Oden",
        "Ohio State",
        91,
        99,
        25,
        49
      ]
    ]
  },
  "2010s–20s": {
    "PG": [
      [
        "Kemba Walker",
        "Connecticut",
        98,
        77,
        89,
        94
      ],
      [
        "Jalen Brunson",
        "Villanova",
        95,
        82,
        89,
        96
      ],
      [
        "Trae Young",
        "Oklahoma",
        98,
        57,
        97,
        99
      ],
      [
        "Ja Morant",
        "Murray State",
        97,
        76,
        78,
        99
      ]
    ],
    "SG": [
      [
        "Buddy Hield",
        "Oklahoma",
        98,
        73,
        99,
        75
      ],
      [
        "Jimmer Fredette",
        "BYU",
        99,
        58,
        99,
        90
      ],
      [
        "Anthony Edwards",
        "Georgia",
        94,
        73,
        80,
        84
      ],
      [
        "Victor Oladipo",
        "Indiana",
        91,
        96,
        84,
        77
      ]
    ],
    "SF": [
      [
        "Jayson Tatum",
        "Duke",
        94,
        82,
        83,
        78
      ],
      [
        "Mikal Bridges",
        "Villanova",
        88,
        96,
        93,
        67
      ],
      [
        "Doug McDermott",
        "Creighton",
        99,
        62,
        99,
        69
      ],
      [
        "Kawhi Leonard",
        "San Diego State",
        87,
        98,
        60,
        74
      ]
    ],
    "PF": [
      [
        "Zion Williamson",
        "Duke",
        99,
        96,
        60,
        85
      ],
      [
        "Anthony Davis",
        "Kentucky",
        89,
        99,
        42,
        68
      ],
      [
        "Paolo Banchero",
        "Duke",
        95,
        79,
        74,
        85
      ],
      [
        "Jabari Parker",
        "Duke",
        96,
        73,
        84,
        77
      ]
    ],
    "C": [
      [
        "Zach Edey",
        "Purdue",
        99,
        92,
        25,
        55
      ],
      [
        "Joel Embiid",
        "Kansas",
        88,
        97,
        50,
        64
      ],
      [
        "Karl-Anthony Towns",
        "Kentucky",
        90,
        96,
        64,
        70
      ],
      [
        "Jahlil Okafor",
        "Duke",
        97,
        77,
        28,
        59
      ]
    ]
  }
};
export const collegePlayers:Player[]=eras.flatMap(era=>positions.flatMap(position=>pool[era][position].map(([name,team,offense,defense,spacing,creation])=>({id:name.toLowerCase().replace(/[^a-z]+/g,"-"),name,team,position,era,offense,defense,spacing,creation}))));
export const collegeKey="rounders.college.v1";
export const collegeVersion=1;
export const rounds=["Round of 64","Round of 32","Sweet Sixteen","Elite Eight","Final Four","Championship"] as const;
export type CollegeRun={seed:number;mode:"classic"|"daily";day:string;ids:string[];reroll:number|null};
export function newCollege(seed:number,mode:CollegeRun["mode"],day:string):CollegeRun{return {seed:seed>>>0,mode,day,ids:[],reroll:null}}
export function collegeDraw(seed:number,round:number,rerolled=false){
 const pos=positions[round];if(!pos)return null;
 const random=rng((seed+Math.imul(round+1,0x9E3779B1))>>>0);
 const era=eras[(Math.floor(random()*eras.length)+(rerolled?1:0))%eras.length];
 const choices=collegePlayers.filter(p=>p.era===era&&p.position===pos);
 const school=choices[Math.floor(random()*choices.length)].team;
 for(let i=choices.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
 return {era,school,choices:choices.slice(0,3).some(p=>p.team===school)?choices.slice(0,3):[choices.find(p=>p.team===school)!,...choices.slice(0,2)]};
}
export function validCollege(x:unknown):x is CollegeRun{
 if(!x||typeof x!=="object")return false;
 const r=x as CollegeRun;
 if(!Number.isInteger(r.seed)||r.seed<0||r.seed>4294967295||!["classic","daily"].includes(r.mode)||typeof r.day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||!Array.isArray(r.ids)||r.ids.length>5||!(r.reroll===null||Number.isInteger(r.reroll)&&r.reroll>=0&&r.reroll<5&&r.reroll<=r.ids.length))return false;
 return r.ids.every((id,i)=>typeof id==="string"&&collegeDraw(r.seed,i,r.reroll===i)?.choices.some(p=>p.id===id));
}
export function collegePick(r:CollegeRun,id:string):CollegeRun{
 if(!collegeDraw(r.seed,r.ids.length,r.reroll===r.ids.length)?.choices.some(p=>p.id===id))return r;
 return {...r,ids:[...r.ids,id]};
}
export function collegeReroll(r:CollegeRun):CollegeRun{return r.reroll===null&&r.ids.length<5?{...r,reroll:r.ids.length}:r}
export function collegeLineup(r:CollegeRun){return r.ids.map(id=>collegePlayers.find(p=>p.id===id)!)}
type Team={id:string;name:string;seed:number;region:number;strength:number};
type Match={round:typeof rounds[number];a:Team;b:Team;aScore:number;bScore:number;winner:Team};
const adjectives=["Northern","Coastal","Central","Western"] as const;
const mascots=["Falcons","Bears","Ravens","Wolves","Owls","Foxes","Hawks","Bison","Tigers","Eagles","Lions","Panthers","Stags","Mustangs","Sharks","Bulls"];
const seedOrder=[1,16,8,9,5,12,4,13,6,11,3,14,7,10,2,15];
export function collegeTournament(r:CollegeRun){
 if(!validCollege(r)||r.ids.length!==5)throw Error("Complete college lineup required");
 const roster=collegeLineup(r);
 const base=grade(roster);
 const matches=roster.filter((p,i)=>p.team===collegeDraw(r.seed,i,r.reroll===i)?.school).length;
 const chemistry=Math.min(100,base.chemistry+matches*3);
 const overall=Math.round(.32*base.offense+.30*base.defense+.15*base.spacing+.13*base.creation+.10*chemistry);
 const yourSeed=Math.max(1,Math.min(16,Math.round((98-overall)*.8)));
 const random=rng(r.seed^0xC011E6E);
 const region=Math.floor(random()*4);
 let teams:Team[]=Array.from({length:4},(_,reg)=>seedOrder.map(seed=>reg===region&&seed===yourSeed?{id:"you",name:"Your starting five",seed,region:reg,strength:overall}:{id:reg+":"+seed,name:adjectives[reg]+" "+mascots[seed-1],seed,region:reg,strength:Math.max(62,94-seed*1.15+random()*4-2)})).flat();
 const bracket:Match[][]=[];
 for(const round of rounds){
  const games:Match[]=[];
  for(let i=0;i<teams.length;i+=2){
   const a=teams[i],b=teams[i+1];
   const chance=1/(1+Math.exp(-(a.strength-b.strength)/7));
   const aWon=random()<chance;
   const baseScore=58+Math.floor(random()*26),margin=1+Math.floor(random()*18);
   games.push({round,a,b,aScore:aWon?baseScore+margin:baseScore,bScore:aWon?baseScore:baseScore+margin,winner:aWon?a:b});
  }
  bracket.push(games);teams=games.map(g=>g.winner);
 }
 const path=bracket.flat().filter(g=>g.a.id==="you"||g.b.id==="you").map(g=>{
  const home=g.a.id==="you";const opponent=home?g.b:g.a;
  return {round:g.round,opponent:opponent.name,opponentSeed:opponent.seed,points:home?g.aScore:g.bScore,against:home?g.bScore:g.aScore,won:g.winner.id==="you",upset:g.winner.id==="you"&&yourSeed>opponent.seed};
 });
 return {...base,chemistry,overall,matches,yourSeed,region:adjectives[region],bracket,path,champion:teams[0].id==="you",winner:teams[0].name};
}
export type CollegeSave={run:CollegeRun|null;history:CollegeRun[]};
export function collegeId(r:CollegeRun){return [r.mode,r.seed,r.reroll,...r.ids].join(":")}
export function finishCollege(history:CollegeRun[],r:CollegeRun){return validCollege(r)&&r.ids.length===5&&!history.some(x=>collegeId(x)===collegeId(r))?[r,...history].slice(0,100):history}
export function parseCollege(raw:string|null):CollegeSave{
 try{const x=JSON.parse(raw??"null");if(x?.version!==collegeVersion)return {run:null,history:[]};
 const history:CollegeRun[]=Array.isArray(x.history)?x.history.filter((r:unknown)=>validCollege(r)&&r.ids.length===5).slice(0,100):[];
 return {run:validCollege(x.run)?x.run:null,history};
 }catch{return {run:null,history:[]}}
}
