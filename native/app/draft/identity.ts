import data from "./historical.generated.ts";
export const historicalLocations:Record<string,string>=Object.fromEntries(data.players.map(p=>[p.teamName,p.teamName]));
export function historicalLocation(code:string){return historicalLocations[code]??code}
export const independentNotice="Independent historical basketball simulation. Original gameplay ratings; no league, team or athlete endorsement.";
