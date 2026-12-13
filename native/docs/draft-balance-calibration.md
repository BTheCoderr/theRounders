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
