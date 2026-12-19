---
id: page-composition
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Page composition

## Summary

`App` composes a single long page from section components. Shared copy lives in `CONTENT`; `SECTIONS` records stable DOM IDs, canonical journey stages, presence, and exclusion from the index. The registry derives the menu IDs and measurement map. `App` explicitly orders the components and conditionally mounts Social Vibe, proof, and the map according to registry presence.

The page order is `Fold`, `AppShowcase`, `DemoInvite`, `Video`, Mirror, Social Vibe, Proof, ValueStack, Objections. `DemoInvite` (`#demo`) is a short owner-requested section: title, one paragraph and one button "Testar a demo grátis", with copy in `CONTENT.demoInvite`. The registry lists it at stage 1, outside the index, and the reach map lists it as supplementary. The button opens the demo home (`DEMO_ORIGIN`, defined once in `src/infra/config.js`) in a new tab, with the visit's campaign parameters in the query. `AppShowcase` (`#app`) has no visible copy, only an sr-only `h2`. It shows the real demo as a non-interactive animation: an iframe (`https://demo.lithium.app.br/#/anotar/treino`) that is `inert`, `pointer-events-none`, `aria-hidden` and `tabIndex` -1, so it cannot trap the page scroll. The demo plays by itself; its autopilot lives in the app-demo repository (`src/demo/autopilot.ts`). The phone has `role="img"` with a text alternative (`CONTENT.demo.animation`). The iframe mounts only after the section is seen (`useStoppable` `isSeen`). It is drawn 390 px wide and scaled to the phone box by a `ResizeObserver`; the box is at most 75svh tall. On mobile the phone is the column width minus 48 px, so the outer rails keep 24 px from it. In `npm run dev` only, the demo origin is `http://localhost:5174`. The frame is not a path to the demo; the `#demo` button is.

Handshake: the landing posts `lithium-demo-init` to the demo origin and accepts only `lithium-demo-ready`, from the demo origin and the iframe window, which reveals the frame. A still poster (`/images/app-treino.webp`) stays under the iframe: it shows while loading, if the demo does not answer, under `prefers-reduced-motion`, and after "Pausar animações"; in the last two cases the iframe is not mounted. The captures carousel, the click-to-open dialog, and the “Testar o Treino A” link no longer exist. The registry keeps `amostra` disabled.

The client entry hydrates an existing prerendered root, or creates a root when development HTML has no rendered children. The server entry exports the same `App` through `renderToString` for the build.

## Invariants

- Section presence and DOM order must agree with `SECTIONS`; the prerender checks both.
- Canonical stage numbers are measurement labels, not a renumbering of the current DOM order.
- Supplemental sections can remain present while staying outside the navigation index.

## Sources

- `src/app/App.jsx`
- `src/content/content.js`
- `src/content/sections.js`
- `src/entries/client.jsx`
- `src/entries/server.jsx`
- `scripts/prerender.mjs`
- `src/sections/AppShowcase.jsx`
- `src/sections/DemoInvite.jsx`
- `src/components/ui/useStoppable.js`
