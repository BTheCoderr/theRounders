import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runCatalogDraftV16,type DraftSelectionV2} from "../native/app/draft/draftV16.ts";
import {historicalEligible,type HistoricalCatalog} from "../native/app/draft/historicalDraft.ts";
import {historicalSeasonRulesV16,createDraftV16} from "../native/app/draft/savedDraftV16.ts";
import {newFranchise} from "../native/app/draft/franchiseManagementV2.ts";
const catalog:HistoricalCatalog=JSON.parse(readFileSync(process.argv[2],"utf8"));
assert.equal(catalog.distributionCleared,false);
function pick(name:string,season:number,position:DraftSelectionV2["position"]):DraftSelectionV2{
 const p=catalog.players.filter(p=>p.name===name&&p.season===season&&p.league==="NBA"&&historicalEligible(p,position)).sort((a,b)=>(b.games??0)-(a.games??0))[0];
 assert.ok(p,"Missing eligible player: "+name+" "+season+" "+position);
 return {playerSeasonId:p.id,position};
}
const core=[pick("Mike Conley",2017,"PG"),pick("Nick Anderson",1995,"SG"),pick("Kawhi Leonard",2017,"SF"),pick("Kristaps Porziņģis",2018,"C")];
const prime=[...core,pick("Kevin Garnett",2004,"PF")];
const late=[...core,pick("Kevin Garnett",2016,"PF")];
let primeWins=0,lateWins=0,primeTitles=0,lateTitles=0;
const n=64;
for(let seed=0;seed<n;seed++){
 const rules=historicalSeasonRulesV16(catalog,{...createDraftV16(seed),selections:prime},newFranchise().levels);
 const a=runCatalogDraftV16(catalog,prime,rules);
 const b=runCatalogDraftV16(catalog,late,rules);
 for(const result of [a,b]){
  assert.equal(result.wins+result.losses,82);
  assert.equal(result.games.length,82);
  assert.ok(result.games.every(g=>g.points!==g.opponentPoints));
  assert.ok(result.series.every(s=>s.wins===4||s.losses===4));
 }
 primeWins+=a.wins;lateWins+=b.wins;primeTitles+=Number(a.champion);lateTitles+=Number(b.champion);
}
console.log(JSON.stringify({seasonsPerRoster:n,primeMeanWins:primeWins/n,lateMeanWins:lateWins/n,primeTitles,lateTitles},null,2));
assert.ok(primeWins>lateWins,"Prime KG must improve average results");
