# Quantum Science Academy V13 Phase 2

This working build adds local interactive study tools and a new cinematic hero to the available QSA V12 archive. The supplied V13 Phase 1 archive was not present during this build, so the earlier V13 scroll-storyboard work has not been merged or verified here.

A lightweight public website and study workspace for WB Board, JEE, NEET, Foundation, and Class XI–XII Science pathways.

## Run locally

1. Install Node.js 20 or newer.
2. Open this folder in a terminal.
3. Run `npm.cmd run check` and then `npm.cmd run dev`.
4. Open `http://127.0.0.1:8000/`.

The project has no npm runtime dependencies. Set `PORT=8001` if port 8000 is already in use.

## Included

- Existing public pages, course pathways, subject navigator, practice tests, WB paper assembler, Study Studio, progress page, and Quantum AI interface.
- A procedural Three.js WebGL quantum gyroscope with an opening camera dive, star field, orbiting electrons, drag rotation, and a Canvas 2D fallback when WebGL or the CDN is unavailable. GSAP, ScrollTrigger, and Lenis drive the optional entrance and scroll motion.
- A compact responsive header with an accessible Study Tools menu, cleaner hero typography, reduced-motion support, and an accessible `Ctrl/⌘ + K` quick-access menu. WhatsApp and Back-to-top controls no longer share the same screen position.
- PWA manifest, versioned service-worker shell cache, and offline page.
- A static package check for required pages and local assets.

The update uses procedural browser graphics and does not include a paid generated video. An editable desktop and mobile hero/navigation concept is available in [Figma](https://www.figma.com/design/WIkWAFMZ5T7VMCI2qZdLiG/QSA-Quantum-Editorial-Refresh---Hero-and-Navigation). The implementation in this ZIP is code-first and is not live-synced to that design file.

## Production setup still needed

This ZIP is a front-end and local preview server, not a complete hosted learning backend. Read `RELEASE-READINESS.md` before release. Verified live schedules, recordings, current fee data, official past papers, faculty profiles, callback delivery, and owner Firebase/admin credentials were not supplied with the project. Do not replace these gaps with invented claims.

Quantum AI needs a server-side `GEMINI_API_KEY`; never add the key to HTML or client JavaScript. Study Studio and practice history are stored in the current browser profile and do not sync across devices. The included practice bank is small and is not an official previous-year question collection.
