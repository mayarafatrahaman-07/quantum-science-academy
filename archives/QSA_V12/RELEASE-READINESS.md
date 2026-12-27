# V12 release readiness

## Changes in this package

- Kept the existing pages and study tools, then added a consistent modern theme, responsive navigation spacing, 3D card depth, and a quick-access menu. The existing canvas atom remains the main 3D visual.
- Quick access opens from the header search control or `Ctrl+K` / `⌘+K`. It searches the academy pages, supports keyboard navigation, and includes a working share/copy action.
- Mobile and reduced-motion users get static card surfaces. The 3D atom already falls back to a static drawing when the OS requests reduced motion.
- The service-worker cache version is now V12 and includes the new quick-access script.
- Removed desktop CSS rules that hid Progress, Study Studio, and Course Navigator links at common laptop widths.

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

- `npm.cmd run check` validates required pages, local file references, fragment targets, and V12 quick-access/service-worker wiring.
- `node --check` is run for the site's JavaScript files.
- Browser preview was attempted, but this environment could not connect to the local port. Visual and live interaction results are therefore not claimed here.