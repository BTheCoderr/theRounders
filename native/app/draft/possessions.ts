// Versioned possession engine, independent of legacy ranked draft results.
export type TeamSkills={offense:number;defense:number;spacing:number;creation:number};
export type GameStats={points:number;fga:number;fgm:number;threeA:number;threeM:number;fta:number;ftm:number;oreb:number;dreb:number;turnovers:number;possessions:number};
export type GamePlan="balanced"|"defense"|"tempo"|"threes";
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const blank=():GameStats=>({points:0,fga:0,fgm:0,threeA:0,threeM:0,fta:0,ftm:0,oreb:0,dreb:0,turnovers:0,possessions:0});
export type GameEnvironment={pace?:number;threeRate?:number;homeEdge?:number;initialPlan?:GamePlan};
export function simulatePossessions(home:TeamSkills,away:TeamSkills,seed:number,plan:GamePlan="balanced",env:GameEnvironment={}){
 // Historical pace can be unavailable or malformed. Never enter a zero-possession overtime loop.
 env={...env,pace:Number.isFinite(env.pace)?clamp(env.pace!,60,140):98,threeRate:Number.isFinite(env.threeRate)?clamp(env.threeRate!,0,1):.32,homeEdge:Number.isFinite(env.homeEdge)?clamp(env.homeEdge!,-10,10):0};
 for(const t of [home,away])for(const k of ["offense","defense","spacing","creation"] as const)if(!Number.isFinite(t[k]))throw new Error("Invalid historical team skill: "+k);
 let state=seed>>>0;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const a=blank(),b=blank();
 const frames:{quarter:number;home:GameStats;away:GameStats}[]=[{quarter:0,home:{...a},away:{...b}}];
 function possession(at:TeamSkills,df:TeamSkills,s:GameStats,d:GameStats,style:GamePlan,fatigue:number){
  s.possessions++;
  const pressure=(df.defense-at.creation)/250;
  if(random()<clamp(.12+pressure+fatigue*.025,.05,.27)){s.turnovers++;return}
  for(let attempt=0;attempt<4;attempt++){
   if(random()<.09){s.fta+=2;for(let i=0;i<2;i++)if(random()<clamp(.70+(at.offense-75)/200,.55,.92)){s.ftm++;s.points++}return}
   const baseThree=env.threeRate??.32;
   const three=random()<(baseThree===0?0:clamp(baseThree+(at.spacing-75)/170+(style==="threes"?.18:0),.02,.65));
   s.fga++;if(three)s.threeA++;
   const chance=clamp((three?.35:.53)+(at.offense-df.defense)/210+(three?(at.spacing-75)/220:0)-fatigue*.025-(style==="defense"?.025:0),.18,.72);
   if(random()<chance){s.fgm++;if(three)s.threeM++;s.points+=three?3:2;return}
   if(attempt<3&&random()<clamp(.24+(at.offense-df.defense)/300,.12,.38)){s.oreb++;continue}
   d.dreb++;return
  }
 }
 for(let q=1;q<=4;q++){
  const style=q>2?plan:(env.initialPlan??"balanced");
  const defense=style==="defense"?{...home,defense:clamp(home.defense+6,0,100)}:home;
  const count=Math.round((env.pace??98)/4)-1+Math.floor(random()*3)+(style==="tempo"?3:style==="defense"?-1:0);
  for(let i=0;i<count;i++){possession({...home,offense:home.offense+(env.homeEdge??0)},away,a,b,style,(q-1)/3);possession(away,defense,b,a,"balanced",(q-1)/3)}
  frames.push({quarter:q,home:{...a},away:{...b}});
 }
 let overtime=0;
 while(a.points===b.points&&overtime<20){
  overtime++;
  for(let i=0;i<Math.max(5,Math.round((env.pace??98)*5/48));i++){possession(home,away,a,b,plan,1);possession(away,home,b,a,"balanced",1)}
  frames.push({quarter:4+overtime,home:{...a},away:{...b}});
 }
 if(a.points===b.points)throw new Error("Game could not resolve overtime. Please retry with a new seed.");
 return {frames,home:a,away:b,overtime,winner:a.points===b.points?"tie":a.points>b.points?"home":"away"};
}
