---
id: motion-lifecycle
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Motion lifecycle

## Summary

`useMotion` wraps optional section effects in a cleanup scope and reruns them when the motion preference changes. Effects execute only while the document allows JavaScript movement. Choreography calls share a deferred import, register cancellation in the current scope, and undo a late result if the scope was disposed.

The shared loader waits until a `[data-revelar]` target enters the viewport plus a 160 px vertical margin. With no targets, it proceeds immediately. An eligible CTA pulse can start the import early without delaying navigation.

The pause module owns a separate visitor-selected flag outside React, exposes subscriptions, and mirrors the flag to a document attribute for CSS. Reduced-motion helpers and the pause button supply the controls consumed by individual animation systems.

## Invariants

- Unmount and preference changes dispose registered effect resources.
- A rejected choreography import resets the loader's cached promise and opens reading mode for active callers.
- Effect and choreography exceptions recover readability rather than replacing the React root.
- Reduced-motion preference and explicit pause are distinct inputs; consumers must consult the appropriate controls.

## Sources

- `src/sensory/index.js`
- `src/sensory/loader.js`
- `src/sensory/choreographies.js`
- `src/sensory/tokens.js`
- `src/sensory/pause.js`
- `src/components/visuals/MotionPause.jsx`
