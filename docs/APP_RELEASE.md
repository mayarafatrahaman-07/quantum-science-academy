# The QSA app: install, update, Google Play

Checked on 30 December 2026. Prices and rules change, so read the official page again before you pay.

## 1. What the app is

The website is also the app. A student opens the address once and installs it from the browser. It gets its own icon ("QSA"), opens without the browser's bar and works without internet. The same version runs on Android, iPhone, Windows and Mac. Nobody needs an APK file.

The address today: https://quantum-science-academy.pages.dev

## 2. How a student installs it

| Device | Steps |
|---|---|
| Android | Open the address in Chrome. Tap the three dots, then "Install and create shortcut" or "Add to Home screen", then "Install" |
| iPhone | Open the address in Safari. Tap Share, then "Add to Home Screen", then "Add" |
| Computer | Open the address in Chrome or Edge. Click the install icon at the right end of the address bar, then "Install" |

Text for WhatsApp:

```
QSA study app: practice tests, formulas and labs for Class XI and XII, JEE and NEET. No account needed.

Android: open the link in Chrome, tap the three dots, then "Add to Home screen" and "Install".
iPhone: open the link in Safari, tap Share, then "Add to Home Screen".

https://quantum-science-academy.pages.dev/download-app.html
```

If the link opens inside WhatsApp, tap the three dots there and choose "Open in Chrome".

**Decide the final address before you send this to all students.** An installed app and its saved results belong to one address. After a move to your own name, students install the app again and their old results stay behind.

## 3. How to publish a new version

1. Change the files and put a new number in `CACHE_NAME` at the top of `service-worker.js`.
2. Run these two commands in the project folder:

```powershell
npm.cmd run check
npm.cmd run public -- https://quantum-science-academy.pages.dev
```

3. Make one ZIP of everything inside `public-site`. Never use the whole project folder: it holds private files.
4. In Cloudflare open Workers & Pages, the project `quantum-science-academy`, "Create deployment", choose the ZIP and press Deploy.

Installed apps update by themselves the next time they are opened with internet. Saved results and notes stay.

To go back, open the same project in Cloudflare and choose the older deployment.

## 4. Google Play

Not needed for installing, but students and parents can then find the app in the store. Everything you type or upload is ready in `store/google-play/`: `LISTING.md` has the texts and answers, and the pictures are beside it.

1. **Final address first.** The store package is made for one address.
2. **Open a developer account** at play.google.com/console. It costs $25 once. The owner must be 18 or older, and Google may ask for an ID.

| Account | Good to know |
|---|---|
| Personal | Google shows your legal name, country and an email. Before the app can go public, at least 12 people must test it for 14 days in a row, then Google checks it, usually within 7 days |
| Organisation | Google shows the academy's legal name, address, email and phone. It needs a D-U-N-S number, which is free and can take up to 30 days. The page about the 12 testers speaks only of personal accounts |

3. **Make the package.** pwabuilder.com makes it from the address, without an account. Choose Android and download the ZIP. Google asks new apps to target Android 16 (API level 36). If the Play Console says the package is too old, make it again there.
4. **Keep two files from that ZIP secret:** `signing.keystore` and `signing-key-info.txt`. Without them you cannot send updates easily, and with them somebody else could. Save two copies outside this project. Never send them on WhatsApp, never put them into git, on the website or in a ZIP you share.
5. **Upload the `.aab` file** and fill in the listing from `LISTING.md`.
6. **Connect the app with the website.** In the Play Console copy the SHA-256 value of the app signing key into `assetlinks.json` (it is in the same ZIP). Put that file into a folder named `.well-known` in this project and publish a new version of the website. Without it, the app shows a browser bar at the top. To test it, open the address with `/.well-known/assetlinks.json` at the end.
7. **Test, then release.** After that, write the store link into `assets/js/qsa-config.js` and publish the website again. The button "Get it on Google Play" then appears by itself on Android phones.

New content reaches the store app through the website. A new package is only needed when the name, icon or address changes, or when Google asks for a newer Android version.

## 5. Windows, Mac and iPhone stores

- **Microsoft Store:** opening an account is free, and pwabuilder.com makes this package too. It is optional, because Chrome and Edge install the app today.
- **Apple App Store:** $99 every year, and Apple asks for more than a website in a wrapper. Installing from Safari costs nothing. Leave this for later.

## 6. Privacy

The page `privacy.html` makes promises in the academy's name. Read it before it goes online and keep to it:

- Callback details are used only to call back, and messages only to answer them.
- No advertising and no tracking program.
- Whoever asks can see, correct or delete what the academy holds about them.
- Quantum AI: not under 13, and with a parent's agreement from 13 to 17.

Change the page before you switch on any of these: Student Login, a callback service, payments, Cloudflare Web Analytics, or notifications. For Google Play, change the answers in `LISTING.md` too. An app with accounts must also offer to delete the account, in the app and on the website.

India's data protection law counts everybody under 18 as a child. It asks for a parent's provable consent and forbids tracking children. A commentary (dpdpa.com) expects these duties from 13 May 2027. Ask someone qualified to check the page.

## 7. What was tested

On this computer, in phone and computer size, on a copy that behaves like Cloudflare Pages. After the upload on 30 December 2026, installing and working without internet were tested again on the live address, and all pages were opened there:

- Chrome accepts the website for installing, with the right name, icons and four shortcuts.
- The change from the version that is online now to the new one: the app updates and saved results stay.
- Without internet, every study page opens with its pictures. The film in Concept Lab stays a still picture.
- On a very weak line, the first page shows after about 3 seconds and the next ones at once.
- If the host has a fault, the app shows its saved pages.

Not tested, because this computer cannot do it:

- [ ] A real Android phone, best a cheap or older one: install, open, take a test, switch the internet off, open it again
- [ ] A real iPhone: the same, and the opening film
- [ ] Chrome keeps the saved results when the phone runs out of space. The app asks for this, but the browser decides

## Sources

Read on 30 December 2026. Google Play: [account and fee](https://support.google.com/googleplay/android-developer/answer/6112435), [testing for personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465), [what Google shows publicly](https://support.google.com/googleplay/android-developer/answer/13628312), [target Android version](https://support.google.com/googleplay/android-developer/answer/11926878), [listing](https://support.google.com/googleplay/android-developer/answer/9859152), [pictures](https://support.google.com/googleplay/android-developer/answer/9866151), [data safety](https://support.google.com/googleplay/android-developer/answer/10787469). [Apple Developer Program](https://developer.apple.com/programs/).
