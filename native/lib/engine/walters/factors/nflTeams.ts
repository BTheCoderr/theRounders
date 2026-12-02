/**
 * Static NFL team facts needed by the S- and W-factors: division, conference, home time zone,
 * stadium location (approximate, for distances only) and roof. These are public facts, kept here
 * because the archive stores only team names. Relocations are dated; earlier seasons than listed
 * fall back to the earliest entry. Turf type is intentionally absent: surfaces change often and we
 * have no verified history, so the turf factors stay inactive (documented as missing data).
 */
export type Zone="ET"|"CT"|"MT"|"PT";
export type Venue={from:number;lat:number;lon:number;zone:Zone;roof:"outdoor"|"dome"|"retractable"};
export type NflTeam={key:string;conf:"AFC"|"NFC";div:string;venues:Venue[];names:string[]};
const v=(from:number,lat:number,lon:number,zone:Zone,roof:Venue["roof"]="outdoor"):Venue=>({from,lat,lon,zone,roof});
const T=(key:string,conf:NflTeam["conf"],div:string,venues:Venue[],...names:string[]):NflTeam=>({key,conf,div,venues,names});

export const NFL_TEAMS:NflTeam[]=[
 T("BUF","AFC","East",[v(0,42.77,-78.79,"ET")],"Buffalo Bills"),
 T("MIA","AFC","East",[v(0,25.96,-80.24,"ET")],"Miami Dolphins"),
 T("NE","AFC","East",[v(0,42.09,-71.26,"ET")],"New England Patriots"),
 T("NYJ","AFC","East",[v(0,40.81,-74.07,"ET")],"New York Jets"),
 T("BAL","AFC","North",[v(0,39.28,-76.62,"ET")],"Baltimore Ravens"),
 T("CIN","AFC","North",[v(0,39.10,-84.52,"ET")],"Cincinnati Bengals"),
 T("CLE","AFC","North",[v(0,41.51,-81.70,"ET")],"Cleveland Browns"),
 T("PIT","AFC","North",[v(0,40.45,-80.02,"ET")],"Pittsburgh Steelers"),
 T("HOU","AFC","South",[v(0,29.68,-95.41,"CT","retractable")],"Houston Texans"),
 T("IND","AFC","South",[v(0,39.76,-86.16,"ET","retractable")],"Indianapolis Colts"),
 T("JAX","AFC","South",[v(0,30.32,-81.64,"ET")],"Jacksonville Jaguars"),
 T("TEN","AFC","South",[v(0,36.17,-86.77,"CT")],"Tennessee Titans"),
 T("DEN","AFC","West",[v(0,39.74,-105.02,"MT")],"Denver Broncos"),
 T("KC","AFC","West",[v(0,39.05,-94.48,"CT")],"Kansas City Chiefs"),
 T("LV","AFC","West",[v(0,37.75,-122.20,"PT"),v(2020,36.09,-115.18,"PT","dome")],"Las Vegas Raiders","Oakland Raiders"),
 T("LAC","AFC","West",[v(0,32.78,-117.12,"PT"),v(2017,33.86,-118.26,"PT"),v(2020,33.95,-118.34,"PT","dome")],"Los Angeles Chargers","San Diego Chargers"),
 T("DAL","NFC","East",[v(0,32.75,-97.09,"CT","retractable")],"Dallas Cowboys"),
 T("NYG","NFC","East",[v(0,40.81,-74.07,"ET")],"New York Giants"),
 T("PHI","NFC","East",[v(0,39.90,-75.17,"ET")],"Philadelphia Eagles"),
 T("WAS","NFC","East",[v(0,38.91,-76.86,"ET")],"Washington Commanders","Washington","Washington Football Team","Washington Redskins"),
 T("CHI","NFC","North",[v(0,41.86,-87.62,"CT")],"Chicago Bears"),
 T("DET","NFC","North",[v(0,42.34,-83.05,"ET","dome")],"Detroit Lions"),
 T("GB","NFC","North",[v(0,44.50,-88.06,"CT")],"Green Bay Packers"),
 T("MIN","NFC","North",[v(0,44.97,-93.26,"CT","dome")],"Minnesota Vikings"),
 T("ATL","NFC","South",[v(0,33.76,-84.40,"ET","retractable")],"Atlanta Falcons"),
 T("CAR","NFC","South",[v(0,35.23,-80.85,"ET")],"Carolina Panthers"),
 T("NO","NFC","South",[v(0,29.95,-90.08,"CT","dome")],"New Orleans Saints"),
 T("TB","NFC","South",[v(0,27.98,-82.50,"ET")],"Tampa Bay Buccaneers"),
 T("ARI","NFC","West",[v(0,33.53,-112.26,"MT","retractable")],"Arizona Cardinals"),
 T("LAR","NFC","West",[v(0,38.63,-90.19,"CT","dome"),v(2016,34.01,-118.29,"PT"),v(2020,33.95,-118.34,"PT","dome")],"Los Angeles Rams","St. Louis Rams"),
 T("SF","NFC","West",[v(0,37.40,-121.97,"PT")],"San Francisco 49ers"),
 T("SEA","NFC","West",[v(0,47.60,-122.33,"PT")],"Seattle Seahawks")
];
const byName=new Map<string,NflTeam>();for(const t of NFL_TEAMS)for(const n of t.names)byName.set(n.toLowerCase(),t);
const byKey=new Map(NFL_TEAMS.map(t=>[t.key,t]));
export const nflTeam=(name:string)=>byName.get(name.toLowerCase())??byKey.get(name.toUpperCase())??null;
/** Canonical franchise name (renames and relocations collapse to one team). */
export const canonicalNflName=(name:string)=>nflTeam(name)?.names[0]??name;
/** Venue in use in the season starting in `seasonYear`. */
export function venueOf(team:NflTeam,seasonYear:number):Venue{let cur=team.venues[0];for(const x of team.venues)if(seasonYear>=x.from)cur=x;return cur;}
/** Great-circle distance in miles. */
export function miles(a:{lat:number;lon:number},b:{lat:number;lon:number}){
 const R=3958.8,rad=Math.PI/180,dl=(b.lat-a.lat)*rad,dn=(b.lon-a.lon)*rad;
 const h=Math.sin(dl/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h));
}
export const ZONE_INDEX:Record<Zone,number>={ET:0,CT:1,MT:2,PT:3};
/**
 * Warm-weather and cold-climate dome teams for the W-factors. The book names the categories but not
 * the teams, so this list is a Rounders assumption (configurable).
 */
export const WARM_TEAMS=new Set(["MIA","TB","JAX","HOU","NO","ATL","ARI","LAR","LAC","LV","SF","DAL","CAR"]);
export const COLD_DOME_TEAMS=new Set(["DET","MIN","IND"]);
/**
 * Super Bowl results by the season they finished (the season label is its start year). Public record.
 * Season 2025 = Super Bowl LX, Feb 8 2026: Seattle 29, New England 13.
 */
export const SUPER_BOWLS:Record<number,{winner:string;loser:string}>={
 2015:{winner:"DEN",loser:"CAR"},2016:{winner:"NE",loser:"ATL"},2017:{winner:"PHI",loser:"NE"},2018:{winner:"NE",loser:"LAR"},
 2019:{winner:"KC",loser:"SF"},2020:{winner:"TB",loser:"KC"},2021:{winner:"LAR",loser:"CIN"},2022:{winner:"KC",loser:"PHI"},
 2023:{winner:"KC",loser:"SF"},2024:{winner:"PHI",loser:"KC"},2025:{winner:"SEA",loser:"NE"}
};
/** The book's "local opponent" rows: pairs (or groups) whose visitor gets the listed S-factor. */
export const LOCAL_GROUPS:ReadonlyArray<{key:string;teams:string[];pairsOnly?:boolean}>=[
 {key:"local_nyg_nyj",teams:["NYG","NYJ"]},{key:"local_bal_was",teams:["BAL","WAS"]},{key:"local_lar_lac",teams:["LAR","LAC"]},
 {key:"local_tb_jac_mia",teams:["TB","JAX","MIA"]},{key:"local_dal_hou",teams:["DAL","HOU"]},{key:"local_atl_car",teams:["ATL","CAR"]},
 {key:"local_lv_la",teams:["LV","LAR","LAC"]},{key:"local_ind_cin",teams:["IND","CIN"]},{key:"local_chi_gb",teams:["CHI","GB"]},
 {key:"local_northeast",teams:["PHI","NYG","NYJ","WAS","NE","BAL","BUF"]}
];
