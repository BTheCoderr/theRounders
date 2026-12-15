"""Experimental player-season rating pipeline; no external services."""
from collections import defaultdict
from statistics import median
from rounders_ratings_v2 import (robust_z, weighted_score, percentile,
    overall_from_percentile, shooting_percentage, position_composite, shrink, calibrated_overall)

def rate_catalog(records, *, diagnostics=None):
    """Records contain raw metrics, season, league, position, minutes and games.
    Returns attributes keyed by record ID. Missing data stays missing internally.
    """
    groups = defaultdict(list)
    def role(p):
        return {"PG":"G","SG":"G","SF":"W","PF":"B","C":"B"}.get(p["position"],"?")
    for p in records:
        for key in [(p["season"],p["league"],p["position"]), (p["season"],p["league"],role(p)), (p["season"],p["league"],"*")]:
            groups[key].append(p)
    formulas = {
        "scoring": [("pts",.50),("efg",.35),("fta",.15)],
        "finishing": [("two_pct",.50),("two_att",.30),("fta",.20)],
        "shooting": [("three_pct",.65),("three_att",.25),("ft_pct",.10)],
        "playmaking": [("ast",.80),("tov",-.20)],
        "perimeterDefense": [("stl",.35),("team_def",.25),("drb",.20),("perimeter_prior",.20)],
        "interiorDefense": [("blk",.40),("drb",.25),("team_def",.25),("interior_prior",.10)],
        "rebounding": [("trb",.60),("orb",.25),("drb",.15)],
        "availability": [("minutes",1)],
    }
    # Cache peer distributions, including missing-value exclusions.
    distributions = {}
    for key, peers in groups.items():
        for field in {f for terms in formulas.values() for f,_ in terms}:
            distributions[key,field] = [q["raw"].get(field) for q in peers if q["raw"].get(field) is not None]
    latent = {}
    for p in records:
        keys = [(p["season"],p["league"],p["position"]), (p["season"],p["league"],role(p)), (p["season"],p["league"],"*")]
        z = {}
        for field in {f for terms in formulas.values() for f,_ in terms}:
            peers = next((distributions[k,field] for k in keys if len(distributions[k,field]) >= 20),distributions[keys[-1],field])
            z[field] = robust_z(p["raw"].get(field), peers)
        scores = {}
        for attr, terms in formulas.items():
            scores[attr] = weighted_score((None if z[f] is None else z[f]*(1 if w>0 else -1),abs(w)) for f,w in terms)
        minutes = p["raw"].get("minutes") or 0
        reliability = minutes/(minutes+400)
        for attr in scores:
            if attr != "availability" and scores[attr] is not None:
                scores[attr] *= reliability
        impact = weighted_score((scores[k],w) for k,w in [("scoring",.28),("finishing",.16),("shooting",.13),("playmaking",.16),("perimeterDefense",.07),("interiorDefense",.07),("rebounding",.13)])
        scores["impact"] = None if impact is None else impact * min(1,minutes/1800)**.5
        pre_three = p["league"] == "NBA" and p["season"] < 1980
        composite = position_composite(scores,p["position"],pre_three)
        coverage = sum(v is not None for v in z.values())/len(z)
        latent[p["id"]] = (scores, composite, round(coverage*reliability,3))
    all_composites = sorted(c for _,c,_ in latent.values() if c is not None)
    attr_peers = {k: sorted(s[k] for s,_,_ in latent.values() if s.get(k) is not None) for k in (*formulas,"impact")}
    result = {}
    by_id = {p['id']: p for p in records}
    # Bisect pre-sorted arrays to avoid sorting the full archive per player.
    from bisect import bisect_left,bisect_right
    def rating(v, peers):
        if v is None or not peers: return 70
        return overall_from_percentile((bisect_left(peers,v)+bisect_right(peers,v))/(2*len(peers)))
    for uid,(scores,composite,confidence) in latent.items():
        result[uid] = {k:rating(v,attr_peers[k]) for k,v in scores.items()}
        p = by_id[uid]
        role_rating = rating(composite,all_composites)
        if diagnostics is not None:
            diagnostics[uid] = role_rating
        result[uid].update(overall=calibrated_overall(p["raw"], role_rating, p["season"], p["league"]),ratingConfidence=confidence,ratingVersion=2)
    return result
