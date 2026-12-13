// Experimental franchise development; existing progression saves are untouched.
export const startingCoins=500;
export const costs={training:400,recovery:300,scouting:250,chemistry:600,coaching:800,facility:1000} as const;
export type Upgrade=keyof typeof costs;
export type Levels=Record<Upgrade,number>;
export function upgradeCost(kind:Upgrade,level:number){
 if(!Object.hasOwn(costs,kind)||!Number.isInteger(level)||level<0||level>=5)throw Error("Invalid upgrade level");
 return Math.round(costs[kind]*1.8**level);
}
export const difficulties={
 rookie:{salaryCap:150,maxMoves:4},pro:{salaryCap:145,maxMoves:3},
 allStar:{salaryCap:135,maxMoves:2},hallOfFame:{salaryCap:125,maxMoves:2},legend:{salaryCap:120,maxMoves:1}
} as const;
export type Difficulty=keyof typeof difficulties;
export function gmLevel(xp:number){
 if(!Number.isSafeInteger(xp)||xp<0)throw Error("Invalid XP");
 const level=Math.floor((1+Math.sqrt(1+8*xp/100))/2);
 return {level,nextLevelXP:100*level*(level+1)/2};
}
export const rewards={dailyChallenge:100,seasonWin:15,hoopIQ:75,playoffQualification:200,playoffRound:250,championship:1000} as const;
export const dailyLimits={dailyChallenge:1,seasonWin:5,hoopIQ:3} as const;
export const achievements={firstRing:{coins:500,xp:250},backToBack:{coins:750,xp:400},threePeat:{coins:1500,xp:750},untouchables:{coins:10000,xp:2500},basketballGenius:{coins:500,xp:500}} as const;
export function earnedAchievements(seasons:readonly {wins:number;losses:number;champion:boolean}[],quizStreak:number){
 if(!Number.isSafeInteger(quizStreak)||quizStreak<0)throw Error("Invalid quiz streak");
 const result:(keyof typeof achievements)[]=[];let streak=0,best=0;
 for(const s of seasons){
  if(!Number.isInteger(s.wins)||!Number.isInteger(s.losses)||s.wins<0||s.losses<0||s.wins+s.losses!==82)throw Error("Invalid season");
  streak=s.champion?streak+1:0;best=Math.max(best,streak);
 }
 if(best>=1)result.push("firstRing");if(best>=2)result.push("backToBack");if(best>=3)result.push("threePeat");
 if(seasons.some(s=>s.wins===82))result.push("untouchables");
 if(quizStreak>=100)result.push("basketballGenius");
 return result;
}
