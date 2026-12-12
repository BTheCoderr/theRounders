import test from "node:test";
import assert from "node:assert/strict";
import {freshProgress,parseProgress,draftReward,quizReward,buyBooster,levelInfo,missions} from "../app/draft/progression.ts";
import {quizFor,scoreQuiz,difficulties} from "../app/draft/quiz.ts";
const r={id:"first",mode:"classic",day:"2026-12-12",wins:60,overall:89,champion:true,players:["a","b","c","d","e"]};
test("draft rewards and mission rewards are idempotent, booster only affects classic XP",()=>{
 const first=draftReward(freshProgress(),r);
 assert.ok(first.xp>=210);assert.ok(first.coins>=82);
 assert.equal(draftReward(first,r),first);
 const rich={...first,coins:150};const armed=buyBooster(rich);
 assert.equal(armed.coins,50);assert.equal(armed.boost,true);assert.equal(buyBooster(armed),armed);
 const daily=draftReward(armed,{...r,id:"daily",mode:"daily"});assert.equal(daily.boost,true);
 const next=draftReward(daily,{...r,id:"second"});assert.equal(next.boost,false);assert.equal(next.xp-daily.xp,420);
 assert.deepEqual(parseProgress(JSON.stringify(next)),next);
 assert.deepEqual(parseProgress("{"),freshProgress());assert.deepEqual(parseProgress(JSON.stringify({...next,coins:-1})),freshProgress());
 assert.equal(levelInfo(500).level,3);
});
test("quiz is deterministic, choices are valid, daily rewards cannot be farmed",()=>{
 for(const d of difficulties){
  const q=quizFor(r.day,d);assert.equal(q.length,4);assert.deepEqual(q,quizFor(r.day,d));
  assert.ok(q.every(x=>x.choices.length===4&&new Set(x.choices).size===4));
  assert.equal(scoreQuiz(q,q.map(x=>x.answer)),4);assert.equal(scoreQuiz(q,[-1,0,0,0]),null);
  const p=quizReward(freshProgress(),r.day,d,4);assert.ok(p.xp>0);assert.equal(quizReward(p,r.day,d,4),p);
  assert.ok(p.events.includes("mission:"+r.day+":quiz"));
 }
 assert.equal(missions(r.day).length,3);
});
