import type {Dynasty,Year,Contract} from "./dynasty.ts";
import {activePlayer} from "./dynasty.ts";
import {playerRating} from "./engine.ts";

export function careerMilestones(history:readonly Year[]){
 const wins=history.reduce((n,y)=>n+y.wins,0),titles=history.filter(y=>y.champion).length;
 let streak=0,longest=0;
 for(const y of history){streak=y.champion?streak+1:0;longest=Math.max(longest,streak)}
 const bestWins=Math.max(0,...history.map(y=>y.wins));
 const items=[
  {id:"first",name:"First banner",description:"Win a championship",current:titles,target:1},
  {id:"repeat",name:"Back to back",description:"Win two consecutive titles",current:longest,target:2},
  {id:"threepeat",name:"Three-peat",description:"Win three consecutive titles",current:longest,target:3},
  {id:"500",name:"500 club",description:"Win 500 regular-season games",current:wins,target:500},
  {id:"five",name:"Five rings",description:"Win five championships",current:titles,target:5},
  {id:"70",name:"Elite season",description:"Win 70 games in one season",current:bestWins,target:70},
  {id:"decade",name:"The long game",description:"Complete all ten seasons",current:history.length,target:10},
 ];
 return items.map(m=>({...m,earned:m.current>=m.target,progress:Math.min(1,m.current/m.target)}));
}
export function trophyRoom(d:Pick<Dynasty,"history">){
 return {banners:d.history.filter(y=>y.champion).map(y=>({year:y.year,wins:y.wins,losses:y.losses})),
  seasons:Array.from({length:10},(_,i)=>{const y=d.history.find(y=>y.year===i+1);return {year:i+1,status:!y?"future":y.champion?"champion":y.wins>=42?"playoffs":"regular",record:y?y.wins+"–"+y.losses:null}}),
  milestones:careerMilestones(d.history)};
}
export function newMilestones(history:readonly Year[]){
 if(!history.length)return [];
 const previous=new Set(careerMilestones(history.slice(0,-1)).filter(m=>m.earned).map(m=>m.id));
 return careerMilestones(history).filter(m=>m.earned&&!previous.has(m.id));
}
export function development(c:Contract){
 const current=playerRating(activePlayer(c));
 const previous=c.tenure>0?playerRating(activePlayer({...c,age:c.age-1,tenure:c.tenure-1})):current;
 return {rating:current,change:current-previous};
}
