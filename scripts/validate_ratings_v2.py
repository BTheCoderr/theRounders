"""Release gates from the Rounders Draft research specification.
Season values are ending years. No hardcoded overrides to computed ratings.
"""
def validate_anchors(catalog):
    targets = [
        ("Michael Jordan",1991,99,99), ("LeBron James",2013,99,99),
        ("Stephen Curry",2016,98,99), ("Kevin Garnett",2004,97,98),
        ("Wilt Chamberlain",1962,97,99), ("Tim Duncan",2003,96,98),
        ("Kobe Bryant",2006,95,97), ("Kawhi Leonard",2017,95,97),
        ("Mike Conley",2017,87,90), ("Kevin Garnett",2016,73,79),
        ("Kyle Korver",2015,82,85),
        ("Kyle Lowry",2016,87,91), ("Bill Russell",1965,96,98),
        ("Kristaps Porziņģis",2018,87,90), ("Nick Anderson",1995,82,86),
        ("Shane Battier",2007,80,84),
    ]
    # The specification leaves several prime years open; fixed benchmark choices above.
    failures=[]
    selected={}
    def pick(name,season):
        matches=[p for p in catalog if p["name"]==name and p["season"]==season and p["league"]=="NBA"]
        if not matches:
            failures.append(f"Missing anchor: {name} {season}")
            return None
        return max(matches,key=lambda p:((p.get("games") or 0),p["id"]))
    for name,year,lo,hi in targets:
        p=pick(name,year)
        if p is None: continue
        selected[name,year]=p
        value=p["overall"]
        print(f"{name} {year}: {value}, target {lo}-{hi}")
        if not lo<=value<=hi: failures.append(f"{name} {year}: {value} outside {lo}-{hi}")
    lowry=selected.get(("Kyle Lowry",2016))
    russell=selected.get(("Bill Russell",1965))
    porzingis=selected.get(("Kristaps Porziņģis",2018))
    korver=selected.get(("Kyle Korver",2015))
    if porzingis and not (porzingis["shooting"]>=80 and porzingis["interiorDefense"]>=80): failures.append("Porzingis spacing/rim protection gate failed")
    if korver and not korver["shooting"]>korver["overall"]: failures.append("Korver shooting specialization gate failed")
    kg=selected.get(("Kevin Garnett",2004))
    conley=selected.get(("Mike Conley",2017))
    late=selected.get(("Kevin Garnett",2016))
    wilt=selected.get(("Wilt Chamberlain",1962))
    curry=selected.get(("Stephen Curry",2016))
    if kg and conley and late and not kg["overall"]>conley["overall"]>late["overall"]: failures.append("KG/Conley ordering failed")
    if wilt and lowry and wilt["overall"]<=lowry["overall"]: failures.append("Wilt/Lowry ordering failed")
    if curry and not (curry["shooting"]>=95 and curry["interiorDefense"]<90): failures.append("Curry specialist gate failed")
    if russell and not (russell["interiorDefense"]>=90 and russell["rebounding"]>=90): failures.append("Russell defense/rebounding gate failed")
    for p in catalog:
        if p.get("ratingVersion")!=2 or not 0<=p.get("ratingConfidence",-1)<=1:
            failures.append("Invalid version/confidence: "+p["id"])
            break
        if any(not 55<=p.get(k,-1)<=99 for k in ("overall","scoring","finishing","shooting","playmaking","perimeterDefense","interiorDefense","rebounding","availability","impact")):
            failures.append("Invalid attribute: "+p["id"])
            break
    from collections import Counter
    distribution=Counter(p["overall"] for p in catalog)
    print("Rating distribution:", dict(sorted(distribution.items())))
    elite = sorted((p for p in catalog if p["overall"] >= 95),
                   key=lambda p: (-p["overall"], p["name"], p["season"], p["id"]))
    print("Elite audit (95+):", len(elite), "of", len(catalog))
    for p in elite:
        print("ELITE", p["name"], p["season"], p.get("team"), "OVR", p["overall"],
              "games", p.get("games"), "confidence", p["ratingConfidence"],
              "scoring", p["scoring"], "shooting", p["shooting"],
              "impact", p["impact"], "availability", p["availability"])
    if len(elite) > len(catalog)*.025:
        failures.append("Elite inflation: more than 2.5% of player-team seasons rated 95+")
    if korver:
        career = [p for p in catalog if p["name"] == korver["name"] and p["league"] == "NBA"]
        if any(p["overall"] >= 90 for p in career):
            failures.append("Korver career specialist ceiling violated")
    if failures:
        raise SystemExit("Historical benchmark failures:\n"+"\n".join(failures))
    print("Historical benchmark gates passed")
