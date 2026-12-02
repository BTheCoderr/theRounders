import test from "node:test";
import assert from "node:assert/strict";
import {runRatings,calibrateAlpha,homeEdge,updatePair,trueGamePerformance} from "../lib/engine/walters/ratings.ts";
import {WALTERS_CONFIG,validateConfig,WALTERS_MODEL,HYBRID_MODEL,WALTERS_FITTED_MODEL} from "../lib/engine/walters/config.ts";
import {fitWalters} from "../lib/engine/walters/model.ts";
import {fairMoneyline,impliedProbability,noVig,expectedValue,fairSpread,clvPoints,clvProbability,winProbability,marginFromProbability,modelVsMarket,settleMoneyline} from "../lib/engine/walters/market.ts";
import {bouncebackDifference,buildLastGames,shortWeekRoadSpot,weatherFeature,strengthOfSchedule} from "../lib/engine/walters/adjustments.ts";
import {compareModels} from "../lib/engine/walters/compare.ts";
import {fitMarginModel,SHADOW_MODELS,CANDIDATE_MODELS,ALL_MODELS,isModelId} from "../lib/engine/models.ts";
import {BOOK_RATING_EXAMPLES,NFL_BOOK_2022} from "../lib/engine/walters/coefficients/nflBook2022.ts";
import {bookSetFor,validateCoefficientSet,assertSport,entryPoints} from "../lib/engine/walters/coefficients/index.ts";
import {applyOffseason,offseasonLookup,validateOffseason} from "../lib/engine/walters/offseason.ts";
import {buildTeamLogs,easternClock} from "../lib/engine/walters/factors/context.ts";
import {sFactors,wFactors,eFactors,bookPoints,groupFeatures,FACTOR_GROUPS} from "../lib/engine/walters/factors/index.ts";
import {canonicalNflName,miles,nflTeam,venueOf} from "../lib/engine/walters/factors/nflTeams.ts";
import {teamInjuryDeduction,injuryLookup,validatePlayerValue,PLAYER_CONFIG} from "../lib/engine/walters/players.ts";
import {differentialPercent,stars,impliedSpread,moneylineEquivalent,marginDistribution,compareWithBook,pointValues} from "../lib/engine/walters/keyNumbers.ts";

const g=(date,home,away,hs,as,neutral=false)=>({date,home,away,homeScore:hs,awayScore:as,neutral});
const near=(a,b,eps=1e-9)=>Math.abs(a-b)<eps;

// ---------- 1. Power ratings: the verified Chapter 22 formula ----------
test("book regression: Bears 27 Vikings 20 on a neutral field",()=>{
 const {bears,vikings,neutral}=BOOK_RATING_EXAMPLES.bearsVikings;
 const u=updatePair({margin:bears.score-vikings.score,homePrev:bears.rating,awayPrev:vikings.rating,homeInjury:bears.injury,awayInjury:vikings.injury,hfa:2,neutral:true});
 assert.ok(near(u.homeTgp,neutral.bearsTgp)&&near(u.awayTgp,neutral.vikingsTgp),`TGP ${u.homeTgp} / ${u.awayTgp}`);
 assert.ok(near(u.homeNew,neutral.bearsNew)&&near(u.awayNew,neutral.vikingsNew),`new ${u.homeNew} / ${u.awayNew}`);
});
test("book regression: Bears at home with a home field advantage of 2",()=>{
 const {bears,vikings,bearsHomeHfa2:x}=BOOK_RATING_EXAMPLES.bearsVikings;
 const u=updatePair({margin:7,homePrev:bears.rating,awayPrev:vikings.rating,homeInjury:bears.injury,awayInjury:vikings.injury,hfa:2,neutral:false});
 assert.ok(near(u.homeTgp,x.bearsTgp)&&near(u.awayTgp,x.vikingsTgp));
 assert.ok(near(u.homeNew,x.bearsNew)&&near(u.awayNew,x.vikingsNew));
 // The same game through the full rating pass, with injury lookups and the 0.10 weight.
 const cfg={...WALTERS_CONFIG.NFL};
 const pass=(neutral)=>{const seed=new Map([["Chicago Bears",10],["Minnesota Vikings",4]]);
  // Seed pre-game ratings by an off-season lookup on an empty map: run a game whose prior ratings are set directly.
  const st=runRatings([g("2022-10-02T17:00:00Z","Chicago Bears","Minnesota Vikings",27,20,neutral)],"NFL",cfg,0.10,2,
   t=>t==="Chicago Bears"?3.5:1.7,undefined,undefined,n=>n);
  return {st,seed};};
 // With zero starting ratings the formula still holds term by term:
 const {st}=pass(false);
 assert.ok(near(st.ratings.get("Chicago Bears"),0.1*trueGamePerformance(7,0,3.5,1.7,2)));
 assert.ok(near(st.ratings.get("Minnesota Vikings"),0.1*trueGamePerformance(-7,0,1.7,3.5,-2)));
});
test("book regression: the chapter's six-row rating table",()=>{
 for(const row of BOOK_RATING_EXAMPLES.table){
  const tgp=trueGamePerformance(row.net,row.oppRating,row.injuries,row.oppInjuries,0);
  assert.ok(near(tgp,row.tgp,1e-9),`TGP ${tgp} vs ${row.tgp}`);
  assert.ok(near(0.9*row.rating+0.1*tgp,row.next,1e-9),`new ${0.9*row.rating+0.1*tgp} vs ${row.next}`);
 }
});
test("both teams update from pre-game ratings, not sequentially",()=>{
 const u=updatePair({margin:10,homePrev:5,awayPrev:-5,homeInjury:0,awayInjury:0,hfa:0,neutral:true});
 // Visitor uses the home team's PRE-game 5, not its new rating.
 assert.ok(near(u.awayTgp,-10+5)&&near(u.awayNew,0.9*-5+0.1*-5));
 assert.ok(near(u.homeTgp,10-5)&&near(u.homeNew,0.9*5+0.1*5));
 // Ratings are zero-sum around 0 when there are no injuries and no home edge.
 assert.ok(near(u.homeNew+u.awayNew,0));
});
test("off-season: the book's 2021-22 Giants example and validation",()=>{
 const x=BOOK_RATING_EXAMPLES.giants2022;
 const adj=[{category:"draft",points:x.draft},{category:"coaching",points:x.coaching},{category:"additions",points:x.additions},{category:"development",points:x.development},{category:"departures",points:x.departures}];
 assert.ok(near(applyOffseason(x.start,adj),x.expected,1e-9));
 assert.equal(validateOffseason({team:"NYG",season:2022,category:"departures",points:3.9}),"departures must be zero or negative");
 // Through the rating pass: supplied adjustments replace regression for that team and season.
 const lookup=offseasonLookup(adj.map(a=>({team:"New York Giants",season:2022,...a})));
 const st=runRatings([g("2021-10-03T17:00:00Z","New York Giants","Dallas Cowboys",0,70),g("2022-09-11T17:00:00Z","Tennessee Titans","Buffalo Bills",20,20)],"NFL",
  WALTERS_CONFIG.NFL,0.10,0,undefined,undefined,lookup);
 assert.ok(near(st.ratings.get("New York Giants"),-7+3.7,1e-9));
 assert.ok(near(st.ratings.get("Dallas Cowboys"),7*WALTERS_CONFIG.NFL.seasonCarry,1e-9),"teams without adjustments regress");
});

// ---------- 2. Configuration and coefficient sets ----------
test("configuration validation and versioned coefficient sets",()=>{
 for(const [s,c] of Object.entries(WALTERS_CONFIG))assert.deepEqual(validateConfig(c),[],s);
 assert.ok(validateConfig({...WALTERS_CONFIG.NFL,updateWeight:1.2}).length>0);
 assert.equal(WALTERS_CONFIG.NFL.updateWeight,0.10);assert.equal(WALTERS_CONFIG.NFL.calibrateUpdateWeight,false);
 assert.equal(WALTERS_CONFIG.NBA.calibrateUpdateWeight,true,"the NBA fits its own weight");
 assert.deepEqual(validateCoefficientSet(NFL_BOOK_2022),[]);
 assert.equal(NFL_BOOK_2022.sport,"NFL");assert.equal(NFL_BOOK_2022.origin,"book");assert.match(NFL_BOOK_2022.version,/^\d+\.\d+\.\d+$/);
 // NFL book factors never reach the NBA.
 assert.equal(bookSetFor("NBA"),null);
 assert.throws(()=>assertSport(NFL_BOOK_2022,"NBA"));
 assert.equal(WALTERS_CONFIG.NBA.factorMode,"off");
 // Broken sets are caught.
 assert.ok(validateCoefficientSet({...NFL_BOOK_2022,origin:"rounders"}).some(e=>e.includes("book verification")));
 assert.ok(validateCoefficientSet({...NFL_BOOK_2022,version:"1"}).length>0);
 assert.ok(validateCoefficientSet({...NFL_BOOK_2022,factors:[...NFL_BOOK_2022.factors,NFL_BOOK_2022.factors[0]]}).some(e=>e.includes("duplicate")));
 // Units: 5 S-factor points = 1 spread point; QB W = 0.15; E = 0.2.
 const f=k=>NFL_BOOK_2022.factors.find(x=>x.key===k);
 assert.ok(near(entryPoints(NFL_BOOK_2022,f("home_sunday_night")),0.8));
 assert.ok(near(entryPoints(NFL_BOOK_2022,f("away_off_mnf_away")),1.6));
 assert.ok(near(entryPoints(NFL_BOOK_2022,f("qb_w")),0.15));
 assert.ok(near(entryPoints(NFL_BOOK_2022,f("e_lost_two_in_row")),0.2));
 assert.equal(entryPoints(NFL_BOOK_2022,f("snow")),null);
});

// ---------- 3. Situational factors ----------
test("S-factors from the Chapter 22 table",()=>{
 const games=[
  g("2025-09-07T17:00:00Z","Seattle Seahawks","Arizona Cardinals",10,40),      // SEA loses by 30
  g("2025-09-09T00:15:00Z","Dallas Cowboys","Philadelphia Eagles",20,17),     // Monday night (ET), PHI away
  g("2025-09-14T17:00:00Z","Kansas City Chiefs","Denver Broncos",24,20)
 ];
 const logs=buildTeamLogs(games,canonicalNflName),tier=()=>"average";
 const keys=(h,a,d,n=false)=>sFactors({logs,tier},h,a,Date.parse(d),n).map(x=>`${x.key}:${x.situation}>${x.receiver}`).sort();
 // Seattle at Miami, Sunday 1pm ET: 2,000+ miles; 10am body clock for a Pacific team; bounce back 29+; different divisions, same... conference differs.
 const k1=keys("Miami Dolphins","Seattle Seahawks","2025-09-14T17:00:00Z");
 assert.ok(k1.includes("travel_2000_miles:away>home"));assert.ok(k1.includes("tz_10am_west:away>home"));
 assert.ok(k1.includes("bounce_29:away>away"));assert.ok(k1.includes("conference_different:home>home"));
 // Super Bowl LX winner (Seattle) in its first game of 2026.
 const k0=keys("Seattle Seahawks","New York Giants","2026-09-13T20:25:00Z");
 assert.ok(k0.includes("sb_winner_first_game:home>home"));
 // Eagles played Monday night on the road, now away again: +8 to the opponent.
 const k2=keys("New York Giants","Philadelphia Eagles","2025-09-14T17:00:00Z");
 assert.ok(k2.includes("away_off_mnf_away:away>home"));assert.ok(k2.includes("division_same:away>away"));
 assert.ok(k2.some(k=>k.startsWith("local_northeast")));
 // Local pairs take their own row: Jets at Giants.
 assert.ok(keys("New York Giants","New York Jets","2025-09-14T17:00:00Z").includes("local_nyg_nyj:away>away"));
 // Home team Sunday night; an Eastern team at a Pacific venue at night.
 const k3=keys("Los Angeles Chargers","Miami Dolphins","2025-09-22T00:20:00Z");
 assert.ok(k3.includes("home_sunday_night:home>home")&&k3.includes("tz_night_east:away>home"));
 // Bye: Kansas City last played 9/14; next on 9/28.
 assert.ok(keys("Kansas City Chiefs","Las Vegas Raiders","2025-09-28T20:25:00Z").includes("bye_average:home>home"));
 assert.ok(keys("Las Vegas Raiders","Kansas City Chiefs","2025-09-28T20:25:00Z").includes("bye_average_away:away>away"));
 // Neutral sites get no travel, local or time-zone rows.
 assert.ok(!keys("Miami Dolphins","Seattle Seahawks","2025-09-14T17:00:00Z",true).some(k=>k.startsWith("travel")||k.startsWith("tz_")));
 // Points: book values / 5, credited to the receiver (home minus away).
 const hits=sFactors({logs,tier},"Miami Dolphins","Seattle Seahawks",Date.parse("2025-09-14T17:00:00Z"),false);
 const p=bookPoints(hits,NFL_BOOK_2022);
 const expect=(1+2+1)/5-4/5;   // travel +1 home, 10am +2 home, conference +1 home; bounce 29 +4 to Seattle
 assert.ok(near(p.net,expect),`net ${p.net} vs ${expect}`);
});
test("time and venue helpers: Eastern clock, relocations, distances",()=>{
 const c=easternClock(Date.parse("2025-09-09T00:15:00Z"));assert.equal(c.dow,1);assert.equal(c.hour,20);
 assert.equal(easternClock(Date.parse("2001-10-07T04:00:00Z")).timeKnown,false);
 assert.equal(canonicalNflName("Oakland Raiders"),"Las Vegas Raiders");assert.equal(canonicalNflName("Washington Redskins"),"Washington Commanders");
 assert.equal(venueOf(nflTeam("Las Vegas Raiders"),2019).zone,"PT");assert.equal(venueOf(nflTeam("Las Vegas Raiders"),2021).roof,"dome");
 const d=miles(venueOf(nflTeam("SEA"),2025),venueOf(nflTeam("MIA"),2025));assert.ok(d>2600&&d<2800,"SEA-MIA "+d);
});
test("W-factors need weather; E-factors have no book direction",()=>{
 const t=Date.parse("2025-12-21T18:00:00Z");
 assert.deepEqual(wFactors("Green Bay Packers","Miami Dolphins",t,false,null),[]);
 const w=wFactors("Green Bay Packers","Miami Dolphins",t,false,{temperatureF:12,precipitation:"rain",windMph:5});
 assert.deepEqual(w.map(x=>x.key).sort(),["rain","warm_cold_15"]);
 assert.deepEqual(wFactors("Green Bay Packers","Detroit Lions",t,false,{temperatureF:8,precipitation:"none",windMph:5}).map(x=>x.key),["dome_cold_10_5"]);
 assert.deepEqual(wFactors("Detroit Lions","Miami Dolphins",t,false,{temperatureF:8,precipitation:"rain",windMph:5}),[],"indoor venue");
 const bp=bookPoints(w,NFL_BOOK_2022);assert.ok(near(bp.net,1.25/5-0.25/5));
 // E: lost two in a row (only one team) -> unscored in book mode, signed feature in fitted mode.
 const logs=buildTeamLogs([g("2025-09-07T17:00:00Z","Chicago Bears","Detroit Lions",10,20),g("2025-09-14T17:00:00Z","Green Bay Packers","Chicago Bears",30,3)],canonicalNflName);
 const e=eFactors(logs,"Chicago Bears","Minnesota Vikings",Date.parse("2025-09-21T17:00:00Z"));
 assert.deepEqual(e,[{key:"e_lost_two_in_row",situation:"home",receiver:null}]);
 assert.equal(bookPoints(e,NFL_BOOK_2022).net,0);assert.deepEqual(bookPoints(e,NFL_BOOK_2022).unscored,["e_lost_two_in_row"]);
 const x=groupFeatures(e,NFL_BOOK_2022);assert.equal(x[FACTOR_GROUPS.indexOf("e_lost_two")],1);
});

// ---------- 4. Player impact ----------
test("player impact: replacement value, status, clusters, QB checks, no leakage",()=>{
 const V=(id,team,pos,value,repl,isQB=false)=>({playerId:id,name:id,team,position:pos,value,replacementValue:repl,isQB,validFrom:"2025-08-01",source:"test",verification:"rounders-assumption"});
 const R=(id,team,status,at)=>({playerId:id,team,status,reportedAt:at,source:"test"});
 const values=[V("wirfs","TB","OT",1.3,0.3),V("wr1","TB","WR",2.5,0),V("wr2","TB","WR",1.5,0),V("qb","TB","QB",7.7,5.0,true),V("de","TB","DE",2.5,0.5)];
 const kick="2025-10-12T17:00:00Z";
 // Book example: Wirfs out, backup worth 0.3 -> 1.0 point lost.
 assert.equal(teamInjuryDeduction("TB",kick,values,[R("wirfs","TB","out","2025-10-10T20:00:00Z")]).points,1);
 // Questionable is a coin flip (book): half the net value.
 assert.equal(teamInjuryDeduction("TB",kick,values,[R("qb","TB","questionable","2025-10-10T20:00:00Z")]).points,1.35);
 // Two top receivers out: 2.5 + 1.5 = 4 -> "50 percent more, or 6 points".
 assert.equal(teamInjuryDeduction("TB",kick,values,[R("wr1","TB","out","2025-10-10T20:00:00Z"),R("wr2","TB","out","2025-10-10T20:00:00Z")]).points,6);
 // A report published after kickoff never affects that game; the latest earlier report wins.
 const reports=[R("de","TB","out","2025-10-12T18:00:00Z"),R("wirfs","TB","out","2025-10-09T20:00:00Z"),R("wirfs","TB","active","2025-10-11T20:00:00Z")];
 assert.equal(teamInjuryDeduction("TB",kick,values,reports).points,0);
 const look=injuryLookup(values,reports);assert.equal(look("TB",g(kick,"TB","NO",0,0)),0);
 assert.equal(look("TB",g("2025-10-19T17:00:00Z","TB","NO",0,0)),2,"the later report counts for the next game");
 // Values must exist before the game, and QB values are checked against the book's range.
 assert.equal(teamInjuryDeduction("TB","2025-07-01T17:00:00Z",values,[R("wirfs","TB","out","2025-06-30T00:00:00Z")]).points,0);
 assert.match(validatePlayerValue(V("x","TB","QB",12,5,true)),/maximum/);assert.equal(validatePlayerValue(values[3]),null);
 assert.equal(PLAYER_CONFIG.missProbability.questionable,0.5);
});

// ---------- 5. Key numbers, stars, prices ----------
test("point values and stars reproduce the book's examples",()=>{
 assert.equal(differentialPercent(7.5,4.5),14);           // 5 + 6 + 7 = 3 + 5 + 6
 assert.equal(stars(14),2.5);                              // "nearly a three-star bet"
 assert.equal(differentialPercent(4,2.5),9.5);            // all of 3, half of 4
 assert.equal(stars(9.5),1.5);                             // "a 1.5-star bet"
 assert.equal(differentialPercent(1.5,-1.5),3);           // crossing 0 deducts the value of 1
 assert.equal(stars(3),0);
 assert.equal(differentialPercent(4.5,3.25),5);           // quarter of 3 + all of 4
 assert.deepEqual(impliedSpread(3,-120),{spread:3.25,fromBook:true});
 assert.deepEqual(impliedSpread(-7,100),{spread:-6.75,fromBook:true});
 assert.deepEqual(impliedSpread(4,-120),{spread:4,fromBook:false});
 assert.deepEqual(moneylineEquivalent(3),{points:3,favorite:-170,dog:141});
 assert.deepEqual(moneylineEquivalent(1),{points:1,favorite:-116,dog:-104});
 // Missing book rows come from a labelled fallback, never invented.
 const pv=pointValues({2:4.1});assert.equal(pv.source(2),"rounders-fitted");assert.equal(pv.source(3),"book");assert.equal(pv.source(9),"none");
});
test("margin distribution by era excludes 0-0 placeholders and uses a pre-game favorite",()=>{
 const games=[g("2001-10-07T04:00:00Z","A","B",0,0),g("2010-10-03T17:00:00Z","A","B",24,21),g("2010-10-10T17:00:00Z","A","B",17,20),g("2016-10-02T17:00:00Z","A","B",27,20)];
 const d=marginDistribution(games,()=>1);
 assert.equal(d[0].games,2);assert.equal(d[0].either[3],100);assert.equal(d[0].favorite[3],50);
 assert.equal(d[1].games,1);assert.equal(d[1].favorite[7],100);
 const cmp=compareWithBook(d[1]);assert.deepEqual(cmp.find(x=>x.number===7),{number:7,bookFavoritePercent:6,favoritePercent:100,eitherTeamPercent:100});
});

// ---------- 6. The model ----------
function nflLeague(seasons=3){
 let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const teams=["Buffalo Bills","Miami Dolphins","New England Patriots","New York Jets","Baltimore Ravens","Cincinnati Bengals","Cleveland Browns","Pittsburgh Steelers",
  "Houston Texans","Indianapolis Colts","Jacksonville Jaguars","Tennessee Titans","Denver Broncos","Kansas City Chiefs","Las Vegas Raiders","Los Angeles Chargers",
  "Dallas Cowboys","New York Giants","Philadelphia Eagles","Washington Commanders","Chicago Bears","Detroit Lions","Green Bay Packers","Minnesota Vikings",
  "Atlanta Falcons","Carolina Panthers","New Orleans Saints","Tampa Bay Buccaneers","Arizona Cardinals","Los Angeles Rams","San Francisco 49ers","Seattle Seahawks"];
 const r=Object.fromEntries(teams.map(t=>[t,(rnd()-0.5)*14]));const out=[];
 for(let s=0;s<seasons;s++){const start=Date.UTC(2022+s,8,11,17);
  for(let w=0;w<17;w++){const sh=[...teams].sort(()=>rnd()-0.5);
   for(let i=0;i<32;i+=2){const m=r[sh[i]]-r[sh[i+1]]+1.8+(rnd()-0.5)*26;const hs=Math.max(0,Math.round(22+m/2)),as=Math.max(0,Math.round(22-m/2));
    const t=start+w*7*86400000+(i===0?7.25*3600000:i===2?31.25*3600000:0);   // one Sunday-night and one Monday-night game a week
    out.push(g(new Date(t).toISOString(),sh[i],sh[i+1],hs,as));}}}
 return {games:out,r};
}
test("NFL fit: book factors in book mode, fitted scales in fitted mode, nothing from the future",()=>{
 const {games}=nflLeague(3);const at=new Date(Date.parse(games.at(-1).date)+86400000);
 const f=fitWalters(games,"NFL",at);
 assert.equal(f.alpha,0.10);assert.equal(f.factorMode,"book");
 assert.ok(f.diagnostics.sUnitsPerTeamGame>0,"S-factors fire on real team names");
 const sit=f.situational("Miami Dolphins","Seattle Seahawks",false,new Date(at.getTime()+3*86400000+17*3600000-at.getUTCHours()*3600000).toISOString());
 assert.ok(Number.isFinite(sit));
 const ff=fitWalters(games,"NFL",at,undefined,WALTERS_CONFIG.NFL,{factorMode:"fitted"});
 assert.equal(ff.factorMode,"fitted");assert.deepEqual(Object.keys(ff.coefficients),FACTOR_GROUPS.map(x=>"factor:"+x));
 const later=fitWalters([...games,g(new Date(at.getTime()+3*86400000).toISOString(),"Miami Dolphins","Seattle Seahawks",50,0)],"NFL",at);
 assert.equal(later.predict("Miami Dolphins","Seattle Seahawks",false),f.predict("Miami Dolphins","Seattle Seahawks",false));
 // Renamed franchises share one rating.
 const ren=fitWalters([g("2019-10-06T20:00:00Z","Oakland Raiders","Chicago Bears",24,21),g("2020-10-04T20:00:00Z","Las Vegas Raiders","Buffalo Bills",23,30)],"NFL",new Date("2020-12-01"));
 assert.ok(ren.ratings.has("Las Vegas Raiders")&&!ren.ratings.has("Oakland Raiders"));
});
function league(seasons=3,perDay=0.5){
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const teams=Array.from({length:12},(_,i)=>"T"+i);const r=Object.fromEntries(teams.map(t=>[t,(rnd()-0.5)*12]));
 const out=[];const t0=Date.UTC(2023,9,1);
 for(let d=0;d<seasons*200;d+=1){if(rnd()>perDay)continue;const sh=[...teams].sort(()=>rnd()-0.5);
  for(let i=0;i<6;i+=2){const m=r[sh[i]]-r[sh[i+1]]+2.5+(rnd()-0.5)*20;const hs=Math.max(0,Math.round(100+m/2)),as=Math.max(0,Math.round(100-m/2));
   out.push(g(new Date(t0+d*86400000+i*3600000).toISOString(),sh[i],sh[i+1],hs,as===hs?as+1:as));}}
 return {games:out,r};
}
test("NBA: update weight fitted on training games only, no book factors",()=>{
 const {games,r}=league();const at=new Date(Date.parse(games.at(-1).date)+86400000);
 const hfa=homeEdge(games,WALTERS_CONFIG.NBA,at.getTime());assert.ok(hfa>1&&hfa<4,"home edge "+hfa);
 const c=calibrateAlpha(games,"NBA",WALTERS_CONFIG.NBA,hfa,at.getTime());
 assert.ok(WALTERS_CONFIG.NBA.updateWeightGrid.includes(c.alpha)&&c.games>100);
 const f=fitWalters(games,"NBA",at);assert.equal(f.factorMode,"off");
 assert.ok(!Object.keys(f.coefficients).some(k=>k.startsWith("factor:")));
 const best=Object.entries(r).sort((a,b)=>b[1]-a[1])[0][0],worst=Object.entries(r).sort((a,b)=>a[1]-b[1])[0][0];
 assert.ok(f.predict(best,worst,true)>5);
 assert.ok(Math.abs(f.base(best,worst,false)-f.base(best,worst,true)-f.homeEdge)<1e-3);
 const f2=fitWalters([...games,g(new Date(at.getTime()+3*86400000).toISOString(),worst,best,150,60)],"NBA",at);
 assert.equal(f2.predict(best,worst,true),f.predict(best,worst,true));
});
test("market math: fair lines, implied and no-vig probability, EV, CLV",()=>{
 assert.equal(fairSpread(3.24),-3.2);
 assert.equal(fairMoneyline(0.6),-150);assert.equal(fairMoneyline(0.4),150);
 assert.ok(Math.abs(impliedProbability(-110)-0.5238)<1e-4);assert.equal(impliedProbability(100),0.5);
 const nv=noVig(-110,-110);assert.ok(Math.abs(nv.home-0.5)<1e-12&&nv.overround>0.04);
 assert.ok(Math.abs(expectedValue(0.55,-110)-(0.55*(100/110)-0.45))<1e-12);
 assert.equal(clvPoints("home",-3,-4),1);assert.equal(clvPoints("away",-3,-4),-1);
 assert.ok(clvProbability(-110,0.56)>0);
 const p=winProbability(3,13.5);assert.ok(Math.abs(marginFromProbability(p,13.5)-3)<1e-4);
 assert.deepEqual(modelVsMarket(0.6,0.55,4,-3),{probability:0.05,points:1});
 assert.equal(settleMoneyline(150,true),1.5);assert.equal(settleMoneyline(-150,false),-1);
 assert.throws(()=>impliedProbability(50));
});
test("generic adjustments (non-NFL): bounceback, short week, weather and SOS hooks",()=>{
 const games=[g("2025-10-06T00:20:00Z","X","Y",3,30),g("2025-10-14T00:15:00Z","Z","W",10,7)];
 const m=buildLastGames(games);
 assert.equal(bouncebackDifference(m,"Y","X",Date.parse("2025-10-12T17:00:00Z")),-1);
 assert.equal(shortWeekRoadSpot(m,"W",Date.parse("2025-10-19T17:00:00Z"),false),-1);
 assert.equal(weatherFeature({windMph:25,precipitationMm:0,temperatureF:40,indoor:false}),1.5);
 assert.equal(strengthOfSchedule(new Map([["Y",2],["X",-1]]),games,"X"),2);
 // NFL turns the generic versions off: the book S-factors cover them.
 assert.ok(!Object.values(WALTERS_CONFIG.NFL.adjustments).some(Boolean));
});
test("shadow models stay behind the experimental flag and out of production",()=>{
 assert.deepEqual([...SHADOW_MODELS],[WALTERS_MODEL,HYBRID_MODEL,WALTERS_FITTED_MODEL]);
 for(const m of SHADOW_MODELS){assert.ok(!CANDIDATE_MODELS.includes(m));assert.ok(!ALL_MODELS.includes(m));}
 const prev=process.env.ROUNDERS_EXPERIMENTAL_WALTERS;
 delete process.env.ROUNDERS_EXPERIMENTAL_WALTERS;assert.equal(isModelId("walters-v2"),false);
 process.env.ROUNDERS_EXPERIMENTAL_WALTERS="1";assert.equal(isModelId("walters-v2"),true);
 if(prev===undefined)delete process.env.ROUNDERS_EXPERIMENTAL_WALTERS;else process.env.ROUNDERS_EXPERIMENTAL_WALTERS=prev;
 assert.equal(isModelId("power-v3"),true);
 const {games}=league(2);const at=new Date(Date.parse(games.at(-1).date)+86400000);
 assert.equal(typeof fitMarginModel("hybrid-mw-v2",games,"NBA",at)("T1","T2",false),"number");
});
test("three-way comparison on the same games; odds metrics only where odds exist",()=>{
 const {games}=league(3,0.7);
 const rows=games.map(x=>({date:x.date,team:x.home,opponent:x.away,teamScore:x.homeScore,opponentScore:x.awayScore,location:"home"}));
 const odds=games.slice(-60).map(x=>({date:x.date,home:x.home,away:x.away,openSpreadHome:-2,closeSpreadHome:-2.5,closeHomeMoneyline:-130,closeAwayMoneyline:110}));
 const rep=compareModels(rows,"NBA",new Date(Date.parse(games.at(-1).date)+86400000),"power-v3",{maxWeeks:12,odds,diagnostic:true});
 assert.equal(rep.models.length,3,"no fitted-factor diagnostic for a sport without book factors");
 assert.equal(new Set(rep.models.map(m=>m.games)).size,1,"same games for every model");
 assert.ok(rep.oddsGames.spreads>0&&rep.oddsGames.spreads<=60);
 for(const m of rep.models){assert.ok(m.ats.games<=rep.oddsGames.spreads);assert.ok(m.mae>0&&m.rmse>=m.mae);assert.equal(m.stars,null);}
 assert.ok(WALTERS_MODEL in rep.pairedVsChampion&&HYBRID_MODEL in rep.pairedVsChampion);
 assert.equal(rep.waltersFit.factorMode,"off");
});
test("NFL comparison includes the fitted-factor diagnostic and star plays with pushes",()=>{
 const {games}=nflLeague(3);
 const rows=games.map(x=>({date:x.date,team:x.home,opponent:x.away,teamScore:x.homeScore,opponentScore:x.awayScore,location:"home"}));
 const odds=games.slice(-48).map(x=>({date:x.date,home:x.home,away:x.away,openSpreadHome:-1,closeSpreadHome:-(x.homeScore-x.awayScore),closeHomeMoneyline:null,closeAwayMoneyline:null}));
 const rep=compareModels(rows,"NFL",new Date(Date.parse(games.at(-1).date)+86400000),"power-v3",{maxWeeks:3,odds,diagnostic:true});
 assert.deepEqual(rep.models.map(m=>m.model),["power-v3",WALTERS_MODEL,HYBRID_MODEL,WALTERS_FITTED_MODEL]);
 // Every closing spread equals the final margin here, so every graded play is a push.
 for(const m of rep.models){assert.ok(m.stars);assert.equal(m.stars.wins+m.stars.losses,0);assert.equal(m.stars.units,0);}
 assert.equal(rep.waltersFit.factorMode,"book");assert.ok(rep.waltersFit.fittedCoefficients);
});
