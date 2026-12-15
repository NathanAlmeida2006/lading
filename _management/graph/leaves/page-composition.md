---
id: page-composition
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Page composition

## Summary

`App` composes a single long page from section components. Shared copy lives in `CONTENT`; `SECTIONS` records stable DOM IDs, canonical journey stages, presence, and exclusion from the index. The registry derives the menu IDs and measurement map. `App` explicitly orders the components and conditionally mounts Social Vibe, proof, and the map according to registry presence.

The client entry hydrates an existing prerendered root, or creates a root when development HTML has no rendered children. The server entry exports the same `App` through `renderToString` for the build.

## Invariants

- Section presence and DOM order must agree with `SECTIONS`; the prerender checks both.
- Canonical stage numbers are measurement labels, not a renumbering of the current DOM order.
- Supplemental sections can remain present while staying outside the navigation index.

## Sources

- `src/app/App.jsx`
- `src/content/content.js`
- `src/content/sections.js`
- `src/entries/client.jsx`
- `src/entries/server.jsx`
- `scripts/prerender.mjs`
