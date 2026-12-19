---
id: consent-state
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Consent state

## Summary

`createConsent` owns the consent answer and subscriber set. The answer persists across visits as a boolean in localStorage under `fluor:consent`. A stored boolean indicates acceptance or refusal. Absent or malformed data becomes `null`, meaning unanswered. `answerConsent(null)` reopens the question, `true` accepts, and other input refuses. React components subscribe through `useSyncExternalStore`.

The non-modal banner appears after a 1.5-second delay if no answer exists. Its `ResizeObserver` reserves the measured height for the fold. At viewport heights of 620 px or less, the fold hides its scroll link and keeps the purchase CTA and consent controls available. The footer’s cookie control reopens the choice.

The instrumentation module instantiates consent once and registers provider synchronization before reach synchronization. The banner and dock read the same answer. Storage helpers absorb denied browser storage access, so an in-memory answer can still drive the current page instance.

## Invariants

- The server snapshot is `false`. The banner waits for its timer and the dock waits for its first geometry reading. An unanswered choice keeps the dock inactive.
- The answer alone does not describe every provider's collection policy; each adapter applies its own consent behavior.
- Changing the answer notifies the provider and reach subscribers from the shared state owner.

## Sources

- `src/infra/consent.js`
- `src/infra/instrumentation.js`
- `src/infra/storage.js`
- `src/components/layout/ConsentBanner.jsx`
- `src/components/layout/Dock.jsx`
- `src/sections/Fold.jsx`
- `src/sections/LegalFooter.jsx`
- `src/styles/tailwind.css`
- `src/styles/residual.css`
- `scripts/tests/landing.e2e.mjs`
