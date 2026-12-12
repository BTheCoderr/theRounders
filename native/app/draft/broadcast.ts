// Replay presentation only: preserves the existing season simulation and rewards.
export function quarterSplit(total:number,seed:number):number[]{
 if(!Number.isSafeInteger(total)||total<0)throw new RangeError("Invalid total");
 let state=seed>>>0;
 const weights=Array.from({length:4},()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return 80+state%41});
 const sum=weights.reduce((a,b)=>a+b,0);
 const raw=weights.map(w=>total*w/sum);
 const parts=raw.map(Math.floor);
 const order=raw.map((n,i)=>({i,f:n-parts[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);
 const remainder=total-parts.reduce((a,b)=>a+b,0);
 for(let i=0;i<remainder;i++)parts[order[i].i]++;
 return parts;
}
export function replayFrames(points:number,opponentPoints:number,seed:number){
 const a=quarterSplit(points,seed),b=quarterSplit(opponentPoints,seed^0x9e3779b9);
 return Array.from({length:5},(_,quarter)=>({quarter,points:a.slice(0,quarter).reduce((x,y)=>x+y,0),opponentPoints:b.slice(0,quarter).reduce((x,y)=>x+y,0),quarters:a.slice(0,quarter),opponentQuarters:b.slice(0,quarter)}));
}
