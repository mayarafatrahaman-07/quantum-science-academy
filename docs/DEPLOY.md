# Putting the site online for about 2,000 students

The website is online since 30 December 2026, on the free plan of Cloudflare Pages: https://quantum-science-academy.pages.dev. Nothing was bought. Facts about hosts were read on their own pages in December 2026; check them again before you decide.

## 1. Make the folder to upload

```powershell
npm.cmd run check
npm.cmd run public -- https://quantum-science-academy.pages.dev
```

Write your real address in the second command, once you have your own name. It creates the folder `public-site` with only the files visitors may see. Your notes, the server scripts, `.env` and `my-material` stay out. It also writes the full address into link previews (WhatsApp shows the QSA picture only with a full address), plus `sitemap.xml` and `robots.txt`.

The site must sit at the top of an address (`https://name.in/`), not in a subfolder, and needs HTTPS. Without HTTPS the app cannot be installed and does not work offline.

## 2. Choose where it runs

**The pages** are plain files, so a host with a worldwide network (a CDN) serves 2,000 students as easily as 20.

| Host | What it includes at no cost | Good to know |
|---|---|---|
| Cloudflare Pages (first choice) | Requests for plain files are free and not counted. Up to 20,000 files, 25 MB each. | This site has about 330 files, 29 MB together, and the largest is 2.4 MB. Upload one ZIP of what is inside `public-site`. Choosing a folder went wrong once, because the whole project was picked. |
| Firebase Hosting | 10 GB stored and 10 GB sent per month | Not needed any more: the new login does not use Firebase. Traffic can pass 10 GB in a busy month, see section 6. |

iPhones ask for a film in pieces, and not every host can send it that way. The opening film plays without that too, because it then loads as one file. The prism film in Concept Lab does the same since version -18; before that it stayed a still picture on iPhones. Cloudflare Pages is such a host (tested on the live address, 30 December 2026). Try both films on a real iPhone with iOS 15.4 or newer; older ones cannot play a film that was loaded this way.

**Quantum AI** needs a small server that is always on, because the key must stay secret. Until you have one, the page says that Quantum AI isn't connected yet, and everything else works.

It uses Claude (`claude-haiku-5-5`). Many QSA students are under 18. Anthropic allows services for minors, but its [rules for organisations that serve minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors) (read on 29 December 2026) ask for safeguards. Before students use it:

- Say clearly that they are talking to an AI. The page does this.
- Age and parent. The page asks for the age first. Under 13 cannot start; 13 to 17 must tick that a parent agrees. The server refuses questions without this answer. A tick is a promise, not a proof: anybody can tick it.
- Filter unsuitable content. A second Claude request checks each question, photo and answer before the student sees it. If the check fails, no answer is shown. A student who seems to be in danger gets Indian helpline numbers. The check can still miss something. It is one more request for each question, so it costs extra.
- Reports. "Report this answer" saves the question and the answer (no name, no photo) in `ai-reports/reports.txt` on the server. The same file notes when the check stopped a chat, without the words. Somebody at the academy must read it every week. No message is sent to you. The file is private: never put it online or in a ZIP.
- Still for the academy: decide whether a tick is enough proof of a parent's consent under India's data protection law, and state publicly which child-privacy laws you follow. Let someone qualified check both.

Some hosts delete files at every restart. There, set `AI_REPORTS_DIR` to a folder on a permanent disk, or the reports are lost.

1. Choose a host that runs Node.js 20 or newer. Render is one example. Its free server sleeps after 15 quiet minutes and needs about a minute to wake, so students would need a paid one.
2. Put the project there without `.env`. Start command: `node scripts/serve.mjs`
3. Set these in the host's own settings page, never in a file you upload:

| Setting | Value |
|---|---|
| `CLAUDE_API_KEY` | your key from platform.claude.com |
| `HOST` | `0.0.0.0` |
| `SITE_ORIGIN` | the address of the pages, for example `https://quantumscienceacademy.in` |
| `TRUST_PROXY` | the addresses of the host's own proxy, for example `10.0.0.0/8`. Ask the host. |

4. In `assets/js/qsa-config.js` set `window.QSA_API_BASE_URL` to the server's address, then make `public-site` again.

The same server can also show the pages. Then leave `SITE_ORIGIN` and `QSA_API_BASE_URL` empty.

## 3. Limits for Quantum AI

Every question costs money, so the server counts. Change the numbers in the host's settings.

| Setting | Start value | Meaning |
|---|---|---|
| `AI_PER_MINUTE` | 15 | questions per minute from one connection |
| `AI_PER_VISITOR_DAY` | 150 | questions per day from one connection |
| `AI_PER_DAY` | 1500 | questions per day from everybody together |
| `AI_AT_ONCE` | 20 | answers being written at the same moment |
| `AI_SEARCHES` | 2 | internet searches for one question. 0 switches live answers off |
| `AI_SEARCHES_DAY` | 200 | internet searches per day for everybody together, about $2. After that, answers come without the internet |
| `AI_ANSWER_TOKENS` | 8192 | longest answer the AI may write. A smaller number costs less, but long solutions are cut short |

- A school or a mobile network can put many students behind one address. If students see "Too many questions" too early, raise the first two numbers.
- Without `TRUST_PROXY`, all students behind the host's proxy count as one visitor. The server never believes an address that a visitor sends by itself.
- The counters live in memory and start again when the server restarts or at midnight in India. So also set a monthly spend limit in the Claude Console.

## 4. Keys and logins

- `.env` never goes online, into git or into a ZIP. If a key was ever shared, delete it in the Claude Console and make a new one.
- Student Login is switched off since 30 December 2026: the page says "opens soon" and the Firebase files are not uploaded. The old page is kept in `my-material/login-when-ready/`, but it does not come back. A new login with Cloudflare's database is built in `accounts/`. What it needs before it goes online: `accounts/README.md`.
- The old login used Firebase, and that project still exists. Its web key in `assets/js/firebase/` is public by design: it only names the project. The protection is in the Firebase console:
  - Authentication, Settings, Authorized domains: only your real address. Remove `localhost` when testing is over.
  - Google Cloud console, API key: allow only your website address and only Firebase services. No AI service may be on this key.
  - Firestore and Storage rules: lock the database completely. Nothing on the public site needs it, and the new login does not use it. In the console open Firestore Database, Rules, and publish this:

    ```
    rules_version = '2';
    service cloud.firestore {
      match /databases/{database}/documents {
        match /{document=**} {
          allow read, write: if false;
        }
      }
    }
    ```

    In Storage, Rules, publish the same idea: `match /{allPaths=**} { allow read, write: if false; }`. If students already have records there, save a copy of your present rules first.
  - App Check: watch it first, then enforce it.
- Login and callback collect names and phone numbers of students under 18. The page `privacy.html` says what is saved and sent, and Google Play asks for such a page. India's data protection rules (notified in November 2025, most duties start about 18 months later) treat children's data strictly. Ask someone qualified to check the page. What to change when: `docs/APP_RELEASE.md` section 6.

### What protects the pages

The server and `public-site/_headers` tell every browser to load only the site's own files and what Student Login needs from Google. A script that somebody smuggles in does not run, and no other website can show our pages inside its own.

- Cloudflare Pages and Netlify read `_headers` by themselves. For Firebase Hosting, copy its lines into the `headers` part of `firebase.json`.
- If you add something from another address, such as a map, a YouTube video or a payment window, the browser blocks it until its address is in `scripts/public-files.mjs`.
- After the site is online, try Student Login once. Google's sign-in window could not be tested on this computer.

## 5. Send an update

1. Change the files and put a new date in `CACHE_NAME` at the top of `service-worker.js`.
2. Run the two commands of section 1 and upload the new `public-site`.
3. Students who are online get the new pages at their next visit. Installed apps do the same. Offline students keep the last copy, and on a very weak line the copy comes first.

To go back, upload the older `public-site` or choose the previous version in the host's dashboard. Keep one ZIP of every version you publish, in two places.

## 6. What 2,000 students mean here

- Data: on a phone, the first visit loads about 1.3 MB until the page opens, and 0.9 MB of that is the opening film. Walking through the whole homepage brings it to 1.7 MB, and the offline copy adds about 0.5 MB in the background. The installed app also stores its pictures, about 0.9 MB, once. So the first visits of 2,000 students are about 4.4 GB together. On a computer the film is 2.4 MB and the whole first visit about 3.3 MB. A later visit costs a few KB until you publish a new version; then about 0.5 MB per student. (Measured on this computer on 30 December 2026.)
- The opening film plays once on each device. It stays away with data saver, reduced motion or a very slow line, for links to one part of the page, and for search engines. "Skip the film" also stops its download. If the film cannot start within 5 seconds, the page opens without it.
- Scores, notes, saved questions and plans live only on each student's own device. Clearing the browser deletes them, and a new phone starts empty. So does a new web address. There is nothing on a server to back up. Accounts that sync need the backend in `docs/APP_ROADMAP.md`.
- With data saver or reduced motion, pages show still pictures instead of films, and the walk changes rooms without movement.

## 7. Before you tell the students

- [ ] The final web address is decided. Installed apps and saved results do not move to a new one.
- [x] The privacy page was read, and its promises are right (30 December 2026).
- [ ] Real fees, batches, faculty and office hours are in the pages, or the pages still say "ask the academy".
- [ ] A teacher has checked the new practice questions.
- [ ] The opening film, "Skip the film", the walk, "Skip the walk", a practice test, the menu, dark mode and "Install" were tried on two or three real Android phones (one cheap, one older) and on one iPhone, on mobile data.
- [ ] Phone and WhatsApp numbers open the right contact.
- [ ] The link was sent to yourself on WhatsApp and shows the QSA picture.
- [ ] Quantum AI says that it isn't connected, or answers through a provider that allows students under 18.
- [ ] The old Firebase database is locked, and its sign-up is switched off.

## Sources

Cloudflare Pages [limits](https://developers.cloudflare.com/pages/platform/limits/) and [static requests](https://developers.cloudflare.com/pages/functions/pricing/), [Firebase Hosting quotas](https://firebase.google.com/docs/hosting/usage-quotas-pricing), Render [free servers](https://render.com/docs/free) and [traffic](https://render.com/docs/outbound-bandwidth), [Claude prices](https://platform.claude.com/docs/en/about-claude/pricing), Anthropic's [rules for organisations that serve minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors), [Firebase API keys](https://firebase.google.com/docs/projects/api-keys), [Firebase security checklist](https://firebase.google.com/support/guides/security-checklist).
