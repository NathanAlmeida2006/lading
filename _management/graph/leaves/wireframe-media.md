---
id: wireframe-media
type: leaf
verified: 2026-12-02
updated: 2026-12-02
---

# Wireframe media

## Summary

`Model3D` fetches named local low-poly GLB files, caches decoded promises, and projects wireframe vertices onto a 2D canvas. The loader drops rejected promises to permit a later attempt. A shared playback origin keeps rotation continuous across model changes, and reduced motion renders a static pose.

The dedicated parser reads binary glTF 2.0 line primitives with float32 VEC3 positions, supported strides, no indices, and node matrices. It rejects unsupported transformations and malformed data instead of introducing a general 3D runtime.

## Invariants

- Indexed lines, TRS transforms, and unsupported accessor encodings require a loader change before new assets can be used.
- Unsupported or unavailable models leave the frame without the object and issue a bounded warning.
- Component cleanup removes its canvas, observer, and animation frame.
- Source inspection verifies the loader contract; no model or raster rendering was inspected for this graph.

## Sources

- `src/sections/video/glb.js`
- `src/sections/video/Model3D.jsx`
- `src/sections/video/Stage.jsx`
- `src/sections/video/timing.js`
