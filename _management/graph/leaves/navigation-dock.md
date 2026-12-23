---
id: navigation-dock
type: leaf
verified: 2026-12-23
updated: 2026-12-23
---

# Navigation and dock

## Summary

App renders a skip link to the main content at `#conteudo`. The fixed counter uses measured document positions and scroll position to choose the last indexed section above the viewport midpoint.

The sales dock observes elements marked `data-oculta-doca`. It becomes active only after geometry reports no marked target visible and the consent question is closed. Its measured height updates a CSS custom property used for page spacing.

## Invariants

- An inactive dock is inert and hidden from assistive navigation.
- Missing dock targets leave the dock inactive.
- The dock's own CTA is outside the observed targets, avoiding feedback from its visibility.
- The counter reads its section order and total from `INDEX_SECTION_IDS`.

## Sources

- `src/app/App.jsx`
- `src/components/layout/Dock.jsx`
- `src/components/layout/FixedIndex.jsx`
- `src/content/sections.js`
