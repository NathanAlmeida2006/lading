---
id: tracker-adapters
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Tracker adapters

## Summary

Meta Pixel loads only with explicit acceptance and a configured ID. Its local event allowlist contains `PageView`, `ViewContent`, `InitiateCheckout`, and `SecaoAlcancada`; automatic configuration is disabled before initialization. Refusal or withdrawal revokes an owned Pixel and expires its known cookies.

Clarity loads with a valid configured ID before acceptance. Its adapter queues Consent API v2 with advertising and analytics storage denied, then grants analytics storage on acceptance while keeping advertising storage denied. PostHog also loads before acceptance when configured, using memory persistence; acceptance switches it to cookie and local-storage persistence. PostHog session recording is disabled because Clarity owns replay.

## Invariants

- Provider loading is idempotent within the page instance and does not adopt a preexisting foreign global.
- Refusal or withdrawal clears the adapter's known persistent storage where implemented.
- PostHog strips query strings and hashes from event properties identified as URLs or referrers.
- Tracker environment settings are enabled in production, or by the explicit development flag in `readTrackerEnv`.
- This graph describes adapter code; remote SDK behavior and effective collection are unverified.

## Sources

- `src/infra/pixel.js`
- `src/infra/clarity.js`
- `src/infra/posthog.js`
- `src/infra/instrumentation.js`
- `src/infra/config.js`
- `src/infra/storage.js`
