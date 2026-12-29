# Asset credits

Everything version 15 shows, where it comes from, and why QSA may use it on a business website.
No stock photos, stock videos or downloaded 3D models are used. Everything on the pages was made for QSA, except what is listed under "From others": the fonts, the icons, the libraries and the pictures of the Earth in the opening film.

## Made for QSA

| Asset | Files | How it was made |
|---|---|---|
| QSA logo "One wave", favicon and app icons | `assets/images/logo/qsa-*`. In the header and footer it is drawn inside the page | Drawn for QSA as simple shapes. The academy chose it on 29 December 2026. |
| Picture for shared links | `assets/images/logo/share.jpg` | The same logo, modelled and rendered in Blender for QSA. |
| The walk: entrance, classroom, laboratory, library and desk | `assets/images/walk/` | Modelled and rendered in Blender for QSA. |
| The centre in the evening, on the About page | `assets/images/centre/` | Modelled and rendered in Blender for QSA. |
| Objects at the top of the pages and for the six subjects | `assets/images/objects/`, `assets/images/study/` | Modelled and rendered in Blender for QSA, once for dark and once for light mode. The paper, dials and screens on them were drawn for this project. |
| App screens | `assets/images/app/`, `assets/images/app/dark/` | Screenshots of this site's own pages in the installed app, 30 December 2026. |
| Icons of the app's four shortcuts | `assets/images/logo/shortcut-*` | Drawn for QSA from the site's own line icons. |
| Pictures for Google Play | `store/google-play/` | The QSA icon, screenshots of the app, and a wide picture made from the logo and the app's own 3D objects. |
| Prism film | `assets/videos/prism*` | Modelled and rendered in Blender for QSA. |
| Opening film, from the universe to the atom | `assets/videos/universe*` | Made for QSA. Our own scripts calculate the galaxy, the clouds and the atom. The town and the centre were modelled and rendered in Blender. The Earth uses two NASA maps, see below. The words over the film are text on the page. The scripts are in `my-material/intro-film/source/`. |

The rooms, the building and the objects are a 3D design, not photos of the centre. The footer of the website says so, and so does the opening film while the town is in view. The phone and the books copy no real brand.

Blender (GNU GPL) is only the tool. Pictures and films made with it belong to the person who made them, also for business use: https://www.blender.org/about/license/

Before the logo goes on signboards and printed papers, please have someone check that no other academy in India has registered a similar one. The letters "QSA" are also used by a study centre in the United States.

## From others

| Asset | Licence | Source |
|---|---|---|
| Anek Latin and Anek Bangla by Ek Type, `assets/fonts/` | SIL Open Font License 1.1. The text is in `assets/fonts/OFL.txt`. | https://github.com/EkType/Anek |
| Inter by The Inter Project Authors, `assets/fonts/inter-black.woff2`. Only the basic letters in the heaviest weight, for the words over the opening film. | SIL Open Font License 1.1. The text is in `assets/fonts/OFL.txt`. | https://github.com/rsms/inter |
| Instrument Serif by The Instrument Serif Project Authors, `assets/fonts/instrument-serif-italic.woff2`. Only the basic letters, for the same words. | SIL Open Font License 1.1. The text is in `assets/fonts/OFL.txt`. | https://github.com/Instrument/instrument-serif |
| The Earth in the opening film. Day side: Blue Marble Next Generation with topography and bathymetry, December 2004. Night side: Black Marble 2016. | NASA pictures are normally not under copyright in the United States and may be used on websites. NASA must be named as the source, and nothing may suggest that NASA supports the academy or its courses. The footer of the website names NASA Earth Observatory, as NASA asks. No NASA logo is used. | https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/ and https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/. Rules, read on 30 December 2026: https://www.nasa.gov/nasa-brand-center/images-and-media/ |
| Icons: Font Awesome Free 6.7.2 by Fonticons, `assets/css/qsa-icons.css` | CC BY 4.0. The credit is at the top of the file. | https://fontawesome.com/license/free |
| Three.js 0.184.0, `assets/js/vendor/three-0.184.0/` | MIT. The notice is in the folder. Kept with the older 3D opening; no page loads it now. | https://threejs.org |
| DNA atom positions: PDB entry 1BNA, `assets/js/scene/dna-data.js` | CC0, free for any use. Drew, H. R. et al. (1981), PNAS 78, 2179-2183. Kept with the older 3D opening. | https://www.rcsb.org/structure/1BNA |

## Science used as facts

| Fact | Used in |
|---|---|
| Refraction of SF10 flint glass at each colour (Sellmeier formula, Schott catalogue) | Prism film. Red bends least and violet most, by the real amounts. |
| Colour of each wavelength (fit by Wyman, Sloan and Shirley, 2013) | Colours of the spectrum in the prism film. |
| Electron cloud of a hydrogen atom in the state n = 4, l = 2, m = 0, drawn from its equation. Blue and amber show the two signs of the wave. | The atom in the opening film. |
| City lights at night, seen by satellite in 2016 (NASA) | The Earth in the opening film. |

The galaxy in the opening film is calculated. It does not show one particular galaxy.

## Older files

These stay in the project from earlier versions, but no page uses them:

- the first 3D opening: `assets/js/scene/`, `assets/js/qsa-opening.js`, `assets/images/scene/`, `assets/videos/opening*` and `assets/videos/phone*`
- the older logos: `logo.svg`, `app-icon-*`, `logo-full*`, `wordmark*` and `door-start.webp` in `assets/images/logo/`
- `assets/videos/hero.mp4`, `assets/videos/campus.mp4`, the drawings in `assets/images/about`, `faculty`, `hero` and `students`, and the earlier style sheets and scripts

The atom logo (`logo-full*`) and the glass sign (`wordmark*`) came from the academy on 28 December 2026. Both originals carry the small star that some AI image tools add.
