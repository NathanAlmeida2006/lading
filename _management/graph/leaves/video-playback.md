---
id: video-playback
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Video playback

## Summary

The video section is a silent looping preview of the app, with no play control and no audio. It renders a static wordmark until the stage is ready. `watchPlayback` observes the preview box and allows motion only while it is visible, the tab is active, global pause is off, and reduced motion is not requested. When playback starts, `Stage.jsx` loads on demand, models and the fluid warm-up (800 ms) are prepared, `scheduleLoop` runs the timeline and restarts it after the last take, and `trackVideoStart` fires.

When playback stops, the loop and warm-up timer are cancelled and the static wordmark returns. If the stage module fails to load, the wordmark stays and the page remains readable. The section follows `Fold` and `AppShowcase` in the page order.

## Invariants

- Playback is automatic; it needs visibility, an active tab, no global pause, and no reduced-motion preference.
- Stage timings derive from the round clock (`origin`), avoiding accumulated mount delays.
- Stopping resets the sequence; exact-position resume is not implemented.
- A missing stage module must not prevent reading the rest of the page.

## Sources

- `src/sections/video/Video.jsx`
- `src/sections/video/timing.js`
- `src/sections/video/schedule.js`
- `src/sections/video/playback.js`
- `src/sections/video/Stage.jsx`
