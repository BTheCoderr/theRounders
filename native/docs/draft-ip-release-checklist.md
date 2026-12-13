# Rounders Draft — IP and content release checklist

Status: engineering controls implemented; legal clearance remains open. This is an internal risk checklist, not a legal opinion.

## Approved visual direction

Use original Rounders typography, court diagrams, abstract position cards, generic trophy silhouettes and geometric marks. Do not use official league/team logos, reproduced uniforms, recognizable athlete portraits (including generated portraits), licensed game screenshots, official trophy replicas, or third-party promotional art without documented permission. Keep source files and provenance for new assets. No claims of league, team or athlete endorsement.

## Content inventory and open review

- Classic/Daily/Dynasty: 150 real historical player names and internal franchise identifiers. Public-facing draft cards show geographic historical context in neutral typography. Internal keys preserve game mechanics. City labels are presentation choices, not legal clearance.
- Original ratings and deterministic simulations are custom game estimates, not verified historical statistics. Do not label them as actual season data.
- Hoop IQ: 102 original question/explanation entries containing factual references to leagues, teams and players. Editorial fact-check and provenance are still required. Use names only to identify historical facts, not as branding.
- Dynasty: real historical names combined with invented age, contract and availability mechanics. Explicit fictional disclosures are present; heightened publicity/false-light and contextual review needed. Consider fictional roster mode if counsel recommends.
- Football and college routes are disabled for this release. Their player data requires a separate review before activation.
- Publicity rights, trademarks, data-provider terms, copyright, and jurisdiction-specific rules require qualified legal review. A disclaimer is not a license. Competitor availability does not prove clearance.

## Before commercial release

1. Review athlete name use in classic, daily, friend challenges and particularly Dynasty with qualified counsel; document approval or required replacement.
2. Record sources and permissions for all historical facts, statistics and artwork; do not import scraped data or images without a terms and rights review.
3. Review title/brand clearance, store listings, social share output and marketing copy for endorsement confusion.
4. Verify all release screens and exported graphics contain no unauthorized marks or likenesses.
5. Keep monetization disabled for local rewards; no real-money purchases, wagering or competitive cash prizes.

Scope: game routes only; existing sports analytics pages require their own review and are not changed by this batch.

## December 13 release blocker
The current importer uses the Sumitro Datta Kaggle archive derived from Basketball-Reference and generates a player-season catalog with `distributionCleared: false`. The Hoop IQ generator also uses that catalog (approximately 1,397 entries after editorial filtering). A third-party assertion of a CC0 license is not evidence that all upstream rights were granted. Sports Reference's published data-use policy restricts certain bulk redistribution and uses, and recognizes individual facts separately. See https://www.sports-reference.com/data_use.html and https://www.sports-reference.com/termsofuse.html. The original Kaggle license and upstream permissions remain unverified. No approval is recorded. Obtain documented rights or replace the dataset with independently sourced cleared content before distribution; qualified counsel should review athlete identity and commercial use separately. The standalone private QA export must not be represented as a store-ready build.
