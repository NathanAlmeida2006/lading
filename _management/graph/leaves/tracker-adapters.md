---
id: tracker-adapters
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Tracker adapters

## Summary

Meta Pixel loads only with explicit acceptance and a configured ID. Its local event allowlist contains `PageView`, `ViewContent`, `InitiateCheckout`, and `SecaoAlcancada`; automatic configuration is disabled before initialization. Refusal or withdrawal revokes an owned Pixel and expires its known cookies.

Clarity loads with a valid configured ID before acceptance. Its adapter queues Consent API v2 with advertising storage always denied. Analytics storage requires a current answer of `true`, whether restored from `fluor:consent` or provided on this page. With no saved consent, stale Clarity cookies expire before startup, and refusal or revocation expires them too. The local test cache requires a public tag with `track=false`. The browser requests the live tag. The adapter sets `vis` from document visibility and `criativo` from validated `utm_content` when available. Clarity is the only behavioral and funnel tracker, including the section-view events in the reach leaf.

The former product analytics SDK is retired completely: its loader, lock, CSP origins, reverse-proxy plan, diagnostic tags, and telemetry are removed. `scripts/prerender.mjs` injects `src/entries/measurement.js` early. Prerender does not sanitize URLs. The browser runtime cleans the URL before provider startup.

## Invariants

- Provider loading is idempotent within the page instance and does not adopt a preexisting foreign global.
- Refusal or withdrawal clears the adapter's known persistent storage where implemented.
- For local E2E, `scripts/cache-clarity.mjs` checks the project ID and SDK URL in the public tag and verifies the SDK 0.8.78 digest before writing both files to `node_modules/.cache/clarity/`. The test intercepts the tag and SDK requests and serves those files.
- Tracker environment settings are enabled in production, or by the explicit development flag `true` or `1` in `readTrackerEnv`.
- This graph describes adapter code; remote SDK behavior and effective collection are unverified. Local verification is not proof of live delivery.

## Sources

- `src/infra/pixel.js`
- `src/infra/clarity.js`
- `src/entries/measurement.js`
- `scripts/prerender.mjs`
- `scripts/cache-clarity.mjs`
- `src/infra/instrumentation.js`
- `src/infra/config.js`
- `src/infra/storage.js`
- `scripts/tests/landing.e2e.mjs`
