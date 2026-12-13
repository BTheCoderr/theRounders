import test from "node:test";
import assert from "node:assert/strict";
import {offer,positions,simulate,draftRulesVersion} from "../app/draft/engine.ts";
import {parseDraft,serializeDraft} from "../app/draft/savedDraft.ts";
import {rankLineups,restoreLineup,parseHall,rankDynasties,parseDynastyHall,serializeDynastyHall} from "../app/draft/hall.ts";
import {createDynasty,playYear} from "../app/draft/dynasty.ts";
const seed=20261212,day="2026-12-12";
const roster=[];for(let i=0;i<5;i++)roster.push(offer(seed,i,i===2,roster,"classic")[0]);
const base={seed,day,mode:"daily",roster:roster.slice(0,3),rerollRound:2,opponent:null};
test("unfinished draft preserves seed, picks, reroll and opponent, rejects tampering",()=>{
 assert.deepEqual(parseDraft(serializeDraft(base)),base);
 const friend={...base,mode:"challenge",opponent:{seed,reroll:2,roster,pool:"classic"}};
 assert.deepEqual(parseDraft(serializeDraft(friend)),friend);
 for(const x of [{ids:["invalid"]},{seed:1},{rerollRound:4},{version:0},{day:"2026-02-30"},{mode:"challenge"}])assert.equal(parseDraft(JSON.stringify({...JSON.parse(serializeDraft(base)),...x})),null);
 assert.deepEqual(parseDraft(serializeDraft({...base,roster})).roster,roster);
});
test("Hall of Fame ranks, deduplicates and retains best lineups independently of recent history",()=>{
 const result=simulate(roster,seed,2,"classic");
 const record={id:[draftRulesVersion,"daily",seed,2,...roster.map(p=>p.id)].join(":"),mode:"daily",day,wins:result.wins,overall:result.overall,champion:result.postseason.champion,players:roster.map(p=>p.name)};
 assert.deepEqual(restoreLineup(record).result,result);
 assert.equal(restoreLineup({...record,wins:result.wins===82?81:result.wins+1}),null);
 const perfect={...record,id:"perfect",wins:82,champion:false};
 const batch=Array.from({length:205},(_,i)=>({...record,id:"other"+i,wins:35,champion:false}));
 const best=rankLineups([perfect,record,...batch,perfect]);assert.equal(best.length,20);assert.equal(best[0].id,"perfect");assert.deepEqual(parseHall(JSON.stringify(best)),best);
});
test("completed dynasty careers survive new career reset and replay",()=>{
 let d=createDynasty(92);for(let i=0;i<10;i++)d=playYear(d);
 assert.deepEqual(parseDynastyHall(serializeDynastyHall([d,d,createDynasty(93)])),[d]);
 assert.equal(rankDynasties([createDynasty(93)]).length,0);
});
