# QSA website, version 15: next steps

Nothing here costs money, opens an account or goes online until the academy says yes.

## Decided

- The website is online since 30 December 2026: https://quantum-science-academy.pages.dev. Student Login is switched off.
- The inner pages keep their new look (30 December 2026). A copy of the older pages stays in `my-material/old-look`.
- The promises on the privacy page are right (30 December 2026). Before Student Login, a callback service or Quantum AI is switched on, read `docs/APP_RELEASE.md` section 6 again.
- Quantum AI uses Claude Haiku 5.5 (30 December 2026). It still needs the academy's own key.
- The first opening film plays on the homepage before the walk (30 December 2026), once on each device. To see it again: http://127.0.0.1:8000/?film

## Online now

Version -18, uploaded by the academy on 30 December 2026 and checked on the live address. The app opens every study page with its pictures without internet, opens on a very weak line, has a button back to the study app, shows "QSA" under the icon, and has a privacy page. The prism film in Concept Lab also plays on iPhones.

- Next: install the app on a real Android phone and an iPhone and try the list in `docs/APP_RELEASE.md` section 7. Open Concept Lab on the iPhone too: here the film could only be tested with a stand-in for an iPhone.
- The uploaded file is `UPLOAD-THIS-VERSION-18.zip`, beside this project folder. The way back is `UPLOAD-THIS-APP-UPDATE.zip`, the version before it.

## Going back

- If a later upload breaks the website, upload `UPLOAD-THIS-VERSION-18.zip` again.
- If the project itself breaks, two restore points of 30 December 2026 are saved in git, inside this folder. `restore-point-v15` is the website as version -18, with its notes and material. `restore-point-login` is the same plus the login and the panels as they were before their new look.
- This command, run in the project folder, puts a copy beside it and changes nothing else: `git worktree add ../QSA_GOING_BACK restore-point-v15`
- Not in them: `my-material/intro-film-2` (still being made), `my-material/walk-samples/source/masters`, `test-screenshots` and `public-site`.
- They do not help if the computer breaks. Keep a copy of this folder on another disk.

## To decide

- The final web address. Decide it before the link goes to all students: installed apps and saved results do not move to a new address.
- The richer opening film. It is being made in its own chat: evening light, a river and a pond, then the centre, the lab, a microscope and the atom. The town is being drawn again after the real Aurangabad. If the academy approves it, it takes the place of the first film.
- Google Play: which kind of developer account ($25 once). `docs/APP_RELEASE.md` section 4 compares them.

## Before all students get the link

- Real fees, batch dates, teachers' names and office hours. Until then the pages say "ask the academy".
- The Bengali spelling of the academy's name on the entrance picture, checked by someone at the centre.
- A teacher's review of the 126 practice questions written in December 2026.
- A test on two or three real Android phones and one iPhone, on mobile data, starting with the opening film.
- In Firebase: sign-up switched off and the database locked, `docs/DEPLOY.md` section 4.
- A service that delivers callback requests to the academy. Until then the form offers WhatsApp or a call.
- The privacy page, checked by someone qualified.

## After that

- Photos of the teachers in place of the subject pictures on the Faculty page.
- App links for Google Play, Windows and Mac in `assets/js/qsa-config.js`. Texts and pictures for Google Play are ready in `store/google-play/`.
- Student login and the admin panel, and then batches that open only for their own students. They are being built in `accounts/` and are not online: `docs/APP_ROADMAP.md`.
- Quantum AI for students. The age step, safety check and reports are built; what the academy must still decide is in `docs/DEPLOY.md` section 2. Read `ai-reports/reports.txt` every week.

Never put an API key into HTML or JavaScript, into git or into a ZIP.
