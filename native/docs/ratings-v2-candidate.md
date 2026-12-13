# Ratings v2 candidate — private QA
This is an independent shadow pipeline, not the canonical game importer. It reads the local archive, excludes incomplete 2026–27, uses robust peer normalization, volume shrinkage, positional weights and confidence. No generated archive is committed. Existing draft v15, Dynasty and saves remain unchanged.
Implementation choices: estimated on-court possessions from team pace when available, per-36 fallback; 500-minute peer baseline, min 12 records, MAD/IQR fallback, 600-minute reliability prior; 150-attempt three-point prior and explicit <50-attempt ceiling; no fabricated three-point rating in pre-line seasons. Team defensive context is a weak proxy, not individual RAPM. BPM/WS48 supplement season impact. Shooting, defense and OVR scaling are provisional. OVR percentile curve plus reliability cap is a starting calibration, not a final scale; report anchors are gates rather than name-specific overrides.
Initial exact candidate execution on GitHub CSV inputs in JS (same source, module exports stripped for execution):
```json
{
  "counts": {
    "rows": 30287,
    "nba": 28314,
    "unrated": 433,
    "elite": 69,
    "shoot95": 159,
    "pre3Missing": 5283
  },
  "selected": [
    {
      "name": "Kevin Garnett",
      "season": 2004,
      "ovr": 94,
      "shooting": 73,
      "interior": 90,
      "impact": 91,
      "confidence": 84
    },
    {
      "name": "Mike Conley",
      "season": 2017,
      "ovr": 93,
      "shooting": 85,
      "interior": 79,
      "impact": 84,
      "confidence": 79
    },
    {
      "name": "Kevin Garnett",
      "season": 2016,
      "ovr": 75,
      "shooting": 73,
      "interior": 80,
      "impact": 76,
      "confidence": 48
    },
    {
      "name": "Wilt Chamberlain",
      "season": 1962,
      "ovr": 95,
      "shooting": null,
      "interior": null,
      "impact": 89,
      "confidence": 87
    },
    {
      "name": "Kyle Lowry",
      "season": 2017,
      "ovr": 93,
      "shooting": 85,
      "interior": 79,
      "impact": 84,
      "confidence": 79
    },
    {
      "name": "Michael Jordan",
      "season": 1991,
      "ovr": 94,
      "shooting": 79,
      "interior": 90,
      "impact": 92,
      "confidence": 83
    },
    {
      "name": "LeBron James",
      "season": 2013,
      "ovr": 94,
      "shooting": 91,
      "interior": 80,
      "impact": 92,
      "confidence": 83
    },
    {
      "name": "Stephen Curry",
      "season": 2016,
      "ovr": 94,
      "shooting": 99,
      "interior": 81,
      "impact": 93,
      "confidence": 82
    },
    {
      "name": "Bill Russell",
      "season": 1965,
      "ovr": 94,
      "shooting": null,
      "interior": null,
      "impact": 84,
      "confidence": 85
    },
    {
      "name": "Tim Duncan",
      "season": 2003,
      "ovr": 94,
      "shooting": 79,
      "interior": 92,
      "impact": 88,
      "confidence": 84
    },
    {
      "name": "Kobe Bryant",
      "season": 2006,
      "ovr": 95,
      "shooting": 77,
      "interior": 79,
      "impact": 90,
      "confidence": 85
    },
    {
      "name": "Kawhi Leonard",
      "season": 2017,
      "ovr": 93,
      "shooting": 83,
      "interior": 82,
      "impact": 90,
      "confidence": 80
    },
    {
      "name": "Nick Anderson",
      "season": 1995,
      "ovr": 94,
      "shooting": 85,
      "interior": 79,
      "impact": 83,
      "confidence": 81
    },
    {
      "name": "Kristaps Porziņģis",
      "season": 2024,
      "ovr": 88,
      "shooting": 84,
      "interior": 79,
      "impact": 81,
      "confidence": 74
    },
    {
      "name": "Kyle Korver",
      "season": 2015,
      "ovr": 93,
      "shooting": 97,
      "interior": 82,
      "impact": 82,
      "confidence": 80
    }
  ]
}
```
Run node scripts/audit-ratings-v2.mjs locally. Compare anchor ranges from the research specification; do not promote until calibration passes. Rights remain uncleared. No paid dependencies.

## Second calibration iteration
The first pass's percentile and reliability ceiling compressed star ratings, and role normalization inflated some specialists' OVR. This candidate replaces the percentile mapping with an explicit 35% role-composite/65% cross-position impact blend and a linear 74+10z scale. The impact estimate uses BPM/WS48 where available, otherwise PER/total WS/WS48; historical defensive context falls back to opponent points per game (lower confidence, not pace-adjusted). These are model-design departures from the research report's initial proposed curve and are provisional. No player-name overrides. Anchor ranges below are diagnostic targets, not licensed ratings; the Porzingis 2024 check uses Boston rather than the report's unspecified prime NY season. Do not promote before resolving failed gates and separating role-relative ratings from absolute matchup skills.
```json
{
  "counts": {
    "nba": 28314,
    "elite": 153,
    "ovr90": 410,
    "shoot95": 159,
    "unrated": 0,
    "anchorsPassed": 11
  },
  "selected": [
    {
      "name": "Kevin Garnett",
      "season": 2004,
      "ovr": 99,
      "shooting": 73,
      "interior": 90,
      "range": [
        97,
        99
      ],
      "pass": true
    },
    {
      "name": "Mike Conley",
      "season": 2017,
      "ovr": 90,
      "shooting": 85,
      "interior": 78,
      "range": [
        87,
        90
      ],
      "pass": true
    },
    {
      "name": "Kevin Garnett",
      "season": 2016,
      "ovr": 76,
      "shooting": 73,
      "interior": 80,
      "range": [
        73,
        79
      ],
      "pass": true
    },
    {
      "name": "Wilt Chamberlain",
      "season": 1962,
      "ovr": 99,
      "shooting": null,
      "interior": 84,
      "range": [
        97,
        99
      ],
      "pass": true
    },
    {
      "name": "Kyle Lowry",
      "season": 2017,
      "ovr": 89,
      "shooting": 85,
      "interior": 79,
      "range": [
        87,
        91
      ],
      "pass": true
    },
    {
      "name": "Michael Jordan",
      "season": 1991,
      "ovr": 99,
      "shooting": 79,
      "interior": 90,
      "range": [
        99,
        99
      ],
      "pass": true
    },
    {
      "name": "LeBron James",
      "season": 2013,
      "ovr": 99,
      "shooting": 91,
      "interior": 79,
      "range": [
        99,
        99
      ],
      "pass": true
    },
    {
      "name": "Stephen Curry",
      "season": 2016,
      "ovr": 99,
      "shooting": 99,
      "interior": 82,
      "range": [
        98,
        99
      ],
      "pass": true
    },
    {
      "name": "Bill Russell",
      "season": 1965,
      "ovr": 95,
      "shooting": null,
      "interior": 95,
      "range": [
        96,
        98
      ],
      "pass": false
    },
    {
      "name": "Tim Duncan",
      "season": 2003,
      "ovr": 94,
      "shooting": 79,
      "interior": 91,
      "range": [
        96,
        98
      ],
      "pass": false
    },
    {
      "name": "Kobe Bryant",
      "season": 2006,
      "ovr": 94,
      "shooting": 77,
      "interior": 80,
      "range": [
        95,
        97
      ],
      "pass": false
    },
    {
      "name": "Kawhi Leonard",
      "season": 2017,
      "ovr": 97,
      "shooting": 83,
      "interior": 82,
      "range": [
        95,
        97
      ],
      "pass": true
    },
    {
      "name": "Nick Anderson",
      "season": 1995,
      "ovr": 84,
      "shooting": 85,
      "interior": 79,
      "range": [
        82,
        86
      ],
      "pass": true
    },
    {
      "name": "Kristaps Porziņģis",
      "season": 2024,
      "ovr": 85,
      "shooting": 84,
      "interior": 78,
      "range": [
        87,
        90
      ],
      "pass": false
    },
    {
      "name": "Kyle Korver",
      "season": 2015,
      "ovr": 83,
      "shooting": 97,
      "interior": 82,
      "range": [
        82,
        85
      ],
      "pass": true
    }
  ]
}
```
