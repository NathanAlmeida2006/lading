---
id: reach-events
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Section reach events

## Summary

The early entry calls `observeFold` as soon as the document is ready. It sends Clarity `viu_dobra` once the fold intersects a visible tab. After hydration, `App` starts the remaining observers. `REACH_BY_ID` derives present measurable sections and their canonical labels from the registry. The section observer uses a `-1px 0px -40% 0px` root margin in visible documents. Each provider checks its own eligibility before sending.

The offer section reach triggers Clarity `viu_oferta` and consent-gated Meta `ViewContent`. Other mapped sections use Pixel `SecaoAlcancada`. A section enters the Pixel deduplication set only after the local send function succeeds. A separate observer on `.pilha__oferta` sends Clarity `viu_preco` once, when at least 50 percent of its `[data-price]` amount is visible in a visible tab. Clarity funnel names are `viu_dobra`, `clicou_rolar`, `viu_<section>`, `viu_oferta`, `viu_espelho`, `viu_video`, `viu_app`, `viu_demo`, `viu_preco`, `iniciou_video`, `abriu_faq`, `clicou_demo`, and `clicou_checkout` (tag `posicao_cta`); these are external contracts.

## Invariants

- Eligibility is provider-specific and checked before each send; it does not gate observation.
- Consent and document visibility changes refresh observation against the current viewport. Earlier positions are not replayed.
- Clarity and Pixel maintain independent section sets across React remounts. The extra `espelho` observation only reports to Clarity. `iniciou_video` is limited to the first manual play per page. Each FAQ opening sets the one-based `pergunta` tag.
- Local send success means an adapter call or queue acceptance, not confirmed delivery to a remote service.

## Sources

- `src/infra/reach.js`
- `src/infra/instrumentation.js`
- `src/content/sections.js`
- `src/infra/contracts.js`
- `src/entries/measurement.js`
- `src/app/App.jsx`
- `src/components/ui/Faq.jsx`
- `src/sections/video/Video.jsx`
- `scripts/tests/reach.test.mjs`
