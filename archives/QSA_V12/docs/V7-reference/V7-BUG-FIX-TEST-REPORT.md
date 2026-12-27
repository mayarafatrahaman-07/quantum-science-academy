# Quantum Science Academy V7 — Bug Fix and Test Report

**Date:** 2026-11-16  
**Input:** `Quantum_Science_Academy_Developer_Upgrade_v6.zip`  
**Input SHA-256:** `64D12BB3DCE3524F7D89949B9BD7C120BC6FA0B32CA48B2C025EABE5665FEBEC`  
**Test mode:** implementation smoke server on isolated port 3007; clean release-candidate extraction on port 3008; browser UI flows in the Codex in-app browser; no production service credentials.

## Executive result

V7 preserves the complete 116-file V6 source and adds/updates source, security, navigation, practice, PWA and documentation. Source comparison found **19 modified files, 12 added files (including this report), and 0 removed V6 files**. Checks executed against the new implementation include source and JavaScript audits, production dependency audit, backend HTTP smoke tests, all 25 HTML routes, UI interaction flows, browser console inspection, and an eight-width responsive viewport sweep. Those executed checks passed as described below.

This release is **not verified as production-ready or universally bug-free**. Real model responses, Firebase sign-in/role authorization against an owner project, callback delivery, authentic course/paper content, production HTTPS/PWA installation/offline behavior, screenshots requested but not attached, and Android APK build/sign/install remain blocked or untested. See “Known limitations” before deployment.

## Root-cause fixes and delivered changes

- Added a server-side provider selector for Gemini and the existing OpenAI integration, health/config reporting, request validation and limits, image input mapping, and an explicit no-credential error path. The UI now uses the same-origin API, presents retry/error states, and marks AI-generated practice as generated (not official). No fabricated model answer is used.
- Rebuilt the existing short test flow into a filterable practice workspace with programme/subject/topic/difficulty selection, timed or untimed sessions, question palette, mark-for-review, bookmark, submit confirmation, scoring profiles, explanations, retry-incorrect and local attempt history. Existing questions remain and carry provenance limitations; they are not described as past papers.
- Added a course navigator for pathway → subject → topic with honest availability states and local review/resume progress. Corrected pathway destinations and added official external-resource links. The source does not provide a verified curriculum map or real lessons, so the navigator clearly marks those limits.
- Added a Firebase Admin protected API and role-gated admin console. ID-token verification/revocation, role checks, allowlisted collections/fields, faculty ownership and publish restrictions, record-size limits and rate limiting are server-side. With no trusted Admin configuration, operations return a configuration error and the editing workspace is hidden.
- Fixed global `[hidden]` CSS being overridden by page styles, connected the AI page to the theme stylesheet, consolidated its light/dark tokens, and updated the service-worker shell/cache version for the new pages and assets.
- Kept existing pages, student Firebase client code, Study Studio and contact flows. No credentials, real `.env`, or `node_modules` should ship in the final ZIP.

### File change inventory

**Added:**

- `admin/index.html`
- `assets/css/admin-console.css`
- `assets/css/course-catalog.css`
- `assets/css/practice-engine.css`
- `assets/js/admin-console.js`
- `assets/js/course-catalog.js`
- `course-catalog.html`
- `FEATURE-STATUS.md`
- `IMPLEMENTATION-PLAN.md`
- `PROJECT-AUDIT.md`
- `server/src/admin-api.js`
- `V7-BUG-FIX-TEST-REPORT.md` (this report)

**Updated:**

- `admin/README.txt`
- `ANDROID-APK-WORKFLOW.md`
- `assets/css/qsa-ai-refined.css`
- `assets/css/qsa-global-release.css`
- `assets/js/doubt-solver.js`
- `assets/js/practice-bank.js`
- `assets/js/practice-test.js`
- `courses.html`
- `index.html`
- `learning-hub.html`
- `practice-test.html`
- `quantum-ai.html`
- `README-FINAL.md`
- `server/.env.example` (placeholders only)
- `server/package-lock.json`
- `server/package.json`
- `server/README.md`
- `server/src/index.js`
- `service-worker.js`

**Removed:** none. Existing V6 content and paths are retained.

## Executed checks

| Check | Result | Actual observation |
|---|---|---|
| Source/reference audit repeated from clean release-candidate extraction | **PASS** | 25 HTML pages, 27 JavaScript files, 13 CSS files, 24 inline JS blocks, 5 inline CSS blocks, 617 local references, 0 missing local-resource errors. 17 `href="#"` notes are present in legacy social/login UI; social placeholders are removed at runtime, and password reset is handled by the login script. Section anchors and skip links are intentional. |
| JavaScript parse check | **PASS** | `node --check` completed with exit 0 on all 27 project JavaScript files, excluding installed dependencies. |
| Production dependency vulnerability audit | **PASS** | `npm audit --omit=dev`: “found 0 vulnerabilities”. |
| Backend health/config | **PASS** | `GET /api/health` returned 200; server was healthy and correctly reported AI providers and Firebase Admin as unconfigured. |
| AI input and missing-key behavior | **PASS** | Invalid subject returned 400 `INVALID_SUBJECT`; a valid request without credentials returned 503 `AI_NOT_CONFIGURED`. Response did not pretend that an answer was generated. |
| Protected admin unavailable state | **PASS** | `GET /api/admin/config` returned 503 `ADMIN_NOT_CONFIGURED`; no privileged browser-only bypass was tested or used. |
| Static/API boundary | **PASS** | `GET /server/src/index.js` returned 404. New course navigator route returned 200. |
| Route smoke and console | **PASS** | Opened all 25 HTML routes from the clean extraction at `http://localhost:3008`. All rendered content; 8 student-only routes correctly redirected unauthenticated sessions to login. No page-error console entries were observed. |
| Theme toggles and persistence | **PASS on tested pages** | Light/dark switch and reload persistence were exercised on 9 public pages plus student dashboard and admin console (11 routes). Repeated the theme switch and reload persistence on the clean release-candidate homepage. Token contrast calculations for representative shared and AI tokens exceeded WCAG AA text contrast thresholds; this is not a full automated per-element accessibility audit. |
| FAQ | **PASS** | Click opened the answer and updated `aria-expanded`; second click collapsed it. Repeated on the clean release-candidate extraction. Keyboard activation is supported by source handlers but was **NOT TESTED** in the browser. |
| Course pathway and topic navigation | **PASS** | JEE Main showed Physics/Chemistry/Mathematics. Selecting Physics → Kinematics opened the practice route with programme, subject and topic selected. WB Board subjects displayed separately. Mark-reviewed persisted and enabled resume; Foundation showed an honest empty state. |
| Practice engine | **PASS for exercised behavior** | JEE Main `+4/-1/0` scoring, question selection, mark review, bookmark, unanswered confirmation, scoring/explanations and retry-incorrect were exercised. Timed medium filter counted down from 01:00, submission confirmation worked, and saved-only filtering found the bookmarked question. Browser test attempts were stored in that test browser only. |
| Quantum AI UI | **PASS for no-key path** | Image preview and removal, quiz-generation prompt, visible no-credential error, retry affordance and new-chat reset were checked. Real model/API success is **NOT TESTED** because no key is configured. |
| Callback | **PASS for validation/failure path** | Empty required fields/consent were rejected by form validation. A synthetic QA-only request to localhost returned an honest “not configured/not submitted” result. No real contact data or external request was sent. |
| Study Studio | **PASS for local storage** | Timer start/pause, note, planner task, flashcard flip and daily goal were tested. Items remained after a page reload in the isolated test browser. Firebase/cloud sync is not claimed. |
| WhatsApp | **PASS for link construction** | Floating link destination used the existing academy number `919064026203` and opens a prefilled draft; no message was sent. The owner must confirm the existing contact number before production. |
| Responsive viewport sweep | **PASS in browser emulation** | Initial 11-route sweep covered widths 320, 360, 375, 390, 412, 768, 1024 and 1440 CSS px. A second sweep on the clean release-candidate extraction checked home, courses, catalog, practice, AI, Study Studio, callback and admin at 320, 375, 430 and 1440 CSS px (32 route-width combinations): zero document/body horizontal overflows. This is browser viewport emulation, not physical-device QA. |
| Final ZIP integrity and clean extraction | **PASS** | Final archive opened and extracted to a new clean directory. ZIP contains 128 source files; required pages, backend, lockfile and report are present; no `node_modules`, real `.env` or credential file is included. The archive SHA-256 is provided with the final deliverable. |
| Final extracted source checks | **PASS** | Repeated on the final extracted copy: source audit 128 files / 25 HTML / 27 JS / 13 CSS / 617 local references / 0 missing-reference errors; all 27 JS files pass `node --check`; locked dependency tree is valid after using the already-installed dependency tree from the previous successful clean `npm ci`. |
| Fresh `npm ci` on final extraction | **BLOCKED by registry DNS** | A fresh final-copy `npm ci` could not download `ws-8.23.0.tgz` and returned `ENOTFOUND registry.npmjs.org`. `npm ci` had succeeded on the immediately preceding clean extraction; package.json and package-lock hashes match exactly. The ZIP itself excludes dependency folders. |
| Final-extraction backend HTTP smoke | **BLOCKED by local socket sandbox** | Final copy server printed its listening message on port 3008, but shell `curl`/PowerShell connections timed out or were denied. Therefore no final-copy HTTP result is claimed. HTTP smoke had passed on the previous clean release-candidate copy, whose 83 HTML/JS/CSS/asset runtime files and lockfile hash match the final extraction exactly. |

## Backend smoke details

The V7 server ran on port 3007 to keep port 3000 untouched. Outcomes:

- `GET /api/health` → HTTP 200, healthy; AI provider keys false, Firebase Admin false.
- `POST /api/doubt` with invalid subject → HTTP 400, `INVALID_SUBJECT`.
- `POST /api/doubt` with valid Physics prompt and no key → HTTP 503, `AI_NOT_CONFIGURED`.
- `GET /api/admin/config` without Admin credential → HTTP 503, `ADMIN_NOT_CONFIGURED`.
- `GET /server/src/index.js` → HTTP 404.
- `GET /course-catalog.html` → HTTP 200.

No API key, service account, user identity or third-party message was used in testing.

## Known limitations and required owner setup

1. **AI:** set a server-only Gemini or OpenAI API key and chosen model/provider; then execute real success, quota, timeout and image-generation tests. Provider setup instructions are in `server/README.md`. The integration uses Google’s official [`@google/genai` SDK](https://github.com/googleapis/js-genai) and [Gemini library documentation](https://ai.google.dev/gemini-api/docs/libraries).
2. **Firebase/admin:** provision Firebase Admin credentials/application-default identity, project ID, role claims and approved Firestore collection schema. Then test real student, faculty and admin tokens and authorization boundaries. No private credentials are in the project.
3. **Learning content:** the source bank contains only 24 MCQs; metadata source/rights and official chapter mapping were not supplied. WB Board descriptive/sample papers and verified answer keys, JEE Advanced resources, real schedules/recordings, and verified faculty profiles are not available. The UI does not label generated practice as official.
4. **Official references:** links point to [WBCHSE Download Centre](https://wbchse.wb.gov.in/download-centre/), [NTA NEET archive](https://neet.nta.nic.in/archive/), [JEE Main information bulletins](https://jeemain.nta.nic.in/information-bulletin/) and [NCERT textbooks](https://ncert.nic.in/textbook.php). The 2026 NEET/JEE scoring profiles use the corresponding official information bulletins linked from their official sites; recheck notices for the target year before high-stakes use. Current fees are not supplied and were not invented.
5. **Callback:** configure an HTTPS callback webhook/token, privacy notice and owner retention policy, then test delivery and failure behavior. No callback request was sent externally.
6. **PWA/APK:** manifest/service-worker files were inspected and local routes work, but service-worker-controlled offline navigation, deployed installability and HTTPS origin were **NOT TESTED**. Android Studio/SDK, package ID, Digital Asset Links, keystore and signed APK are absent. Follow `ANDROID-APK-WORKFLOW.md`; no APK is included or advertised.
7. **Visual references/accessibility:** screenshot attachments were not present, so screenshot comparison is **NOT TESTED**. Selected theme controls were tested; FAQ keyboard activation, a full screen-reader, axe/WCAG audit and physical-device check remain **NOT TESTED**.
8. **Project setup:** no `.env` or secret file is included. From the extracted project, use Node.js 20+, run `npm ci` in `server`, copy `.env.example` to a local `.env` only if configuring the server, then run `npm start`. Without credentials, the website and local learning tools work; AI and admin remain unavailable by design.

## Release gate

The final archive should be called `Quantum_Science_Academy_V7_FINAL.zip`. After packaging, extract it to a new clean directory, verify ZIP integrity and required files, confirm `node_modules` and real `.env` are absent, run syntax and production dependency checks, start on an isolated port, and repeat the HTTP/static audit against the extracted copy. Replace the pending ZIP row above only with observed results.




