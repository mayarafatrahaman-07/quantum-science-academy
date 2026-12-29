# Accounts and batches (steps 1 and 2 of docs/APP_ROADMAP.md)

Google sign-in, waiting list, approval, three roles and a history that cannot be changed. Built on 30 December 2026. **Not online, and not part of `public-site`.**

- Try it: `node accounts/local.mjs`, then open http://localhost:8010/sign-in.html. Everybody there is made up, and the data is gone when it stops.
- Test it: `node accounts/test.mjs` (90 tests, most of them attempts to break in).

| File | What it is |
|---|---|
| `worker.mjs` | The server. It decides everything, at each request |
| `schema.sql` | The database |
| `pages/` | Login page and admin panel. They only show things |
| `local.mjs`, `made-up-google.js` | Only for this computer. Never upload them |

## Why Cloudflare's database and not Firebase
The website is on Cloudflare already, and its D1 database has a free plan (5 million rows read and 100,000 rows written a day, 5 GB). Firebase needs its paid plan before a server of ours may set roles. The old Firebase project is also not in the Google account in use.

## The rules
- An admin is a Gmail address in the secret `OWNER_EMAILS`. No button or database line can make one.
- A student under 18 cannot be approved until the admin writes down how the parent agreed.
- A new role or a closed account signs that person out on every device at once.
- Staff sign in again after 12 hours, students after 30 days.
- The history holds no names. Removing a person removes the details.

## Batches
- A batch has a name, an exam, subjects, a first and a last day. It opens and closes by itself, at midnight in India.
- A student may be in more than one batch, and may have an own last day that is earlier than the batch's.
- Only `openBatches` in `worker.mjs` decides which batches are open. Everything that is put inside a batch later (tests, videos, doubts) must ask there too.
- A locked note and a missing note give the same answer.
- A teacher sees the names in the own batches, no phone numbers and no emails.
- Closing an account keeps its place in the batch, but nothing opens. After a new approval it opens again.
- Notes can only be opened now. Adding them is step 3; the notes in the demo are examples from `local.mjs`. `EMPTY=1` starts the demo without examples.
- Not built: a timetable, and putting many students into a batch at once.

## Before it goes online (each needs the owner's yes)
1. Google Cloud: an OAuth client ID for the website's address. Only the owner can make it.
2. Cloudflare: a D1 database named in the project as `DB`, filled with `schema.sql`; `GOOGLE_CLIENT_ID` and the secret `OWNER_EMAILS`.
3. The upload: `worker.mjs` as `_worker.js`, the pages next to the others, and `https://accounts.google.com/gsi/` in the Content-Security-Policy. Not tested yet: that a ZIP upload runs `_worker.js`, and that `_headers` still works with it. Try both on a preview address first.
4. A real Google sign-in has never been tried. Only the stand-in has.
5. The privacy page must say what is saved, and the academy must decide how a parent's consent is proved.
6. Backups of the database, and a limit on sign-in attempts in Cloudflare.
7. `privacy.html` says "You need no account". It must describe accounts, parents' phone numbers and staff access first.
8. Google Play asks for a way to delete an account, in the app and on the website. Today only an admin can remove a person. The answers in `store/google-play/LISTING.md` say "no accounts" and must change too.
9. `scripts/baseline.mjs` compares `login.html` with `my-material/login-when-ready/login.html` (list `waiting`). Change that entry when the new login page replaces it.
10. Upload `_routes.json` next to `_worker.js`: `{"version":1,"include":["/api/*"],"exclude":[]}`. Without it every picture and style runs the server too and counts toward the free 100,000 requests a day (about 233 for eight pages on a phone, so about 430 visits). `scripts/public.mjs` does not write this file yet. Reported by the main chat from Cloudflare's docs; try it on a preview address.
11. When D1's free daily limit is used up, it refuses queries until 05:30 in India. The login must then say so in plain words.
12. PDFs and pictures are kept in D1 (at most 1.45 MB each, as base64 text, students' photos 0.8 MB). The free database holds 5 GB in all and 500 MB in one database on the free plan: check the current number, and move files to R2 when there are many. Pictures open after a real try on Cloudflare only.
13. privacy.html must also name doubts, photos and test results.

## Step 3: notes, tests and doubts (30 December 2026)

- Pages: `teach.html` (new or changed note, new or changed test, results), `test.html` (a student writes a test), `doubts.html` (list, one doubt, answer). `batch.html` leads to all of them.
- Every one of them asks `openBatches` first, so a batch that is closed for a person closes its notes, files, tests and doubts too.
- Files: the server looks at the first bytes, not the name. Students may send pictures only. A file opens only through the note or the doubt that holds it. Unused files go after a day.
- Tests: one try. The clock runs on the server and never past midnight (India) of the last day. Right answers are sent only after the last day. A test is locked once one student has begun. A teacher cannot see who chose which answer, only the marks and the questions that went wrong.
- Doubts: only the student, the teachers of that batch and the admins can read one. At most 30 messages a day for a student.
- Removing a student removes their tests, doubts and photos. Removing a teacher keeps the answers without the name.
14. privacy.html must also name attendance and the mistake book. Notes can link to YouTube, which opens in a new tab.

## New screens (30 December 2026)

Asked for: the ease of PW and Allen in our own look. Only the order of things was studied (their public store pages); no picture, text, colour or code was taken.

- `common.js` puts the same dock on every page: below on a phone, at the side from 960 px. Student: Home, Study, Tests, Doubts, Progress. Teacher: Class instead of Progress. Admin: People, Batches, Teaching, Tests, Doubts.
- `study.html` subject, chapter, then notes, YouTube lessons, practice and tests. `tests.html` lists. `progress.html` marks, subjects, attendance and the mistake book. `class.html` attendance, weekly timetable and notices.
- `test.html` shows one question at a time with a number board and "Mark for later".
- A practice is a test without a clock (`kind`); its answers open when the student finishes.
- Place, average and best marks open after the last day, only when three or more have written, and never with names.
- Not built: live video classes, payments, a shop, a chat between students.

## More tools, and the opening of the app (30 December 2026)
- Student: own practice and past questions (`practice`), flashcards that come back after 1, 3, 7, 14 and 30 days (`cards`), saved notes and questions (`saved`), search and "done" on the study page, a private plan and polls on Home, "Join" for an online class.
- Teacher: a class link (only https Google Meet, Zoom or YouTube: `liveLink`), polls in notices, flashcards (question | answer), exam and year for past questions (the academy must have the right to use them), a printable report for parents (`report`, only for the teacher's own batches).
- `openQuestions` is the one place that decides which questions with answers a student may see outside a test.
- 15. privacy.html must also name polls, the plan, flashcards, saved things and the report. A database made before today needs the new columns and tables in schema.sql.
- The opening: `assets/js/qsa-app-intro.js` and `assets/css/qsa-intro.css`, on app.html, sign-in and batch. First start: the homepage's whole film. Later starts: only the logo at its end. If the homepage gets a new film, change its name, words and times here too.

## Fast enough for the free plan, and iPhones (30 December 2026)
- Cloudflare's free plan allows 10 ms of computing for one request. With 150 students, 40 tests and 90 questions each, every measured request takes about 1 to 3 ms on this laptop (before: up to 50). The rule: a list never reads `questions`; it uses `tests.rights`, which the database fills itself (triggers in schema.sql). `rights` is as secret as the answers and must never be in a reply.
- Files are base64 text (`toBase64`, `fromBase64`: Workers since August 2025).
- 16. iPhones and iPads sign in with Google's redirect way: `/api/auth/return`. In the Google Cloud Console the full address (`https://<the domain>/api/auth/return`) must be an "Authorised redirect URI" of the client ID, besides the "Authorised JavaScript origin". Try it on a real iPhone, in Safari and as the installed app.
