#!/usr/bin/env python3
"""Build a historical development catalog from the locally supplied archive.
No network calls. Do not distribute generated data until rights are cleared.
"""
import csv, json, pathlib, collections, math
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
        for field,value in fields.items():
            if value is not None: groups[(r["season"],r["lg"],field)].append(value)
    import bisect
    for values in groups.values(): values.sort()
    for p in catalog:
        for field,value in p.pop("metrics").items():
            values=groups.get((str(p["season"]),p["league"],field),[])
            # Subjective season-relative ratings, neutral when unrecorded.
            p[field]=round(55+44*(bisect.bisect_left(values,value)+bisect.bisect_right(values,value))/(2*len(values))) if value is not None and values else 70
    catalog.sort(key=lambda p:p["id"])
    result={"source":"Sumitro Datta NBA ABA BAA Stats; underlying Basketball-Reference","distributionCleared":False,"players":catalog,"teams":profiles}
    payload=json.dumps(result,separators=(",",":"),ensure_ascii=False)
    for folder in (ROOT/"native"/"app"/"draft",ROOT/"mobile"/"src"/"draft"):
        out=folder/"historical.generated.ts"
        out.write_text("import type {HistoricalCatalog} from './historicalDraft.ts';\nexport default JSON.parse("+json.dumps(payload,ensure_ascii=True)+") as HistoricalCatalog;\n",encoding="utf-8")
    print(json.dumps({"rows":len(catalog),"athletes":len({p["athleteId"] for p in catalog}),"teams":len({p["teamName"] for p in catalog}),"missing_position":sum(p["position"] is None for p in catalog),"excluded":dict(rejected)},indent=2))
if __name__=="__main__": main()
