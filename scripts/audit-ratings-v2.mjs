// Private QA. Run from repository root: node scripts/audit-ratings-v2.mjs
import {readFileSync} from "node:fs";
import {parseCsv,rateHistoricalSeasons} from "./rounders-ratings-v2.mjs";
const read=name=>parseCsv(readFileSync(new URL("../archive/"+name,import.meta.url),"utf8"));
const rows=rateHistoricalSeasons(...["Player Per Game.csv","Advanced.csv","Team Stats Per Game.csv","Opponent Stats Per Game.csv","Team Abbrev.csv"].map(read));
const anchors=[["Kevin Garnett",2004],["Mike Conley",2017],["Kevin Garnett",2016],["Wilt Chamberlain",1962],["Kyle Lowry",2017],["Michael Jordan",1991],["LeBron James",2013],["Stephen Curry",2016],["Bill Russell",1965],["Tim Duncan",2003],["Kobe Bryant",2006],["Kawhi Leonard",2017],["Nick Anderson",1995],["Kristaps Porziņģis",2024],["Kyle Korver",2015]];
console.log(JSON.stringify({rows:rows.length,anchors:anchors.map(([name,season])=>rows.filter(p=>p.name===name&&p.season===season&&p.league==="NBA").sort((a,b)=>(b.overall??0)-(a.overall??0))[0]??{name,season,missing:true})},null,2));
