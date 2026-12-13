import {advanceDynasty,type DynastyV2} from "./dynastyV2.ts";
import {creditReward,projectWallet,type FranchiseState} from "./franchiseManagementV2.ts";
import type {HistoricalCatalog} from "./historicalDraft.ts";
export type DynastyCareerV2={dynasty:DynastyV2;franchise:FranchiseState};
export function settleDynastySeason(catalog:HistoricalCatalog,career:DynastyCareerV2,day:string,expectedSeason:number){
 if(career.dynasty.season!==expectedSeason)throw Error("Season already advanced");
 const {dynasty,result}=advanceDynasty(catalog,career.dynasty,career.franchise.levels);
 const key="dynasty:"+career.dynasty.team.seed+":"+expectedSeason;
 let franchise=career.franchise;
 for(const [i,g] of result.games.entries())if(g.won)franchise=creditReward(franchise,"seasonWin",key+":"+i,day);
 if(result.qualified)franchise=creditReward(franchise,"playoffQualification",key,day);
 for(const [i,s] of result.series.entries())if(s.wins===4)franchise=creditReward(franchise,"playoffRound",key+":"+i,day);
 if(result.champion)franchise=creditReward(franchise,"championship",key,day);
 return {career:{dynasty,franchise},result,coinsEarned:projectWallet(franchise.ledger).coins-projectWallet(career.franchise.ledger).coins};
}
