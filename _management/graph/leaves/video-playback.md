---
id: video-playback
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Video playback

## Summary

The video section is a React and canvas stage sequence rather than a single encoded video. A visitor play action starts the timeline, schedules stages from beat constants, resumes audio, and loads the stage module and models. Stage code is also prefetched as the player approaches the viewport. Audio preparation starts on pointer or focus intent, and playback schedules music and an effect through a shared `AudioContext`.

The player stops when fully outside the viewport or when the visitor enables global pause. Stop cancels the timeline, fades audio, and unmounts stages; replay starts a new round. A stop-button action restores focus to the play control. Audio failure leaves the experience silent.

## Invariants

- Play is an explicit user action; it clears global animation pause for this new playback.
- Stage timings derive from the original playback clock, avoiding accumulated mount delays.
- Stopping resets the sequence; exact-position resume is not implemented by this flow.
- A missing stage module or audio resource must not prevent reading the rest of the page.

## Sources

- `src/sections/video/Video.jsx`
- `src/sections/video/timing.js`
- `src/sections/video/schedule.js`
- `src/sections/video/playback.js`
- `src/sections/video/sound.js`
- `src/sections/video/Stage.jsx`
