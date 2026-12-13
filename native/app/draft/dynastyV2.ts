import {recruit,recruitmentOffers,rosterSalary,type RecruitmentState} from "./recruitmentV2.ts";
import {resolveDraftRosterV2,runCatalogDraftV16} from "./draftV16.ts";
import {historicalSeasonRulesV16,type DraftSaveV16} from "./savedDraftV16.ts";
import {difficulties,type Difficulty,type Levels} from "./franchiseProgressionV2.ts";
import type {HistoricalCatalog} from "./historicalDraft.ts";
export type DynastyV2={version:2;season:number;team:RecruitmentState;history:{season:number;wins:number;losses:number;champion:boolean}[]};
export function startDynasty(catalog:HistoricalCatalog,draft:DraftSaveV16,difficulty:Difficulty):DynastyV2{
 if(!Object.hasOwn(difficulties,difficulty)||draft.ratingsVersion!==2||draft.simulationVersion!==16)throw Error("Invalid dynasty rules");
 const roster=resolveDraftRosterV2(catalog,draft.selections);
 if(roster.length!==5||new Set(roster.map(p=>p.position)).size!==5||new Set(roster.map(p=>p.athleteId??p.id)).size!==5)throw Error("Complete unique roster required");
 if(rosterSalary(catalog,draft.selections)>difficulties[difficulty].salaryCap)throw Error("Starting roster exceeds salary cap");
 return {version:2,season:1,team:{roster:draft.selections.map(p=>({...p})),moves:0,seed:draft.seed,difficulty},history:[]};
}
export function scoutDynasty(catalog:HistoricalCatalog,dynasty:DynastyV2,slot:number,levels:Levels){return recruitmentOffers(catalog,dynasty.team,slot,levels.scouting)}
export function recruitDynasty(catalog:HistoricalCatalog,dynasty:DynastyV2,slot:number,id:string,levels:Levels):DynastyV2{return {...dynasty,team:recruit(catalog,dynasty.team,slot,id,levels.scouting)}}
export function advanceDynasty(catalog:HistoricalCatalog,dynasty:DynastyV2,levels:Levels){
 if(dynasty.version!==2||dynasty.season!==dynasty.history.length+1||!Object.hasOwn(difficulties,dynasty.team.difficulty)||rosterSalary(catalog,dynasty.team.roster)>difficulties[dynasty.team.difficulty].salaryCap)throw Error("Invalid dynasty");
 const draft:DraftSaveV16={ratingsVersion:2,simulationVersion:16,seed:dynasty.team.seed,selections:dynasty.team.roster};
 const result=runCatalogDraftV16(catalog,draft.selections,historicalSeasonRulesV16(catalog,draft,levels));
 const next:DynastyV2={...dynasty,season:dynasty.season+1,team:{...dynasty.team,moves:0,seed:(Math.imul(dynasty.team.seed,1664525)+1013904223)>>>0},history:[...dynasty.history,{season:dynasty.season,wins:result.wins,losses:result.losses,champion:result.champion}]};
 return {dynasty:next,result};
}
