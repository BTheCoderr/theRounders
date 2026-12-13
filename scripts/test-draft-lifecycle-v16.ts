import assert from "node:assert/strict";
import {createDraftV16,draftOffersV16,selectDraftV16,parseDraftV16,playSavedDraftV16} from "../native/app/draft/savedDraftV16.ts";
import {newFranchise} from "../native/app/draft/franchiseManagementV2.ts";
import {historicalPositions,type HistoricalCatalog} from "../native/app/draft/historicalDraft.ts";
const skills={scoring:80,finishing:80,shooting:80,playmaking:80,perimeterDefense:80,interiorDefense:80,rebounding:80,availability:80,impact:80};
const catalog:HistoricalCatalog={source:"Synthetic regression fixture",distributionCleared:false,players:historicalPositions.flatMap(position=>Array.from({length:4},(_,i)=>({id:position+i,athleteId:position+i,name:position+i,position,season:2004,league:"NBA",team:"Fixture",teamName:"Fixture",era:"2000–2009",games:82,overall:80,offense:80,defense:80,spacing:80,creation:80,ratingVersion:2 as const,ratingConfidence:.8,...skills}))),teams:Array.from({length:7},(_,i)=>({team:"Fixture "+i,season:2004,league:"NBA",offense:80,defense:80,creation:80,spacing:80,pace:98,threeRate:.32}))};
let save=createDraftV16(123);
for(let i=0;i<5;i++){
 const offers=draftOffersV16(catalog,save);
 assert.equal(offers.length,3);
 assert.deepEqual(offers,draftOffersV16(catalog,save));
 assert.throws(()=>selectDraftV16(catalog,save,"not offered"));
 save=selectDraftV16(catalog,save,offers[0].id);
 assert.deepEqual(parseDraftV16(JSON.stringify(save),catalog),save);
}
assert.equal(draftOffersV16(catalog,save).length,0);
assert.equal(parseDraftV16(JSON.stringify({...save,simulationVersion:15}),catalog),null);
const result=playSavedDraftV16(catalog,save,newFranchise().levels);
assert.equal(result.wins+result.losses,82);
assert.equal(result.ratingsVersion,2);
assert.equal(result.simulationVersion,16);
assert.equal(result.playerSeasonIds.length,5);
console.log("V16 draft lifecycle passed");
