---
id: reach-events
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Section reach events

## Summary

`REACH_BY_ID` derives present measurable sections and their canonical labels from the registry. `createReach` observes them only while at least Pixel or Clarity is eligible. Its viewport margin counts a section when it reaches the upper 60 percent of the window, excluding the top edge.

The offer maps to Pixel `ViewContent` and Clarity `viu_preco`; other mapped sections use Pixel `SecaoAlcancada`. A section enters the Pixel deduplication set only after the local send function succeeds. Clarity's price-view flag is independent, allowing that event without an eligible Pixel.

## Invariants

- Eligibility is provider-specific: Clarity can allow observation before cookie acceptance.
- Consent changes recreate the observer against the current viewport; earlier unseen positions are not replayed as history.
- Section deduplication and provider factories live outside React components and survive their remounts.
- Local send success means an adapter call or queue acceptance, not confirmed delivery to a remote service.

## Sources

- `src/infra/reach.js`
- `src/infra/instrumentation.js`
- `src/content/sections.js`
- `src/infra/contracts.js`
