#!/usr/bin/env python3
"""Build a historical development catalog from the locally supplied archive.
No network calls. Do not distribute generated data until rights are cleared.
"""
import csv, json, pathlib, collections, math, argparse
from rounders_catalog_v2 import rate_catalog
from validate_ratings_v2 import validate_anchors
from rounders_ratings_v2 import shooting_percentage
ROOT=pathlib.Path(__file__).resolve().parents[1]
ARCHIVE=ROOT/"archive"
def rows(name):
    with (ARCHIVE/name).open(encoding="utf-8-sig",newline="") as f:
        yield from csv.DictReader(f)
def num(r,k):
    try:
        value=float(r[k])
        return value if math.isfinite(value) else None
    except (ValueError,KeyError,TypeError): return None
def historical_overall(r, advanced):
    # Cross-era season impact: PER and win shares are available long before
    # steals, blocks and three-point statistics. Never treat missing as zero.
    per, rate, ws = (num(advanced,k) for k in ("per","ws_48","ws"))
    games = num(r,"g") or 0
    minutes = num(advanced,"mp") or games*(num(r,"mp_per_game") or 0)
    pts,reb,ast = (num(r,k) or 0 for k in ("pts_per_game","trb_per_game","ast_per_game"))
    estimate = 54 + .66*pts + .82*reb + 1.15*ast
    if per is not None and rate is not None and ws is not None and games:
        estimate = 54 + per + 42*rate + .32*(ws/games*82)
    elif per is not None:
        estimate = .5*estimate + .5*(60+per)
    reliability = min(1,minutes/650) if minutes else min(1,games/25)
    return round(max(55,min(99,68+(estimate-68)*reliability)))

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--ratings-v2',action='store_true',help='Experimental ratings; local development only')
    parser.add_argument('--write-v2',action='store_true',help='Explicitly replace local generated catalogs')
    parser.add_argument('--batch-calibrate', metavar='REPORT', help='Read-only parameter comparison; implies --ratings-v2')
    parser.add_argument('--development-fixture', metavar='PATH', help='Export ungated experimental catalog for private CI gameplay tests only')
    args=parser.parse_args()
    if args.development_fixture:
        if args.write_v2 or args.batch_calibrate: parser.error('Development fixture must be read-only with respect to game catalogs')
        args.ratings_v2=True
    if args.batch_calibrate:
        if args.write_v2: parser.error('--batch-calibrate cannot write catalogs')
        args.ratings_v2=True
    if args.write_v2 and not args.ratings_v2: parser.error('--write-v2 requires --ratings-v2')
    teams={(r["season"],r["lg"],r["abbreviation"]):r["team"] for r in rows("Team Abbrev.csv")}
    careers={r["player_id"]:r for r in rows("Player Career Info.csv")}
    advanced={(r["player_id"],r["season"],r["lg"],r["team"]):r for r in rows("Advanced.csv")}
    team_games=list(rows("Team Stats Per Game.csv"))
    opponent_games={(r["season"],r["lg"],r["abbreviation"]):r for r in rows("Opponent Stats Per Game.csv")}
    team_groups=collections.defaultdict(list)
    for r in team_games:
        team_groups[(r["season"],r["lg"])].append(r)
    profiles=[]
    def average(rs,key,default):
        values=[v for r in rs if (v:=num(r,key)) is not None]
        return sum(values)/len(values) if values else default
    def bound(n): return round(max(55,min(97,n)),1)
    for (season,league),rs in team_groups.items():
        league_pts=average(rs,"pts_per_game",100)
        league_ast=average(rs,"ast_per_game",20)
        for r in rs:
            key=(season,league,r["abbreviation"])
            if key not in teams: continue
            opp=opponent_games.get(key,{})
            fga=num(r,"fga_per_game") or 80
            three=num(r,"x3pa_per_game")
            pace=fga+.44*(num(r,"fta_per_game") or 20)-(num(r,"orb_per_game") or 10)+(num(r,"tov_per_game") or 14)
            profiles.append({"team":teams[key],"season":int(season),"league":league,
                "offense":bound(80+((num(r,"pts_per_game") or league_pts)-league_pts)*1.35),
                "defense":bound(80+(league_pts-(num(opp,"opp_pts_per_game") or league_pts))*1.35),
                "creation":bound(80+((num(r,"ast_per_game") or league_ast)-league_ast)*2),
                "spacing":bound(70+((num(r,"x3p_percent") or .33)-.33)*130),
                "pace":round(max(68,min(125,pace))),
                "threeRate":round(three/fga,3) if three is not None else 0})
    profile_index={(p["season"],p["league"],p["team"]):p for p in profiles}
    league_shooting={}
    for key, rs in team_groups.items():
        made=sum(num(r,"x3p_per_game") or 0 for r in rs)
        attempts=sum(num(r,"x3pa_per_game") or 0 for r in rs)
        league_shooting[key]=made/attempts if attempts>0 else None
    raw_records=[]
    groups=collections.defaultdict(list)
    rejected=collections.Counter()
    seen=set()
    catalog=[]
    for r in rows("Player Per Game.csv"):
        key=(r["season"],r["lg"],r["team"])
        if key not in teams:
            rejected["unmapped_or_aggregate_team"]+=1
            continue
        if not r["player_id"] or not r["player"]:
            rejected["missing_identity"]+=1
            continue
        uid=":".join((r["player_id"],*key))
        if uid in seen:
            rejected["duplicate"]+=1
            continue
        seen.add(uid)
        year=int(r["season"])-1
        era="1946–1959" if year<1960 else f"{year//10*10}–{2026 if year>=2020 else year//10*10+9}"
        career=careers.get(r["player_id"],{})
        pos=r["pos"].split("-")[0]
        if pos not in ("PG","SG","SF","PF","C"):
            pos=None # no invented exact position
        fields={"offense":num(r,"pts_per_game"),"defense":None,"spacing":num(r,"x3p_percent"),"creation":num(r,"ast_per_game")}
        steals,blocks=num(r,"stl_per_game"),num(r,"blk_per_game")
        if steals is not None and blocks is not None: fields["defense"]=steals+blocks
        item={"id":uid,"athleteId":r["player_id"],"name":r["player"],"season":int(r["season"]),"league":r["lg"],"team":teams[key],"teamName":teams[key],"position":pos,"careerPosition":career.get("pos"),"era":era,"games":num(r,"g"),"metrics":fields}
        item["stats"]={"points":num(r,"pts_per_game"),"rebounds":num(r,"trb_per_game"),"assists":num(r,"ast_per_game"),"steals":steals,"blocks":blocks,"minutes":num(r,"mp_per_game")}
        adv=advanced.get((r["player_id"],*key),{})
        item["overall"]=historical_overall(r,adv)
        catalog.append(item)
        if args.ratings_v2:
            games=num(r,"g") or 0
            mpg=num(r,"mp_per_game")
            team_profile=profile_index.get((int(r["season"]),r["lg"],teams[key]),{})
            pace=team_profile.get("pace")
            def per75(field):
                value=num(r,field)
                return value*48*75/(mpg*pace) if value is not None and mpg and pace else None
            def ratio(made,attempts):
                m,a=num(r,made),num(r,attempts)
                return m/a if m is not None and a and 0<=m<=a else None
            fgm,fga,three=num(r,"fg_per_game"),num(r,"fga_per_game"),num(r,"x3p_per_game")
            efg=(fgm+.5*(three or 0))/fga if fgm is not None and fga else None
            attempts=num(r,"x3pa_per_game")
            prior=league_shooting.get((r["season"],r["lg"]))
            shot=shooting_percentage(three*games,attempts*games,prior) if three is not None and attempts is not None and prior is not None else None
            raw={"pts":per75("pts_per_game"),"efg":efg,"fta":per75("fta_per_game"),
                "two_pct":ratio("x2p_per_game","x2pa_per_game"),"two_att":per75("x2pa_per_game"),
                "three_pct":shot,"three_att":per75("x3pa_per_game") if prior is not None else None,
                "ft_pct":ratio("ft_per_game","fta_per_game"),"ast":per75("ast_per_game"),
                "tov":per75("tov_per_game"),"stl":per75("stl_per_game"),"blk":per75("blk_per_game"),
                "trb":per75("trb_per_game"),"orb":per75("orb_per_game"),"drb":per75("drb_per_game"),
                "minutes":num(adv,"mp") or (games*mpg if mpg is not None else None),
                "per":num(adv,"per"),"ws48":num(adv,"ws_48"),"ws":num(adv,"ws"),"bpm":num(adv,"bpm"),
                "team_def":team_profile.get("defense"),
                "perimeter_prior": {"PG":1,"SG":1,"SF":.5,"PF":0,"C":0}.get(pos),
                "interior_prior": {"PG":0,"SG":0,"SF":.5,"PF":1,"C":1}.get(pos)}
            raw_records.append({"id":uid,"season":int(r["season"]),"league":r["lg"],"position":pos,"raw":raw})
        for field,value in fields.items():
            if value is not None: groups[(r["season"],r["lg"],field)].append(value)
    import bisect
    for values in groups.values(): values.sort()
    for p in catalog:
        for field,value in p.pop("metrics").items():
            values=groups.get((str(p["season"]),p["league"],field),[])
            # Subjective season-relative ratings, neutral when unrecorded.
            p[field]=round(55+44*(bisect.bisect_left(values,value)+bisect.bisect_right(values,value))/(2*len(values))) if value is not None and values else 70
    if args.ratings_v2:
        role_ratings={} if args.batch_calibrate else None
        ratings=rate_catalog(raw_records,diagnostics=role_ratings)
        for p in catalog:
            p.update(ratings[p["id"]])
            p.update(offense=p["scoring"],defense=round((p["perimeterDefense"]+p["interiorDefense"])/2),spacing=p["shooting"],creation=p["playmaking"])
        anchors={"Kevin Garnett","Mike Conley","Wilt Chamberlain","Kyle Lowry","Stephen Curry","Michael Jordan","Bill Russell"}
        print(json.dumps([{"name":p["name"],"season":p["season"],"overall":p["overall"],"confidence":p["ratingConfidence"]} for p in catalog if p["name"] in anchors],indent=2))
        if args.batch_calibrate:
            from batch_calibrate_ratings_v2 import evaluate_candidates
            result=evaluate_candidates(catalog,raw_records,role_ratings,args.batch_calibrate)
            if not result["passing_count"]: raise SystemExit("No candidate passes all current gates")
            return
        if args.development_fixture:
            fixture={'source':'Private experimental historical QA','distributionCleared':False,'players':catalog,'teams':profiles}
            pathlib.Path(args.development_fixture).write_text(json.dumps(fixture,ensure_ascii=False),encoding='utf-8')
            return
        validate_anchors(catalog)
        if not args.write_v2:
            print("Ratings V2 dry run: generated game files unchanged")
            return
    catalog.sort(key=lambda p:p["id"])
    result={"source":"Sumitro Datta NBA ABA BAA Stats; underlying Basketball-Reference","distributionCleared":False,"players":catalog,"teams":profiles}
    payload=json.dumps(result,separators=(",",":"),ensure_ascii=False)
    for folder in (ROOT/"native"/"app"/"draft",ROOT/"mobile"/"src"/"draft"):
        out=folder/"historical.generated.ts"
        out.write_text("import type {HistoricalCatalog} from './historicalDraft.ts';\nexport default JSON.parse("+json.dumps(payload,ensure_ascii=True)+") as HistoricalCatalog;\n",encoding="utf-8")
    print(json.dumps({"rows":len(catalog),"athletes":len({p["athleteId"] for p in catalog}),"teams":len({p["teamName"] for p in catalog}),"missing_position":sum(p["position"] is None for p in catalog),"excluded":dict(rejected)},indent=2))
if __name__=="__main__": main()
