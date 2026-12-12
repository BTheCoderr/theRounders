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
 ["Which team drafted Kobe Bryant in 1996?","Charlotte Hornets","Los Angeles Lakers","Chicago Bulls","Philadelphia 76ers","Charlotte drafted Bryant and traded his rights to the Lakers."],
 ["Which team won the 2016 NBA championship?","Cleveland Cavaliers","Golden State Warriors","San Antonio Spurs","Miami Heat","Cleveland won the 2016 Finals."],
 ["Who was nicknamed The Dream?","Hakeem Olajuwon","Tim Duncan","Magic Johnson","Patrick Ewing","Olajuwon was known as The Dream."],
 ["Which franchise did Dirk Nowitzki play his entire NBA career for?","Dallas Mavericks","Milwaukee Bucks","Phoenix Suns","Boston Celtics","Nowitzki spent his entire NBA playing career with Dallas."],
 ["Who won the 1992 NBA Finals?","Chicago Bulls","Portland Trail Blazers","Detroit Pistons","Los Angeles Lakers","Chicago defeated Portland in the 1992 Finals."],
 ["Which team won the 2004 NBA Finals?","Detroit Pistons","Los Angeles Lakers","Indiana Pacers","San Antonio Spurs","Detroit defeated the Lakers in 2004."],
 ["What is the NBA regulation shot clock in seconds?","24","20","30","35","The standard full NBA shot clock is 24 seconds."],
 ["Which team selected Tim Duncan first overall in 1997?","San Antonio Spurs","Boston Celtics","Philadelphia 76ers","Vancouver Grizzlies","San Antonio selected Duncan with the first pick."],
 ["Which team won the 1996 NBA championship?","Chicago Bulls","Seattle SuperSonics","Utah Jazz","Houston Rockets","Chicago defeated Seattle in the Finals."],
 ["Which team won the 1999 NBA championship?","San Antonio Spurs","New York Knicks","Indiana Pacers","Los Angeles Lakers","San Antonio defeated New York."],
 ["Which team won the 2000 NBA championship?","Los Angeles Lakers","Indiana Pacers","Philadelphia 76ers","San Antonio Spurs","The Lakers defeated Indiana."],
 ["Which team won the 2006 NBA championship?","Miami Heat","Dallas Mavericks","Detroit Pistons","Phoenix Suns","Miami defeated Dallas."],
 ["Which team won the 2008 NBA championship?","Boston Celtics","Los Angeles Lakers","Cleveland Cavaliers","Orlando Magic","Boston defeated the Lakers."],
 ["Which team won the 2014 NBA championship?","San Antonio Spurs","Miami Heat","Oklahoma City Thunder","Indiana Pacers","San Antonio defeated Miami."],
 ["Which team won the 2019 NBA championship?","Toronto Raptors","Golden State Warriors","Milwaukee Bucks","Philadelphia 76ers","Toronto defeated Golden State."],
 ["Which team won the 2020 NBA championship?","Los Angeles Lakers","Miami Heat","Boston Celtics","Denver Nuggets","The Lakers defeated Miami."],
 ["Which team won the 2021 NBA championship?","Milwaukee Bucks","Phoenix Suns","Atlanta Hawks","Brooklyn Nets","Milwaukee defeated Phoenix."],
 ["Which team won the 2022 NBA championship?","Golden State Warriors","Boston Celtics","Dallas Mavericks","Miami Heat","Golden State defeated Boston."],
 ["Which team won the 2023 NBA championship?","Denver Nuggets","Miami Heat","Boston Celtics","Los Angeles Lakers","Denver defeated Miami."],
 ["Which team won the 2024 NBA championship?","Boston Celtics","Dallas Mavericks","Denver Nuggets","Minnesota Timberwolves","Boston defeated Dallas."],
 ["Which team drafted LeBron James first overall in 2003?","Cleveland Cavaliers","Miami Heat","Los Angeles Lakers","Detroit Pistons","Cleveland selected James first overall."],
 ["Which team drafted Stephen Curry in 2009?","Golden State Warriors","Minnesota Timberwolves","New York Knicks","Charlotte Bobcats","Golden State selected Curry seventh."],
 ["Which team selected Allen Iverson first overall in 1996?","Philadelphia 76ers","Denver Nuggets","Detroit Pistons","Toronto Raptors","Philadelphia selected Iverson."],
 ["Which team drafted Shaquille O'Neal in 1992?","Orlando Magic","Los Angeles Lakers","Miami Heat","Boston Celtics","Orlando selected O'Neal first overall."],
 ["Which team drafted Magic Johnson in 1979?","Los Angeles Lakers","Boston Celtics","Detroit Pistons","Philadelphia 76ers","The Lakers selected Johnson first overall."],
 ["Which team drafted Michael Jordan in 1984?","Chicago Bulls","Houston Rockets","Portland Trail Blazers","Philadelphia 76ers","Chicago selected Jordan third overall."],
 ["Who was known as The Answer?","Allen Iverson","Kobe Bryant","Kevin Garnett","Ray Allen","The Answer was Iverson's nickname."],
 ["Who was known as The Big Fundamental?","Tim Duncan","Shaquille O'Neal","David Robinson","Karl Malone","The nickname reflects Duncan's fundamentally sound game."],
 ["Who was known as The Mailman?","Karl Malone","John Stockton","Charles Barkley","Patrick Ewing","Karl Malone was nicknamed The Mailman."],
 ["Who was known as The Admiral?","David Robinson","Hakeem Olajuwon","Tim Duncan","Moses Malone","Robinson was nicknamed The Admiral."],
 ["Who was known as The Glove?","Gary Payton","Jason Kidd","Chris Paul","Steve Nash","Payton's nickname reflects his defensive reputation."],
 ["Who was known as The Round Mound of Rebound?","Charles Barkley","Dennis Rodman","Kevin Love","Ben Wallace","Barkley earned that nickname."],
 ["Which franchise did John Stockton spend his NBA career with?","Utah Jazz","Phoenix Suns","Seattle SuperSonics","Dallas Mavericks","Stockton played his entire NBA career in Utah."],
 ["Which franchise did Reggie Miller spend his NBA career with?","Indiana Pacers","New York Knicks","Los Angeles Lakers","Milwaukee Bucks","Miller played his entire NBA career in Indiana."]
 ],
 legend:[
 ["Who scored 100 points in a single NBA game in 1962?","Wilt Chamberlain","Bill Russell","Oscar Robertson","Elgin Baylor","Chamberlain scored 100 for Philadelphia against New York."],
 ["Which franchise won eight consecutive NBA titles from 1959 through 1966?","Boston Celtics","Los Angeles Lakers","Philadelphia 76ers","New York Knicks","Boston won eight straight championships during that span."],
 ["Who was the first NBA player to average a triple-double for a season?","Oscar Robertson","Magic Johnson","Russell Westbrook","Wilt Chamberlain","Robertson did it in the 1961–62 season."],
 ["Who won Finals MVP in 2008?","Paul Pierce","Kevin Garnett","Ray Allen","Kobe Bryant","Pierce earned Finals MVP after Boston defeated the Lakers."],
 ["Which team won the 1977 NBA championship?","Portland Trail Blazers","Philadelphia 76ers","Seattle SuperSonics","Phoenix Suns","Portland defeated Philadelphia in the 1977 Finals."],
 ["Who was the first overall pick of the 1984 NBA draft?","Hakeem Olajuwon","Michael Jordan","Charles Barkley","Sam Bowie","Houston selected Olajuwon first overall."],
 ["Which team selected Scottie Pippen in the 1987 draft?","Seattle SuperSonics","Chicago Bulls","Portland Trail Blazers","Boston Celtics","Seattle selected Pippen before trading his draft rights to Chicago."],
 ["Which franchise won its first NBA title in 2011?","Dallas Mavericks","Miami Heat","Oklahoma City Thunder","Orlando Magic","Dallas defeated Miami in the 2011 Finals."],
 ["Who won the 1980 NBA Finals MVP award as a rookie?","Magic Johnson","Larry Bird","Kareem Abdul-Jabbar","Julius Erving","Johnson was Finals MVP in his rookie season."],
 ["Who won NBA Finals MVP in 1994?","Hakeem Olajuwon","Patrick Ewing","John Starks","Robert Horry","Olajuwon led Houston to the 1994 championship."],
 ["Who won NBA Finals MVP in 1995?","Hakeem Olajuwon","Shaquille O'Neal","Clyde Drexler","Penny Hardaway","Olajuwon earned his second consecutive Finals MVP."],
 ["Who won NBA Finals MVP in 2004?","Chauncey Billups","Ben Wallace","Rip Hamilton","Rasheed Wallace","Billups earned the award as Detroit defeated the Lakers."],
 ["Who won NBA Finals MVP in 2007?","Tony Parker","Tim Duncan","Manu Ginobili","LeBron James","Parker earned Finals MVP in San Antonio's sweep of Cleveland."],
 ["Who won NBA Finals MVP in 2014?","Kawhi Leonard","Tim Duncan","Tony Parker","Manu Ginobili","Leonard earned the award as San Antonio defeated Miami."],
 ["Who won NBA Finals MVP in 2015?","Andre Iguodala","Stephen Curry","Klay Thompson","Draymond Green","Iguodala earned the award in Golden State's title run."],
 ["Who won NBA Finals MVP in 2019?","Kawhi Leonard","Kyle Lowry","Pascal Siakam","Fred VanVleet","Leonard led Toronto to its first championship."],
 ["Who won NBA Finals MVP in 2021?","Giannis Antetokounmpo","Khris Middleton","Jrue Holiday","Chris Paul","Antetokounmpo led Milwaukee to the title."],
 ["Who won NBA Finals MVP in 2023?","Nikola Jokic","Jamal Murray","Jimmy Butler","Aaron Gordon","Jokic led Denver to its first championship."],
 ["Who won NBA Finals MVP in 2024?","Jaylen Brown","Jayson Tatum","Jrue Holiday","Derrick White","Brown earned the award for Boston."],
 ["Which team won the 1970 NBA championship?","New York Knicks","Los Angeles Lakers","Boston Celtics","Milwaukee Bucks","New York defeated the Lakers in seven games."],
 ["Which team won the 1971 NBA championship?","Milwaukee Bucks","Baltimore Bullets","New York Knicks","Los Angeles Lakers","Milwaukee swept Baltimore."],
 ["Which team won the 1979 NBA championship?","Seattle SuperSonics","Washington Bullets","Phoenix Suns","Philadelphia 76ers","Seattle defeated Washington."],
 ["Which team won the 1983 NBA championship?","Philadelphia 76ers","Los Angeles Lakers","Boston Celtics","Milwaukee Bucks","Philadelphia swept the Lakers."],
 ["Which team won the 1989 NBA championship?","Detroit Pistons","Los Angeles Lakers","Chicago Bulls","Boston Celtics","Detroit swept the Lakers."],
 ["Which team won the 1990 NBA championship?","Detroit Pistons","Portland Trail Blazers","Chicago Bulls","Phoenix Suns","Detroit defeated Portland."],
 ["Who was selected second overall in the 1984 NBA draft?","Sam Bowie","Michael Jordan","Charles Barkley","John Stockton","Portland selected Bowie after Hakeem Olajuwon."],
 ["Who was selected first overall in the 1995 NBA draft?","Joe Smith","Kevin Garnett","Rasheed Wallace","Jerry Stackhouse","Golden State selected Smith."],
 ["Who was selected first overall in the 1998 NBA draft?","Michael Olowokandi","Vince Carter","Dirk Nowitzki","Paul Pierce","The Clippers selected Olowokandi."],
 ["Who was selected first overall in the 2001 NBA draft?","Kwame Brown","Tyson Chandler","Pau Gasol","Tony Parker","Washington selected Brown."],
 ["Who was selected first overall in the 2002 NBA draft?","Yao Ming","Amar'e Stoudemire","Caron Butler","Jay Williams","Houston selected Yao."],
 ["Which team originally drafted Dirk Nowitzki in 1998?","Milwaukee Bucks","Dallas Mavericks","Boston Celtics","Phoenix Suns","Milwaukee selected Nowitzki and traded his rights to Dallas."],
 ["Which team originally drafted Kawhi Leonard in 2011?","Indiana Pacers","San Antonio Spurs","Toronto Raptors","Los Angeles Clippers","Indiana selected Leonard and traded his rights to San Antonio."],
 ["Which team won 73 regular-season games in 2015–16?","Golden State Warriors","Chicago Bulls","San Antonio Spurs","Cleveland Cavaliers","Golden State finished 73–9."],
 ["Which team finished 72–10 in 1995–96?","Chicago Bulls","Seattle SuperSonics","Utah Jazz","Houston Rockets","Chicago won 72 regular-season games and the title."]
 ]};
export const questionCount=difficulties.reduce((sum,d)=>sum+bank[d].length,0);
export const questionsPerDifficulty=Object.fromEntries(difficulties.map(d=>[d,bank[d].length])) as Record<Difficulty,number>;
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
