---
project: landing
updated: 2026-12-16
active_macro: none
---

# Short Memory

## Current State

- Meta Ads tracking and consent fix for the 2026-12-15 anomalies: audited_revision c34bbd31a0be97065d8ae3ae90f45cf4b37ee29dcf49dc2d4564e10f7d0e710d. Uncommitted, not deployed.
- PostHog reverse proxy on hold until production Clarity tags ph=1 (PostHog SDK loaded) and vis (tab visible at start) show missed visits.

## Recent Events

- EV-20261216-01 | none | D-1 audit: PostHog 96 pageviews vs Clarity 359 sessions; causes: late trackers, 124 KB gz array.js, memory persistence, modal consent; fixes gated at c34bbd31 | none

## Active Decisions

- D-001 | 2026-12-16 | Consent in localStorage key fluor:consent, persists across visits; revoke via footer "Gerenciar cookies" (answerConsent(null)); privacy.html updated | why: owner decision | none
- D-002 | 2026-12-16 | Consent banner is a non-modal fixed bottom bar, no backdrop, never reopens by itself; replaces the 2026-11-25 modal | why: owner decision | none
- D-003 | 2026-12-16 | Trackers load before hydrateRoot (loadTrackers); PostHog section_reached funnel event; checkout_started uses send_instantly and sendBeacon; surveys, product tours, conversations disabled | why: owner decision | none
- D-004 | 2026-12-16 | Reverse proxy (Lote C) deferred until ph=1 is measured in production | why: owner decision | none
