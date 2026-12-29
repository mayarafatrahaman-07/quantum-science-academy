# Quantum Science Academy — Developer Upgrade

## v5 repair addendum
- Quantum AI now has an active chat interface, subject chooser, suggested prompts, image attachment, and clear-chat action. Real model answers require a server-side OpenAI key in `server/.env`; no key is included.
- Mobile navigation is available on the primary public pages; FAQ panels open by click or keyboard; course cards link directly to WB Board, JEE and NEET details.
- The Study Studio timer and local flashcards now handle completion and browser-storage errors safely.
- See `DEVELOPER-AUDIT-REPAIR-v5.md` for code checks, browser checks and limitations.

## Original v4 release notes (historical)

## Included
- Shared light/dark theme preference across all HTML pages (stored locally on the device).
- One theme control per page; a control is added to pages that did not have one.
- Floating WhatsApp action repositioned with safe-area spacing and a higher stacking layer so it does not sit under the scroll-progress strip.
- Six subject faculty cards on the home and faculty pages. Unverified teacher names, photos, qualifications and experience claims have not been invented.
- Fee structure section added from the supplied academy poster: 1–6 subjects ₹500/₹900/₹1,300/₹1,600/₹1,800/₹2,000; Science subjects ₹1,600; Bengali + English ₹500; class start date 10 October 2026.
- Quantum AI chat was intentionally left unavailable in the supplied v4 archive. That placeholder has been replaced in this repair; provider credentials still need owner setup.

## Important validation note
HTML local asset references and JavaScript syntax were checked. The project has not been run against your live Firebase project, hosting account, real WhatsApp recipient, or production domain from this environment. Those integrations require your configuration and a browser/device acceptance test before public launch.
