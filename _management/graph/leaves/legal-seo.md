---
id: legal-seo
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Legal documents and SEO

## Summary

Privacy and terms are independent static HTML entry points. A Vite plugin injects an escaped supplier-contact block from configuration; document JavaScript adds smooth scrolling, a decorative point field, and a pause control without React. A session marker tells the landing not to repeat its introduction when returning from these pages.

The landing document defines canonical and social-preview metadata. Robots and sitemap files declare the public crawl entry points, including the legal pages. The footer resolves legal references through the shared document validator.

## Invariants

- Supplier content is escaped before insertion into HTML.
- Legal entry points remain separate from the React landing bundle.
- Local legal references must correspond to published output files; HTTPS references must pass the shared URL validation.
- Repository metadata does not prove search indexing or remote document delivery.

## Sources

- `privacy.html`
- `terms.html`
- `src/entries/documents.js`
- `scripts/vite-supplier.mjs`
- `src/sections/LegalFooter.jsx`
- `src/infra/validation.js`
- `index.html`
- `public/robots.txt`
- `public/sitemap.xml`
