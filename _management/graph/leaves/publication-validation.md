---
id: publication-validation
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Publication validation

## Summary

Prerender validates commercial conditions, checkout confirmation, required tracker configuration, supplier contact, legal references, testimonial evidence, and rating evidence before emitting the page. It checks local legal files exist in the built output. Incomplete configuration normally fails; `ALLOW_UNCONFIRMED=1` is an explicit preview escape hatch with a warning.

The script checks executable inline-script hashes against the repository CSP and adjusts built header origins for a configured PostHog host. `check-size.mjs` bounds gzipped landing JavaScript, source font bytes, and built image, audio, and model sizes. Lint, typecheck, format checks, and Node tests are separate package commands.

## Invariants

- Preview override output is not publication approval.
- The landing JavaScript ceiling is 130 KiB gzipped; legal-document JavaScript in `dist/documents/` is outside that calculation.
- Asset checks enforce both category totals and largest-file limits from the script.
- This documentation records configured checks and does not assert they were executed for the application.

## Sources

- `scripts/prerender.mjs`
- `scripts/check-size.mjs`
- `src/infra/validation.js`
- `package.json`
- `public/_headers`
