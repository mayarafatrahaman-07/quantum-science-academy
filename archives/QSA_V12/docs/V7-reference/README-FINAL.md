# Quantum Science Academy — V7 audit and repair

V7 is the supplied V6 multi-page project in a separate working copy with a new question-bank navigator, a configurable practice engine, Gemini/OpenAI provider selection, and a role-gated administration API/console. The original V6 ZIP is retained unchanged as the rollback checkpoint.

## Run locally on Windows

1. Install Node.js 20 or newer.
2. Extract the complete project ZIP.
3. In PowerShell:

   Set-Location .\Quantum_Science_Academy_V7\server
   npm ci
   Copy-Item .env.example .env
   npm start

4. Open http://localhost:3000/ and inspect http://localhost:3000/api/health.

Without API credentials, the public site and local study tools run normally. Quantum AI reports that no provider key is configured and returns no simulated answer.

## Quantum AI provider setup

Set a Gemini key on the server in server/.env and use AI_PROVIDER=gemini. Optional GEMINI_MODEL defaults to the model named in server/.env.example. The integration uses the official @google/genai SDK. To retain/use the existing OpenAI path, configure OPENAI_API_KEY and OPENAI_MODEL and set AI_PROVIDER=openai. With AI_PROVIDER=auto, a configured Gemini key is selected first, then OpenAI. Keys must never be added to HTML, JavaScript, Git or a distributed ZIP. AI-generated quiz suggestions are visibly labeled as non-official practice. See server/README.md for limits and error behavior.

## Student account and admin setup

The existing Firebase browser authentication and student pages are retained. Profile access remains governed by firestore/firestore.rules. Admin APIs require a trusted Firebase Admin credential, project ID, valid Firebase ID token and a server-side admin/faculty custom claim. The owner must provision those credentials and claims as documented in server/README.md. No service account or real .env is included. Until configured, admin operations return a clear 503 and the editing workspace stays hidden. The admin console is at /admin/index.html.

Admin management primitives support allowlisted courses, subjects, chapters, lessons, MCQ questions, tests, paper links, live-class metadata, recorded links, faculty profiles, announcements and administrator-only student access status. Faculty may only edit their own lesson/class/recording records, and an administrator must publish them. The current project still lacks real courses/lessons, class schedules, recordings, faculty biographies, official paper files, approved enrollment data, callback storage/destination and current fee information. No live learning service is advertised as active without its required data/provider.

## Practice and course navigation

The new course navigator organizes the existing practice questions under pathway and subject filters, with local learner-marked topic progress. The current practice bank contains 24 MCQs across Physics, Chemistry, Mathematics, Biology, English and Bengali. Its source records/publication rights and official chapter mapping were not supplied; the site labels these limitations and does not call them PYQs. NEET UG 2026 and JEE Main 2026 scoring presets are linked to the corresponding NTA information bulletins. JEE Advanced has no preset. WB Board descriptive questions and Foundation-specific content are not present.

Official links lead to WBCHSE, NTA and NCERT pages; copyrighted textbooks and unverified papers are not mirrored. Live and recorded classes remain honest empty states until genuine information is published.

## Local-only storage and privacy

Practice history, saved questions, course navigator completion marks and Study Studio notes/tasks/flashcards/timer goals stay in the current browser profile. They do not sync to Firebase or another device. The callback form requires validation and explicit consent, and it reports failure if no HTTPS webhook provider is configured. The floating WhatsApp link opens a draft for the user to review; it never sends a message by itself.

## PWA and Android

The manifest, application icons, service worker and offline fallback are included. Localhost browser checks do not prove installation or offline behavior on a deployed HTTPS origin. No APK, Android project, SDK, signing key or production domain is included. See ANDROID-APK-WORKFLOW.md for Bubblewrap/TWA build and signing steps.

## Audit and verification

- PROJECT-AUDIT.md contains the initial source audit and bug inventory.
- IMPLEMENTATION-PLAN.md records the phases and external prerequisites.
- FEATURE-STATUS.md gives the current honest feature state.
- V7-BUG-FIX-TEST-REPORT.md records executed code, backend, route, browser and responsive checks, including NOT TESTED/BLOCKED items.

See server/README.md for backend deployment, CORS, callbacks, Gemini/OpenAI selection and Firebase Admin security details. Never include server/.env or private credentials in a release.
