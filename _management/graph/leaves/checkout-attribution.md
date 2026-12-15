---
id: checkout-attribution
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Checkout and attribution

## Summary

`CtaButton` is a native anchor whose destination comes from `buildCheckoutUrl`. Browser campaign capture keeps five UTM keys plus `fbclid`, `src`, and `sck`; it validates each value and merges valid URL values over saved session values per key. The campaign factory captures once and cleans the visible URL before tracker factories initialize.

The checkout builder preserves existing base-query values, appends allowed campaign values only when missing, maps `utm_source` to `src`, and derives the configured tracking parameter from content, campaign, or source. It leaves an unconfirmed checkout URL unchanged. Without JavaScript, prerendered anchors still use the base checkout URL but cannot forward the visitor's campaign parameters.

## Invariants

- The default value ceiling is 128 characters; `fbclid` permits 500. Invalid keys and values are discarded independently.
- Campaign values exclude raw and encoded email markers through the local allowlist checks.
- Tracking and animation handlers do not cancel or await checkout navigation.
- Checkout clicks record intent only when the destination is confirmed; purchase completion is not a landing event.

## Sources

- `src/components/ui/CtaButton.jsx`
- `src/infra/params.js`
- `src/infra/instrumentation.js`
- `src/infra/storage.js`
- `src/infra/config.js`
