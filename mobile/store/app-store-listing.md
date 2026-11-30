# The Rounders: App Store Connect copy (v1.0)

Status: prepared copy, not submitted. Check every line against the build you submit.

## Identity
- App name: The Rounders
- Subtitle (30 chars max): Sports picks, ratings & record
- Bundle ID: `com.bthecoderr.therounders` · Expo project `@bferrell514/therounders`
- `ascAppId`: not created yet. Add it to `eas.json > submit.production.ios` after creating the App Store Connect record.
- Primary category: Sports. Secondary: none.
- Price: Free. **No in-app purchases in v1.**
- Availability: United States only for v1 (keeps the store listing, age rating and responsible-gaming copy under one jurisdiction; revisit before other storefronts).
- Support URL: https://therounders.netlify.app/support
- Marketing URL: https://therounders.netlify.app
- Privacy Policy URL: https://therounders.netlify.app/privacy

## Promotional text (170)
Model picks for every NBA, NFL, college, NHL and MLB game, with a win probability on the moneyline, spread and total. Every pick is locked in advance and graded.

## Description
The Rounders is a sports analytics app. Our models rate every team and give a probability for every game, locked before it starts and graded after the final, so you can see exactly how the picks have done.

THE BOARD
• Six sports: NBA, NFL, college basketball, college football, NHL and MLB
• A pick and a win probability for every game
• Plays: the strongest picks, using thresholds set in advance
• Injury flags from the latest league reports

EVERY PICK, ON THE RECORD
• A public record of every pick, right or wrong
• Moneyline, spread and over/under records, with the 52.4% break-even shown
• Picks are locked before the game and never edited

RATINGS
• Power index for every team, adjusted for opponent and recent form
• Past seasons back to the archive

MARKETS
• Compare prices across sportsbooks at the same line
• Price gaps between books
• Paper tracking: practice with pretend stakes stored only on your phone

The Rounders is analytics only. It does not accept bets, hold money or connect to any sportsbook account. Probabilities are model estimates, not guarantees. For adults 18+. If gambling is a problem for you or someone you know, call 1-800-GAMBLER.

## Keywords (100 chars)
sports,picks,predictions,odds,analytics,nba,nfl,ncaa,nhl,mlb,ratings,power rankings,spread,totals

## Age rating questionnaire (expected result: 18+)
- Gambling (real money): **None** (the app takes no bets).
- Simulated gambling: **Frequent** (paper tracking with pretend stakes) → 18+.
- Contests: None. Loot boxes: None. Everything else: None.
- If App Review asks about odds: prices are shown for comparison only; there are no links, deep links or affiliate codes to sportsbooks.

## App Privacy ("nutrition label")
Data linked to the user (only when someone chooses to create an account):
- Contact info → Email address. Purpose: App functionality (sign-in, account management). Not used for tracking.
- Identifiers → User ID (Supabase account ID). Purpose: App functionality. Not used for tracking.
Data not collected: location, contacts, health, financial info, browsing history, purchases, advertising data.
Questions typed into Rounders AI are sent to our server to answer them and are not linked to an account → "User content: other user content, not linked, app functionality".
Diagnostics: none collected by the app itself (hosting providers keep standard request logs).
Tracking: **No** (no ATT prompt needed; no ad SDKs).

## Screenshots (required: 6.9" iPhone, 1320 × 2868 or 1290 × 2796)
Capture on an iPhone 16/17 Pro Max simulator or device from the production build, real data, status bar clean:
1. Board, NBA, with a STRONG and an EDGE game visible
2. Game detail with all three picks and probabilities
3. Record, all-sports card with moneyline, spread and over/under
4. Ratings, power index
5. Board, college basketball with "Plays only" on
6. Account screen showing analytics-only and responsible-gaming text (optional)
No sportsbook logos in screenshots; no prices presented as a call to bet.
