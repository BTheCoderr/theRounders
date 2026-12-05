import test from "node:test";
import assert from "node:assert/strict";
test("Pinnacle lines parse home/away explicitly and match uniquely by time and lines",async()=>{
 const {pinnacleLines,matchPinnacle}=await import("../lib/engine/handicap/pinnacle.ts");
 const fx=(start,spread,total,mh,ma)=>({tournamentId:132,startTime:start,bookmakerOdds:{pinnacle:{markets:{
  a:{bookmakerMarketId:"line/4/487/1/2/0/moneyline",outcomes:{x:{players:{0:{bookmakerOutcomeId:"home",priceAmerican:String(mh),mainLine:true}}},y:{players:{0:{bookmakerOutcomeId:"away",priceAmerican:String(ma),mainLine:true}}}}},
  b:{bookmakerMarketId:"line/4/487/1/2/0/totals",outcomes:{x:{players:{0:{bookmakerOutcomeId:`${total}/over`,priceAmerican:"-105",mainLine:true}}}}},
  c:{bookmakerMarketId:"line/4/487/1/2/0/spreads",outcomes:{x:{players:{0:{bookmakerOutcomeId:`home/${spread}`,priceAmerican:"-110",mainLine:true}}}}},
  d:{bookmakerMarketId:"altLine/4/1/2/0/totals",outcomes:{x:{players:{0:{bookmakerOutcomeId:"199.5/over",priceAmerican:"-300",mainLine:false}}}}}}}}});
 const pins=pinnacleLines([fx("2026-12-05T00:00:00Z",-5.5,225,-220,180),fx("2026-12-05T00:00:00Z",3.5,212,140,-160),{...fx("2026-12-05T00:00:00Z",1,1,100,100),tournamentId:648}],132);
 assert.equal(pins.length,2);assert.equal(pins[0].spreadHome,-5.5);assert.equal(pins[0].total,225);assert.ok(pins[0].homeProb>0.6);
 const t=Date.parse("2026-12-05T00:05:00Z");
 assert.equal(matchPinnacle(pins,t,-5,224.5).spreadHome,-5.5);
 assert.equal(matchPinnacle(pins,t,3,211).total,212);
 assert.equal(matchPinnacle(pins,t,10,240),null);
 assert.equal(matchPinnacle(pins,t+3600000,-5,224.5),null);
});
