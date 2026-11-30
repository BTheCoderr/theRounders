import test from "node:test";
import assert from "node:assert/strict";
import {combineBooks} from "../lib/results/espnMultiBook.ts";
import {parseBookOdds} from "../lib/results/espnLines.ts";
test("multi-book: consensus is the median, best number per side is found",()=>{
 const books=[
  {book:"DraftKings",spreadHome:-5.5,total:221.5,homeMoneyline:-220,awayMoneyline:180,homeWinProb:0.67},
  {book:"Caesars",spreadHome:-6,total:222.5,homeMoneyline:-240,awayMoneyline:195,homeWinProb:0.69},
  {book:"ESPN BET",spreadHome:-5,total:220.5,homeMoneyline:-205,awayMoneyline:170,homeWinProb:0.66}];
 const c=combineBooks(books);
 assert.equal(c.consensus.spreadHome,-5.5);assert.equal(c.consensus.total,221.5);assert.ok(Math.abs(c.consensus.homeWinProb-0.6733)<1e-3);
 assert.deepEqual(c.best.homeSpread,{line:-5,book:"ESPN BET"});      // home bettor wants the fewest points to lay
 assert.deepEqual(c.best.awaySpread,{line:6,book:"Caesars"});        // away bettor wants the most points
 assert.deepEqual(c.best.homeMoneyline,{price:-205,book:"ESPN BET"});
 assert.deepEqual(c.best.awayMoneyline,{price:195,book:"Caesars"});
 assert.deepEqual(c.best.over,{line:220.5,book:"ESPN BET"});assert.deepEqual(c.best.under,{line:222.5,book:"Caesars"});
 assert.equal(combineBooks([]).consensus.spreadHome,null);
});
test("each book is parsed with the same sign checks",()=>{
 const b=parseBookOdds({provider:{name:"Caesars"},details:"BOS -6",overUnder:222.5,homeTeamOdds:{favorite:true,moneyLine:-240},awayTeamOdds:{moneyLine:195}},"BOS","NY","NBA");
 assert.equal(b.book,"Caesars");assert.equal(b.spreadHome,-6);
 assert.equal(parseBookOdds({details:"XYZ -6"},"BOS","NY","NBA"),null);
});
