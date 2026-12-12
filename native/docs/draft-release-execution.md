# Rounders release execution plan
Branch: feature/rounders-draft-mvp, draft PR #65. No merge, deployment, paid services, credentials changes or production mutations without explicit owner approval.

## Current launch scope
Basketball classic/daily/friend draft, Dynasty, Hoop IQ, local rewards, Scout, lineup export, saved draft and Hall of Fame. NFL and college stay hidden. Clutch coaching is a separate scrimmage and must not alter canonical competitive scores.

## Execution loop
1. Verify current head and CI, inspect failed logs, correct root causes.
2. Keep implementation batches focused and test changes. No placeholder features.
3. Run dependency audit, typecheck, lint, full tests and production build.
4. Run browser QA on desktop and mobile viewport; record actual screenshots and verify game, sharing, PNG export, resume, Dynasty, quiz and rewards. Do not claim physical-device testing unless performed.
5. Review artwork/data provenance and commercial IP risks. No official logos, player likenesses, replica jerseys or endorsement claims. Historical names retained subject to counsel review.
6. Stop before production merge/deploy or paid infrastructure. Report exact commit, check results, unresolved legal clearance and genuine blockers. Avoid requiring owner approval for each routine implementation step.

## Known limitations
Local storage is not secure or synchronized across devices. No online ranked economy or cash value. Clutch scrimmages are not canonical playoff results. Visual browser QA and commercial IP clearance remain required.
