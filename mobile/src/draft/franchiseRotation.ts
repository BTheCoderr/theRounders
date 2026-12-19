// Deterministic franchise rotation for explicitly versioned drafts.
export type RotationCandidate={era:string;franchise:string};
export function rotateFranchise<T extends RotationCandidate>(candidates:readonly T[],previous:readonly RotationCandidate[],seed:number,round:number,reroll=false):T|null{
 if(!Number.isInteger(round)||round<0||round>=5||!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw Error("Invalid draft rotation input");
 if(!candidates.length)return null;
 const keys=new Set<string>();
 const stable=[...candidates].sort((a,b)=>a.era<b.era?-1:a.era>b.era?1:a.franchise<b.franchise?-1:a.franchise>b.franchise?1:0).filter(p=>{const key=JSON.stringify([p.era,p.franchise]);if(keys.has(key))return false;keys.add(key);return true});
 const usedTeams=new Set(previous.map(p=>p.franchise)),usedEras=new Set(previous.map(p=>p.era));
 const unseen=stable.filter(p=>!usedTeams.has(p.franchise));
 const pool=unseen.length?unseen:stable;
 const fresh=pool.filter(p=>!usedEras.has(p.era));
 const preferred=fresh.length?fresh:pool;
 let s=(seed^Math.imul(round+1,0x9e3779b1))>>>0;
 const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const eras=[...new Set(preferred.map(p=>p.era))];
 const era=eras[Math.floor(random()*eras.length)];
 const group=preferred.filter(p=>p.era===era);
 const first=group[Math.floor(random()*group.length)];
 if(!reroll)return first;
 const alternatives=pool.filter(p=>p.franchise!==first.franchise);
 if(!alternatives.length)return first;
 const freshAlternatives=alternatives.filter(p=>p.era!==first.era&&!usedEras.has(p.era));
 const rerollPool=freshAlternatives.length?freshAlternatives:alternatives;
 return rerollPool[Math.floor(random()*rerollPool.length)];
}
