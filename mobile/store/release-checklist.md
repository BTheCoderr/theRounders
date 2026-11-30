# iOS release checklist (v1.0)

Status legend: [x] done and verified · [ ] to do · (owner)

## Code and checks — verified in GitHub CI on PR #35
- [x] Rebased on current main
- [x] TypeScript (`npm run typecheck`)
- [x] Tests (`npm test`): demo fixtures for all six sports, magic-link parsing, no purchase prompts, account deletion present
- [x] `npx expo install --check` (SDK 54 versions)
- [x] `expo-doctor` 18/18
- [x] iOS and Android JavaScript bundle export
- [x] Server: `DELETE /api/account` live on production (cancels Stripe subscriptions, deletes customer/subscription rows and the Supabase user)

## Owner setup before the first signed build
- [ ] (you) **App icon**: install the approved sports-R icon with `bash mobile/scripts/install-approved-icon.sh <file>`; `npm run preflight:ios` must pass. The signed-build workflow refuses to run without it.
- [ ] (you) Apple Developer Program membership active; App Store Connect app record created for `com.bthecoderr.therounders`; put the numeric `ascAppId` in `eas.json > submit.production.ios`.
- [ ] (you) GitHub repo secret `EXPO_TOKEN` (Expo account bferrell514 → Access tokens).
- [ ] (you) `npx eas-cli credentials --platform ios` once, to create the distribution certificate and provisioning profile (or let the first build do it interactively).
- [ ] (you) Supabase → Authentication → URL Configuration: add `therounders://auth` to Redirect URLs (magic link opens the app).
- [ ] (you) Supabase → Authentication → Email Templates → Magic Link **and** Confirm signup: add `Your code: {{ .Token }}` so the 6-digit code arrives.
- [ ] (you) Create the App Review demo user with a password (Supabase → Authentication → Users → Add user). Put the credentials only in App Store Connect → App Review Information.
- [ ] (me, next web batch) Privacy policy update for the app's sign-in and in-app deletion (PR prepared).

## Build
- [ ] Actions → "therounders iOS TestFlight (manual)" → Run (leave submit unchecked) → signed .ipa
- [ ] Or locally: `cd mobile && npx eas-cli build --platform ios --profile production`

## TestFlight (internal) test pass — on a real iPhone
- [ ] Fresh install launches to Board; no crash with airplane mode on (shows error + Try again)
- [ ] All six sports load on Board, Record and Ratings; pull-to-refresh works
- [ ] "Plays only" filter; tapping a game opens the detail screen; back navigation
- [ ] Final games show W/L/P marks
- [ ] Sign in with email code; kill and reopen the app → still signed in
- [ ] Leave the app 2+ hours, reopen → session refreshes silently
- [ ] Magic link tapped on the phone opens the app signed in
- [ ] Sign out; sign in with the demo password account
- [ ] Delete account → confirm → signed out; the same email can sign up again as a new account
- [ ] Markets: line shop, price gaps, paper tickets save/grade/delete
- [ ] Privacy, Terms, Support links open; 1-800-GAMBLER dials
- [ ] VoiceOver reads game rows and buttons; Dynamic Type at largest size doesn't clip key numbers
- [ ] iPhone SE size and Pro Max size layouts

## Store
- [ ] Screenshots per `store/app-store-listing.md` (6.9")
- [ ] Description, keywords, age rating (18+), App Privacy answers, availability: United States
- [ ] Review notes with demo credentials
- [ ] Only then: submit for review
