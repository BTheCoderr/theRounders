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
def main():
    teams={(r["season"],r["lg"],r["abbreviation"]):r["team"] for r in rows("Team Abbrev.csv")}
    careers={r["player_id"]:r for r in rows("Player Career Info.csv")}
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
    result={"source":"Sumitro Datta NBA ABA BAA Stats; underlying Basketball-Reference","distributionCleared":False,"players":catalog}
    payload=json.dumps(result,separators=(",",":"),ensure_ascii=False)
    for folder in (ROOT/"native"/"app"/"draft",ROOT/"mobile"/"src"/"draft"):
        out=folder/"historical.generated.ts"
        out.write_text("import type {HistoricalCatalog} from './historicalDraft.ts';\nexport default JSON.parse("+json.dumps(payload,ensure_ascii=True)+") as HistoricalCatalog;\n",encoding="utf-8")
    print(json.dumps({"rows":len(catalog),"athletes":len({p["athleteId"] for p in catalog}),"teams":len({p["teamName"] for p in catalog}),"missing_position":sum(p["position"] is None for p in catalog),"excluded":dict(rejected)},indent=2))
if __name__=="__main__": main()
