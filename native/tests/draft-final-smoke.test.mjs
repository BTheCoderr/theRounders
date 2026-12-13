import test from "node:test";
import assert from "node:assert/strict";
import {draftRound,draftPool,positions,simulate,playerRating,draftRulesVersion} from "../app/draft/engine.ts";
import {serializeDraft,parseDraft} from "../app/draft/savedDraft.ts";
import {encodeChallenge,decodeChallenge} from "../app/draft/challenge.ts";
import {freshProgress,draftReward,quizReward,dynastyRewards} from "../app/draft/progression.ts";
import {createDynasty,playYear,serializeDynasty,parseDynasty,payroll,dynastyCap} from "../app/draft/dynasty.ts";
import {quizFor,scoreQuiz,quizUnits,quizBroadcast,quizReview,difficulties} from "../app/draft/quiz.ts";
const day="2026-12-13";
test("end-to-end draft, reroll, restore and friend code across all three pools",()=>{
 for(const mode of ["classic","alltime","oldschool"]){
  for(const seed of [1,42,20261213,4294967295]){
   let run={seed,mode,day,roster:[],rerollRound:null,opponent:null};
   for(let round=0;round<5;round++){
    if(round===2){run={...run,rerollRound:round};assert.deepEqual(parseDraft(serializeDraft(run)),run)}
    const draw=draftRound(seed,round,run.rerollRound===round,run.roster,draftPool(mode));
    assert.ok(draw?.choices.length,mode+" seed "+seed+" round "+round);
    const chosen=draw.choices[Math.floor(draw.choices.length/2)];
    assert.ok(!run.roster.some(p=>p.position===chosen.position||p.athleteId===chosen.athleteId));
    assert.ok(Number.isFinite(playerRating(chosen)));
    run={...run,roster:[...run.roster,chosen]};
    assert.deepEqual(parseDraft(serializeDraft(run)),run);
   }
   assert.deepEqual([...run.roster.map(p=>p.position)].sort(),[...positions].sort());
   const result=simulate(run.roster,seed,2,mode);
   assert.equal(result.wins+result.losses,82);
   assert.equal(result.games.length,82);
   assert.equal(result.results.filter(Boolean).length,result.wins);
   assert.deepEqual(simulate(run.roster,seed,2,mode),result);
   const code=encodeChallenge(seed,2,run.roster,mode),opponent=decodeChallenge(code);
   assert.ok(opponent);assert.equal(opponent.seed,seed);assert.deepEqual(opponent.roster.map(p=>p.id),run.roster.map(p=>p.id));
   const record={id:[draftRulesVersion,mode,seed,2,...run.roster.map(p=>p.id)].join(":"),mode,pool:mode,day,wins:result.wins,overall:result.overall,champion:result.postseason.champion,qualified:result.postseason.qualified,playoffRounds:result.postseason.series.filter(s=>s.wins===4).length,players:run.roster.map(p=>p.name)};
   const awarded=draftReward(freshProgress(),record);
   assert.ok(awarded.xp>0);assert.deepEqual(draftReward(awarded,record),awarded);
  }
 }
});
test("full ten-season career survives reload and does not reward a replay",()=>{
 let d=createDynasty(42),p=freshProgress();
 for(let i=0;i<10;i++){d=playYear(d);assert.equal(d.history.length,i+1);assert.equal(d.history[i].wins+d.history[i].losses,82);assert.deepEqual(parseDynasty(serializeDynasty(d)),d);p=dynastyRewards(p,d);assert.deepEqual(dynastyRewards(p,d),p)}
 assert.deepEqual(playYear(d),d);
});
test("all Hoop IQ levels handle timeouts, review and reward idempotency",()=>{
 for(const level of difficulties){const questions=quizFor(day,level,999),answers=questions.map(q=>q.answer);answers[0]=-1;answers[4]=(answers[4]+1)%4;const correct=scoreQuiz(questions,answers),units=quizUnits(questions,answers),stats=quizBroadcast(questions,answers,level),review=quizReview(questions,answers,level);assert.equal(correct,6);assert.equal(units,9);assert.equal(stats.timeouts,1);assert.equal(review.length,8);assert.equal(review.reduce((n,row)=>n+row.points,0),stats.points);const p=quizReward(freshProgress(),day,level,correct,units);assert.ok(p.xp>0);assert.deepEqual(quizReward(p,day,level,correct,units),p)}
});
