import test from "node:test";
import assert from "node:assert/strict";
import {positions} from "../app/draft/engine.ts";
import {createDynasty,activePlayer,payroll,salaryCap,salary,market,sign,playYear,strategies,strategyFit,legacy,careerLeaders,serializeDynasty,parseDynasty,seasons,maxMoves} from "../app/draft/dynasty.ts";
test("every seed creates a valid affordable starting roster",()=>{
 for(let seed=0;seed<200;seed++){const d=createDynasty(seed);assert.deepEqual(d,createDynasty(seed));assert.equal(d.roster.length,5);assert.ok(payroll(d)<=salaryCap);assert.deepEqual(d.roster.map(c=>activePlayer(c).position),positions);assert.equal(new Set(d.roster.map(c=>c.playerId)).size,5)}
});
test("signing respects position, cap, availability and move limits",()=>{
 let d=createDynasty(17);
 assert.equal(sign(d,"PG","invalid"),d);
 for(let i=0;i<maxMoves;i++){
  const p=market(d,"PG").find(p=>payroll(d)-d.roster[0].salary+salary(p)<=salaryCap);
  assert.ok(p);
  const next=sign(d,"PG",p.id);assert.notEqual(next,d);assert.equal(next.roster[0].playerId,p.id);assert.ok(payroll(next)<=salaryCap);d=next;
 }
 assert.equal(sign(d,"PG",market(d,"PG")[0].id),d);
 assert.equal(playYear(d).moves,0);
 assert.deepEqual(parseDynasty(serializeDynasty(d)),d);
});
test("ten-season career is deterministic, aging and injury counts are valid",()=>{
 for(let seed=0;seed<40;seed++){
  let d=createDynasty(seed);const ages=d.roster.map(c=>c.age);
  for(let i=1;i<=seasons;i++){
   const next=playYear(d);assert.deepEqual(next,playYear(d));const y=next.history.at(-1);
   assert.equal(y.year,i);assert.equal(y.wins+y.losses,82);assert.ok(y.playoffRounds>=0&&y.playoffRounds<=4);assert.equal(y.champion,y.playoffRounds===4);assert.ok(y.missed.every(m=>m.games>=0&&m.games<=26));d=next;
  }
  assert.equal(d.year,11);assert.equal(playYear(d),d);assert.equal(market(d,"PG").length,0);assert.deepEqual(d.roster.map(c=>c.age),ages.map(a=>a+10));assert.deepEqual(parseDynasty(serializeDynasty(d)),d);assert.ok(legacy(d).wins<=820);
 }
});
test("malformed or impossible saves are rejected",()=>{
 for(const raw of ["{","null",JSON.stringify({version:0,seed:1,actions:[]}),JSON.stringify({version:1,seed:-1,actions:[]}),JSON.stringify({version:1,seed:1,actions:[{type:"sign",position:"PG",playerId:"fake"}]}),JSON.stringify({version:1,seed:1,actions:Array.from({length:11},()=>({type:"season"}))})])assert.equal(parseDynasty(raw),null);
});

test("career statistics honor availability, persist by replay and retain departed players",()=>{let d=createDynasty(17);d=playYear(d);const outgoing=d.roster[0].playerId;const p=market(d,"PG").find(p=>payroll(d)-d.roster[0].salary+salary(p)<=salaryCap);assert.ok(p);d=sign(d,"PG",p.id);d=playYear(d);for(const y of d.history)for(const l of y.stats){assert.equal(l.games,82-y.missed.find(m=>m.playerId===l.id).games);assert.ok(l.points>=0)}const leaders=careerLeaders(d);assert.ok(leaders.some(p=>p.id===outgoing));assert.equal(leaders.reduce((n,p)=>n+p.mvpAwards,0),2);assert.deepEqual(careerLeaders(parseDynasty(serializeDynasty(d))),leaders)});

test("coaching plans preserve legacy balanced replay and influence career outcomes",()=>{let changed=0;for(let seed=0;seed<80;seed++){const d=createDynasty(seed);assert.deepEqual(playYear(d),playYear(d,"balanced"));for(const s of strategies){const n=playYear(d,s);assert.deepEqual(n,playYear(d,s));assert.deepEqual(parseDynasty(serializeDynasty(n)),n);assert.equal(n.history[0].wins+n.history[0].losses,82)}assert.ok(strategyFit(d,"rest").risk<strategyFit(d,"fast").risk);if(playYear(d,"fast").history[0].wins!==playYear(d,"rest").history[0].wins)changed++}assert.ok(changed>0);assert.equal(parseDynasty(JSON.stringify({version:1,seed:1,actions:[{type:"season",strategy:"invalid"}]})),null)});

test("legacy and expanded franchise careers replay independently",()=>{for(const v of [1,2]){let d=createDynasty(123,v);d=playYear(d);const p=market(d,"PG").find(p=>payroll(d)-d.roster[0].salary+salary(p)<=salaryCap);assert.ok(p);d=sign(d,"PG",p.id);assert.deepEqual(parseDynasty(serializeDynasty(d)),d);assert.equal(JSON.parse(serializeDynasty(d)).version,v)}});
