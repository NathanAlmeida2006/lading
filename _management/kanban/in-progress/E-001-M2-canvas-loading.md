---
epic_id: E-001
macro: M2
title: Stabilize canvas rendering and first reveal
depends_on: []
required_gates: [behavioral-test-engineer, code-standards-auditor, security-auditor]
blocked: none
created: 2026-12-23
updated: 2026-12-23
---

# E-001-M2 | Stabilize canvas rendering and first reveal

## Ishikawa

### Expected Effect

Check backing dimensions immediately after resize, frame counts on mobile and reveal state after delayed initialization.

### Method

Reuse tile guards and touch cadence to limit buffer work and mobile FPS. Warm modules and GLB through the model cache without visible output.

ponytail: rung=2 | change=diff | rejected=1: delayed resize and reveal can affect visible frames | ceiling=none

### Machine

Use the project's Node and npm toolchain and desktop and mobile browser runtimes. Exact versions are unverified.

### Material

Findings F-02, F-03, C-03, C-04, C-07. See subtask paths below.

### Manpower

Main Session implements E-001-M1, E-001-M2 and E-001-M3 in order. Each can be accepted independently.
Verify all three on one final revision with behavioral-test-engineer first, then code-standards-auditor and security-auditor.

### Measurement

`npm run lint && npm run typecheck && npm test && npm run build` must exit 0.

### Environment

Preserve UI, copy, timing, security controls and checkout behavior. Only humans approve visuals.

## Acceptance Criteria

- [ ] AC-1 | Canvas size updates synchronously, avoids redundant buffer work and preserves scale and line width under the mobile cap.
- [ ] AC-2 | Visible and past sections skip delayed reveals. Warmup stays invisible and leaves Hotmart readiness unchanged.

## Subtasks

- [ ] M2.1 | Update canvas sizing, buffer allocation and mobile frame scheduling. | files: `src/sections/video/Model3D.jsx`
- [ ] M2.2 | Guard delayed reveals and warm module and model resources. | files: `src/sections/video/glb.js`, `src/infra/hotmart.js`, `src/components/layout/CheckoutDialog.jsx`, `src/sensory/loader.js`, `src/sensory/choreographies.js`

## Evidence

Unverified.
