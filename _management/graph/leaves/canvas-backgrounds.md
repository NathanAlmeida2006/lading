---
id: canvas-backgrounds
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Canvas backgrounds

## Summary

Point fields partition a section into canvas tiles, allocating buffers near the viewport and scheduling visible tiles instead of repainting one full-height buffer. Density is bounded, and the field consumes motion, pointer, visibility, and pause inputs. `DotField` mounts this engine behind section content.

The fluid background uses a WebGL shader and a pool holding at most one prepared context. It defers setup until the parent approaches the viewport, supports explicit warm-up before a video cut, and handles context loss. Its logical clock discounts paused or hidden time so resuming does not jump to a later phase.

## Invariants

- Decorative rendering remains separate from the readable section content.
- Missing canvas or WebGL support must leave the content usable.
- Canvas resource use is bounded through field tiling and the fluid context pool.
- Motion preference, visitor pause, and visibility must be considered by each drawing loop.

## Sources

- `src/sensory/field.js`
- `src/components/visuals/DotField.jsx`
- `src/components/visuals/FluidBackground.jsx`
- `src/components/visuals/CoverBackground.jsx`
- `src/sensory/pause.js`
