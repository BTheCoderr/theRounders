import {validDay} from "./clock.ts";
export const weeklyRewards={rp:500,xp:150,coins:100} as const;
export function weeklyChallenge(day:string){
 if(!validDay(day))return null;
 const monday=new Date(day+"T00:00:00Z");
 monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));
 const start=monday.toISOString().slice(0,10);
 const next=new Date(monday);next.setUTCDate(next.getUTCDate()+7);
 const index=Math.floor(monday.getTime()/604800000);
 const goals=[
  {name:"The playoff push",description:"Win at least 50 games",wins:50,champion:false},
  {name:"The contender",description:"Win at least 55 games",wins:55,champion:false},
  {name:"Banner hunt",description:"Win a championship",wins:0,champion:true}
 ] as const;
 const goal=goals[((index%goals.length)+goals.length)%goals.length];
 return {start,next:next.toISOString().slice(0,10),seed:100000000+Number(start.replaceAll("-","")),goal};
}
export function weeklyStatus(day:string,events:readonly string[],result?:{id:string;wins:number;champion:boolean}){
 const challenge=weeklyChallenge(day);
 if(!challenge)return null;
 const rewardKey="weekly:"+challenge.start;
 const credited=events.includes(rewardKey);
 const qualified=!!result&&result.wins>=challenge.goal.wins&&(!challenge.goal.champion||result.champion);
 const earned=!!result&&events.includes(rewardKey+":"+result.id);
 return {challenge,rewardKey,credited,qualified,earned};
}
