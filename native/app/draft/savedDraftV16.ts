// Separate save namespace: V15 drafts are never overwritten.
import {resolveDraftRosterV2,runCatalogDraftV16,type DraftSelectionV2} from "./draftV16.ts";
import {historicalPositions,historicalEligible,type HistoricalCatalog} from "./historicalDraft.ts";
import type {SeasonRules,Opponent} from "./seasonV16.ts";
import type {Levels} from "./franchiseProgressionV2.ts";
export const draftV16SaveKey="rounders.draft.unfinished.v16";
export type DraftSaveV16={ratingsVersion:2;simulationVersion:16;seed:number;selections:DraftSelectionV2[]};
export function createDraftV16(seed:number):DraftSaveV16{
 if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw Error("Invalid seed");
 return {ratingsVersion:2,simulationVersion:16,seed,selections:[]};
}
export function draftOffersV16(catalog:HistoricalCatalog,save:DraftSaveV16){
 const position=historicalPositions[save.selections.length];if(!position)return [];
 const used=new Set(resolveDraftRosterV2(catalog,save.selections).map(p=>p.athleteId??p.id));
 const pool=catalog.players.filter(p=>p.ratingVersion===2&&historicalEligible(p,position)&&!used.has(p.athleteId)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 let seed=(save.seed^Math.imul(save.selections.length+1,0x9e3779b1))>>>0;
 const out:typeof pool=[];
 while(pool.length&&out.length<3){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const p=pool.splice(Math.floor(seed/4294967296*pool.length),1)[0];out.push(p);for(let i=pool.length-1;i>=0;i--)if(pool[i].athleteId===p.athleteId)pool.splice(i,1)}
 return out;
}
export function selectDraftV16(catalog:HistoricalCatalog,save:DraftSaveV16,id:string):DraftSaveV16{
 const position=historicalPositions[save.selections.length];
 if(!position||!draftOffersV16(catalog,save).some(p=>p.id===id))throw Error("Invalid draft selection");
 return {...save,selections:[...save.selections,{playerSeasonId:id,position}]};
}
export function parseDraftV16(raw:string|null,catalog:HistoricalCatalog):DraftSaveV16|null{
 try{if(!raw||raw.length>8192)return null;const x=JSON.parse(raw);
 if(x.ratingsVersion!==2||x.simulationVersion!==16||!Array.isArray(x.selections)||x.selections.length>5)return null;
 let save=createDraftV16(x.seed);
 for(const p of x.selections){if(p.position!==historicalPositions[save.selections.length])return null;save=selectDraftV16(catalog,save,p.playerSeasonId)}
 return save;
 }catch{return null}
}
export function historicalSeasonRulesV16(catalog:HistoricalCatalog,save:DraftSaveV16,levels:Levels):SeasonRules{
 const roster=resolveDraftRosterV2(catalog,save.selections);if(roster.length!==5)throw Error("Complete your roster");
 const year=roster.map(p=>p.season).sort((a,b)=>a-b)[2];
 const teams=(catalog.teams??[]).filter(t=>t.season===year&&t.league==="NBA");
 if(teams.length<2)throw Error("Historical opponent data unavailable for "+year);
 // Legacy team profiles lack specialized metrics. Explicit proxy mapping until team-season V2 data is available.
 const opponents:Opponent[]=teams.map(t=>({id:t.league+":"+t.season+":"+t.team,skills:{offense:t.offense,defense:t.defense,spacing:t.spacing,creation:t.creation,scoring:t.offense,finishing:t.offense,perimeterDefense:t.defense,interiorDefense:t.defense,rebounding:80}}));
 return {seed:save.seed,opponents,environment:{pace:Math.max(60,Math.min(140,teams.reduce((a,t)=>a+t.pace,0)/teams.length)),threeRate:Math.max(0,Math.min(1,teams.reduce((a,t)=>a+t.threeRate,0)/teams.length))},development:{levels,mode:"solo"}};
}
export function playSavedDraftV16(catalog:HistoricalCatalog,save:DraftSaveV16,levels:Levels){
 return runCatalogDraftV16(catalog,save.selections,historicalSeasonRulesV16(catalog,save,levels));
}
