---
id: commercial-content
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Commercial content

## Summary

`CONFIG` owns offer conditions, delivery descriptions, checkout confirmation flags, supplier contact, legal references, testimonials, and rating evidence. `CONTENT` supplies editorial copy. `buildPresentableValueStack` validates the offer block and formats its amounts with deterministic functions shared by server and browser.

The proof section and rating use shared validators. Testimonial records distinguish reserved slots from real prints; real prints require descriptive text, provenance, an opaque authorization reference, and approval. Publication validation consumes the same underlying validators.

## Invariants

- Commercial values belong in configuration, not duplicated prices inside graph nodes or section components.
- Invalid offer blocks return no presentable value stack.
- Authorization documents and private contacts are not testimonial bundle content; records use opaque authorization references.
- Screen filtering and publication checks share the evidence-validation functions.

## Sources

- `src/infra/config.js`
- `src/content/content.js`
- `src/content/valueStack.js`
- `src/infra/validation.js`
- `src/sections/ValueStack.jsx`
- `src/sections/Proof.jsx`
- `src/components/ui/Rating.jsx`
