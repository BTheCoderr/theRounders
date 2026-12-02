# Walters-inspired engine (experimental, shadow mode)

Source: Billy Walters, *Gambler: Secrets from a Life at Risk* (2023), Chapter 22 "Advanced Master Class", read from the owner's copy (screen recording, 2 Dec 2026). The engine is independent of the production engine. Massey ratings, `weightedMargin`, `fitWeights` and the existing models are unchanged.

It runs only behind `ROUNDERS_EXPERIMENTAL_WALTERS=1`. When the flag is off:

- shadow model ids are rejected by `isModelId`;
- the weekly shadow job skips;
- `/internal/models` returns 404.

Shadow models are never in `ALL_MODELS` or `CANDIDATE_MODELS`, so they can't be promoted, can't change locked picks and don't appear in any public API response.

## Model versions

| id | what it is |
|---|---|
| champion (`ensemble` NFL, `power-v3` NBA) | existing Rounders engine, unchanged |
| `walters-v2` | Walters ratings + home edge + Chapter 22 factors (NFL: book values; other sports: fitted terms, no book factors) |
| `hybrid-mw-v2` | 0.5 × Rounders Power Index v2 (Massey-style) + 0.5 × Walters rating gap, plus Walters situational points once |
| `walters-v2-fitted` | diagnostic only: Walters with Rounders-fitted factor scales instead of book values (NFL) |

Engine version string: `walters-v2.0.0`. The coefficient set is `walters-book-nfl-2022` v1.0.0.

## 1. Power ratings (verified against the book)

```
TrueGamePerformance = ActualScoringMargin + OpponentPreviousRating
                      + OwnInjuryDeduction − OpponentInjuryDeduction − SignedHomeFieldAdvantage
NewRating           = 0.90 × PreviousRating + 0.10 × TrueGamePerformance
```

- SignedHomeFieldAdvantage is +HFA for the home team, −HFA for the visitor and 0 on a neutral field.
- Injury deductions are positive magnitudes.
- Both teams update from their pre-game ratings.

Regression tests come from the book:

- the Bears/Vikings example, on a neutral field and with HFA 2;
- the chapter's six-row rating table;
- the Giants 2021→2022 off-season example (−7 → −3.3).

## 2. Off-season

`offseason.ts` supports adjustments for draft, coaching, additions, departures and development. Departures must be zero or negative. When adjustments are supplied, the new season starts from the old rating plus those adjustments, as the book does. We hold no such data, so backtests regress ratings with the v3 retention (`seasonCarry`) instead. That substitution is documented in the code.

## 3. Situational factors

Separate modules: `factors/sFactors.ts`, `factors/wFactors.ts` and `factors/eFactors.ts`. Coefficients live in `coefficients/nflBook2022.ts`, a versioned set carrying its source, season (2022-23), sport (NFL) and a verification status per entry.

- **Units.** S and W table values ÷ 5 give spread points (the book: "5 factor points equal 1 point-spread point"). E-factors are 0.2 points each and quarterback W-factors 0.15 points each, as stated in the book.
- **Book vs fitted.** `factorMode: "book"` applies book values. `"fitted"` (diagnostic) learns one scale per factor group on training residuals: 1.0 means our data agrees with the book, 0 means no effect. Rounders-fitted sets can't claim book verification, and validation enforces this.
- **Sport isolation.** Only the NFL has a book set. `bookSetFor("NBA")` is null and `assertSport` throws if a set is applied to the wrong sport. The NBA fits its own update weight and situational terms.
- **No double counting.** For the NFL the generic rest, bounce-back and short-week terms are off, because the book's S-factors cover them. The hybrid adds situational points once, since power-v2 has none.

### Readings of short table labels (status `book-interpreted`)

These are our readings; please check them against the book:

- **"Home/Away team coming off Monday night and Home/Away":** the first word is this week's role, the last is where the Monday game was played.
- **"3rd away game in four games":** applies when the visitor plays its 3rd road game in its last four, this one included.
- **Super Bowl "first four games":** games 2–4. Game 1 uses the first-game value, and the two aren't stacked.
- **"10:00 a.m. games":** a Pacific or Mountain visitor in a 1:00 p.m. ET kickoff at an Eastern venue.
- **"Night games":** a visitor from a more easterly zone in an 8 p.m. ET or later game at a Pacific venue.
- **"2000 plus miles":** great-circle distance between stadiums.
- **Bye tiers:** "great" = top 6 by pre-game rating, "below average" = bottom third (our assumption).
- **Warm-weather and cold-dome teams:** the lists are our assumption; the book names the categories, not the teams.

## 4. Player impact

`players.ts` provides:

- player values and replacement values, with the QB flagged separately;
- status probabilities: out = 1 and questionable = 0.5 are from the book; doubtful = 0.75 is our assumption;
- cluster injuries: receivers ×1.5 and defensive line ×1.4, from the book's examples; other position groups default to 1.0.

Values and reports are point-in-time, so a report published after kickoff never affects that game. Values are also checked against the book's ranges (QBs 6.0–9.5, best non-QBs 2.5–3).

## 5. NFL margin distribution and betting math

`keyNumbers.ts` provides:

- margin distribution by era: 2003-14; 2015-23 (extra point moved back); 2024+ (dynamic kickoff);
- 0-0 placeholder rows from before 2003 are excluded;
- the favorite comes from a walk-forward model projection, because no historical NFL spreads are stored;
- the book's point-value system (the overlap rule reproduces every worked example), the star table, price → equivalent spread (book table around 3 and 7) and the moneyline-equivalent table.

## Missing data and limitations

- **Missing data:**
  - historical injury reports and player values (injury deductions are 0 in backtests);
  - off-season adjustment values;
  - stadium turf history (turf factors inactive);
  - an overtime flag (overtime factors inactive);
  - game-time weather history (W-factors inactive);
  - playoff seeding and standings (playoff and E-factor hooks only);
  - coaching and transaction data;
  - quarterback condition assignments;
  - historical NFL/NBA point spreads before late Nov 2026;
  - spread prices in the research export (star-play ROI assumes −110 and says so).
- **Incomplete book tables:**
  - The recording skips the key-number table page for rows 1–17. Only values stated in the text are used (1, 3, 4, 5, 6, 7, 8 and 18). Other numbers fall back to our modern favorite distribution, labelled `rounders-fitted`.
  - The 1-point row of the moneyline table is printed "+116 / −104"; we read it as favorite −116, dog −104.
- **Book vs our seasons:** the book's factor values describe 2022-23 and Walters re-evaluates them every year. Our backtest seasons are 2023-2026.
- **No claim of superiority:** every comparison is walk-forward on the same games. Nothing here is a claim of profitability.
