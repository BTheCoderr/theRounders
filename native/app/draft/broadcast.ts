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

export const tactics=["balanced","defense","tempo","threes"] as const;
export type Tactic=typeof tactics[number];
export type CoachingRatings={offense:number;defense:number;spacing:number;creation:number};
export function coachFrames(points:number,opponentPoints:number,seed:number,ratings:CoachingRatings,tactic:Tactic){
 const base=replayFrames(points,opponentPoints,seed);
 const a=[...base[4].quarters],b=[...base[4].opponentQuarters];
 const skill=(v:number)=>Math.max(0,Math.min(100,v));
 for(let q=2;q<4;q++){
  const roll=((Math.imul((seed^((q+1)*7919))>>>0,1664525)+1013904223)>>>0)%9-4;
  if(tactic==="defense"){a[q]=Math.max(0,a[q]-2);b[q]=Math.max(0,b[q]-Math.round((skill(ratings.defense)-60)/8)+Math.max(0,roll));}
  if(tactic==="tempo"){a[q]=Math.max(0,a[q]+Math.round((skill(ratings.creation)-60)/6)+roll);b[q]+=3;}
  if(tactic==="threes"){a[q]=Math.max(0,a[q]+Math.round((skill(ratings.spacing)-75)/5)+roll*2);b[q]+=1;}
 }
 // Resolve a tied exhibition with a decisive final possession.
 if(a.reduce((x,y)=>x+y,0)===b.reduce((x,y)=>x+y,0)){
  if((seed>>>0)%2===0)a[3]+=2;else b[3]+=2;
 }
 return Array.from({length:5},(_,quarter)=>({quarter,points:a.slice(0,quarter).reduce((x,y)=>x+y,0),opponentPoints:b.slice(0,quarter).reduce((x,y)=>x+y,0),quarters:a.slice(0,quarter),opponentQuarters:b.slice(0,quarter)}));
}
