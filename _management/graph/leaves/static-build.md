---
id: static-build
type: leaf
verified: 2026-12-19
updated: 2026-12-19
---

# Static build

## Summary

`npm run build` builds the landing client bundle, adds the legal-document build to the same `dist/`, generates a server-render entry in `dist-ssr/`, invokes the prerender script, and runs size checks. Prerender calls the server entry, inserts the result into the document marker, and embeds the generated landing stylesheet in HTML.

Vite builds `index.html` and `src/entries/measurement.js` as separate client inputs. Prerender replaces the measurement preload link with a Clarity preconnect and an asynchronous module script after the charset declaration. A missing measurement preload fails the build. The React client also imports this module, so tracker initialization and document link listeners run before hydration through a single shared module instance.

The server-render output is a build input; the configured deployment serves the resulting static `dist/`. The browser hydrates that HTML. The footer year is defined during the Vite build to keep server and browser markup aligned.

## Invariants

- The legal-document build preserves existing `dist/` output and writes its chunks under `documents/`.
- The server-render build avoids another copy of `public/`.
- Prerender requires exactly one h1 and all present sections in registry order.
- The browser entry selects hydration from rendered children, not the presence of the HTML marker comment.

## Sources

- `package.json`
- `vite.config.js`
- `vite.documents.config.js`
- `scripts/prerender.mjs`
- `src/entries/client.jsx`
- `src/entries/server.jsx`
- `src/entries/measurement.js`
- `src/infra/instrumentation.js`
