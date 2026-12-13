import test from "node:test";
import assert from "node:assert/strict";
import {freshProgress,parseProgress,draftReward,quizReward,buyBooster,levelInfo,missions,dynastyRewards,dynastyAchievements,dynastySeasonReward} from "../app/draft/progression.ts";
import {quizFor,scoreQuiz,difficulties,questionCount,questionsPerDifficulty,quizLength,quizUnits,quizBasePoints} from "../app/draft/quiz.ts";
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
  const q=quizFor(r.day,d);assert.equal(q.length,quizLength);assert.deepEqual(q,quizFor(r.day,d));
  assert.ok(q.every(x=>x.choices.length===4&&new Set(x.choices).size===4));
  assert.equal(scoreQuiz(q,q.map(x=>x.answer)),8);assert.equal(quizUnits(q,q.map(x=>x.answer)),12);assert.equal(scoreQuiz(q,[-1,0,0,0]),null);
  const p=quizReward(freshProgress(),r.day,d,8,12);assert.ok(p.xp>0);assert.equal(quizReward(p,r.day,d,8,12),p);
  assert.ok(p.events.includes("mission:"+r.day+":quiz"));
 }
 assert.equal(missions(r.day).length,3);
});

import {createDynasty,playYear,parseDynasty,serializeDynasty} from "../app/draft/dynasty.ts";
test("large historical bank, randomized replay, distinct answers and weighted quarters",()=>{
 assert.ok(questionCount>=1000);assert.equal(questionCount,difficulties.reduce((n,d)=>n+questionsPerDifficulty[d],0));
 for(const d of difficulties){
  assert.ok(questionsPerDifficulty[d]>=250);
  const seen=new Set();
  for(let nonce=0;nonce<200;nonce++){
   const q=quizFor(r.day,d,nonce);
   assert.equal(q.length,8);assert.equal(new Set(q.map(x=>x.prompt)).size,8);
   for(const item of q){seen.add(item.prompt);assert.equal(new Set(item.choices).size,4);assert.ok(item.answer>=0&&item.answer<4);assert.ok(item.explanation.length>0)}
   assert.deepEqual(q.map(x=>x.weight),[1,1,1,1,2,2,2,2]);
  }
  assert.ok(seen.size>=100);
  const first=quizFor(r.day,d,12),second=quizFor(r.day,d,13,first.map(x=>x.prompt));
  assert.ok(second.every(q=>!first.some(x=>x.prompt===q.prompt)));
  assert.notDeepEqual(first,second);
  assert.equal(quizUnits(first,first.map(x=>x.answer))*quizBasePoints[d],12*quizBasePoints[d]);
  const p=freshProgress();
  assert.equal(quizReward(p,r.day,d,8,8),p);
  assert.equal(quizReward(p,r.day,d,1,3),p);
  assert.ok(quizReward(p,r.day,d,6,10).events.includes("mission:"+r.day+":quiz"));
 }
});
test("dynasty rewards are shared, cumulative and replay safe",()=>{
 let d=createDynasty(83);const armed=buyBooster({...freshProgress(),coins:100});let p=armed;
 for(let i=0;i<10;i++){d=playYear(d);p=dynastyRewards(p,d);assert.equal(dynastyRewards(p,d),p);assert.equal(p.boost,true)}
 const values=d.history.map(y=>dynastySeasonReward(y.wins,y.champion));
 assert.equal(p.xp,values.reduce((s,v)=>s+v.xp,150));assert.equal(p.coins,values.reduce((s,v)=>s+v.coins,75));
 assert.equal(dynastyRewards(p,parseDynasty(serializeDynasty(d))),p);
 assert.deepEqual(dynastyRewards(armed,d),p);
 assert.ok(dynastyAchievements(p).find(a=>a.id==="franchise-first").earned);
 assert.ok(dynastyAchievements(p).find(a=>a.id==="franchise-decade").earned);
 assert.equal(dynastyAchievements(p).find(a=>a.id==="franchise-title").earned,d.history.some(y=>y.champion));
 assert.deepEqual(parseProgress(JSON.stringify(p)),p);
});

import {quizSeconds,quizTimeLeft,lockQuizAnswer,quizBroadcast} from "../app/draft/quiz.ts";
test("shot clock, timeouts, streaks, halftime and clutch points are deterministic",()=>{
 const q=quizFor(r.day,"rookie",41),perfect=q.map(x=>x.answer);
 assert.equal(quizSeconds.rookie,24);assert.equal(quizSeconds.pro,18);assert.equal(quizSeconds.legend,12);
 assert.equal(quizTimeLeft(24000,23001),1);assert.equal(quizTimeLeft(24000,24000),0);
 assert.equal(lockQuizAnswer(2,24000,23999),2);assert.equal(lockQuizAnswer(2,24000,24000),-1);assert.equal(lockQuizAnswer(2,null,99999),2);
 const all=quizBroadcast(q,perfect,"rookie");assert.equal(all.correct,8);assert.equal(all.bestStreak,8);assert.equal(all.bonus,350);assert.equal(all.points,1550);assert.equal(all.quarters.reduce((a,b)=>a+b,0),all.points);
 const missed=[...perfect];missed[2]=-1;missed[7]=-1;
 const partial=quizBroadcast(q,missed,"rookie");assert.equal(partial.timeouts,2);assert.equal(partial.correct,6);assert.equal(partial.bestStreak,4);assert.equal(partial.gains[2],0);assert.equal(partial.gains[7],0);
 assert.equal(scoreQuiz(q,missed),6);assert.equal(quizUnits(q,missed),9);
 assert.equal(quizBroadcast(q,[-2],"rookie"),null);
 assert.equal(quizBroadcast(q,perfect.slice(0,4),"rookie").quarters[2],0);
});

test("invalid and sparse answers cannot score; rookie mixes basic questions and modern seasons",()=>{
 const q=quizFor(r.day,"rookie",71);
 assert.equal(quizUnits(q,Array(3)),null);
 assert.equal(scoreQuiz(q,Array(8)),null);
 assert.equal(lockQuizAnswer(4,null,0),-1);
 assert.equal(lockQuizAnswer(NaN,null,0),-1);
 for(let i=0;i<100;i++){
  const qs=quizFor(r.day,"rookie",i);
  const archived=qs.filter(x=>x.explanation.includes("historical player-season dataset"));
  assert.equal(archived.length,4);
  assert.equal(archived.filter(x=>/\b(?:198\d|199\d|20[012]\d)–\d{2}\b/.test(x.prompt)).length,3);
 }
});

import {quizReview} from "../app/draft/quiz.ts";
test("completed quiz review preserves correct choices, mistakes and timeouts",()=>{const q=quizFor(r.day,"pro",12),a=q.map(x=>x.answer);a[0]=-1;a[1]=(a[1]+1)%4;assert.equal(quizReview(q,a.slice(0,3),"pro"),null);const review=quizReview(q,a,"pro");assert.equal(review.length,8);assert.equal(review[0].selected,null);assert.equal(review[0].outcome,"timeout");assert.equal(review[0].points,0);assert.equal(review[1].outcome,"incorrect");assert.equal(review[1].selected,q[1].choices[a[1]]);assert.equal(review[1].correct,q[1].choices[q[1].answer]);assert.equal(review[2].outcome,"correct");assert.equal(review.reduce((sum,row)=>sum+row.points,0),quizBroadcast(q,a,"pro").points)});
