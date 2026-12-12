import {rng} from "../engine.ts";
export const slots=["QB","RB","WR","TE","OL","DL","LB","DB"] as const;
export const eras=["1980s–90s","2000s","2010s–20s"] as const;
export type Slot=typeof slots[number];
export type Era=typeof eras[number];
export type FootballPlayer={id:string;name:string;team:string;slot:Slot;era:Era;skill:number;reliability:number};
type Row=[string,string,number,number];
const pool:Record<Era,Record<Slot,Row[]>>={
  "1980s–90s": {
    "QB": [
      [
        "Joe Montana",
        "SF",
        98,
        94
      ],
      [
        "Dan Marino",
        "MIA",
        99,
        87
      ],
      [
        "John Elway",
        "DEN",
        96,
        94
      ]
    ],
    "RB": [
      [
        "Barry Sanders",
        "DET",
        99,
        91
      ],
      [
        "Emmitt Smith",
        "DAL",
        97,
        96
      ],
      [
        "Walter Payton",
        "CHI",
        98,
        97
      ]
    ],
    "WR": [
      [
        "Jerry Rice",
        "SF",
        99,
        98
      ],
      [
        "Michael Irvin",
        "DAL",
        94,
        92
      ],
      [
        "Cris Carter",
        "MIN",
        95,
        94
      ]
    ],
    "TE": [
      [
        "Shannon Sharpe",
        "DEN",
        96,
        90
      ],
      [
        "Ozzie Newsome",
        "CLE",
        93,
        91
      ],
      [
        "Kellen Winslow",
        "SD",
        97,
        89
      ]
    ],
    "OL": [
      [
        "Anthony Munoz",
        "CIN",
        99,
        97
      ],
      [
        "Larry Allen",
        "DAL",
        99,
        98
      ],
      [
        "Bruce Matthews",
        "HOU",
        97,
        98
      ]
    ],
    "DL": [
      [
        "Reggie White",
        "PHI",
        99,
        97
      ],
      [
        "Bruce Smith",
        "BUF",
        99,
        96
      ],
      [
        "John Randle",
        "MIN",
        96,
        90
      ]
    ],
    "LB": [
      [
        "Lawrence Taylor",
        "NYG",
        99,
        94
      ],
      [
        "Mike Singletary",
        "CHI",
        96,
        98
      ],
      [
        "Junior Seau",
        "SD",
        97,
        94
      ]
    ],
    "DB": [
      [
        "Deion Sanders",
        "ATL",
        99,
        88
      ],
      [
        "Rod Woodson",
        "PIT",
        98,
        96
      ],
      [
        "Ronnie Lott",
        "SF",
        98,
        98
      ]
    ]
  },
  "2000s": {
    "QB": [
      [
        "Tom Brady",
        "NE",
        98,
        98
      ],
      [
        "Peyton Manning",
        "IND",
        99,
        97
      ],
      [
        "Drew Brees",
        "NO",
        98,
        95
      ]
    ],
    "RB": [
      [
        "LaDainian Tomlinson",
        "SD",
        99,
        94
      ],
      [
        "Marshall Faulk",
        "STL",
        98,
        94
      ],
      [
        "Edgerrin James",
        "IND",
        95,
        92
      ]
    ],
    "WR": [
      [
        "Randy Moss",
        "MIN",
        99,
        86
      ],
      [
        "Terrell Owens",
        "SF",
        98,
        89
      ],
      [
        "Marvin Harrison",
        "IND",
        97,
        95
      ]
    ],
    "TE": [
      [
        "Tony Gonzalez",
        "KC",
        99,
        96
      ],
      [
        "Antonio Gates",
        "SD",
        97,
        92
      ],
      [
        "Jason Witten",
        "DAL",
        94,
        97
      ]
    ],
    "OL": [
      [
        "Jonathan Ogden",
        "BAL",
        99,
        95
      ],
      [
        "Walter Jones",
        "SEA",
        99,
        96
      ],
      [
        "Steve Hutchinson",
        "MIN",
        97,
        96
      ]
    ],
    "DL": [
      [
        "Julius Peppers",
        "CAR",
        98,
        93
      ],
      [
        "Michael Strahan",
        "NYG",
        98,
        96
      ],
      [
        "Jason Taylor",
        "MIA",
        96,
        94
      ]
    ],
    "LB": [
      [
        "Ray Lewis",
        "BAL",
        99,
        98
      ],
      [
        "Brian Urlacher",
        "CHI",
        98,
        95
      ],
      [
        "Derrick Brooks",
        "TB",
        97,
        98
      ]
    ],
    "DB": [
      [
        "Ed Reed",
        "BAL",
        99,
        97
      ],
      [
        "Troy Polamalu",
        "PIT",
        98,
        93
      ],
      [
        "Champ Bailey",
        "DEN",
        98,
        95
      ]
    ]
  },
  "2010s–20s": {
    "QB": [
      [
        "Patrick Mahomes",
        "KC",
        99,
        95
      ],
      [
        "Aaron Rodgers",
        "GB",
        99,
        94
      ],
      [
        "Lamar Jackson",
        "BAL",
        98,
        90
      ]
    ],
    "RB": [
      [
        "Adrian Peterson",
        "MIN",
        99,
        90
      ],
      [
        "Derrick Henry",
        "TEN",
        98,
        95
      ],
      [
        "Christian McCaffrey",
        "SF",
        98,
        87
      ]
    ],
    "WR": [
      [
        "Calvin Johnson",
        "DET",
        99,
        94
      ],
      [
        "Julio Jones",
        "ATL",
        98,
        91
      ],
      [
        "Antonio Brown",
        "PIT",
        97,
        90
      ]
    ],
    "TE": [
      [
        "Rob Gronkowski",
        "NE",
        99,
        91
      ],
      [
        "Travis Kelce",
        "KC",
        99,
        96
      ],
      [
        "George Kittle",
        "SF",
        97,
        95
      ]
    ],
    "OL": [
      [
        "Trent Williams",
        "SF",
        99,
        94
      ],
      [
        "Joe Thomas",
        "CLE",
        99,
        98
      ],
      [
        "Zack Martin",
        "DAL",
        98,
        97
      ]
    ],
    "DL": [
      [
        "Aaron Donald",
        "LAR",
        99,
        98
      ],
      [
        "J.J. Watt",
        "HOU",
        99,
        92
      ],
      [
        "Myles Garrett",
        "CLE",
        98,
        94
      ]
    ],
    "LB": [
      [
        "Luke Kuechly",
        "CAR",
        99,
        96
      ],
      [
        "Bobby Wagner",
        "SEA",
        98,
        98
      ],
      [
        "Von Miller",
        "DEN",
        98,
        91
      ]
    ],
    "DB": [
      [
        "Darrelle Revis",
        "NYJ",
        99,
        93
      ],
      [
        "Richard Sherman",
        "SEA",
        98,
        94
      ],
      [
        "Patrick Peterson",
        "ARI",
        97,
        92
      ]
    ]
  }
};
export const footballPlayers:FootballPlayer[]=eras.flatMap(era=>slots.flatMap(slot=>pool[era][slot].map(([name,team,skill,reliability])=>({id:name.toLowerCase().replace(/[^a-z]+/g,"-"),name,team,slot,era,skill,reliability}))));
export const footballVersion=1;
export const footballKey="rounders.football.v1";
export const teamNames:Record<string,string>={SF:"San Francisco",MIA:"Miami",DEN:"Denver",DET:"Detroit",DAL:"Dallas",CHI:"Chicago",MIN:"Minnesota",CLE:"Cleveland",SD:"San Diego",CIN:"Cincinnati",HOU:"Houston",PHI:"Philadelphia",BUF:"Buffalo",NYG:"New York Giants",ATL:"Atlanta",PIT:"Pittsburgh",NE:"New England",IND:"Indianapolis",NO:"New Orleans",STL:"St. Louis",KC:"Kansas City",BAL:"Baltimore",SEA:"Seattle",CAR:"Carolina",TB:"Tampa Bay",GB:"Green Bay",TEN:"Tennessee",LAR:"Los Angeles Rams",NYJ:"New York Jets",ARI:"Arizona"};
export function footballDraw(seed:number,round:number,rerolled=false){
 const slot=slots[round];if(!slot)return null;
 const random=rng((seed+Math.imul(round+1,0x9E3779B1))>>>0);
 const era=eras[(Math.floor(random()*eras.length)+(rerolled?1:0))%eras.length];
 const candidates=footballPlayers.filter(p=>p.era===era&&p.slot===slot);
 const franchise=candidates[Math.floor(random()*candidates.length)].team;
 for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
 return {era,franchise,choices:candidates};
}
export type FootballRun={seed:number;mode:"classic"|"daily";day:string;ids:string[];reroll:number|null};
export function newRun(seed:number,mode:FootballRun["mode"],day:string):FootballRun{return {seed:seed>>>0,mode,day,ids:[],reroll:null}}
export function pick(run:FootballRun,id:string):FootballRun{
 const d=footballDraw(run.seed,run.ids.length,run.reroll===run.ids.length);
 if(!d?.choices.some(p=>p.id===id))return run;
 return {...run,ids:[...run.ids,id]};
}
export function reroll(run:FootballRun):FootballRun{return run.reroll===null&&run.ids.length<slots.length?{...run,reroll:run.ids.length}:run}
export function lineup(run:FootballRun):FootballPlayer[]{return run.ids.map(id=>footballPlayers.find(p=>p.id===id)!)}
export function footballSim(run:FootballRun){
 if(run.ids.length!==slots.length||!validateRun(run))throw Error("Complete valid football lineup required");
 const roster=lineup(run);
 const quality=(p:FootballPlayer)=>p.skill*.75+p.reliability*.25;
 const offense=Math.round(roster.slice(0,5).reduce((s,p,i)=>s+quality(p)*[.30,.17,.21,.12,.20][i],0));
 const defense=Math.round(roster.slice(5).reduce((s,p,i)=>s+quality(p)*[.34,.32,.34][i],0));
 const matches=roster.filter((p,i)=>p.team===footballDraw(run.seed,i,run.reroll===i)?.franchise).length;
 const chemistry=Math.min(100,70+matches*3);
 const overall=Math.round(offense*.51+defense*.39+chemistry*.10);
 const random=rng(run.seed^0xF007BA11);
 const game=(strength:number,home:boolean)=>{
  const won=random()<1/(1+Math.exp(-(overall-strength+(home?1.5:-1.5))/6));
  const points=14+Math.floor(random()*22),margin=1+Math.floor(random()*17);
  return {won,for:won?points+margin:points,against:won?points:points+margin};
 };
 const games=Array.from({length:17},(_,i)=>game(82+random()*15,i%2===0));
 const wins=games.filter(g=>g.won).length;
 const postseason:{round:string;won:boolean;for:number;against:number}[]=[];
 if(wins>=10){
  const rounds=["Wild card","Divisional","Conference championship","Championship"];
  for(let i=wins>=13?1:0;i<4;i++){
   const g=game(91+i*1.5+random()*2,i<3);
   postseason.push({round:rounds[i],...g});
   if(!g.won)break;
  }
 }
 return {offense,defense,chemistry,overall,matches,games,wins,losses:17-wins,postseason,champion:postseason.some(g=>g.round==="Championship"&&g.won),bye:wins>=13};
}
export function validateRun(x:unknown):x is FootballRun{
 if(!x||typeof x!=="object")return false;
 const r=x as FootballRun;
 if(!Number.isInteger(r.seed)||r.seed<0||r.seed>4294967295||!["classic","daily"].includes(r.mode)||typeof r.day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||!Array.isArray(r.ids)||r.ids.length>slots.length||!(r.reroll===null||Number.isInteger(r.reroll)&&r.reroll>=0&&r.reroll<slots.length&&r.reroll<=r.ids.length))return false;
 return r.ids.every((id,i)=>typeof id==="string"&&footballDraw(r.seed,i,r.reroll===i)?.choices.some(p=>p.id===id));
}
export type FootballSave={run:FootballRun|null;history:FootballRun[]};
export function parseFootball(raw:string|null):FootballSave{
 try{const x=JSON.parse(raw??"null");if(x?.version!==footballVersion)return {run:null,history:[]};
 const history:FootballRun[]=Array.isArray(x.history)?x.history.filter((r:unknown)=>validateRun(r)&&r.ids.length===slots.length).slice(0,100):[];
 return {run:validateRun(x.run)?x.run:null,history};
 }catch{return {run:null,history:[]}}
}
export function runId(r:FootballRun){return [r.mode,r.seed,r.reroll,...r.ids].join(":")}
export function finishFootball(history:FootballRun[],run:FootballRun){
 return validateRun(run)&&run.ids.length===slots.length&&!history.some(r=>runId(r)===runId(run))?[run,...history].slice(0,100):history;
}
export const footballQuiz=[
 {q:"How many points is a touchdown worth before the extra point or two-point try?",a:["6","3","7","2"],correct:0,why:"A touchdown is worth six points."},
 {q:"How many yards must an offense usually gain for a new first down?",a:["5","15","10","20"],correct:2,why:"The standard distance is ten yards."},
 {q:"Which position typically receives the snap and leads the offense?",a:["Linebacker","Quarterback","Safety","Cornerback"],correct:1,why:"The quarterback usually receives the snap."},
 {q:"How many points is a successful field goal worth?",a:["1","2","6","3"],correct:3,why:"A field goal is worth three points."},
 {q:"What is an interception?",a:["A defender catches an opposing forward pass","A receiver drops a pass","A punt goes out of bounds","A running back gains ten yards"],correct:0,why:"An interception transfers possession to the defense."},
 {q:"Which franchise won Super Bowl III?",a:["Baltimore Colts","New York Jets","Green Bay Packers","Kansas City Chiefs"],correct:1,why:"The Jets defeated the Colts."},
 {q:"Which position is primarily responsible for blocking on offense?",a:["DB","LB","OL","DL"],correct:2,why:"Offensive linemen block defenders."},
 {q:"How many points is a safety normally worth?",a:["1","3","6","2"],correct:3,why:"A safety normally awards two points."}
];
