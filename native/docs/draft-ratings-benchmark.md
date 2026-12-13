# Ratings benchmark and attribute audit — December 13, 2026

## Reference research (private development comparison only)
Independent historical archives and 2K Ratings pages show that roster editions, launch ratings, classic teams and all-time variants are separate concepts. Do not import or redistribute another publisher's rating tables, badges, likenesses or logos. No license or access to the proprietary rating formula has been established.

- https://www.2kratings.com/kevin-garnett-all-time-minnesota-timberwolves
- https://www.2kratings.com/mike-conley-all-time-memphis-grizzlies
- https://www.2kratings.com/kawhi-leonard-all-time-san-antonio-spurs
- https://www.2kratings.com/nick-anderson-all-time-orlando-magic
- https://nightlyhoops.com/nba/ratings/player/mike-conley-201144
- https://nightlyhoops.com/nba/ratings/player/kevin-garnett-708

Peak Garnett should outrank peak Conley; their exact seasonal cards can differ. Use historical editions as sanity checks, not training labels or licensed assets. Launch editions often predict the coming season, whereas Rounders rates completed-season performance; do not treat differences as automatic errors.

## Concrete defect in current importer
The spacing percentile uses raw three-point percentage regardless of volume. Independent JS audit of 28,314 mapped NBA player/team season rows with end year <= 2026 found 1,979 rows with spacing >=95; 1,197 had fewer than 50 estimated three-point attempts, 576 had fewer than 20 games. Counts are from CSV reconstruction, not CI. The defense metric is steals plus blocks only, which omits positional context, rebounds and defensive impact; creation is assists per game, offense is points per game. Individual OVR and role skills are not equivalent.

## Required original model changes
1. Volume- and sample-adjust shooting; missing pre-three-point data is unknown, not zero. Use attempts and efficiency relative to season and role.
2. Evaluate interior and perimeter defense separately with available defensive impact, steals, blocks and rebounds. Avoid pretending box scores measure all defense.
3. Account for efficiency, usage and minutes reliability rather than scoring volume alone; normalize creation and rebounding for role.
4. Separate individual season impact from lineup fit, and preserve versioned seeded results. Do not change historical Dynasty replay silently.
5. Display selected season, role and rating; keep career greatness distinct from simulated MVP. Audit high-volume stars, specialists, prime vs late-career versions, and early eras.
6. Re-run historical-roster calibration on both engines and inspect championship outcomes before promotion. Historical dataset permissions remain unresolved.

A read-only diagnostic is available: `python3 scripts/audit-draft-rating-inputs.py`. This does not change the importer, generated catalog or any saved game. No new build or deployment is authorized.
