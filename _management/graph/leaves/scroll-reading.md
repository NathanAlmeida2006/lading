---
id: scroll-reading
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Scrolling and reading fallback

## Summary

`startLenis` enables anchor scrolling with an explicit animation-frame loop that wakes for smooth scrolling; touch synchronization is disabled and reduced motion is respected. Reload and history-return paths temporarily suppress scroll anchoring until movement readiness and fonts settle. Native scrolling keys interrupt an ongoing smooth scroll without replacing the browser's key action.

`index.html` enables the enhanced state and removes it after eight seconds if `App` has not marked hydration ready. `openReadingMode` restores revealed content after animation failure. A separate visibility sweep restores visible hidden elements after scrolling, without entering the app mock screens inside the video.

## Invariants

- The readable page and native links cannot depend on a successful choreography import.
- Cleanup removes frame callbacks, listeners, observers, and the Lenis instance.
- Reading fallback selectors exclude `.app-scroller` descendants, which have their own reveal behavior.

## Sources

- `src/sensory/scroll.js`
- `src/sensory/reading.js`
- `src/sensory/index.js`
- `src/app/App.jsx`
- `index.html`
