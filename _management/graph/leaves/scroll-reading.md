---
id: scroll-reading
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Scrolling and reading fallback

## Summary

`startLenis` enables anchor scrolling with an explicit animation-frame loop that wakes for smooth scrolling; touch synchronization is disabled and reduced motion is respected. Reload and history-return paths temporarily suppress scroll anchoring until movement readiness and fonts settle. Native scrolling keys interrupt an ongoing smooth scroll without replacing the browser's key action.

`index.html` enables the enhanced state and removes it after eight seconds if `App` has not marked hydration ready. `openReadingMode` restores revealed content after animation failure. `ensureVisibility` schedules a recovery sweep at startup and on scroll, with a 2.5-second delay and at most one pending timer.

## Invariants

- The readable page and native links cannot depend on a successful choreography import.
- Cleanup removes frame callbacks, listeners, observers, and the Lenis instance.
- Both recovery paths use `REVEALED_SELECTOR` for `[data-revelar]` and `.rotulo`. Reading mode also resets `[data-line]` and `.linha__texto` across the document. The sweep checks lines inside visible reveal targets.

## Sources

- `src/sensory/scroll.js`
- `src/sensory/reading.js`
- `src/sensory/index.js`
- `src/app/App.jsx`
- `index.html`
