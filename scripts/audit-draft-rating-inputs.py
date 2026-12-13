#!/usr/bin/env python3
"""Read-only audit of the legacy shooting percentile (no catalog generation)."""
import bisect
import collections
import csv
import json
import math
from pathlib import Path

archive = Path(__file__).resolve().parents[1] / "archive"

def rows(name):
    with (archive / name).open(encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)

def num(r, key):
    try:
        n = float(r[key])
        return n if math.isfinite(n) else None
    except (ValueError, KeyError, TypeError):
        return None

def main():
    teams = {(r["season"], r["lg"], r["abbreviation"]) for r in rows("Team Abbrev.csv")}
    completed = [r for r in rows("Player Per Game.csv")
                 if r["lg"] == "NBA" and int(r["season"]) <= 2026
                 and (r["season"], r["lg"], r["team"]) in teams]
    groups = collections.defaultdict(list)
    for r in completed:
        pct = num(r, "x3p_percent")
        if pct is not None:
            groups[r["season"]].append(pct)
    for values in groups.values():
        values.sort()
    elite = low_attempts = short_seasons = 0
    for r in completed:
        pct = num(r, "x3p_percent")
        if pct is None:
            continue
        values = groups[r["season"]]
        spacing = round(55 + 44 * (bisect.bisect_left(values, pct) +
                                   bisect.bisect_right(values, pct)) / (2 * len(values)))
        if spacing >= 95:
            elite += 1
            games = num(r, "g") or 0
            attempts = (num(r, "x3pa_per_game") or 0) * games
            low_attempts += attempts < 50
            short_seasons += games < 20
    print(json.dumps({"mapped_completed_nba_rows": len(completed),
                      "spacing_95_plus": elite,
                      "elite_spacing_under_50_estimated_attempts": low_attempts,
                      "elite_spacing_under_20_games": short_seasons,
                      "note": "Counts use rounded per-game attempts; rows are not unique athletes. "
                              "This audit intentionally leaves rating formulas unchanged."}, indent=2))

if __name__ == "__main__":
    main()
