---
project: landing
updated: 2026-12-23
active_macro: E-001-M3
---

# Short Memory

## Current State

- Audited revision b60e2b04d5421a9650ec66d891162cfabcd2e70c1e6e66964f0e36b190a2713e: test, standards, security gates passed; visual sign-off pending; uncommitted.
- Release order: demo before landing (frame-ancestors; the animation needs the new demo). The #demo button already works with the live demo. Nothing is deployed.
- Former product analytics SDK retired completely (loader, lock, CSP origins, proxy plan, diagnostics, telemetry). Clarity and Meta Pixel only.
- Clarity is the sole behavioral and funnel tracker; analytics storage granted only on explicit consent. Meta Pixel stays consent-gated.

## Recent Events

- EV-20261223-03 | E-001-M3 | Started interface stability work. All three macros remain open for consolidated verification. | none
- EV-20261223-02 | E-001-M2 | Started canvas loading work after E-001-M1 implementation. Both macros remain open pending consolidated verification. | none
- EV-20261223-01 | E-001-M1 | Planned three macros for motion, canvas loading and interface stability with consolidated verification | none
- EV-20261219-03 | none | Added #demo (DemoInvite) between #app and #video: title, copy, button to the demo; clicou_demo back on that click; mobile phone 48 px narrower; gates passed on b60e2b; no commit or deploy | none
- EV-20261219-02 | none | Demo in #app trapped page scroll; now a non-interactive animation (inert iframe, autopilot in app-demo); clicou_demo retired; gates passed on 16ddbe; no commit or deploy | none
- EV-20261219-01 | none | AppShowcase now embeds the live demo (workout log) without section copy; gates passed on 61cd04; no commit or deploy | none
- EV-20261218-01 | none | Retired the former product SDK; gates passed on 38d0c8; graph and memory updated; no commit or deploy | none
- EV-20261216-01 | none | D-1 audit: product SDK 96 pageviews vs Clarity 359 sessions; causes: late trackers, large bundle, memory persistence, modal consent | none

## Active Decisions

- D-001 | 2026-12-16 | Consent in localStorage key fluor:consent, persists across visits; revoke via footer "Gerenciar cookies" (answerConsent(null)); privacy.html updated | why: owner decision | none
- D-002 | 2026-12-16 | Consent banner is a non-modal fixed bottom bar, no backdrop, never reopens by itself; replaces the 2026-11-25 modal | why: owner decision | none
- D-003 | 2026-12-18 | Trackers load before hydrateRoot; Clarity funnel events are external contracts; checkout opens immediately, new tab only while a tracker queue is pending | why: task manifest 2026-12-18 | none
- D-004 | 2026-12-18 | Former product analytics SDK revoked and removed; no reverse proxy or diagnostic tags remain | why: task manifest 2026-12-18 | none
- D-005 | 2026-12-19 | Demo embedded in #app as a non-interactive animation without copy; path to the demo is the #demo button; Clarity clicou_demo = click on it | why: owner request; interactive demo trapped page scroll | none
