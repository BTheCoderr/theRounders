export const difficulties=["rookie","pro","legend"] as const;
export type Difficulty=typeof difficulties[number];
export type Question={prompt:string;choices:string[];answer:number;explanation:string};
type Row=[string,string,string,string,string,string];
const bank:Record<Difficulty,Row[]>={
 rookie:[
 ["How many players per team are on the court?","5","4","6","7","Five players form each on-court lineup."],
 ["How many points is a made free throw worth?","1","2","3","4","A successful free throw is worth one point."],
 ["What is a rebound?","Recovering a missed shot","Making a three","Passing to a teammate","Drawing a charge","A rebound is gaining possession after a missed shot."],
 ["How many quarters are in an NBA regulation game?","4","2","3","5","An NBA regulation game has four quarters."],
 ["What does PG stand for?","Point guard","Power guard","Post guard","Primary goal","PG is the point guard position."],
 ["What is an assist?","A pass leading directly to a made basket","A blocked shot","A missed free throw","A defensive rebound","An assist credits the pass that directly leads to a made basket."],
 ["What is a triple-double?","Double digits in three statistical categories","Three three-pointers","Three straight wins","Double digits in two categories","A triple-double requires at least ten in three statistical categories."],
 ["How many points is a shot from beyond the three-point arc worth?","3","1","2","4","A legal made shot from beyond the arc earns three points."]
 ],
 pro:[
 ["Which team drafted Kobe Bryant in 1996?","Charlotte Hornets","Los Angeles Lakers","Chicago Bulls","Philadelphia 76ers","Charlotte drafted Bryant and traded his rights to the Lakers."],
 ["Which team won the 2016 NBA championship?","Cleveland Cavaliers","Golden State Warriors","San Antonio Spurs","Miami Heat","Cleveland won the 2016 Finals."],
 ["Who was nicknamed The Dream?","Hakeem Olajuwon","Tim Duncan","Magic Johnson","Patrick Ewing","Olajuwon was known as The Dream."],
 ["Which franchise did Dirk Nowitzki play his entire NBA career for?","Dallas Mavericks","Milwaukee Bucks","Phoenix Suns","Boston Celtics","Nowitzki spent his entire NBA playing career with Dallas."],
 ["Who won the 1992 NBA Finals?","Chicago Bulls","Portland Trail Blazers","Detroit Pistons","Los Angeles Lakers","Chicago defeated Portland in the 1992 Finals."],
 ["Which team won the 2004 NBA Finals?","Detroit Pistons","Los Angeles Lakers","Indiana Pacers","San Antonio Spurs","Detroit defeated the Lakers in 2004."],
 ["What is the NBA regulation shot clock in seconds?","24","20","30","35","The standard full NBA shot clock is 24 seconds."],
 ["Which team selected Tim Duncan first overall in 1997?","San Antonio Spurs","Boston Celtics","Philadelphia 76ers","Vancouver Grizzlies","San Antonio selected Duncan with the first pick."]
 ],
 legend:[
 ["Who scored 100 points in a single NBA game in 1962?","Wilt Chamberlain","Bill Russell","Oscar Robertson","Elgin Baylor","Chamberlain scored 100 for Philadelphia against New York."],
 ["Which franchise won eight consecutive NBA titles from 1959 through 1966?","Boston Celtics","Los Angeles Lakers","Philadelphia 76ers","New York Knicks","Boston won eight straight championships during that span."],
 ["Who was the first NBA player to average a triple-double for a season?","Oscar Robertson","Magic Johnson","Russell Westbrook","Wilt Chamberlain","Robertson did it in the 1961–62 season."],
 ["Who won Finals MVP in 2008?","Paul Pierce","Kevin Garnett","Ray Allen","Kobe Bryant","Pierce earned Finals MVP after Boston defeated the Lakers."],
 ["Which team won the 1977 NBA championship?","Portland Trail Blazers","Philadelphia 76ers","Seattle SuperSonics","Phoenix Suns","Portland defeated Philadelphia in the 1977 Finals."],
 ["Who was the first overall pick of the 1984 NBA draft?","Hakeem Olajuwon","Michael Jordan","Charles Barkley","Sam Bowie","Houston selected Olajuwon first overall."],
 ["Which team selected Scottie Pippen in the 1987 draft?","Seattle SuperSonics","Chicago Bulls","Portland Trail Blazers","Boston Celtics","Seattle selected Pippen before trading his draft rights to Chicago."],
 ["Which franchise won its first NBA title in 2011?","Dallas Mavericks","Miami Heat","Oklahoma City Thunder","Orlando Magic","Dallas defeated Miami in the 2011 Finals."]
 ]};
function shuffle<T>(items:T[],seed:number){const a=[...items];let n=seed>>>0;for(let i=a.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function quizFor(day:string,difficulty:Difficulty):Question[]{
 const seed=Number(day.replaceAll("-",""))+difficulties.indexOf(difficulty)*193;
 return shuffle(bank[difficulty],seed).slice(0,4).map(([prompt,correct,a,b,c,explanation],i)=>{
  const choices=shuffle([correct,a,b,c],seed+i*7919);
  return {prompt,choices,answer:choices.indexOf(correct),explanation};
 });
}
export function scoreQuiz(questions:Question[],answers:number[]){
 if(answers.length!==questions.length||answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=questions[i].choices.length))return null;
 return questions.reduce((n,q,i)=>n+Number(q.answer===answers[i]),0);
}
