# Quantum Science Academy V7 — Initial Project Audit

**Audit date:** 2026-11-16  
**Source:** `Quantum_Science_Academy_Developer_Upgrade_v6.zip` (SHA-256 `64D12BB3DCE3524F7D89949B9BD7C120BC6FA0B32CA48B2C025EABE5665FEBEC`)  
**Audit scope:** 116 extracted files: 23 HTML pages, 24 JavaScript files, 10 CSS files, Express backend, Firebase client modules and Firestore rules, PWA assets, Android notes, sample-content folders and existing reports. The V6 archive is retained unchanged as the rollback checkpoint.  
**Visual references:** The request mentions screenshots; no screenshot files were present with the supplied ZIP or pasted request, so visual comparison against screenshots is not testable.

## Architecture and dependency map

- Multi-page static HTML site. Shared design tokens and feature styles are in `assets/css`; theme initialization and page behavior are in `assets/js`.
- `server/src/index.js` is an Express static host and API server. It exposes health, OpenAI-based doubt solving and callback webhook submission. It serves the project root, while `/server/*` is blocked.
- Firebase Auth, Firestore, Storage, student, course, tests and upload helpers are browser-side ES modules under `assets/js/firebase/`. The web Firebase configuration is public client configuration; no Admin SDK, privileged server credential or server-side Firebase ID-token verification exists.
- Firestore rules currently allow students to read/update their own student profile under constrained fields. The checked-in rules do not authorize the other private collections used by legacy client helpers.
- `practice-bank.js` supplies 24 four-choice questions across Physics, Chemistry, Mathematics, Biology, English and Bengali; `practice-test.js` runs a short untimed subject quiz and saves actual attempts to local storage.
- `wb-class-xi.html` assembles short practice papers from that bank. No verified past-paper documents were found.
- `study-studio.js` stores personal tasks, notes, flashcards and timer goals in browser storage. No cloud sync is claimed.
- Learning hub has explicit empty states for unpublished live classes, recordings and formal test schedules. No genuine schedule/video/faculty biographies/current fee data were present.
- Service worker uses a versioned cache and excludes `/api/*`, but its cached shell did not include every feature stylesheet/script/page.

## Bug and risk inventory

| ID | Area | File/function | Root cause / evidence | Required correction | Regression check |
|---|---|---|---|---|---|
| AUD-01 | AI model pathway | `server/src/index.js` `/api/doubt` | Only OpenAI provider is wired; Gemini requirement is unmet. | Add official `@google/genai` server-side provider, preserve OpenAI, validate provider configuration and return honest unavailable errors. | Health with both keys absent; provider selection/config; malformed input; key never appears in responses. |
| AUD-02 | AI frontend routing | `assets/js/doubt-solver.js` `apiUrl` and health check | Local API fallback is hard-coded to port 3000 even when the app is served by another local port. | Prefer same-origin API; allow explicit API base; use the documented port-3000 fallback only for separate Live Server/file previews. | Open on an isolated test port; verify health and doubt endpoint origin. |
| AUD-03 | Practice engine | `assets/js/practice-bank.js`, `assets/js/practice-test.js` | 24 questions have no chapter/difficulty/type/source/usage metadata; no filters, timer, skip/revisit palette, mark-review, bookmarks, negative-mark preset or retry-incorrect flow. | Add explicit provenance/usage metadata; scalable filters and test session workflow; make exam scoring configurable and label small content scope. | Functional browser checks for filters, timed/untimed flow, navigation, review, scoring, retry and local persistence. |
| AUD-04 | PYQ and syllabus accuracy | `learning-hub.html`, `wb-class-xi.html`, question bank | No authentic papers included; no curated official-source page. | Link to verified official NTA/WBCHSE/NCERT resources; never relabel current practice items as official/PYQ. | Open official links and verify displayed source labels. |
| AUD-05 | Course continuity | course and learning hub pages | Pathway information exists but no course → subject → chapter → lesson catalogue or resume tracking is present. | Provide a structured catalogue with honest resource availability and local completion tracking; do not manufacture lesson/video assets. | Navigate each supported path and subject; persistence/empty state checks. |
| AUD-06 | Live/recorded learning | learning hub and admin folder | Admin folder is documentation-only; no schedule, meeting provider, recordings or content are supplied. | Improve empty-state and readiness surfaces; document exact protected integration requirements; enable nothing as live absent real data/provider. | Verify empty state; no join/play CTA appears without published content. |
| AUD-07 | Admin/student authorization | `server/src/index.js`, `firestore/firestore.rules`, `admin/` | No server-side Firebase token verification or protected management API; existing collections are not enabled by the checked-in rules. | Do not add frontend-only admin claims. Provide/implement secure server gate only when privileged Firebase setup is defined; keep unavailable operations disabled. | Anonymous API gets 401/503; inspect rules and config; ensure no public write path. |
| AUD-08 | PWA shell coverage | `service-worker.js` | CORE omits some route styles/scripts and shell precache can fail if a listed resource is missing. | Keep app routes/files complete, avoid private/API caching, document safe offline fallback, test installability prerequisites. | Manifest/icon/static request checks and offline browser check. |
| AUD-09 | Test automation | `tests/` and package scripts | Content folders contain README placeholders; there are no project-owned automated test scripts. | Add repeatable backend/content regression checks and execute browser interaction tests. | Run scripts on clean extracted ZIP; record exact outcomes. |
| AUD-10 | Browser evidence | prior test reports / current environment | Previous V6 report is not proof of the new V7 implementation; user-provided screenshots were not present. | Test V7 directly at mobile/desktop sizes and report actual evidence/limitations. | Browser console/network/overflow checks on isolated V7 port. |

## Security and operational observations

- The backend uses Helmet, input limits, rate limiting, strict production CORS configuration and minimal callback logging. AI health currently reports only OpenAI availability.
- Callback payloads include personal contact information and are forwarded only to an HTTPS webhook if URL and token are configured. Without both, the API returns 503 and does not claim submission.
- No `.env` or service-account file was present in the archive. `.env.example` contains placeholders only.
- User-supplied statement that V6 is running on port 3000 could not be independently confirmed from the sandbox. Work will use a separate local port and will not alter port 3000.
- Firebase account behavior, production headers, paid model usage, callback delivery and Android signing cannot be verified without owner credentials/infrastructure.

## Verified official resource sources

- WBCHSE Download Centre: https://wbchse.wb.gov.in/download-centre/
- NEET NTA archive: https://neet.nta.nic.in/archive/
- JEE Main NTA information bulletin: https://jeemain.nta.nic.in/information-bulletin/
- NCERT textbook portal: https://ncert.nic.in/textbook.php (link out; do not mirror copyrighted textbooks)
- NEET UG 2026 Information Bulletin: https://neet.nta.nic.in/documents/page/4/
- JEE Main 2026 Information Bulletin: https://jeemain.nta.nic.in/information-bulletin/
- Official Gemini JavaScript SDK documentation/repository: https://github.com/googleapis/js-genai and https://ai.google.dev/gemini-api/docs/libraries

Exam marking rules are tied to the cited bulletin year and should be rechecked against the current official notification before a real exam simulation.
