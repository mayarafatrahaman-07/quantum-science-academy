# QSA V13 Phase 2 preview release readiness

## Changes in this package

- Kept the existing pages and study tools, then added a procedural Three.js hero with Canvas 2D fallback, a zoom-in camera entrance, pointer rotation, and optional GSAP/ScrollTrigger/Lenis motion.
- Reworked the primary navigation into a single-line desktop header plus an accessible Study Tools menu; narrow layouts use a compact off-canvas menu.
- Moved the Back-to-top control above the WhatsApp button and softened pointer tilt on content cards to prevent jitter.
- Quick access opens from the header search control or `Ctrl+K` / `⌘+K`. It searches the academy pages, supports keyboard navigation, and includes a working share/copy action.
- Reduced-motion users get a static 3D composition with non-essential animation stopped.
- The service-worker cache version is updated and includes the new local motion script.
- Removed desktop CSS rules that hid Progress, Study Studio, and Course Navigator links at common laptop widths.
- Added an editable desktop and mobile hero/navigation concept in [Figma](https://www.figma.com/design/WIkWAFMZ5T7VMCI2qZdLiG/QSA-Quantum-Editorial-Refresh---Hero-and-Navigation); it is a design reference and is not live-synced to the code package.

## Current service boundaries

- Static files can be delivered through a CDN and can be used by many visitors. This package does not establish a hosting account or measure production traffic.
- Dynamic features depend on separate services. Quantum AI currently needs a server-side provider key. Callback submission needs a configured callback provider. Firebase login and cloud student data need a verified owner project, rules, and production checks.
- Study Studio notes, tasks, flashcards, and practice history remain local to one browser profile. They are not shared across phones or accounts.
- There are no verified class schedules, lesson recordings, current fees, real faculty profiles, or authentic exam-paper files in the supplied content. The website keeps its availability notices and source labels.
- The preview server has an in-memory per-IP AI request limit. Before a public launch, put the API behind a managed rate limiter and confirm provider quota, timeouts, and monitoring for the expected load.

## Before publishing

1. Choose production hosting with HTTPS and CDN caching for public assets. Deploy the private API separately from static files.
2. Configure Firebase only after reviewing Auth settings, Firestore rules, account recovery, data retention, access controls, and backups with the academy owner.
3. Configure the AI key only as a server environment secret. Test valid and invalid keys, provider errors, abuse limits, and cost/quota controls.
4. Verify academy phone/email, current course/fee details, faculty identities, schedule links, and official-resource links. Replace or remove stale historical information when the owner supplies current facts.
5. Add the academy's approved privacy notice, terms, and support contact before collecting student details. Confirm the appropriate consent and retention process for the student audience.
6. Run a load test against the actual hosting and API services. A target of 500–1,000 visitors does not confirm 500–1,000 concurrent AI requests.
7. Measure Core Web Vitals with real-user data after deployment. web.dev recommends checking LCP, INP, and CLS at the 75th percentile; local static checks cannot establish those field results.
8. Test install/offline behavior over the final HTTPS domain and verify keyboard navigation, reduced motion, narrow phone layouts, and all production integrations.

## Verification record for this package

- `npm.cmd run check` validates the required pages, local references, Phase 2 controls, the 3D stage hook, motion CDNs, and service-worker wiring.
- `node --check` was run on all 32 JavaScript files under `assets/js/` and `scripts/`.
- Live visual browser QA was attempted at the local preview URL, but the browser sandbox timed out connecting to localhost. Desktop/mobile appearance and live console/network status are not claimed as passed.
