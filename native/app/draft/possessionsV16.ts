// Experimental V16 possession engine. V15 remains unchanged.
export type TeamSkills={offense:number;defense:number;spacing:number;creation:number;scoring:number;finishing:number;perimeterDefense:number;interiorDefense:number;rebounding:number};
export type GameStats={points:number;fga:number;fgm:number;threeA:number;threeM:number;fta:number;ftm:number;oreb:number;dreb:number;turnovers:number;possessions:number};
export type GamePlan="balanced"|"defense"|"tempo"|"threes";
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const blank=():GameStats=>({points:0,fga:0,fgm:0,threeA:0,threeM:0,fta:0,ftm:0,oreb:0,dreb:0,turnovers:0,possessions:0});
export type GameEnvironment={pace?:number;threeRate?:number;homeEdge?:number;initialPlan?:GamePlan};
export function simulatePossessionsV16(home:TeamSkills,away:TeamSkills,seed:number,plan:GamePlan="balanced",env:GameEnvironment={}){
 for(const team of [home,away])for(const key of ["offense","defense","spacing","creation","scoring","finishing","perimeterDefense","interiorDefense","rebounding"] as const)if(!Number.isFinite(team[key])||team[key]<0||team[key]>100)throw new Error("Invalid team skill: "+key);
 if(env.pace!==undefined&&(!Number.isFinite(env.pace)||env.pace<60||env.pace>140))throw new Error("Invalid pace");
 if(env.threeRate!==undefined&&(!Number.isFinite(env.threeRate)||env.threeRate<0||env.threeRate>1))throw new Error("Invalid three-point rate");
 if(env.homeEdge!==undefined&&(!Number.isFinite(env.homeEdge)||Math.abs(env.homeEdge)>10))throw new Error("Invalid home edge");
 // Attribute percentiles are not literal efficiency percentages. Compress
 // their effect on per-possession probabilities, not on displayed ratings.
 const compress=(t:TeamSkills):TeamSkills=>({...t,scoring:80+(t.scoring-80)*.30,finishing:80+(t.finishing-80)*.30,spacing:80+(t.spacing-80)*.30,creation:80+(t.creation-80)*.30,perimeterDefense:80+(t.perimeterDefense-80)*.30,interiorDefense:80+(t.interiorDefense-80)*.30,rebounding:80+(t.rebounding-80)*.30});
 home=compress(home);away=compress(away);
 let state=seed>>>0;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const a=blank(),b=blank();
 const frames:{quarter:number;home:GameStats;away:GameStats}[]=[{quarter:0,home:{...a},away:{...b}}];
 function possession(at:TeamSkills,df:TeamSkills,s:GameStats,d:GameStats,style:GamePlan,fatigue:number){
  s.possessions++;
  const pressure=(df.perimeterDefense-at.creation)/220;
  if(random()<clamp(.12+pressure+fatigue*.025,.05,.27)){s.turnovers++;return}
  for(let attempt=0;attempt<4;attempt++){
   if(random()<clamp(.09+(at.finishing-df.interiorDefense)/450,.04,.17)){s.fta+=2;for(let i=0;i<2;i++)if(random()<clamp(.70+(at.scoring-75)/240,.55,.92)){s.ftm++;s.points++}return}
   const baseThree=env.threeRate??.32;
   const three=random()<(baseThree===0?0:clamp(baseThree+(at.spacing-75)/170+(style==="threes"?.18:0),.02,.65));
   s.fga++;if(three)s.threeA++;
   const chance=clamp((three?.35:.53)+(three?(at.spacing-df.perimeterDefense)/230:(.65*at.finishing+.35*at.scoring-df.interiorDefense)/210)+(at.creation-80)/500+((at===home?env.homeEdge??0:0)/250)-fatigue*.025-(style==="defense"?.025:0),.18,.72);
   if(random()<chance){s.fgm++;if(three)s.threeM++;s.points+=three?3:2;return}
   if(attempt<3&&random()<clamp(.24+(at.rebounding-df.rebounding)/200,.12,.38)){s.oreb++;continue}
   d.dreb++;return
  }
 }
 for(let q=1;q<=4;q++){
  const style=q>2?plan:(env.initialPlan??"balanced");
  const defense=style==="defense"?{...home,perimeterDefense:clamp(home.perimeterDefense+4,0,100),interiorDefense:clamp(home.interiorDefense+4,0,100)}:home;
  const count=Math.round((env.pace??98)/4)-1+Math.floor(random()*3)+(style==="tempo"?3:style==="defense"?-1:0);
  for(let i=0;i<count;i++){possession(home,away,a,b,style,(q-1)/3);possession(away,defense,b,a,"balanced",(q-1)/3)}
  frames.push({quarter:q,home:{...a},away:{...b}});
 }
 let overtime=0;
 while(a.points===b.points&&overtime<20){
  overtime++;
  for(let i=0;i<Math.max(5,Math.round((env.pace??98)*5/48));i++){possession(home,away,a,b,plan,1);possession(away,home,b,a,"balanced",1)}
  frames.push({quarter:4+overtime,home:{...a},away:{...b}});
 }
 return {frames,home:a,away:b,overtime,winner:a.points===b.points?"tie":a.points>b.points?"home":"away"};
}
