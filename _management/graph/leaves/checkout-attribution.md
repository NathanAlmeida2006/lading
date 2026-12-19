---
id: checkout-attribution
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Checkout and attribution

## Summary

`CtaButton` is a native anchor whose destination comes from `buildCheckoutUrl`. Browser campaign capture keeps five UTM keys plus `fbclid`, `src`, and `sck`; it validates each value and merges valid URL values over saved session values per key. The campaign factory captures once and cleans the visible URL before tracker factories initialize.

The checkout builder preserves existing base-query values, appends allowed campaign values only when missing, maps `utm_source` to `src`, and fills a missing confirmed `sck` from `utm_content`, `utm_campaign`, or the incoming `src`, in that order. It leaves an unconfirmed checkout URL unchanged. Without JavaScript, prerendered anchors still use the base checkout URL but cannot forward the visitor's campaign parameters.

The measurement entry installs capture listeners on the document before React hydration. For a recognized checkout position, `trackLink` refreshes the anchor from the campaign snapshot before navigation. `DemoInvite` links to the demo home with the visit's campaign parameters in the query, and `CtaButton` opens it in a new tab. `trackLink` sends Clarity `clicou_demo` for clicks on links to `DEMO_ORIGIN`. The `AppShowcase` frame is non-interactive and sends nothing.

## Invariants

- The default value ceiling is 128 characters; `fbclid` permits 500. Invalid keys and values are discarded independently.
- Campaign values exclude raw and encoded email markers through the local allowlist checks.
- Tracking and animation handlers do not cancel or await checkout navigation. The Hotmart link navigates immediately with validated campaign parameters; it opens a new tab only while a tracker queue is pending.
- Checkout clicks record intent only when the destination is confirmed; purchase completion is not a landing event.
- Delegated `click` and middle-button `auxclick` listeners capture CTA clicks for 8 positions.

## Sources

- `src/components/ui/CtaButton.jsx`
- `src/infra/params.js`
- `src/infra/instrumentation.js`
- `src/infra/storage.js`
- `src/infra/config.js`
- `src/entries/measurement.js`
- `src/sections/DemoInvite.jsx`
- `src/infra/contracts.js`
- `scripts/tests/params.test.mjs`
