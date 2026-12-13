// Local season settlement: persist this envelope atomically, never use for online wallets.
import {completeLocalSeason} from "./completeSeasonV16.ts";
import {projectWallet,type FranchiseState} from "./franchiseManagementV2.ts";
import type {HistoricalCatalog} from "./historicalDraft.ts";
import type {DraftSaveV16} from "./savedDraftV16.ts";
export type CompletedSeasonV16={seed:number;ratingsVersion:2;simulationVersion:16;playerSeasonIds:string[];wins:number;losses:number;qualified:boolean;champion:boolean;coinsEarned:number;day:string};
export type LocalCareerV16={franchise:FranchiseState;completed:CompletedSeasonV16[]};
export function settleLocalSeason(catalog:HistoricalCatalog,draft:DraftSaveV16,career:LocalCareerV16,day:string){
 const existing=career.completed.find(s=>s.seed===draft.seed);
 if(existing){
  if(JSON.stringify(existing.playerSeasonIds)!==JSON.stringify(draft.selections.map(s=>s.playerSeasonId)))throw Error("Season seed already settled");
  return {career,summary:existing,replayed:true};
 }
 const completed=completeLocalSeason(catalog,draft,career.franchise,day);
 projectWallet(completed.state.ledger);
 const summary:CompletedSeasonV16={seed:draft.seed,ratingsVersion:2,simulationVersion:16,playerSeasonIds:completed.result.playerSeasonIds,wins:completed.result.wins,losses:completed.result.losses,qualified:completed.result.qualified,champion:completed.result.champion,coinsEarned:completed.coinsEarned,day};
 return {career:{franchise:completed.state,completed:[...career.completed,summary]},summary,replayed:false};
}
