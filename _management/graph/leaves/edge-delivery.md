---
id: edge-delivery
type: leaf
verified: 2026-12-02
updated: 2026-12-18
---

# Edge delivery

## Summary

Wrangler configures the existing `lading` target to serve static assets from `dist/`. Repository header rules declare CSP, HSTS, frame restrictions, content-type protection, referrer policy, and restricted device capabilities. Hashed assets and document chunks receive immutable caching; fonts and selected media paths have shorter cache policies.

Redirect rules map Portuguese legal-page aliases to the corresponding English filenames. Prerender validates inline-script CSP hashes. The built CSP `script-src` allowlist contains only `www.clarity.ms`, `scripts.clarity.ms`, `connect.facebook.net`, `self`, and existing hashes. Other CSP directives use different sources, and `base-uri none` applies. Effective hosting configuration, domain routing, headers, and redirects remain unverified by source inspection.

## Invariants

- Preserve the configured `lading` target name when updating delivery; changing it selects a different deployment target.
- The deployable directory is `dist/`, not the intermediate server-render directory.
- Changes to executable inline scripts must remain compatible with the declared CSP hashes.

## Sources

- `wrangler.jsonc`
- `public/_headers`
- `public/_redirects`
- `scripts/prerender.mjs`
