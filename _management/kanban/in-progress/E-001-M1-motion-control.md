---
epic_id: E-001
macro: M1
title: Coordinate checkout and scroll motion
depends_on: []
required_gates: [behavioral-test-engineer, code-standards-auditor, security-auditor]
blocked: none
created: 2026-12-23
updated: 2026-12-23
---

# E-001-M1 | Coordinate checkout and scroll motion

## Ishikawa

### Expected Effect

Exercise checkout, visibility and navigation transitions in different orders. Background motion must resume only when all pause conditions clear.

### Method

Reuse the pause logic and native fallback to coordinate Lenis, preview playback, iframe input and internal navigation.

ponytail: rung=2 | change=diff | rejected=1: visibility transitions can override checkout state | ceiling=none

### Machine

Use the project's Node and npm toolchain and desktop and mobile browser runtimes. Exact versions are unverified.

### Material

Findings C-01, C-02, C-08, F-01, F-04. See subtask paths below.

### Manpower

Main Session implements E-001-M1, E-001-M2 and E-001-M3 in order. Each can be accepted independently.
Verify all three on one final revision with behavioral-test-engineer first, then code-standards-auditor and security-auditor.

### Measurement

`npm run lint && npm run typecheck && npm test && npm run build` must exit 0.

### Environment

Preserve UI, copy, timing, security controls and checkout behavior. Only humans approve visuals.

## Acceptance Criteria

- [ ] AC-1 | Reopening or hiding checkout cannot restart the background or preview while paused.
- [ ] AC-2 | Iframe input remains local and internal anchors reach their targets with and without Lenis.

## Subtasks

- [ ] M1.1 | Coordinate checkout, preview and document visibility. | files: `src/components/layout/CheckoutDialog.jsx`, `src/sensory/pause.js`, `src/sensory/field.js`, `src/sensory/index.js`, `src/sections/video/playback.js`, `src/sections/video/Model3D.jsx`, `src/sections/video/Video.jsx`, `src/styles/residual.css`
- [ ] M1.2 | Route iframe input and internal anchors without conflicting scroll handlers. | files: `src/sensory/scroll.js`, `src/sensory/reading.js`, `src/sensory/choreographies.js`, `src/app/App.jsx`, `src/components/visuals/DemoPreview.jsx`, `public/workout-preview/playback.js`

## Evidence

Unverified.
