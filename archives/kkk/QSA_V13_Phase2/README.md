# Quantum Science Academy V13 Phase 2

This working build adds local interactive study tools to the available QSA V12 archive: Concept Lab simulations, Formula Vault recall drills, a wrong-answer notebook, and local progress tracking. The supplied V13 Phase 1 archive was not present during this build, so the procedural 3D Phase 1 design has not been merged or verified here.

A lightweight public website and study workspace for WB Board, JEE, NEET, Foundation, and Class XI–XII Science pathways.

## Run locally

1. Install Node.js 20 or newer.
2. Open this folder in a terminal.
3. Run `npm.cmd run check` and then `npm.cmd run dev`.
4. Open `http://127.0.0.1:8000/`.

The project has no npm runtime dependencies. Set `PORT=8001` if port 8000 is already in use.

## Included

- Existing public pages, course pathways, subject navigator, practice tests, WB paper assembler, Study Studio, progress page, and Quantum AI interface.
- A responsive design refresh with a lightweight canvas 3D hero, pointer-based depth on cards, theme switching, reduced-motion support, and an accessible `Ctrl/⌘ + K` quick-access menu.
- PWA manifest, versioned service-worker shell cache, and offline page.
- A static package check for required pages and local assets.

## Production setup still needed

This ZIP is a front-end and local preview server, not a complete hosted learning backend. Read `RELEASE-READINESS.md` before release. Verified live schedules, recordings, current fee data, official past papers, faculty profiles, callback delivery, and owner Firebase/admin credentials were not supplied with the project. Do not replace these gaps with invented claims.

Quantum AI needs a server-side `GEMINI_API_KEY`; never add the key to HTML or client JavaScript. Study Studio and practice history are stored in the current browser profile and do not sync across devices. The included practice bank is small and is not an official previous-year question collection.
