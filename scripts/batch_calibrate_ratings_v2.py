"""Read-only batch calibration. Fit candidates to published design anchors.
These are tuning fixtures, not independent holdout evidence.
Never writes generated catalogs or selects production settings automatically.
"""
from contextlib import redirect_stdout
from itertools import product
from io import StringIO
import json
from rounders_ratings_v2 import calibrated_overall
from validate_ratings_v2 import validate_anchors

def evaluate_candidates(catalog, raw_records, role_ratings, output):
    raw = {p["id"]: p["raw"] for p in raw_records}
    report = []
    # Every combination uses the same cached skill attributes and full archive.
    for sample, blend, volume in product(
        (600, 900, 1200, 1800), (0, .10, .20, .30, .40),
        (0, .25, .50, .75, 1)):
        params = dict(sample_minutes=sample, role_blend=blend, rate_volume=volume)
        candidate = [
            {**p, "overall": calibrated_overall(raw[p["id"]],
                role_ratings[p["id"]], p["season"], p["league"], **params)}
            for p in catalog
        ]
        failures = []
        buf = StringIO()
        with redirect_stdout(buf):
            try:
                validate_anchors(candidate)
            except SystemExit as exc:
                failures = str(exc).splitlines()[1:]
                if not failures:
                    raise
        changed = sum(p["overall"] != q["overall"] for p,q in zip(catalog,candidate))
        mae = sum(abs(p["overall"]-q["overall"]) for p,q in zip(catalog,candidate))/len(candidate)
        elite = sum(p["overall"]>=95 for p in candidate)
        anchor_lines = [line for line in buf.getvalue().splitlines() if ", target " in line]
        report.append(dict(parameters=params, failures=failures,
            changed=changed, mean_absolute_change=round(mae,6),
            elite_count=elite, anchors=anchor_lines))
    report.sort(key=lambda p: (len(p["failures"]), p["mean_absolute_change"],
        p["changed"], p["parameters"]["sample_minutes"],
        p["parameters"]["role_blend"], p["parameters"]["rate_volume"]))
    result = dict(candidate_count=len(report), archive_count=len(catalog),
        passing_count=sum(not p["failures"] for p in report),
        candidates=report)
    with open(output,"w",encoding="utf-8") as f:
        json.dump(result,f,ensure_ascii=False,indent=2)
    print(json.dumps({**result,"candidates":report[:5]},ensure_ascii=False,indent=2))
    return result
