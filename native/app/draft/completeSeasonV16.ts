import {playSavedDraftV16,type DraftSaveV16} from "./savedDraftV16.ts";
import {creditReward,projectWallet,type FranchiseState} from "./franchiseManagementV2.ts";
import type {HistoricalCatalog} from "./historicalDraft.ts";
export function completeLocalSeason(catalog:HistoricalCatalog,save:DraftSaveV16,state:FranchiseState,day:string){
 const result=playSavedDraftV16(catalog,save,state.levels);
 const key="v16:"+save.seed;
 let next=state;
 for(const [i,g] of result.games.entries())if(g.won)next=creditReward(next,"seasonWin",key+":"+i,day);
 if(result.qualified)next=creditReward(next,"playoffQualification",key,day);
 for(const [i,s] of result.series.entries())if(s.wins===4)next=creditReward(next,"playoffRound",key+":"+i,day);
 if(result.champion)next=creditReward(next,"championship",key,day);
 return {result,state:next,coinsEarned:projectWallet(next.ledger).coins-projectWallet(state.ledger).coins};
}
