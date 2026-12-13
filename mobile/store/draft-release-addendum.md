# Rounders Draft standalone iOS release — private QA candidate

The game and existing The Rounders analytics app are separate product targets. Do not upload Draft to the analytics bundle `com.bthecoderr.therounders` or reuse its EAS project UUID. The current native DraftRoom is shared source; the standalone staging script copies only the basketball game, its assets and two game-only routes.

## Prepare and test (no paid services)
From the repository root:
```sh
node scripts/prepare-rounders-draft-mobile.mjs
cd .rounders-draft-mobile
npm ci --legacy-peer-deps
npm run typecheck
npx expo export --platform ios
npx expo start
```
The output is for private development/QA only. The proposed identifier is `com.bthecoderr.roundersdraft` and proposed slug is `rounders-draft`; neither is confirmed registered. The standalone project intentionally has no linked EAS project or submission configuration. Keep the analytics app untouched.

## Hard stops before signed distribution
- Resolve and document actual historical archive redistribution and real athlete identity rights. The generated catalog explicitly sets distributionCleared=false. Do not distribute the archive or its derivative game build until cleared or replaced.
- Green shared engine, standalone native TypeScript and Expo iOS export checks; physical-device QA on the final binary.
- Register the separate app identifier and create/confirm its App Store Connect record; obtain its actual numeric Apple ID. Link a separate Expo EAS project. Do not reuse analytics credentials or IDs.
- Verify Apple membership, signing, free build allowance and iOS 26 SDK availability; no paid build authorized.
- Capture real gameplay screenshots and a physical-device screen recording; complete age rating, privacy, support URL and review notes for the standalone binary.
- Upload the verified build to TestFlight first; only then select it for App Review. No automatic public release.

## Review recording
Launch directly into Draft; five picks; season results; resume; Dynasty; Hoop IQ timed and untimed; halftime, timeout, streak, final scoreboard; rewards; local profile and asynchronous share code. No sign-in, analytics, simulated market or wagering routes are included in the isolated target. Confirm this on the signed binary. Coins have no cash value. No live chat.
