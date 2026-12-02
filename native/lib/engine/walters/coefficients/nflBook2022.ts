import type {CoefficientSet,FactorEntry} from "./types.ts";

/**
 * Billy Walters, "Gambler: Secrets from a Life at Risk", Chapter 22 ("Advanced Master Class"),
 * "S and W Factors for 2022 NFL Season", read from the user's screen recording of the pages
 * (2 Dec 2026). The book says these are end-of-2022-23 values and are re-evaluated every year,
 * so they describe 2022, not the seasons we backtest. NFL only: never apply to another sport.
 *
 * Units: "5 factor points equal 1 point-spread point", so S and W table values are divided by 5.
 * E-factors are stated directly in points (0.2 each) and quarterback W-factors at 0.15 points each.
 * Where the table label leaves the affected games ambiguous, the entry is "book-interpreted" and
 * the note says how we apply it.
 */
const S=(key:string,label:string,units:number|null,beneficiary:FactorEntry["beneficiary"],verification:FactorEntry["verification"]="book-verified",note?:string):FactorEntry=>
 ({key,family:"S",label,units,beneficiary,verification,...(note?{note}:{})});
const W=(key:string,label:string,units:number|null,beneficiary:FactorEntry["beneficiary"],verification:FactorEntry["verification"]="book-verified",note?:string):FactorEntry=>
 ({key,family:"W",label,units,beneficiary,verification,...(note?{note}:{})});

export const NFL_BOOK_2022:CoefficientSet={
 id:"walters-book-nfl-2022",version:"1.0.0",sport:"NFL",season:"2022-23",origin:"book",verification:"book-verified",
 source:"Billy Walters, Gambler (2023), ch. 22, 'S and W Factors for 2022 NFL Season' and surrounding text",
 pointsPerUnit:{S:0.2,W:0.2,E:0.2},
 factors:[
  // Turf
  S("turf_same","Home and visitor have same turf",1,"visitor"),
  S("turf_opposite","Home and visitor have opposite turf",1,"home"),
  // Division / conference
  S("division_same","Home and visitor are in the same division",1,"visitor"),
  S("conference_different","Home and visitor from different conferences",1,"home"),
  // Schedule
  S("home_thursday_night","Home team Thursday night",2,"home"),
  S("off_thursday_night","Teams coming off Thursday night",0,"team"),
  S("home_sunday_night","Home team Sunday night",4,"home"),
  S("home_monday_night","Home team Monday night",2,"home"),
  S("home_off_mnf_home","Home team coming off Monday night and home",0,"opponent","book-interpreted","Read as: team at home this week whose previous game was a Monday-night HOME game."),
  S("home_off_mnf_away","Home team coming off Monday night and away",4,"opponent","book-interpreted","Read as: team at home this week whose previous game was a Monday-night ROAD game."),
  S("away_off_mnf_home","Away team coming off Monday night and home",6,"opponent","book-interpreted","Read as: team on the road this week whose previous game was a Monday-night HOME game."),
  S("away_off_mnf_away","Away team coming off Monday night and away",8,"opponent","book-interpreted","Read as: team on the road this week whose previous game was a Monday-night ROAD game."),
  S("home_saturday_night","Home team Saturday night",0,"home"),
  S("third_away_in_four","3rd away game in four games",2,"home","book-interpreted","Applied when the visitor is playing its 3rd road game in its last 4 games (this one included)."),
  S("off_home_overtime","Team coming off home overtime game",4,"opponent"),
  S("off_away_overtime","Team coming off away overtime game",2,"opponent"),
  // Bye
  S("bye_below_average","Below-average team coming off bye",4,"team"),
  S("bye_below_average_away","Below-average team coming off bye and away",5,"team"),
  S("bye_average","Average team coming off bye",5,"team"),
  S("bye_average_away","Average team coming off bye and away",6,"team"),
  S("bye_great","Great team coming off bye",7,"team"),
  S("bye_great_away","Great team coming off bye and away",8,"team"),
  // Playoffs / Super Bowl
  S("playoff_bye","Bye in the playoffs",1,"home"),
  S("sb_winner_first_game","Winner of Super Bowl, first game of next season",4,"team"),
  S("sb_winner_first_four","Winner of Super Bowl, first four games of next season",2,"team","book-interpreted","Applied to games 2-4; game 1 uses the first-game value (not stacked)."),
  S("sb_loser_first_game","Loser of Super Bowl, first game of next season",4,"opponent"),
  S("sb_loser_first_four","Loser of Super Bowl, first four games of next season",2,"opponent","book-interpreted","Applied to games 2-4; game 1 uses the first-game value (not stacked)."),
  // Travel distance
  S("travel_2000_miles","Visitor travels 2,000+ miles",1,"home","book-interpreted","Great-circle stadium distance; the book row reads '2000 plus miles +1 Home'."),
  S("local_tb_jac_mia","TB/Jac/Mia",1,"visitor"),
  S("local_dal_hou","Dal/Hou",1,"visitor"),
  S("local_atl_car","Atl/Car",1,"visitor"),
  S("local_lar_lac","LAR/LAC",2,"visitor"),
  S("local_lv_la","LV/LA",1,"visitor"),
  S("local_ind_cin","Ind/Cin",1,"visitor"),
  S("local_northeast","Phl/NYG, NYJ, WAS, NE, Bal, Buf (any combination except the pairs listed separately)",1,"visitor"),
  S("local_nyg_nyj","NYG/NYJ",2,"visitor"),
  S("local_bal_was","Bal/Was",2,"visitor"),
  S("local_chi_gb","Chi/GB",1,"visitor"),
  // Time zones
  S("tz_10am_west","10:00 a.m. games: penalize West teams",2,"opponent","book-interpreted","A Pacific-time visitor in a 1:00 p.m. ET kickoff in the Eastern zone."),
  S("tz_10am_mountain","10:00 a.m. games: penalize Mountain teams",1,"opponent","book-interpreted","A Mountain-time visitor in a 1:00 p.m. ET kickoff in the Eastern zone."),
  S("tz_night_east","Night games: penalize East teams",6,"opponent","book-interpreted","An Eastern-time visitor in a night game (8 p.m. ET or later) in the Pacific zone."),
  S("tz_night_central","Night games: penalize Central teams",3,"opponent","book-interpreted","A Central-time visitor in a night game in the Pacific zone."),
  S("tz_night_mountain","Night games: penalize Mountain teams",1,"opponent","book-interpreted","A Mountain-time visitor in a night game in the Pacific zone."),
  S("second_road_2tz","Teams playing second consecutive game at least 2 time zones away",2,"home","book-interpreted","Visitor's previous game was also on the road at least two time zones from its home."),
  // Bounce back
  S("bounce_19","Team lost previous game by 19+ points",2,"team","book-verified","Not stacked with the 29+ row: the larger applies."),
  S("bounce_29","Team lost previous game by 29+ points",4,"team"),
  // Matchups (variable)
  S("matchup","Offensive and defensive matchups, injuries",null,null,"book-verified","'Variable' in the book: needs matchup scouting; not modelled."),
  // W-factors: warm team to a cold outdoor environment
  W("warm_cold_35","Warm team to cold outdoors, 35°F",0.25,"home"),
  W("warm_cold_30","Warm team to cold outdoors, 30°F",0.5,"home"),
  W("warm_cold_25","Warm team to cold outdoors, 25°F",0.75,"home"),
  W("warm_cold_20","Warm team to cold outdoors, 20°F",1.0,"home"),
  W("warm_cold_15","Warm team to cold outdoors, 15°F",1.25,"home"),
  W("warm_cold_10","Warm team to cold outdoors, 10°F or below",1.75,"home"),
  // W-factors: cold dome team to a cold outdoor environment
  W("dome_cold_30_20","Cold dome team to cold outdoors, 30-20°F",0.25,"home"),
  W("dome_cold_20_10","Cold dome team to cold outdoors, 20-10°F",0.5,"home"),
  W("dome_cold_10_5","Cold dome team to cold outdoors, 10-5°F",0.75,"home"),
  W("rain","Rain",0.25,"visitor"),
  W("hard_rain","Hard rain",0.75,"visitor"),
  W("snow","Snow",null,null,"book-verified","'Variable' in the book."),
  W("heavy_wind","Heavy wind",null,null,"book-verified","'Variable' in the book."),
  // Quarterback W-factors: stated in points, per W assigned to a quarterback for a condition.
  {key:"qb_w",family:"W",label:"Quarterback W-factor (per W assigned for a condition)",units:1,beneficiary:"team",verification:"book-verified",pointsPerUnit:0.15,
   note:"Per-quarterback assignments (e.g. +1 W hot weather, -1 W cold) are Walters' own and are not published; needs our own QB condition data."},
  // E-factors: 0.2 points each. The book lists the situations but not which side gains.
  {key:"e_lost_two_in_row",family:"E",label:"One team has lost two games in a row",units:1,beneficiary:null,verification:"book-verified",
   note:"Each E-factor is worth 0.2 points. Direction not stated: book mode does not apply it; fitted mode learns the sign."},
  {key:"e_playoff_possibilities",family:"E",label:"One team has playoff possibilities and the other does not",units:1,beneficiary:null,verification:"book-verified",note:"Direction not stated; needs standings history."},
  {key:"e_coaching_movement",family:"E",label:"Coaching movements",units:1,beneficiary:null,verification:"book-verified",note:"Needs coaching-change data."},
  {key:"e_player_movement",family:"E",label:"Player movements",units:1,beneficiary:null,verification:"book-verified",note:"Needs transaction data."},
  {key:"e_game_importance",family:"E",label:"Relative importance of the game for each team",units:1,beneficiary:null,verification:"book-verified",note:"Needs schedule-meaning judgement."},
  {key:"e_results_history",family:"E",label:"Results history",units:1,beneficiary:null,verification:"book-verified",note:"Not specified further in the book."}
 ],
 notes:[
  "Book: in 2022-23 Walters assigned 0 to 18 S-factor points per team per week, average 3.2 (0.64 points).",
  "Book: S/W/E factors adjust the power ratings for the specific game; the new rating is then compared with the posted spread.",
  "Book: these are end-of-2022-23 values; Walters re-evaluates them every year (upgrading, downgrading or eliminating factors)."
 ]
};

/** Worked examples printed in the chapter, used as regression tests. */
export const BOOK_RATING_EXAMPLES={
 bearsVikings:{bears:{rating:10,injury:3.5,score:27},vikings:{rating:4,injury:1.7,score:20},
  neutral:{bearsTgp:12.8,vikingsTgp:1.2,bearsNew:10.28,vikingsNew:3.72},
  bearsHomeHfa2:{bearsTgp:10.8,vikingsTgp:3.2,bearsNew:10.08,vikingsNew:3.92}},
 /** The chapter's six-row table: team rating, team injuries, opponent rating, opponent injuries, net score -> TGP, new rating. */
 table:[
  {rating:8,injuries:4.7,oppRating:-4.2,oppInjuries:6.5,net:14,tgp:8.0,next:8.0},
  {rating:6.2,injuries:3.5,oppRating:9.0,oppInjuries:1.8,net:-10,tgp:0.7,next:5.65},
  {rating:-4.5,injuries:3.8,oppRating:11,oppInjuries:5.1,net:-8,tgp:1.7,next:-3.88},
  {rating:7.6,injuries:4.1,oppRating:2.1,oppInjuries:3.8,net:7,tgp:9.4,next:7.78},
  {rating:-2.8,injuries:1.9,oppRating:6.4,oppInjuries:2.8,net:-21,tgp:-15.5,next:-4.07},
  {rating:5.0,injuries:5.4,oppRating:7.6,oppInjuries:2.9,net:11,tgp:21.1,next:6.61}
 ],
 /** 2021 -> 2022 New York Giants off-season example. */
 giants2022:{start:-7,draft:2.0,coaching:1.6,additions:1.8,development:2.2,departures:-3.9,expected:-3.3}
} as const;

/**
 * Key numbers: "chance of hitting point spread" for the favorite, from the chapter's text. The
 * table page with rows 1-17 is not in the recording, so only the values the text states are here.
 * Rows 2, 9, 10, 12, 14-17 and 19-24 are missing (row 18 = 3%; rows 21 and 24 show no value).
 */
export const BOOK_KEY_NUMBER_PERCENT:Readonly<Record<number,number>>={1:3,3:8,4:3,5:3,6:5,7:6,8:3,18:3};
export const BOOK_KEY_NUMBER_NOTES=[
 "Book: 3 carries 8% - more than 11, 12 and 13 combined (6% total).",
 "Book: values are rounded for presentation (3.5 -> 4, 3.4 -> 3).",
 "Recording gap: the table rows for 1-17 (chance %, dollar value of buying a half point, bet-size value) are not visible."
];
/** Star system: minimum percentage differential for each play strength (book table). */
export const BOOK_STARS:ReadonlyArray<{minPercent:number;stars:number}>=[
 {minPercent:5.5,stars:0.5},{minPercent:7,stars:1},{minPercent:9,stars:1.5},{minPercent:11,stars:2},{minPercent:13,stars:2.5},{minPercent:15,stars:3}];
/** "How changes in bet price affect implicit spread": posted spread and price -> equivalent spread at -110. */
export const BOOK_IMPLIED_SPREAD:ReadonlyArray<{equivalent:number;quotes:ReadonlyArray<{spread:number;price:number}>}>=[
 {equivalent:2.625,quotes:[{spread:2.5,price:-115},{spread:3,price:105}]},
 {equivalent:2.75,quotes:[{spread:2.5,price:-120},{spread:3,price:100}]},
 {equivalent:2.875,quotes:[{spread:2.5,price:-125},{spread:3,price:-105}]},
 {equivalent:3,quotes:[{spread:3,price:-110}]},
 {equivalent:3.125,quotes:[{spread:3,price:-115},{spread:3.5,price:105}]},
 {equivalent:3.25,quotes:[{spread:3,price:-120},{spread:3.5,price:100}]},
 {equivalent:3.375,quotes:[{spread:3,price:-125},{spread:3.5,price:-105}]},
 {equivalent:6.75,quotes:[{spread:7,price:100},{spread:6.5,price:-115}]},
 {equivalent:6.875,quotes:[{spread:7,price:-105},{spread:6.5,price:-120}]},
 {equivalent:7,quotes:[{spread:7,price:-110}]},
 {equivalent:7.25,quotes:[{spread:7.5,price:100},{spread:7,price:-115}]},
 {equivalent:7.375,quotes:[{spread:7.5,price:-105},{spread:7,price:-120}]}
];
/**
 * "Moneyline vs. the spread": moneyline equivalent of laying/taking N points at -110/-110.
 * Favorite prices are negative, dog prices positive. The 1-point row is printed "+116 / -104";
 * we read it as favorite -116, dog -104 (consistent with the 1.5 row, -123 / +102). Verify.
 */
export const BOOK_MONEYLINE_EQUIVALENT:ReadonlyArray<{points:number;favorite:number;dog:number}>=[
 [1,116,-104],[1.5,123,102],[2,130,108],[2.5,137,113],[3,170,141],[3.5,197,163],[4,210,174],[4.5,222,184],[5,237,196],[5.5,252,208],
 [6,277,229],[6.5,299,247],[7,335,277],[7.5,368,305],[8,397,328],[8.5,427,353],[9,441,365],[9.5,456,377],[10,510,422],[10.5,561,464],
 [11,595,492],[11.5,631,522],[12,657,543],[12.5,681,564],[13,730,604],[13.5,781,646],[14,904,748],[14.5,1024,847],[15,1086,898],
 [15.5,1147,949],[16,1223,1012],[16.5,1300,1076],[17,1418,1173],[17.5,1520,1257],[18,1664,1377],[18.5,1803,1492],[19,1985,1642],
 [19.5,2182,1805],[20,2390,1977]
].map(([points,f,d])=>({points,favorite:-Math.abs(f),dog:points===1?d:Math.abs(d)}));
/** Player-value facts stated in the chapter (Walters' 2022-23 database). Used to sanity-check our own values. */
export const BOOK_PLAYER_VALUES={
 nonQbAtLeast0_10:991,nonQbAbove0_25:612,nonQbNonZeroAverage:0.63,
 rankedQbs:67,qbMin:6.0,qbMax:9.5,qbAverage:7.74,
 bestNonQbRange:[2.5,3],
 /** Cluster ("stack") injuries: two top receivers 2.5 + 1.5 "may be worth 50 percent more, or 6 points"; a defensive lineman "might only add 40 percent". */
 clusterExamples:{receivers:1.5,defensiveLine:1.4},
 clusterPositions:["WR","TE","DL","OL","DB","LB","RB"],
 /** Status guidance: out = won't play; doubtful = significantly less than 50%; questionable = fifty-fifty. */
 statusPlayProbability:{out:0,questionable:0.5}
} as const;
