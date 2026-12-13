# Balance calibration — private QA, December 13, 2026

The current ranked engine remains draftRulesVersion 14 and historical Dynasty remains version 7. No canonical rating or simulation formula was changed: altering those formulas without a replay migration would change existing friend codes, saved seasons and rewards.

## Source inspection
The existing overall formula uses PER, win shares and reliability adjustments. A separate CSV calculation found Wilt Chamberlain's peak at 99 and Kyle Lowry's at 90, with several peak superstars tied at the 99 cap. It also identified partial 2026–27 records in the draft archive; Hoop IQ excludes those. These are preliminary calculations from repository CSV rows, not a complete imported-catalog verification.

## Controlled simulation
An independent JavaScript reproduction of the balanced possession/scaling formulas simulated 80 seasons (6,560 games) per synthetic attribute level, with an 80-rated constant opponent. All four player-skill attributes were set equal; this is not a real-roster season simulation.

| Skill | Mean wins | Range | Perfect seasons |
|---|---:|---:|---:|
| 65 | 10.6 | 4–18 | 0 |
| 75 | 24.5 | 14–32 | 0 |
| 80 | 33.8 | 24–49 | 0 |
| 85 | 44.1 | 31–53 | 0 |
| 90 | 54.0 | 42–63 | 0 |
| 95 | 62.6 | 54–71 | 0 |

The strength response is monotonic. Equal-skill teams are deliberately disadvantaged by the current -2 game-form adjustment and 82–0 is extremely difficult in this controlled sample; no perfect seasons were observed. This is not evidence that an unbeaten season is mathematically impossible.

## Next checks
The new direct-engine regression tests check strength ordering, peak ratings, historical Dynasty salary cap, move limits and save/replay. Run them in CI and complete real-roster calibration before considering a versioned simulation rebalance. Dynasty market memoization and explicit cap room improve the UI without modifying canonical outcomes. Data rights remain uncleared; no distribution.

## Historical-roster sample (December 13)
A JS reproduction of the Python CSV importer, draft selection, and playoff logic used the repository's actual possession implementation with TypeScript annotations removed. 30,774 catalog rows, 32,409 position-eligible rows, and 1,848 opponent profiles. Python versus JS rounding can differ on ties. Forty seeds per pool/strategy, no rerolls, 360 completed drafts; zero dead ends in this sample.

| Pool | Strategy | Mean wins | Playoffs / 40 | Titles / 40 | Best |
|---|---|---:|---:|---:|---:|
| Classic | Random | 29.2 | 4 | 1 | 52 |
| Classic | Highest OVR | 57.2 | 40 | 14 | 71 |
| Classic | Team skills | 60.4 | 40 | 26 | 67 |
| All-Time | Random | 27.8 | 3 | 1 | 51 |
| All-Time | Highest OVR | 50.0 | 34 | 7 | 64 |
| All-Time | Team skills | 55.3 | 38 | 11 | 67 |
| Old School | Random | 23.9 | 1 | 0 | 43 |
| Old School | Highest OVR | 40.4 | 22 | 1 | 61 |
| Old School | Team skills | 44.1 | 26 | 3 | 60 |

No perfect seasons occurred; best 71–11. Old School is harder in this sample, partly because pre-three-point/defensive-stat seasons have neutral missing ratings. Do not promise 82–0 is readily attainable or silently change seeded outcomes. Added a team-skills sort (weighted attributes only, not chemistry or predicted wins) to help informed drafting without altering existing saves. Reproduce using the actual TypeScript engine: `python3 scripts/import_historical_draft.py && node --experimental-strip-types scripts/calibrate-rounders-draft.mjs 40`. Exact direct-engine run and a versioned balance decision remain pending. Data clearance remains open.

## Version 15 draft-only calibration candidate
User reported confusing player hierarchy and a championship lineup with no season labels. CSV audit: 2003–04 Garnett 99 OVR, 2016–17 Conley 90 OVR; late-career Garnett seasons can be lower than prime Conley. Screenshot does not identify selected seasons or prove a rating reversal. Found genuine mismatch: previous draft simulator used separate season percentiles rather than overall impact. New draftGrade blends 65% role attribute and 35% season impact, with a small chemistry adjustment. Dynasty grade/action replay remains unchanged. New v15 invalidates v14 unfinished drafts and friend codes; completed history records remain. No deployment or migration authorized. Compare old/new direct-engine calibration and confirm gameplay/device QA before promoting. No claims about the screenshot's exact seed or new championship rates.
