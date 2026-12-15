---
id: navigation-dock
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Navigation and dock

## Summary

The menu renders anchor links from `INDEX_SECTION_IDS`. Before hydration it uses a CSS `:target` path; afterward a portal, inert background, Escape handler, and focus restoration implement the modal interaction. The fixed counter uses measured document positions and scroll position to choose the last indexed section above the viewport midpoint.

The sales dock observes elements marked `data-oculta-doca`. It becomes active only after geometry reports no marked target visible and the consent question is closed. Its measured height updates a CSS custom property used for page spacing.

## Invariants

- An inactive dock is inert and hidden from assistive navigation.
- Missing dock targets leave the dock inactive.
- The dock's own CTA is outside the observed targets, avoiding feedback from its visibility.
- Menu and counter derive their section set from the registry rather than separate lists.

## Sources

- `src/components/layout/Menu.jsx`
- `src/components/layout/Dock.jsx`
- `src/components/layout/FixedIndex.jsx`
- `src/content/sections.js`
