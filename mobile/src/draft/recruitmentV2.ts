// Recruitment is a solo/dynasty mechanic; never changes historical attributes.
import {historicalEligible,type HistoricalCatalog} from "./historicalDraft.ts";
import {resolveDraftRosterV2,type DraftSelectionV2} from "./draftV16.ts";
import {difficulties,type Difficulty} from "./franchiseProgressionV2.ts";
export type RecruitmentState={roster:DraftSelectionV2[];moves:number;seed:number;difficulty:Difficulty};
export function salary(overall:number){if(!Number.isFinite(overall)||overall<55||overall>99)throw Error("Invalid overall");return Math.round(8+34*((overall-55)/44)**2)}
export function rosterSalary(catalog:HistoricalCatalog,roster:readonly DraftSelectionV2[]){return resolveDraftRosterV2(catalog,roster).reduce((n,p)=>n+salary(p.overall??NaN),0)}
export function recruitmentOffers(catalog:HistoricalCatalog,state:RecruitmentState,slot:number,scouting:number){
 if(!Object.hasOwn(difficulties,state.difficulty)||!Number.isInteger(scouting)||scouting<0||scouting>5||!Number.isInteger(slot)||slot<0||slot>=5||!Number.isInteger(state.moves)||state.moves<0||!Number.isSafeInteger(state.seed)||state.seed<0||state.seed>4294967295)throw Error("Invalid recruitment state");
 const rules=difficulties[state.difficulty],roster=resolveDraftRosterV2(catalog,state.roster);
 if(roster.length!==5||new Set(roster.map(p=>p.position)).size!==5||new Set(roster.map(p=>p.athleteId??p.id)).size!==5)throw Error("Complete unique roster required");
 if(state.moves>=rules.maxMoves)return [];
 const used=new Set(roster.map(p=>p.athleteId??p.id)),budget=rules.salaryCap-rosterSalary(catalog,state.roster)+salary(roster[slot].overall??NaN);
 const pool=catalog.players.filter(p=>p.ratingVersion===2&&typeof p.overall==="number"&&p.overall>=55&&p.overall<=99&&historicalEligible(p,roster[slot].position)&&!used.has(p.athleteId)&&salary(p.overall)<=budget).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 let seed=(state.seed^Math.imul(state.moves+1,0x9e3779b1)^Math.imul(slot+1,0x85ebca6b))>>>0;
 const offers:typeof pool=[];
 while(pool.length&&offers.length<2+scouting){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const p=pool.splice(Math.floor(seed/4294967296*pool.length),1)[0];offers.push(p);for(let i=pool.length-1;i>=0;i--)if(pool[i].athleteId===p.athleteId)pool.splice(i,1)}
 return offers;
}
export function recruit(catalog:HistoricalCatalog,state:RecruitmentState,slot:number,id:string,scouting:number):RecruitmentState{
 if(!recruitmentOffers(catalog,state,slot,scouting).some(p=>p.id===id))throw Error("Recruit not offered or exceeds cap");
 const roster=state.roster.map((p,i)=>i===slot?{...p,playerSeasonId:id}:p);
 resolveDraftRosterV2(catalog,roster);
 if(rosterSalary(catalog,roster)>difficulties[state.difficulty].salaryCap)throw Error("Salary cap exceeded");
 return {...state,roster,moves:state.moves+1};
}
