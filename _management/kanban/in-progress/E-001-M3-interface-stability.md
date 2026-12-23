---
epic_id: E-001
macro: M3
title: Keep interface motion stable at boundaries
depends_on: []
required_gates: [behavioral-test-engineer, code-standards-auditor, security-auditor]
blocked: none
created: 2026-12-23
updated: 2026-12-23
---

# E-001-M3 | Keep interface motion stable at boundaries

## Ishikawa

### Expected Effect

Verify pause, resume and repeated edge crossings with behavioral and headless tests without screenshots.

### Method

Reuse the existing observer and CSS to pause offer motion and reduce header layout work. Apply hysteresis to dock and preview transitions and preserve cycle progress.

ponytail: rung=2 | change=diff | rejected=1: edge crossings can restart motion | ceiling=none

### Machine

Use the project's Node and npm toolchain and desktop and mobile browser runtimes. Exact versions are unverified.

### Material

Findings C-05, C-06, F-05, F-06, F-07. See subtask paths below.

### Manpower

Main Session implements E-001-M1, E-001-M2 and E-001-M3 in order. Each can be accepted independently.
Verify all three on one final revision with behavioral-test-engineer first, then code-standards-auditor and security-auditor.

### Measurement

`npm run lint && npm run typecheck && npm test && npm run build` must exit 0.

### Environment

Preserve UI, copy, timing, security controls and checkout behavior. Only humans approve visuals.

## Acceptance Criteria

- [ ] AC-1 | Offer motion pauses without changing connector geometry. Header updates avoid redundant layout reads.
- [ ] AC-2 | Edge jitter does not toggle the dock or preview. Cycles continue and arrow motion remains continuous at the boundary.

## Subtasks

- [ ] M3.1 | Pause offer animations, preserve connector geometry and reduce header reflow. | files: `src/sections/ValueStack.jsx`, `src/components/layout/FixedIndex.jsx`, `src/styles/residual.css`
- [ ] M3.2 | Stabilize dock, preview and arrow transitions. | files: `src/components/layout/Dock.jsx`, `src/components/layout/CheckoutDialog.jsx`, `src/sections/video/Video.jsx`, `src/sections/video/playback.js`, `src/sections/video/Takes.jsx`
- [ ] M3.3 | Extend behavioral and headless coverage without screenshots. | files: `scripts/tests/landing.e2e.mjs`, `scripts/tests/*.test.mjs`

## Evidence

Unverified.
