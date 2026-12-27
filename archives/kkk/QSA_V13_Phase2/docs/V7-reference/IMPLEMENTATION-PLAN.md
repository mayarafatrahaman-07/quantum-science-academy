# Quantum Science Academy V7 — Implementation and Verification Plan

## Work completed

1. **Audit and rollback checkpoint** — retained the supplied V6 ZIP unchanged; extracted a separate V7 tree; mapped site pages, shared assets, API routes, Firebase modules/rules, admin folder, question bank, PWA files and Android notes. See `PROJECT-AUDIT.md` and its 10-item root-cause inventory.
2. **AI pathway** — added the official Google `@google/genai` server SDK, Gemini/OpenAI provider selection, server-only credentials, common validation/rate limits, API health reporting, image request mapping, explicit generation labels and honest no-key errors. Corrected AI page theme stylesheet wiring and frontend API selection.
3. **Practice test** — tagged existing questions with disclosed provenance limits; added pathway/subject/topic/difficulty filters, exam scoring presets, timer, question navigation, mark-for-review, bookmark, submit confirmation, result/explanation, retry-incorrect and local history handling.
4. **Course/resource navigation** — added a pathway → subject → topic navigator with local review/resume marks; added direct links to WBCHSE, NTA and NCERT official resource pages; corrected course-card destinations. Unverified curricula and absent lesson assets remain explicit.
5. **Admin security boundary** — added Firebase Admin verification and revocation checks, server-side role claims, collection/field allowlists, document-size limits, faculty ownership/publish restrictions, admin-only student access controls, rate limiting and a role-gated console. No privileged operation is enabled without owner credentials.
6. **Theme, PWA and learning workspace** — fixed global `[hidden]` CSS override, added common AI theme tokens, included new navigator/test files in the service-worker shell and advanced cache version; retained local Study Studio with tested storage flows. No live class or fake course data is fabricated.
7. **Verification and packaging** — checked static references and JavaScript syntax, backend no-credential behavior, all local HTML routes, browser interactions and responsive widths; final package must be re-extracted and checks rerun from the extracted copy before release.

## Test evidence requirements

The final test report distinguishes executed PASS, observed FAIL, NOT TESTED and external BLOCKED outcomes. Test evidence includes the source-audit counts, syntax and dependency audit, isolated backend smoke responses, route/browser checks, responsive viewport sweep and clean archive extraction. No external AI, Firebase, callback or Android integration is reported as live without its corresponding real configuration.

## External prerequisites

- Gemini or OpenAI server key for genuine model responses.
- Firebase project ID, Admin credential/application-default identity, real Firebase accounts and custom role claims to exercise protected APIs.
- Verified syllabus mappings, authorized question/paper files, answer keys, faculty profile data, current fees and actual course lessons.
- Live/recorded class providers and schedules; callback HTTPS webhook destination.
- Production HTTPS domain, real device install testing, Android SDK/TWA build and Android signing credential for APK delivery.
