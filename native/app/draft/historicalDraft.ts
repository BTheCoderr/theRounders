// Historical draft adapter. No generated identities or invented franchise names.
export type HistoricalStats={points:number|null;rebounds:number|null;assists:number|null;steals:number|null;blocks:number|null;minutes:number|null};
export type HistoricalTeam={team:string;season:number;league:string;offense:number;defense:number;creation:number;spacing:number;pace:number;threeRate:number};
export type HistoricalRatingV2={ratingVersion:2;ratingConfidence:number;scoring:number;finishing:number;shooting:number;playmaking:number;perimeterDefense:number;interiorDefense:number;rebounding:number;availability:number;impact:number};
export type HistoricalPlayer=Partial<HistoricalRatingV2>&{id:string;athleteId:string;name:string;season:number;league:string;team:string;teamName:string;position:string|null;careerPosition?:string;era:string;overall?:number;offense:number;defense:number;spacing:number;creation:number;games:number|null;stats?:HistoricalStats};
export type HistoricalCatalog={source:string;distributionCleared:boolean;players:HistoricalPlayer[];teams?:HistoricalTeam[]};
export const historicalPositions=["PG","SG","SF","PF","C"] as const;
export function historicalEligible(p:HistoricalPlayer,position:string){
 if(p.position)return p.position===position;
 // Broad recorded career positions support role selection without claiming an exact historical position.
 const roles=(p.careerPosition??"").split("-");
 return roles.some(r=>r===position||r==="G"&&(position==="PG"||position==="SG")||r==="F"&&(position==="SF"||position==="PF"));
}
export function makeHistoricalDraft(catalog:HistoricalCatalog){
 const records=catalog.players;
 const pools=new Map<string,HistoricalPlayer[]>();
 for(const p of records)for(const pos of historicalPositions)if(historicalEligible(p,pos)){
  const key=p.era+":"+pos;
  const group=pools.get(key)??[];group.push(p);pools.set(key,group);
 }
 for(const group of pools.values())group.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return {records,offer(era:string,position:string,seed:number,usedAthletes:readonly string[]=[]){
  const excluded=new Set(usedAthletes);
  const candidates=(pools.get(era+":"+position)??[]).filter(p=>!excluded.has(p.athleteId));
  let state=seed>>>0;
  const pick=(n:number)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
  const teams=[...new Set(candidates.map(p=>p.teamName))].sort();
  if(!teams.length)return null;
  const team=teams[pick(teams.length)];
  const choices:HistoricalPlayer[]=[];
  const featured=candidates.filter(p=>p.teamName===team);
  choices.push(featured[pick(featured.length)]);
  while(choices.length<3){
   const remaining=candidates.filter(p=>!choices.some(c=>c.athleteId===p.athleteId));
   if(!remaining.length)break;
   choices.push(remaining[pick(remaining.length)]);
  }
  return {era,position,team,choices};
 }};
}
