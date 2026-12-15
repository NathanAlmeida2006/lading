---
id: consent-state
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Consent state

## Summary

`createConsent` owns a session-scoped answer and subscriber set. A stored boolean becomes acceptance or refusal; absent or malformed data becomes `null`, meaning unanswered. `answerConsent(null)` reopens the question, `true` accepts, and other input refuses. React components subscribe through `useSyncExternalStore`.

The instrumentation module instantiates consent once and registers provider synchronization before reach synchronization. The banner and dock read the same answer. Storage helpers absorb denied browser storage access, so an in-memory answer can still drive the current page instance.

## Invariants

- The server snapshot is `false`; it avoids rendering the initial unanswered banner and active dock during hydration.
- The answer alone does not describe every provider's collection policy; each adapter applies its own consent behavior.
- Changing the answer notifies the provider and reach subscribers from the shared state owner.

## Sources

- `src/infra/consent.js`
- `src/infra/instrumentation.js`
- `src/infra/storage.js`
- `src/components/layout/ConsentBanner.jsx`
- `src/components/layout/Dock.jsx`
