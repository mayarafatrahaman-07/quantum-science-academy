import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'index.html', 'about.html', 'courses.html', 'course-catalog.html', 'contact.html',
  'faculty.html', 'learning-hub.html', 'login.html', 'practice-test.html',
  'quantum-ai.html', 'study-studio.html', 'wb-class-xi.html', 'download-app.html'
];
const htmlFiles = fs.readdirSync(root).filter(name => name.endsWith('.html')).sort();
const fail = [];
const pass = message => console.log(`PASS ${message}`);
const problem = message => { console.error(`FAIL ${message}`); fail.push(message); };

for (const file of required) {
  if (fs.existsSync(path.join(root, file))) pass(`required page: ${file}`);
  else problem(`missing required page: ${file}`);
}

for (const file of ['assets/css/style.css', 'assets/css/qsa-global-release.css', 'assets/js/app.js', 'assets/js/qsa-experience.js', 'assets/images/logo/logo.svg', 'manifest.webmanifest']) {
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
  if (!html.includes('assets/js/qsa-experience.js')) problem(`${name}: V12 quick access script is not included`);
  if (!html.includes('assets/css/qsa-global-release.css')) problem(`${name}: V12 design system is not included`);
}
pass(`checked ${htmlFiles.length} HTML pages and their local references`);

const serviceWorker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
if (/qsa-shell-v12-/.test(serviceWorker) && serviceWorker.includes('/assets/js/qsa-experience.js')) pass('V12 service-worker cache includes quick access');
else problem('V12 service-worker cache version or quick access entry is missing');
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
if (fs.existsSync(path.join(root, 'assets/js/practice-bank.js'))) pass('original practice bank is included');
else problem('practice bank is missing');

if (fail.length) {
  console.error(`${fail.length} check(s) failed`);
  process.exitCode = 1;
} else {
  console.log('All QSA V12 package checks passed');
}
