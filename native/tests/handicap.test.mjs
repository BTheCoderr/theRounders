import test from "node:test";
import assert from "node:assert/strict";
import {lean,priorPlay,settle,clv,evaluate,walkForward,fitLogistic,predictLogistic,vectorize,noVigHome,FEATURE_KEYS,GATE} from "../lib/engine/handicap/core.ts";

const base={projectedMargin:6,projectedTotal:220,homeWinProb:0.7,spreadHome:-3,total:225,homeMoneyline:-150,awayMoneyline:130,marketHomeProb:null};
const zeroF=Object.fromEntries(FEATURE_KEYS.map(k=>[k,0]));
test("leans per market: spread, total and moneyline; puck lines are not spreads",()=>{
 const s=lean("NBA","spread",base);assert.equal(s.side,"home");assert.equal(s.edge,3);assert.ok(s.prior>0.5&&s.prior<0.65);
 const t=lean("NBA","total",base);assert.equal(t.side,"under");assert.equal(t.edge,5);
 const m=lean("NBA","moneyline",base);assert.equal(m.side,"home");assert.ok(Math.abs(m.edge-(0.7-noVigHome(base)))<1e-3);assert.equal(m.price,-150);
 assert.equal(lean("NHL","spread",{...base,spreadHome:-1.5}),null);
 assert.equal(lean("NBA","spread",{...base,spreadHome:null}),null);
});
test("prior rule: spreads/totals need 54.5%; moneylines need edge and positive EV",()=>{
 assert.equal(priorPlay(lean("NBA","spread",{...base,projectedMargin:2})),false);    // gap 1
 assert.equal(priorPlay(lean("NBA","spread",{...base,projectedMargin:10})),true);    // gap 7 → ~71%
 assert.equal(priorPlay(lean("NBA","moneyline",base)),true);
 assert.equal(priorPlay(lean("NBA","moneyline",{...base,homeWinProb:0.59})),false);
});
test("settlement and closing line value for each market",()=>{
 assert.equal(settle("spread","home",-3,110,105),true);assert.equal(settle("spread","home",-5,110,105),null);assert.equal(settle("spread","away",-3,110,100),false);
 assert.equal(settle("total","over",215.5,110,106),true);assert.equal(settle("moneyline","away",null,100,101),true);
 assert.equal(clv("spread","home",-3,-4),1);assert.equal(clv("total","under",225,223),2);assert.equal(clv("moneyline","home",0.55,0.6),0.05);
});
test("evaluation: units at the price, pushes refund, drawdown, calibration buckets",()=>{
 const r=(p,won,played,price=-110,push=false)=>({prior:p,p,won,push,played,price,clv:null,decidedAt:new Date(Date.UTC(2026,11,1)+Math.random()*1e6).toISOString()});
 const e=evaluate([r(0.6,true,true),r(0.6,false,true),r(0.6,false,true),r(0.55,null,true,-110,true),r(0.52,true,false)]);
 assert.equal(e.plays,4);assert.equal(e.wins,1);assert.equal(e.losses,2);assert.equal(e.pushes,1);
 assert.equal(e.units,Number((100/110-2).toFixed(2)));assert.ok(e.maxDrawdown>=1);assert.ok(e.calibration.length>=1);
});
test("walk-forward gate: no promotion on small samples; promotion only when the learned scorer beats the prior out of sample",()=>{
 let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const mk=(n,signal)=>Array.from({length:n},(_,i)=>{const move=(rnd()-0.5)*4;const prior=0.55;
  const pWin=signal?1/(1+Math.exp(-(Math.log(prior/(1-prior))+1.2*move))):prior;
  return {decidedAt:new Date(Date.UTC(2026,9,1)+i*3*3600000).toISOString(),market:"spread",prior,features:{...zeroF,move},won:rnd()<pWin,price:-110,played:true,clv:null};});
 const small=walkForward(mk(100,true));assert.equal(small.eligible,false);assert.match(small.reason,/needs/);
 const noise=walkForward(mk(GATE.minTrain+GATE.minTest+100,false));assert.equal(noise.eligible,false);
 const real=walkForward(mk(GATE.minTrain+GATE.minTest+100,true));assert.equal(real.eligible,true,real.reason);assert.ok(real.learnedLogLoss<real.priorLogLoss);
});
test("logistic starts from the prior and learns a useful feature",()=>{
 const X=[],y=[];for(let i=0;i<400;i++){const m=(i%9-4)/2;X.push(vectorize(0.5,{...zeroF,move:m}));y.push(m>0?1:0);}
 const model=fitLogistic(X,y);
 assert.ok(predictLogistic(model,vectorize(0.5,{...zeroF,move:2}))>0.6);assert.ok(predictLogistic(model,vectorize(0.5,{...zeroF,move:-2}))<0.4);
});
