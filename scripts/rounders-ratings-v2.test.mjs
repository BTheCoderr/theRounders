import test from "node:test";import assert from "node:assert/strict";
import {parseCsv,rateHistoricalSeasons} from "./rounders-ratings-v2.mjs";
import {readFileSync} from "node:fs";
const rows=rateHistoricalSeasons(...["Player Per Game.csv","Advanced.csv","Team Stats Per Game.csv","Opponent Stats Per Game.csv","Team Abbrev.csv"].map(n=>parseCsv(readFileSync(new URL("../archive/"+n,import.meta.url),"utf8"))));
const find=(name,season)=>rows.filter(r=>r.name===name&&r.season===season&&r.league==="NBA").sort((a,b)=>(b.overall??0)-(a.overall??0))[0];
test("critical season hierarchy",()=>{assert.ok(find("Kevin Garnett",2004).overall>=find("Mike Conley",2017).overall+7);assert.ok(find("Mike Conley",2017).overall>find("Kevin Garnett",2016).overall);assert.ok(find("Wilt Chamberlain",1962).overall>find("Kyle Lowry",2017).overall);assert.ok(find("Nick Anderson",1995).overall<90)});
test("shooting evidence and bounded ratings",()=>{assert.equal(find("Bill Russell",1965).shooting,null);assert.ok(find("Stephen Curry",2016).shooting>=95);assert.ok(rows.every(r=>r.season<=2026&&(r.overall===null||(Number.isInteger(r.overall)&&r.overall>=55&&r.overall<=99))))});
