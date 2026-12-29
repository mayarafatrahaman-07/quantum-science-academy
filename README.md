# Quantum Science Academy website, version 15

The public website and web app of Quantum Science Academy: 22 pages, plain HTML, CSS and JavaScript. It is online at https://quantum-science-academy.pages.dev There is nothing to install except Node.js 20 or newer.

## Start it on Windows

1. Open this folder in VS Code and open its Terminal.
2. Run:

```powershell
npm.cmd run dev
```

3. Open http://127.0.0.1:8000/ in Chrome. Press Ctrl+C in the terminal to stop.

If port 8000 is busy, run `$env:PORT=8001; npm.cmd run dev` and open http://127.0.0.1:8001/.

## Change things

| To change | Edit |
|---|---|
| App links, social links, top scorers | `assets/js/qsa-config.js` |
| Menu and footer of every page | `scripts/shell/header.html` and `scripts/shell/footer.html`, then run `npm.cmd run shell` |
| Text of one page | that page's `.html` file |
| Words over the opening film, and the second when each one comes | the part `id="qsaIntro"` in `index.html` |
| Colours, type and buttons | the top of `assets/css/qsa.css` |
| Colour of one page | the top of `assets/css/qsa-pages.css` |

The opening film and the walk play once on each device. To see the film again, open http://127.0.0.1:8000/?film. To see both again, open the site in a private window.

After any change, put a new date in `CACHE_NAME` at the top of `service-worker.js`. Installed apps then fetch the new files.

## Check it

```powershell
npm.cmd run check
```

This finds missing files, broken links between pages, missing sections and possible secrets. `npm.cmd run baseline` compares the site with the content of version 13.

## Turn on Quantum AI

Quantum AI uses Claude (model `claude-haiku-5-5`). It answers questions, reads question photos and can look up current facts on the internet. It is a paid service: 1 million tokens cost $0.10 in and $0.50 out, and 1,000 internet searches cost $10 (read on 29 December 2026).

1. Create an account at platform.claude.com, buy credits (from $5), set a monthly spend limit and create an API key.
2. Copy `.env.example` to `.env` and put the key after `CLAUDE_API_KEY=`. Never share or upload `.env`.
3. Run `npm.cmd run dev` and open http://127.0.0.1:8000/quantum-ai.html

Until the key is there, the page says that Quantum AI isn't connected yet. Live Server in VS Code cannot run Quantum AI.

Read `docs/DEPLOY.md` section 2 before students use it, because many of them are under 18.

## Put a new version online

`npm.cmd run public -- https://quantum-science-academy.pages.dev` makes the folder `public-site` with only the files visitors may see. Make a ZIP of what is inside it and upload that ZIP in Cloudflare. The steps are in `docs/APP_RELEASE.md` section 3, and more about hosting is in `docs/DEPLOY.md`.

## The app

The website is also the app. Students install it from Chrome, Edge or Safari, and it works without internet. How to install it, what to send to students and how to get into Google Play: `docs/APP_RELEASE.md`.

## What still needs the academy

- Real fees, batch dates, faculty names, faculty photos and office hours. The pages say "ask the academy" where a fact is missing.
- App links for Google Play, Windows and Mac. Until then the site offers "Install web app" or the install steps. Texts and pictures for Google Play are ready in `store/google-play/`.
- A service that receives callback requests. Until then the form says nothing was sent and offers WhatsApp or a call.
- The steps that put the new Student Login online: `accounts/README.md`. The login is switched off until then.

The 150 practice questions are practice material, not official previous-year papers. 126 of them were written in December 2026 and still need a teacher's review. Study tools save on the student's own device and do not sync.

## Where things are

- `index.html` and `assets/js/qsa-walk.js`: the homepage, the opening film and the walk
- `assets/videos/universe*`: the opening film, wide for computers and upright for phones. How to put in another film: `my-material/intro-film/README.md`
- `app.html`: the home of the study app. `subject.html`: one page for each of the six subjects
- `assets/images/walk/`, `objects/`, `study/`: the 3D pictures
- `accounts/`: the new login and the admin panel. They run on this computer only
- `my-material/`: samples, older looks and the 3D files. It never goes online
- `store/google-play/`: texts, pictures and answers for the store. It never goes online
- `docs/APP_RELEASE.md`: how to install, update and publish the app
- `docs/APP_ROADMAP.md`: what works in the app and what to build next
- `docs/ASSET_CREDITS.md`: licences
- `docs/V7-reference/`: notes from older versions
