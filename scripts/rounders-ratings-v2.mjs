// Original Ratings v2 candidate. Private analysis only; never overwrites v1.
export function parseCsv(text){
 const lines=text.replace(/^\uFEFF/,"").trim().split(/\r?\n/);
 const split=line=>{const out=[];let cell="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(c===","&&!quoted){out.push(cell);cell=""}else cell+=c}out.push(cell);return out};
 const headers=split(lines.shift()??"");return lines.map(line=>Object.fromEntries(split(line).map((value,i)=>[headers[i],value])));
}
export function rateHistoricalSeasons(raw,advanced,teams,opponents,teamMap){
 const n=(r,k)=>{const v=r?.[k];return v==null||String(v).trim()===""||!Number.isFinite(Number(v))?null:Number(v)};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),median=a=>{const s=[...a].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
 const mean=(pairs)=>{const valid=pairs.filter(([v])=>v!==null&&Number.isFinite(v));return valid.length?valid.reduce((s,[v,w])=>s+v*w,0)/valid.reduce((s,[,w])=>s+w,0):null};
 const group=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 const key=r=>[r.season,r.lg,r.team??r.abbreviation].join(":");
 const teamKey=r=>[r.season,r.lg,r.abbreviation].join(":");
 const seasonKey=r=>[r.season,r.lg].join(":");
 const id=r=>r.player_id+":"+key(r);
 const role=p=>["PG","SG","G"].includes(p)?"guard":["SF","F","G-F","F-G"].includes(p)?"wing":["PF","C","F-C","C-F"].includes(p)?"big":"unknown";
 const pos=p=>String(p??"").split("-")[0];
 const maps=new Set(teamMap.map(teamKey)),aMap=new Map(advanced.map(r=>[id(r),r])),tMap=new Map(teams.map(r=>[teamKey(r),r])),oMap=new Map(opponents.map(r=>[teamKey(r),r]));
 const pace=t=>{const fga=n(t,"fga_per_game"),fta=n(t,"fta_per_game"),orb=n(t,"orb_per_game"),tov=n(t,"tov_per_game");return [fga,fta,orb,tov].every(v=>v!==null)?clamp(fga+.44*fta-orb+tov,65,140):null};
 const priors=new Map(),leagueTeams=new Map();
 for(const t of teams)group(leagueTeams,seasonKey(t),t);
 for(const [k,ts] of leagueTeams){const attempts=ts.reduce((s,t)=>s+(n(t,"x3pa_per_game")??0),0),makes=ts.reduce((s,t)=>s+(n(t,"x3p_per_game")??0),0);const def=ts.map(t=>{const p=pace(t),v=n(oMap.get(teamKey(t)),"opp_pts_per_game");return p&&v!==null?v/p*100:null}).filter(v=>v!==null);const rawDef=ts.map(t=>n(oMap.get(teamKey(t)),"opp_pts_per_game")).filter(v=>v!==null);priors.set(k,{three:attempts>0?makes/attempts:null,def:def.length?median(def):null,rawDef:rawDef.length?median(rawDef):null})}
 const seen=new Set(),rows=[];
 for(const r of raw){
  if(!r.player_id||!r.player||!maps.has(key(r))||seen.has(id(r))||Number(r.season)>2026)continue;
  seen.add(id(r));const a=aMap.get(id(r)),t=tMap.get(key(r)),o=oMap.get(key(r)),prior=priors.get(seasonKey(r)),games=n(r,"g")??0,mpg=n(r,"mp_per_game"),minutes=n(a,"mp")??(mpg===null?null:games*mpg),p=pace(t),position=pos(r.pos),profile=role(position);
  // per 75 estimated on-court possessions; pre-play-by-play fallback is per 36 minutes.
  const rate=k=>{const v=n(r,k);return v===null||!mpg?null:v/mpg*(p?75*48/p:36)};
  const attempts=k=>{const v=n(r,k);return v===null?null:v*games};
  const threes=attempts("x3pa_per_game"),made=attempts("x3p_per_game"),threePrior=prior?.three??null;
  const three=threes!==null&&made!==null&&threes>0&&threePrior!==null?(made+150*threePrior)/(threes+150):null;
  const opp=n(o,"opp_pts_per_game"),context=p&&opp!==null&&prior?.def!=null?prior.def-100*opp/p:opp!==null&&prior?.rawDef!=null?prior.rawDef-opp:null;
  const teamGames=n(t,"g"),availability=minutes!==null&&teamGames>0?clamp(minutes/(teamGames*36),0,1):null;
  const values={pts:rate("pts_per_game"),efg:n(r,"e_fg_percent"),fta:rate("fta_per_game"),two:n(r,"x2p_percent"),twoVol:rate("x2pa_per_game"),three,threeVol:threePrior===null?null:rate("x3pa_per_game"),ft:n(r,"ft_percent"),ast:rate("ast_per_game"),astShare:n(a,"ast_percent"),tov:rate("tov_per_game"),reb:rate("trb_per_game"),orb:rate("orb_per_game"),drb:rate("drb_per_game"),stl:rate("stl_per_game"),blk:rate("blk_per_game"),context,dbpm:n(a,"dbpm"),bpm:n(a,"bpm"),ws48:n(a,"ws_48"),per:n(a,"per"),ws:n(a,"ws"),availability};
  rows.push({id:id(r),name:r.player,season:Number(r.season),league:r.lg,team:r.team,position,profile,games,minutes,threes,paceEstimated:!p,values});
 }
 // Learn peer distributions only from meaningful playing samples; widen exact position
 // to broad role to league-season. Median/MAD with IQR fallback for sparse zero-heavy stats.
 const pools=new Map(),fields=Object.keys(rows[0]?.values??{});
 const keys=(r,f)=>[r.league+":"+r.season+":"+r.position+":"+f,r.league+":"+r.season+":role:"+r.profile+":"+f,r.league+":"+r.season+":all:"+f];
 for(const r of rows)if((r.minutes??r.games*20)>=500)for(const f of fields)if(r.values[f]!==null)for(const k of keys(r,f))group(pools,k,r.values[f]);
 const dist=new Map();
 for(const [k,a] of pools){if(a.length<12)continue;const m=median(a),mad=median(a.map(v=>Math.abs(v-m))),s=[...a].sort((a,b)=>a-b),iqr=s[Math.floor((s.length-1)*.75)]-s[Math.floor((s.length-1)*.25)];const spread=1.4826*mad||iqr/1.349;if(spread>0)dist.set(k,{m,spread})}
 const attributes={scoring:[["pts",.50],["efg",.35],["fta",.15]],finishing:[["two",.50],["twoVol",.30],["fta",.20]],shooting:[["three",.65],["threeVol",.25],["ft",.10]],playmaking:[["ast",.55],["astShare",.25],["tov",-.20]],rebounding:[["reb",.60],["orb",.25],["drb",.15]],perimeterDefense:[["stl",.35],["dbpm",.25],["drb",.20],["context",.20],["reb",.10]],interiorDefense:[["blk",.40],["drb",.25],["dbpm",.25],["context",.10],["reb",.15]]};
 const weights={guard:[16,7,13,22,15,3,4,15,5],wing:[18,10,14,14,16,8,7,8,5],big:[16,14,6,7,6,18,17,11,5]};
 const order=["scoring","finishing","shooting","playmaking","perimeterDefense","interiorDefense","rebounding","impact","availability"];
 const percentile=(a,v)=>{let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m]<v)l=m+1;else h=m}const left=l;h=a.length;while(l<h){const m=(l+h)>>1;if(a[m]<=v)l=m+1;else h=m}return (left+l)/(2*a.length)};
 const composites=new Map();
 for(const r of rows){
  const reliability=(r.minutes??r.games*20)/((r.minutes??r.games*20)+600);
  const z=f=>{const v=r.values[f];if(v===null)return null;const d=keys(r,f).map(k=>dist.get(k)).find(Boolean);if(!d)return null;let w=reliability;if(f==="three")w=1; // beta prior already shrinks percentage
   if(f==="context")w*=.5; // team evidence is not individual defense
   return clamp((v-d.m)/d.spread,-4,4)*w};
  const latent={},coverage={};
  for(const [name,metrics] of Object.entries(attributes)){
   const pairs=metrics.map(([f,w])=>{const v=z(f);return [v===null?null:v*Math.sign(w),Math.abs(w)]});
   coverage[name]=pairs.filter(([v])=>v!==null).reduce((s,[,w])=>s+w,0);
   // Pre-three-point data cannot establish three-point skill. FT is not a substitute for measured threes.
   latent[name]=name==="shooting"&&r.values.threeVol===null?null:mean(pairs);
   if(name==="shooting"&&r.threes!==null&&r.threes<50&&latent[name]!==null)latent[name]=Math.min(latent[name],.75);
  }
  const defense=mean([[latent.perimeterDefense,.5],[latent.interiorDefense,.5]]);
  const production=mean([[latent.scoring,.28],[latent.finishing,.16],[latent.shooting,.13],[latent.playmaking,.16],[defense,.14],[latent.rebounding,.13]]);
  // BPM and WS/48 provide broad impact evidence when present; production remains a fallback.
  const impact=mean([[production,.55],[z("bpm"),.30],[z("ws48"),.15]]);
  latent.impact=impact===null?null:impact*Math.sqrt(r.values.availability??reliability);
  latent.availability=z("availability");
  r.latent=latent;r.coverage=coverage;r.reliability=reliability;
  const w=weights[r.profile]??weights.wing;
  r.composite=mean(order.map((f,i)=>[latent[f],w[i]]));
  // Cross-position season impact anchors the role-weighted composite. Missing BPM
  // falls back to documented historical PER/win shares, not a fabricated modern metric.
  const globalZ=f=>{const v=r.values[f],d=dist.get(keys(r,f)[2]);return v===null||!d?null:clamp((v-d.m)/d.spread,-5,5)*reliability};
  const modernImpact=mean([[globalZ("bpm"),.48],[globalZ("ws48"),.32],[production,.20]]);
  const olderImpact=mean([[globalZ("per"),.35],[globalZ("ws"),.40],[globalZ("ws48"),.15],[production,.10]]);
  r.impactGlobal=r.values.bpm===null?olderImpact:modernImpact;
  r.quality=mean([[r.composite,.35],[r.impactGlobal,.65]]);
  if(r.composite!==null&&(r.minutes??r.games*20)>=500)group(composites,r.league+":"+r.season,r.composite);
 }
 for(const a of composites.values())a.sort((a,b)=>a-b);
 const rating=z=>z===null?null:Math.round(clamp(76+z*7,55,99));
 return rows.map(r=>{
  const distribution=composites.get(r.league+":"+r.season),pct=r.composite!==null&&distribution?.length>=12?percentile(distribution,r.composite):null;
  // A small-sample season may not earn a star rating solely from efficiency.
  const rawOvr=r.quality===null?null:Math.round(clamp(74+10*r.quality,55,99)),overall=rawOvr===null?null:Math.min(rawOvr,Math.round(70+29*Math.min(1,(r.minutes??r.games*20)/1400)));
  const skills=Object.fromEntries(order.map(f=>[f,rating(r.latent[f])]));
  if(r.threes!==null&&r.threes<50&&skills.shooting!==null)skills.shooting=Math.min(85,skills.shooting);
  return {id:r.id,name:r.name,season:r.season,league:r.league,team:r.team,position:r.position,overall,quality:r.quality,composite:r.composite,impactGlobal:r.impactGlobal,...skills,ratingVersion:2,confidence:{sample:Math.round(r.reliability*100),shooting:r.values.threeVol===null?"unrecorded":r.threes>=150?"higher":"limited",defense:r.coverage.perimeterDefense>=.8&&r.coverage.interiorDefense>=.8?"moderate":"limited",pace:r.paceEstimated?"minutes-proxy":"estimated-possessions"}};
 });
}
