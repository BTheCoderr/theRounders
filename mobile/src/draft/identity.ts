// Geographic labels for historical roster context, not fictional team identities.
// Internal franchise keys remain unchanged for deterministic simulation.
const locations:Record<string,string>={LAL:"Los Angeles · A",LAC:"Los Angeles · B",UTA:"Utah",DET:"Detroit",CHI:"Chicago",POR:"Portland",IND:"Indiana",BOS:"Boston",ATL:"Atlanta",PHX:"Phoenix",HOU:"Houston",SAS:"San Antonio",NYK:"New York",NJN:"New Jersey",MIA:"Miami",SEA:"Seattle",ORL:"Orlando",DEN:"Denver",MIN:"Minnesota",DAL:"Dallas",GSW:"Bay Area",CLE:"Cleveland",OKC:"Oklahoma City",TOR:"Toronto",MIL:"Milwaukee",PHI:"Philadelphia",SAC:"Sacramento",WAS:"Washington",MEM:"Memphis",CHH:"Charlotte · earlier club",CHA:"Charlotte · later club",NOH:"New Orleans · earlier era",NOP:"New Orleans · later era"};
export function historicalLocation(code:string){return locations[code]??"Historical club"}
export const historicalLocations=locations;
export const independentNotice="Independent basketball history and fantasy simulation. No league, team or athlete endorsement. Game ratings and results are original fictional estimates, not official statistics or real-world predictions.";
