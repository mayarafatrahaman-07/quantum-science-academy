import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'index.html', 'about.html', 'callback.html', 'concept-lab.html', 'contact.html',
  'course-catalog.html', 'courses.html', 'download-app.html', 'faculty.html',
  'formula-vault.html', 'learning-hub.html', 'login.html', 'offline.html',
  'performance.html', 'practice-test.html', 'quantum-ai.html', 'study-studio.html', 'wb-class-xi.html'
];
const originalPages = required.filter(name => !['concept-lab.html', 'formula-vault.html'].includes(name));
const htmlFiles = fs.readdirSync(root).filter(name => name.endsWith('.html')).sort();
const fail = [];
const pass = message => console.log(`PASS ${message}`);
const problem = message => { console.error(`FAIL ${message}`); fail.push(message); };

for (const file of required) {
  if (fs.existsSync(path.join(root, file))) pass(`required page: ${file}`);
  else problem(`missing required page: ${file}`);
}

for (const file of ['assets/css/style.css', 'assets/css/qsa-global-release.css', 'assets/css/qsa-3d.css', 'assets/css/qsa-cinematic-entry.css', 'assets/css/qsa-phase2-tools.css', 'assets/css/qsa-phase2-dashboard.css', 'assets/css/qsa-phase2-recall.css', 'assets/js/app.js', 'assets/js/qsa-experience.js', 'assets/js/qsa-3d.js', 'assets/js/qsa-cinematic-entry.js', 'assets/js/qsa-modern-motion.js', 'assets/js/concept-lab.js', 'assets/js/formula-vault.js', 'assets/js/study-stats.js', 'assets/images/logo/logo.svg', 'assets/images/hero/qsa-earth-blue-marble-2k.jpg', 'manifest.webmanifest']) {
  if (fs.existsSync(path.join(root, file))) pass(`required asset: ${file}`);
  else problem(`missing required asset: ${file}`);
}

const localRef = /\b(?:src|href)\s*=\s*(["'])(.*?)\1/gi;
for (const name of htmlFiles) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  const ids = new Set([...html.matchAll(/\bid\s*=\s*(["'])(.*?)\1/gi)].map(match => match[2]));
  const anchors = new Set([...html.matchAll(/<a\b[^>]*\bname\s*=\s*(["'])(.*?)\1/gi)].map(match => match[2]));
  for (const match of html.matchAll(localRef)) {
    const raw = match[2].trim();
    if (!raw || /^(?:#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) {
      if (raw.startsWith('#') && raw.length > 1 && !ids.has(decodeURIComponent(raw.slice(1))) && !anchors.has(decodeURIComponent(raw.slice(1)))) {
        problem(`${name}: missing fragment target ${raw}`);
      }
      continue;
    }
    const hashAt = raw.indexOf('#');
    const queryAt = raw.indexOf('?');
    const stops = [hashAt, queryAt].filter(index => index >= 0);
    const cut = stops.length ? Math.min(...stops) : raw.length;
    const pathname = decodeURIComponent(raw.slice(0, cut));
    const fragment = hashAt >= 0 ? decodeURIComponent(raw.slice(hashAt + 1).split('?')[0]) : '';
    if (!pathname) {
      if (fragment && !ids.has(fragment) && !anchors.has(fragment)) problem(`${name}: missing fragment target #${fragment}`);
      continue;
    }
    const target = path.resolve(root, pathname.replace(/^[/\\]+/, ''));
    const relative = path.relative(root, target);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      problem(`${name}: local reference escapes package: ${raw}`);
      continue;
    }
    if (!fs.existsSync(target)) {
      problem(`${name}: missing local reference ${raw}`);
      continue;
    }
    if (fragment && target.endsWith('.html')) {
      const destination = fs.readFileSync(target, 'utf8');
      const destIds = new Set([...destination.matchAll(/\bid\s*=\s*(["'])(.*?)\1/gi)].map(item => item[2]));
      const destAnchors = new Set([...destination.matchAll(/<a\b[^>]*\bname\s*=\s*(["'])(.*?)\1/gi)].map(item => item[2]));
      if (!destIds.has(fragment) && !destAnchors.has(fragment)) problem(`${name}: ${raw} points to a missing section`);
    }
  }
  if (!html.includes('assets/js/qsa-experience.js')) problem(`${name}: quick access script is not included`);
  if (!html.includes('assets/css/qsa-global-release.css')) problem(`${name}: shared design system is not included`);
}
if (originalPages.length === 16 && originalPages.every(name => htmlFiles.includes(name))) pass('all 16 original HTML pages are preserved');
else problem('original 16-page set is incomplete');
pass(`checked ${htmlFiles.length} HTML pages and their local references`);

const serviceWorker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
if (/qsa-shell-v13-phase2-/.test(serviceWorker) && serviceWorker.includes('/assets/js/qsa-experience.js')) pass('Phase 2 service-worker cache includes quick access');
else problem('Phase 2 service-worker cache version or quick access entry is missing');
const coreMatch = serviceWorker.match(/const CORE = \[([\s\S]*?)\];/);
if (coreMatch) {
  const coreFiles = [...coreMatch[1].matchAll(/'([^']+)'/g)].map(match => match[1]);
  for (const file of coreFiles) {
    const localFile = path.join(root, file.replace(/^\/+/, ''));
    if (!fs.existsSync(localFile)) problem(`service-worker precache file is missing: ${file}`);
  }
  if (!fail.length) pass(`service-worker precache assets: ${coreFiles.length} present`);
} else problem('service-worker CORE list is missing');

const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (/<title>[^<]+<\/title>/i.test(homepage)) pass('homepage title');
else problem('homepage title is missing');
for (const asset of ['three.js/r128/three.min.js', 'gsap@3.12.5/dist/gsap.min.js', 'gsap@3.12.5/dist/ScrollTrigger.min.js', 'lenis@1.1.18/dist/lenis.min.js']) {
  if (homepage.includes(asset)) pass(`homepage motion library: ${asset}`);
  else problem(`homepage motion library is missing: ${asset}`);
}
if (/\bid=["']qsa-webgl-stage["']/.test(homepage)) pass('homepage 3D stage hook');
else problem('homepage 3D stage hook is missing');
if (homepage.includes('assets/js/qsa-cinematic-entry.js') && homepage.includes('assets/css/qsa-cinematic-entry.css')) pass('homepage continuous quantum flight entry');
else problem('homepage cinematic entry assets are missing');
const cinematicCode = fs.readFileSync(path.join(root, 'assets/js/qsa-cinematic-entry.js'), 'utf8');
const threeCode = fs.readFileSync(path.join(root, 'assets/js/qsa-3d.js'), 'utf8');
if (cinematicCode.includes('qsa-entry-flight-seen-v2') && threeCode.includes('startCinematic') && threeCode.includes('endCinematic') && threeCode.includes('qsa-earth-blue-marble-2k.jpg')) pass('cinematic entry uses one Three.js canvas and local Earth texture');
else problem('cinematic entry performance hooks or local Earth texture are missing');
for (const id of ['home', 'features', 'courses', 'fee-structure', 'faculty', 'results', 'testimonials', 'faq', 'callback-cta', 'scholarship', 'sponsors', 'sponsorList', 'wall', 'year', 'toast', 'qsa-concept-preview']) {
  if (new RegExp(`\\bid=["']${id}["']`).test(homepage)) pass(`homepage section hook: #${id}`);
  else problem(`homepage section hook is missing: #${id}`);
}
for (const [page, ids] of Object.entries({
  'concept-lab.html': ['projectileCanvas', 'launchAngle', 'rangeStat', 'atomElement', 'electronConfiguration', 'waveCanvas'],
  'formula-vault.html': ['vaultPathway', 'vaultSubject', 'recallMode', 'startDrill', 'drillClock'],
  'practice-test.html': ['showHint', 'questionHintPanel', 'retryMistakes']
})) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  for (const id of ids) if (!new RegExp(`\\bid=["']${id}["']`).test(html)) problem(`${page}: interactive hook is missing: #${id}`);
}
const practiceCode = fs.readFileSync(path.join(root, 'assets/js/practice-test.js'), 'utf8');
if (practiceCode.includes('qsa-mistake-notebook-v1') && practiceCode.includes('recordMistake')) pass('wrong-answer notebook key and retry logic');
else problem('wrong-answer notebook storage or retry logic is missing');
const statsCode = fs.readFileSync(path.join(root, 'assets/js/study-stats.js'), 'utf8');
if (statsCode.includes('qsa-study-attempts-v1') && statsCode.includes('qsa-study-studio-v2') && statsCode.includes('days:days')) pass('streak, XP and heatmap use the two requested local keys');
else problem('local activity stats do not use both requested keys');
if (fs.existsSync(path.join(root, 'assets/js/practice-bank.js'))) pass('original practice bank is included');
else problem('practice bank is missing');
const navCode = fs.readFileSync(path.join(root, 'assets/js/qsa-enhancements.js'), 'utf8');
if (navCode.includes('nav-tool-group') && navCode.includes('concept-lab.html') && navCode.includes('formula-vault.html') && navCode.includes('aria-expanded')) pass('responsive Study Tools menu includes Concept Lab and Formula Vault');
else problem('responsive Study Tools menu or Phase 2 links are missing');

if (fail.length) {
  console.error(`${fail.length} check(s) failed`);
  process.exitCode = 1;
} else {
  console.log('All QSA V13 Phase 2 package checks passed');
}
