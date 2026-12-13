import historical from "./historical.generated.ts";
import type {HistoricalPlayer} from "./historicalDraft.ts";
export const quizLength=8;
export const difficulties=["rookie","pro","legend"] as const;
export type Difficulty=typeof difficulties[number];
export type Question={prompt:string;choices:string[];answer:number;explanation:string;weight:1|2};
type Row=[string,string,string,string,string,string];
const bank:Record<Difficulty,Row[]>={
 rookie:[
 ["How many players per team are on the court?","5","4","6","7","Five players form each on-court lineup."],
 ["How many points is a made free throw worth?","1","2","3","4","A successful free throw is worth one point."],
 ["What is a rebound?","Recovering a missed shot","Making a three","Passing to a teammate","Drawing a charge","A rebound is gaining possession after a missed shot."],
 ["How many quarters are in a standard NBA regulation game?","4","2","3","5","NBA regulation games have four quarters."],
 ["What does PG stand for?","Point guard","Power guard","Post guard","Primary goal","PG is the point guard position."],
 ["What is an assist?","A pass leading directly to a made basket","A blocked shot","A missed free throw","A defensive rebound","An assist credits the pass that directly leads to a made basket."],
 ["What is a triple-double?","Double digits in three statistical categories","Three three-pointers","Three straight wins","Double digits in two categories","A triple-double requires at least ten in three statistical categories."],
 ["How many points is a shot from beyond the three-point arc worth?","3","1","2","4","A legal made shot from beyond the arc earns three points."],
 ["What does C stand for in a lineup?","Center","Captain","Coach","Corner","C is the center position."],
 ["What does SG stand for?","Shooting guard","Starting guard","Screen guard","Scoring goal","SG is shooting guard."],
 ["What does SF stand for?","Small forward","Strong forward","Scoring finisher","Starting forward","SF is small forward."],
 ["What does PF stand for?","Power forward","Point forward","Primary finisher","Passing forward","PF is power forward."],
 ["How long is an NBA regulation quarter?","12 minutes","10 minutes","15 minutes","8 minutes","NBA regulation quarters last 12 minutes."],
 ["How long is NBA regulation play, excluding overtime?","48 minutes","40 minutes","60 minutes","36 minutes","Four 12-minute quarters total 48 minutes."],
 ["How long is an NBA overtime period?","5 minutes","3 minutes","8 minutes","12 minutes","NBA overtime periods last five minutes."],
 ["How many points is a normal made shot inside the arc worth?","2","1","3","4","A normal field goal inside the arc is worth two points."],
 ["What is a steal?","Legally taking possession from an opponent","Making a free throw","Calling a timeout","Setting a screen","A steal credits a defender for causing a turnover and gaining possession."],
 ["What is a blocked shot?","A defender legally deflects a shot attempt","A player sets a screen","A shot misses the rim","A player commits a travel","A block is a legal deflection of a field-goal attempt."],
 ["What is a turnover?","Losing possession before a shot or scoring opportunity","Winning a rebound","Making a dunk","Starting overtime","A turnover gives the opposing team possession."],
 ["What is a double-double?","At least ten in two statistical categories","Two consecutive dunks","Two made free throws","Twenty points exactly","A double-double records double figures in two categories."],
 ["What does FT stand for in a box score?","Free throw","Fast team","Final time","Full transition","FT stands for free throw."],
 ["What does FG stand for?","Field goal","First guard","Final game","Full grip","FG stands for field goal."],
 ["What is an offensive rebound?","Recovering your team's missed shot","Recovering an opponent's missed shot","Intercepting a pass","Blocking a shot","An offensive rebound keeps the attacking team in possession."],
 ["What is a defensive rebound?","Recovering an opponent's missed shot","Recovering your team's missed shot","Taking a charge","Making a layup","A defensive rebound ends the opponent's missed-shot possession."],
 ["What is a layup?","A close-range shot toward the basket","A pass across the court","A three-point attempt","A free throw","A layup is a shot taken near the basket."],
 ["What is a dunk?","Putting the ball directly through the hoop from above","Bouncing the ball twice","A long-distance pass","A defensive foul","A dunk finishes the ball through the rim from above."],
 ["What is a screen used for?","Helping a teammate get open","Stopping the game clock","Replacing a referee","Awarding free throws","A legal screen obstructs a defender's path to help a teammate."],
 ["What is a fast break?","A quick attack before the defense is set","An official timeout","A foul after the buzzer","A slow half-court possession","Fast breaks exploit transition opportunities."],
 ["What is a jump ball?","A referee tosses the ball for players to contest","A player shoots from half court","A coach calls a timeout","A pass off the backboard","A jump ball begins with an official tossing the ball between opponents."],
 ["What is the paint?","The marked lane near the basket","The center circle","The bench area","The three-point line","The paint is the lane near the basket."],
 ["What is a buzzer-beater?","A shot released before the period expires that goes in","A shot taken after the final buzzer","A missed technical free throw","A halftime substitution","A buzzer-beater is a successful shot released before time expires."],
 ["What does a team need to win a completed game?","More points than its opponent","More assists than its opponent","More rebounds than its opponent","Fewer timeouts","The winner is determined by the final score."],
 ["What does an 82–0 regular-season record mean?","82 wins and no losses","82 losses and no wins","82 total points","82 playoff wins","The first number is wins; the second is losses."],
 ["What is a best-of-seven series?","The first team to four wins advances","The first team to seven wins advances","Exactly seven games must be played","The highest total points wins","Four wins clinch a best-of-seven series."]
 ],
 pro:[
 ["What is a pick-and-roll?","A screen followed by a cut toward the basket","A screen followed by a timeout","A shot followed by a substitution","A pass followed by a jump ball","The screener rolls toward the basket after setting the screen."],
 ["What does field-goal percentage measure?","Made field goals divided by attempted field goals","Points divided by minutes","Assists divided by turnovers","Free throws divided by rebounds","Field-goal percentage measures the share of field-goal attempts made."],
 ["What is a backdoor cut?","A cut behind a defender toward the basket","A retreat to the half-court line","A screen at the sideline","A substitution during a timeout","A backdoor cut exploits a defender denying the passing lane."],
 ["What does an assist-to-turnover ratio compare?","Assists to turnovers","Points to assists","Rebounds to fouls","Minutes to field goals","The ratio describes playmaking production relative to turnovers."],
 ["What is a mismatch in basketball?","An advantageous difference between opposing matchups","A tie at halftime","A missed free throw","An incorrect scoreboard","An offense may exploit a size, speed or skill mismatch."],
 ["What is a transition takeoff opportunity?","A chance to attack before the defense organizes","An automatic extra possession","A mandatory substitution","A free throw after every rebound","Transition offense looks for numerical or positional advantages before defenders recover."],
 ["What is an isolation possession?","An offense clears space for one player to attack a defender","Five players screen simultaneously","A defensive team plays a full-court press","A coach challenges a call","Isolation gives a player room to attack an individual matchup."],
 ["What does a box out accomplish?","Establishes position between an opponent and the basket","Forces an opponent out of bounds","Automatically earns a rebound","Stops the shot clock","Boxing out improves the chance to secure a missed shot."],
 ["What is a sixth man?","An important reserve who comes off the bench","A sixth player on the court","The team's head coach","The starting center","A sixth man provides meaningful production off the bench."],
 ["What is a corner three?","A three-point shot from a baseline corner","A three-point shot from midcourt","A three-point play after a foul","A free throw from the corner","The corner is the area near the intersection of the baseline and sideline."],
 ["What is a floater?","A high-arcing short shot over defenders","A full-court pass","An intentional foul","A shot from the bench","A floater helps a smaller attacker finish above rim protectors."],
 ["What does a full-court press do?","Applies defensive pressure across the length of the court","Allows uncontested passes","Requires all players to stay near the rim","Prevents substitutions","A press pressures the offense before it reaches the frontcourt."],
 ["What is an outlet pass?","A pass that starts the break after a defensive rebound","A pass to the scorer's table","A pass after the final horn","An inbound pass after a technical foul","A quick outlet can initiate transition offense."],
 ["What is a give-and-go?","Pass to a teammate, then cut to receive a return pass","Dribble until the clock expires","Set two stationary screens","Make a free throw and substitute","The initial passer cuts to create a return passing opportunity."]
 ],
 legend:[
 ["A defense traps the ball handler. Which pass often exploits the trap?","A quick pass to the open short roller","A pass into the trap","A blind pass into the crowd","Holding until the shot clock expires","A short-roll outlet can create a four-on-three advantage."],
 ["Against a zone defense, which approach can create open looks?","Ball movement and occupying gaps","Five players standing in one corner","Avoiding passes","Taking only contested shots","Moving the ball and occupying gaps stretches a zone."],
 ["What does switching a screen mean?","Defenders exchange assignments","The offense changes baskets","A player is substituted immediately","The clock is reset","Switching keeps defenders attached by exchanging assignments."],
 ["What is weak-side help?","A defender away from the ball supports the primary defender","A shot from the weaker hand","A substitution after a foul","A free throw routine","Weak-side defenders help contain drives and protect the rim."],
 ["What is a pick-and-pop?","The screener moves to open shooting space","The screener always rolls to the rim","The ball handler stops playing","Two defenders exchange jerseys","A popping screener creates an outside shooting option."],
 ["Why is spacing valuable?","It makes help defense cover more ground","It guarantees every shot","It removes the shot clock","It eliminates turnovers","Spacing opens driving lanes and passing angles."],
 ["What is a defensive closeout?","A defender approaches a shooter under control","A team ends the game","A defender leaves the court","A player intentionally misses a free throw","A controlled closeout contests a shot without allowing an easy drive."],
 ["In drop coverage, where does the screener's defender usually retreat?","Toward the paint to contain the drive","To the opposite baseline corner","Outside the arena","Behind the offensive bench","Drop coverage prioritizes containing the ball and roll near the basket."],
 ["What is a ghost screen?","A player feints a screen and slips away without contact","A screen after the buzzer","A screen by a coach","A mandatory double-team","A ghost screen can confuse defensive switching responsibilities."],
 ["What is the advantage of an early drag screen?","It attacks defenders before half-court coverage is set","It guarantees a free throw","It gives the offense unlimited time","It removes the need to dribble","A drag screen in transition may exploit unsettled coverage."],
 ["What is an advantage of a 2-for-1 late in a quarter?","A chance at two offensive possessions to the opponent's one","Two points for every free throw","Two timeouts for every foul","A guaranteed offensive rebound","Timing an early shot can leave time for another possession."],
 ["What does effective field-goal percentage account for?","The extra point from made three-pointers","Free-throw percentage only","Turnovers and personal fouls","Minutes played only","Effective field-goal percentage weights made threes more than made twos."],
 ["Which lineup trait can punish a defense that consistently switches smaller guards onto centers?","A strong post scorer with good entry passing","Five players avoiding the paint","A lineup with no passing","Only contested full-court shots","A post mismatch can be exploited if the offense can deliver the ball safely."],
 ["What is a split cut after a post entry?","Perimeter teammates screen or cut around one another","The post player immediately exits the game","The defense receives the ball","The offense automatically calls timeout","Split actions create perimeter movement around a post facilitator."]
 ]};
// Original factual history questions, separate from fictional draft identities.
// Sources: hoophall.com/hall-of-famers/james-naismith; nba.com/news/history-season-review-1961-62;
// nba.com/news/archive-75-bill-russell; census.gov/about/history/stories/monthly/2024/december-2024.html
const historyBank:Record<Difficulty,Row[]>={
 rookie:[
 ["Who invented basketball?","James Naismith","Walter Camp","Abner Doubleday","William Morgan","Naismith devised basketball in 1891."],
 ["Which athlete scored 100 points in a professional basketball game in 1962?","Wilt Chamberlain","Bill Russell","Oscar Robertson","Jerry West","Chamberlain reached 100 on March 2, 1962."],
 ["In which year was basketball invented?","1891","1901","1916","1946","The sport originated in 1891."]
 ],
 pro:[
 ["Who averaged a triple-double during the 1961–62 season?","Oscar Robertson","Jerry West","Bill Russell","Elgin Baylor","Robertson averaged double figures in points, rebounds and assists that season."],
 ["How many NBA championships did Bill Russell win as a player?","11","6","8","4","Russell won eleven titles."],
 ["Where was basketball invented?","Springfield, Massachusetts","Chicago, Illinois","New York, New York","Toronto, Ontario","Naismith developed the sport in Springfield."]
 ],
 legend:[
 ["How many original basketball rules did Naismith write?","13","10","24","15","The original game had thirteen rules."],
 ["In what year did men's basketball become an Olympic medal event?","1936","1924","1948","1952","The men's medal competition debuted at Berlin in 1936."],
 ["In what year did women's basketball become an Olympic medal event?","1976","1968","1984","1992","The women's Olympic medal competition began in Montreal in 1976."]
 ]};

// Questions derived from the existing historical player-season archive. No simulated
// ratings, invented athletes, current incomplete seasons or tied distractors.
type Metric={label:string;value:(p:HistoricalPlayer)=>number|null};
const stat=(key:"points"|"rebounds"|"assists"|"steals"|"blocks")=>(p:HistoricalPlayer)=>p.stats?.[key]??null;
const sum=(a:Metric,b:Metric)=>(p:HistoricalPlayer)=>{const x=a.value(p),y=b.value(p);return x===null||y===null?null:Math.round((x+y)*10)/10};
const scoring:Metric={label:"points",value:stat("points")};
const rebounding:Metric={label:"rebounds",value:stat("rebounds")};
const passing:Metric={label:"assists",value:stat("assists")};
const steals:Metric={label:"steals",value:stat("steals")};
const blocks:Metric={label:"blocks",value:stat("blocks")};
const basic=[scoring,rebounding,passing];
const advanced:Metric[]=[{label:"points plus assists",value:sum(scoring,passing)},{label:"points plus rebounds",value:sum(scoring,rebounding)},{label:"steals plus blocks",value:sum(steals,blocks)}];
function archiveQuestions():Record<Difficulty,Row[]>{
 const output:Record<Difficulty,Row[]>={rookie:[],pro:[],legend:[]};
 const groups=new Map<number,HistoricalPlayer[]>();
 for(const p of historical.players){
  if(p.league!=="NBA"||p.season>2026||p.season<1947||(p.games??0)<35||!p.stats)continue;
  const group=groups.get(p.season)??[];group.push(p);groups.set(p.season,group);
 }
 for(const [season,group] of [...groups].sort((a,b)=>a[0]-b[0])){
  const year=(season-1)+"–"+String(season).slice(-2);
  for(const difficulty of difficulties)for(const metric of difficulty==="legend"?advanced:basic){
   const ranked=group.flatMap(p=>{const value=metric.value(p);return value!==null&&Number.isFinite(value)&&value>0?[{p,value}]:[]}).sort((a,b)=>b.value-a.value||a.p.id.localeCompare(b.p.id));
   const names=new Set<string>();
   const unique=ranked.filter(r=>{if(names.has(r.p.name))return false;names.add(r.p.name);return true}).slice(0,50);
   for(let variant=0;variant<2;variant++){
    const target=unique[(difficulty==="rookie"?0:difficulty==="pro"?2:1)+variant*3];
    if(!target)continue;
    const offsets=difficulty==="rookie"?[9,15,22,30]:[2,4,7,10];
    const candidates=offsets.map(offset=>unique[unique.indexOf(target)+offset]).filter(x=>x&&x.value<target.value);
    if(candidates.length<3)continue;
    const other=candidates.slice(0,3);
    if(variant===1&&ranked.some(x=>x.p.name!==target.p.name&&x.p.teamName===target.p.teamName&&x.value===target.value))continue;
    const label=(r:typeof target)=>r.p.name;
    const prompt=variant===0?"In the "+year+" season, which listed "+(difficulty==="legend"?"player had the highest combined ":"player averaged the most ")+metric.label+" per game?":
     "Which player averaged "+target.value.toFixed(1)+" "+(difficulty==="legend"?"combined ":"")+metric.label+" per game for "+target.p.teamName+" in "+year+"?";
    const explanation=year+" archived team-stint averages: "+[target,...other].map(r=>r.p.name+" "+r.value.toFixed(1)).join(" · ")+". Source: historical player-season dataset.";
    output[difficulty].push([prompt,label(target),...other.map(label),explanation] as Row);
   }
  }
 }
 return output;
}
const archiveBank=archiveQuestions();
const authored=Object.fromEntries(difficulties.map(d=>[d,[...bank[d],...historyBank[d]]])) as Record<Difficulty,Row[]>;
export const questionsPerDifficulty=Object.fromEntries(difficulties.map(d=>[d,authored[d].length+archiveBank[d].length])) as Record<Difficulty,number>;
export const questionCount=difficulties.reduce((sum,d)=>sum+questionsPerDifficulty[d],0);
export const quizBasePoints:Record<Difficulty,number>={rookie:100,pro:200,legend:300};
export function randomQuizSeed(){return Math.floor(Math.random()*4294967296)>>>0}
function shuffle<T>(items:readonly T[],seed:number){const a=[...items];let n=seed>>>0;for(let i=a.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=Math.floor(n/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function quizFor(day:string,difficulty:Difficulty,nonce=0,exclude:readonly string[]=[]):Question[]{
 const seed=(Number(day.replaceAll("-",""))+difficulties.indexOf(difficulty)*193+Math.imul(nonce,0x9e3779b1))>>>0;
 const recent=new Set(exclude);
 const pick=(rows:Row[],n:number,salt:number)=>{const shuffled=shuffle(rows,seed+salt);const fresh=shuffled.filter(r=>!recent.has(r[0]));return [...fresh,...shuffled.filter(r=>recent.has(r[0]))].slice(0,n)};
 // Rookie emphasizes accessible rules and famous history; Legend emphasizes archive comparisons.
 const authoredCount=difficulty==="rookie"?4:difficulty==="pro"?3:2;
 const archiveRows=archiveBank[difficulty];
 const recentEra=difficulty==="rookie"?archiveRows.filter(r=>/\b(?:198\d|199\d|20[012]\d)–\d{2}\b/.test(r[0])):archiveRows;
 const archivePicks=difficulty==="rookie"
  ?[...pick(recentEra,3,97),...pick(archiveRows.filter(r=>!recentEra.includes(r)),1,129)]
  :pick(archiveRows,quizLength-authoredCount,97);
 const selected=[...pick(authored[difficulty],authoredCount,17),...archivePicks];
 if(selected.length<quizLength){const used=new Set(selected.map(r=>r[0]));selected.push(...pick(authored[difficulty].filter(r=>!used.has(r[0])),quizLength-selected.length,211))}
 return shuffle(selected,seed+31).map(([prompt,correct,a,b,c,explanation],i)=>{
  const choices=shuffle([correct,a,b,c],seed+i*7919);
  return {prompt,choices,answer:choices.indexOf(correct),explanation,weight:i<quizLength/2?1:2};
 });
}
const validAnswers=(questions:Question[],answers:number[])=>answers.length<=questions.length&&Array.from(answers).every((a,i)=>Number.isInteger(a)&&a>=-1&&a<questions[i].choices.length);
export function scoreQuiz(questions:Question[],answers:number[]){
 if(answers.length!==questions.length||!validAnswers(questions,answers))return null;
 return questions.reduce((n,q,i)=>n+Number(q.answer===answers[i]),0);
}
export function quizUnits(questions:Question[],answers:number[]){
 if(!validAnswers(questions,answers))return null;
 return answers.reduce((n,a,i)=>n+(questions[i].answer===a?questions[i].weight:0),0);
}

// A missed shot is represented by -1. It earns no points and breaks a streak.
export const quizSeconds:Record<Difficulty,number>={rookie:24,pro:18,legend:12};
export function quizTimeLeft(deadline:number,now:number){return Math.max(0,Math.ceil((deadline-now)/1000))}
export function lockQuizAnswer(choice:number,deadline:number|null,now:number){
 return !Number.isInteger(choice)||choice<0||choice>3||(deadline!==null&&now>=deadline)?-1:choice;
}
export function quizBroadcast(questions:Question[],answers:number[],difficulty:Difficulty){
 if(!validAnswers(questions,answers))return null;
 let points=0,bonus=0,streak=0,bestStreak=0,correct=0,timeouts=0;
 const quarters=[0,0,0,0],gains:number[]=[];
 for(let i=0;i<answers.length;i++){
  const q=questions[i],answer=answers[i];
  if(answer===-1)timeouts++;
  if(answer!==q.answer){streak=0;gains.push(0);continue}
  correct++;streak++;bestStreak=Math.max(bestStreak,streak);
  const base=q.weight*quizBasePoints[difficulty];
  // Broadcast-only bonuses; currency remains capped by the existing weighted reward rules.
  const extra=(streak>=3?Math.floor(base/4):0)+(i===quizLength-1?quizBasePoints[difficulty]:0);
  bonus+=extra;points+=base+extra;quarters[Math.floor(i/2)]+=base+extra;gains.push(base+extra);
 }
 return {points,bonus,streak,bestStreak,correct,timeouts,quarters,gains};
}

export function quizReview(questions:Question[],answers:number[],difficulty:Difficulty){
 const stats=quizBroadcast(questions,answers,difficulty);
 if(!stats||answers.length!==questions.length)return null;
 return questions.map((q,i)=>({prompt:q.prompt,selected:answers[i]===-1?null:q.choices[answers[i]],correct:q.choices[q.answer],outcome:answers[i]===-1?"timeout":answers[i]===q.answer?"correct":"incorrect",explanation:q.explanation,points:stats.gains[i]}));
}
