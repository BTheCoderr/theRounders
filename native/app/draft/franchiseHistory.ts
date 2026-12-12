// Historical labels are factual references, not licensed team branding.
// Years are starting years of seasons (inclusive).
type Span=readonly [number,number,string];
export const franchiseHistory:Record<string,readonly Span[]>={
 F01:[[1948,1959,"Minneapolis Lakers"],[1960,2026,"Los Angeles Lakers"]],
 F02:[[1974,1978,"New Orleans Jazz"],[1979,2026,"Utah Jazz"]],
 F03:[[1948,1956,"Fort Wayne Pistons"],[1957,2026,"Detroit Pistons"]],
 F04:[[1966,2026,"Chicago Bulls"]],
 F05:[[1946,2026,"Boston Celtics"]],
 F06:[[1967,1975,"Indiana Pacers (ABA)"],[1976,2026,"Indiana Pacers"]],
 F07:[[1946,2026,"New York Knicks"]],
 F08:[[1949,1950,"Tri-Cities Blackhawks"],[1951,1954,"Milwaukee Hawks"],[1955,1967,"St. Louis Hawks"],[1968,2026,"Atlanta Hawks"]],
 F09:[[1968,2026,"Phoenix Suns"]],
 F10:[[1967,1970,"San Diego Rockets"],[1971,2026,"Houston Rockets"]],
 F11:[[1967,1969,"Dallas Chaparrals (ABA)"],[1970,1970,"Texas Chaparrals (ABA)"],[1971,1972,"Dallas Chaparrals (ABA)"],[1973,1975,"San Antonio Spurs (ABA)"],[1976,2026,"San Antonio Spurs"]],
 F12:[[1980,2026,"Dallas Mavericks"]],
 F13:[[1967,1967,"New Jersey Americans (ABA)"],[1968,1975,"New York Nets (ABA)"],[1976,1976,"New York Nets"],[1977,2011,"New Jersey Nets"],[2012,2026,"Brooklyn Nets"]],
 F14:[[1988,2026,"Miami Heat"]],
 F15:[[1967,2007,"Seattle SuperSonics"],[2008,2026,"Oklahoma City Thunder"]],
 F16:[[1989,2026,"Orlando Magic"]],
 F17:[[1967,1973,"Denver Rockets (ABA)"],[1974,1975,"Denver Nuggets (ABA)"],[1976,2026,"Denver Nuggets"]],
 F18:[[1989,2026,"Minnesota Timberwolves"]],
 F19:[[1970,2026,"Portland Trail Blazers"]],
 F20:[[1946,1961,"Philadelphia Warriors"],[1962,1970,"San Francisco Warriors"],[1971,2026,"Golden State Warriors"]],
 F21:[[1970,1977,"Buffalo Braves"],[1978,1983,"San Diego Clippers"],[1984,2026,"Los Angeles Clippers"]],
 F22:[[1970,2026,"Cleveland Cavaliers"]],
 F23:[[1948,1956,"Rochester Royals"],[1957,1971,"Cincinnati Royals"],[1972,1974,"Kansas City–Omaha Kings"],[1975,1984,"Kansas City Kings"],[1985,2026,"Sacramento Kings"]],
 F24:[[1995,2026,"Toronto Raptors"]],
 F25:[[1968,2026,"Milwaukee Bucks"]],
 F26:[[1949,1962,"Syracuse Nationals"],[1963,2026,"Philadelphia 76ers"]],
 F27:[[1961,1961,"Chicago Packers"],[1962,1962,"Chicago Zephyrs"],[1963,1972,"Baltimore Bullets"],[1973,1973,"Capital Bullets"],[1974,1996,"Washington Bullets"],[1997,2026,"Washington Wizards"]],
 F28:[[1946,1950,"Washington Capitols"]],
 F29:[[1995,2000,"Vancouver Grizzlies"],[2001,2026,"Memphis Grizzlies"]],
 F30:[[1988,2001,"Charlotte Hornets"],[2004,2013,"Charlotte Bobcats"],[2014,2026,"Charlotte Hornets"]],
 F31:[[1947,1954,"Baltimore Bullets (original franchise)"]],
 F32:[[2002,2004,"New Orleans Hornets"],[2005,2006,"New Orleans/Oklahoma City Hornets"],[2007,2012,"New Orleans Hornets"],[2013,2026,"New Orleans Pelicans"]]
};
export function historicalTeamsForEra(era:string){
 const years=era.match(/\d{4}/g)?.map(Number);
 if(!years||years.length!==2)return [];
 return Object.entries(franchiseHistory).flatMap(([id,spans])=>spans.filter(([start,end])=>start<=years[1]&&end>=years[0]).map(([start,end,name])=>({id,name,start:Math.max(start,years[0]),end:Math.min(end,years[1])})));
}
export function historicalName(id:string,era:string){
 return historicalTeamsForEra(era).filter(t=>t.id===id).map(t=>t.name).join(" / ");
}
