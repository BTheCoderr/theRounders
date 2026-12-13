// Experimental V16 lineup model. Not wired into V15 saves.
export type RatedPlayer = {
 id:string; athleteId?:string; position:"PG"|"SG"|"SF"|"PF"|"C";
 scoring:number; finishing:number; shooting:number; playmaking:number;
 perimeterDefense:number; interiorDefense:number; rebounding:number;
 availability:number; impact:number; overall?:number;
};
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const skills=["scoring","finishing","shooting","playmaking","perimeterDefense","interiorDefense","rebounding","availability","impact"] as const;
export function lineupV16(roster:readonly RatedPlayer[]){
 if(roster.length!==5||new Set(roster.map(p=>p.position)).size!==5||new Set(roster.map(p=>p.athleteId??p.id)).size!==5)throw new Error("Five unique players and positions required");
 for(const p of roster)for(const k of skills)if(!Number.isFinite(p[k])||p[k]<55||p[k]>99)throw new Error("Invalid V2 attribute: "+k);
 const ranked=(key:typeof skills[number])=>[...roster].sort((a,b)=>b[key]-a[key]||(a.id<b.id?-1:a.id>b.id?1:0));
 const avg=(key:typeof skills[number])=>roster.reduce((s,p)=>s+p[key],0)/5;
 const weighted=(key:typeof skills[number],weights:number[])=>ranked(key).reduce((s,p,i)=>s+p[key]*weights[i],0);
 const creators=ranked("playmaking"),scorers=ranked("scoring"),rim=ranked("interiorDefense"),perimeter=ranked("perimeterDefense"),boards=ranked("rebounding");
 const spacingCount=roster.filter(p=>p.shooting>=85).length;
 // High scoring is a provisional usage proxy, not measured usage.
 const highUsageCount=roster.filter(p=>p.scoring>=94).length;
 const fit=clamp((creators[0].playmaking>=85?1:-2)+(creators[1].playmaking>=83?1:0)+(rim[0].interiorDefense>=85?1:-2)+(spacingCount>=2?1:spacingCount===0?-2:0)-Math.max(0,highUsageCount-2),-6,4);
 const scoring=weighted("scoring",[.34,.25,.18,.13,.10]);
 const finishing=avg("finishing"),shooting=avg("shooting");
 const creation=weighted("playmaking",[.45,.25,.15,.10,.05]);
 const perimeterDefense=weighted("perimeterDefense",[.30,.25,.20,.15,.10]);
 const interiorDefense=weighted("interiorDefense",[.45,.25,.15,.10,.05]);
 const rebounding=weighted("rebounding",[.30,.25,.20,.15,.10]);
 const fitRating=80+fit*3;
 const offense=.28*scoring+.18*finishing+.18*shooting+.22*creation+.08*rebounding+.06*fitRating;
 const defense=.34*perimeterDefense+.36*interiorDefense+.22*rebounding+.08*fitRating;
 return {offense,defense,spacing:shooting,creation,scoring,finishing,perimeterDefense,interiorDefense,rebounding,fit,overall:.5*offense+.5*defense,roles:{primaryCreator:creators[0].id,secondaryCreator:creators[1].id,primaryScorer:scorers[0].id,rimProtector:rim[0].id,pointOfAttackDefender:perimeter[0].id,reboundAnchor:boards[0].id,spacingCount,highUsageCount}};
}
