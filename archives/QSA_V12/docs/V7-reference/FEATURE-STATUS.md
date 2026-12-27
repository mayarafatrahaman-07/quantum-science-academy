# Quantum Science Academy V7 — Feature Status

Updated 2026-11-16 after source review and local browser/backend checks. “Implemented” describes code shipped in the V7 source; it does not imply an external service is configured.

| Feature | V7 status | Evidence and limitation |
|---|---|---|
| Existing multi-page site and content | Preserved; audited | 25 HTML pages and existing content retained. Static audit checked 617 local references with 0 missing-resource errors. |
| Light and dark themes | PASS on tested routes | Both modes switch and persist across reload on 11 tested public/student/admin pages. Central token systems. No theme flash or contrast issue observed in the tested browser session. |
| Navigation and loader behavior | PASS on route smoke | Every one of 25 HTML pages opened on isolated local server; no browser console page errors. No transition-wide loader observed. |
| Firebase student sign-in/profile | Existing client integration preserved; external integration BLOCKED | Needs owner Firebase project/config/account. No real Firebase authentication or data tested. |
| Protected admin/faculty APIs | Implemented; live auth BLOCKED | Server-side Firebase Admin ID-token/revocation and custom-role verification, collection allowlists and role checks. No Admin credential, account/token or real database supplied, so authenticated authorization paths were not exercised. |
| Course pathways and navigator | PASS for navigation/data present | WB Board, JEE Main, JEE Advanced, NEET, Foundation and XI–XII pathways are separated. Existing 24 questions are organized by available subjects; topic/chapter mapping is disclosed as unverified. Foundation has an honest empty state. |
| Practice-test engine | PASS for exercised interactions | Subject/topic/difficulty filters, exam-specific practice scoring, timed/untimed flow, palette, review/bookmarks, results, retry and local history. Bank is only 24 MCQs; no WB descriptive papers, JEE Advanced marking preset or sourced official questions. |
| WB Board resources | Partially implemented; authentic files BLOCKED | Subject pathways and external WBCHSE official-resource link included. No authentic prior-year paper or verified answer key supplied; practice is not presented as official. |
| Quantum AI | UI and API error path PASS; real model BLOCKED | Gemini (official SDK) and existing OpenAI provider are selectable server-side. No credentials supplied; server correctly reports unconfigured and 503 rather than fabricating responses. Browser checked retry/reset and image preview/remove. Real model answer NOT TESTED. |
| FAQ | PASS on homepage interaction | Click opened answer; second click collapsed; `aria-expanded` updated. |
| Study Studio | PASS for local storage flows | Timer start/pause, notes, planner, flashcard flip and daily goal tested and persisted after reload in the test browser. Browser-local only; no cloud sync. |
| Performance tracking | Existing page retained | No real student/test dataset supplied; no real performance claims. Test data is not represented as real student outcomes. |
| Learning hub / live and recorded classes | Honest empty states | No real schedules, meeting links, recordings or course content supplied. Live/recorded delivery BLOCKED pending owner services/content. |
| Faculty | Existing page retained; verified biographies BLOCKED | No verified faculty identities, qualifications, experience or portraits were supplied. No invented credentials added. |
| Course comparison | Existing page retained; current fees unavailable | No verified fee data; fees not invented. Responsive viewport check passed for tested route. |
| Callback request | Validation and honest provider failure PASS; delivery BLOCKED | Required fields/consent validation and unconfigured-provider failure tested locally; no personal data transmitted. No verified webhook destination supplied. |
| WhatsApp | PASS for destination/draft link | Number `919064026203` in the existing project and prefilled draft URL checked; opens a user-confirmed draft only. No message sent. Owner should verify the number before production. |
| PWA manifest/service worker | Static files PASS; install/offline NOT TESTED | Manifest, icons, offline page, service worker/cache entries present; cache version advanced to V7.1. No deployed HTTPS/PWA install or browser offline simulation performed. |
| Android APK | NOT BUILT / BLOCKED | No native Android project, SDK verification, package signing credentials or release APK available. Workflow is documented; no fake APK download offered. |
| Mobile responsiveness | PASS in browser viewport emulation | 11 representative routes checked at widths 320, 360, 375, 390, 412, 768, 1024 and 1440 CSS px; no document/body horizontal overflow observed. Physical-device testing NOT TESTED. |
| Source integrity and dependencies | PASS | 27 JavaScript files pass `node --check`; source audit: 25 HTML, 13 CSS, 617 local refs and 0 missing-resource errors. `npm audit --omit=dev`: 0 vulnerabilities. |
| Screenshots | NOT TESTED | Prompt mentions screenshots, but no screenshot image attachments were present with the supplied archive or request. |

## Status vocabulary

- **PASS:** executed and observed in this local test environment.
- **BLOCKED:** a real external credential, service, content set or owner decision is needed.
- **NOT TESTED:** no execution occurred; no pass is implied.
- **Implemented:** feature code exists but may still require external setup.

See `V7-BUG-FIX-TEST-REPORT.md` for test environment, steps, exact API outcomes, limitations and release setup.
