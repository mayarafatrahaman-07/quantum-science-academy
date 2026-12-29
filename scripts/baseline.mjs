/* Lists every page, section, element ID, internal link and browser-storage key in the site.
   node scripts/baseline.mjs --save    writes docs/baseline.json (do this before a redesign)
   node scripts/baseline.mjs           compares the site with docs/baseline.json and reports anything missing */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'docs', 'baseline.json');
const uniq = list => [...new Set(list)].sort();
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const matches = (source, re) => [...source.matchAll(re)].map(m => m[1]);

function internal(href) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#$)/i.test(href)) return null;
  return href.replace(/^\.?\//, '').replace(/&amp;/g, '&') || 'index.html';
}

function readPage(name) {
  const html = fs.readFileSync(path.join(root, name), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  return {
    title: text((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || ''),
    ids: uniq(matches(html, /<[a-z][^>]*?\sid="([^"]+)"/gi)),
    sections: uniq([...html.matchAll(/<section\b([^>]*)>/gi)].map(m => {
      const get = a => (m[1].match(new RegExp(`\\s${a}="([^"]*)"`, 'i')) || [])[1];
      return get('id') ? '#' + get('id') : get('aria-label') || '.' + (get('class') || 'section').split(/\s+/)[0];
    })),
    sectionNames: uniq([...html.matchAll(/<section\b([^>]*)>/gi)].flatMap(m => { // every name a section has, so one that got an id later still counts as kept
      const get = a => (m[1].match(new RegExp(`\\s${a}="([^"]*)"`, 'i')) || [])[1];
      return [get('id') && '#' + get('id'), get('aria-label'), ...(get('class') || 'section').split(/\s+/).map(c => '.' + c)].filter(Boolean);
    })),
    headings: uniq([...html.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map(m => text(m[1])).filter(Boolean)),
    links: uniq(matches(html, /<a\b[^>]*?\shref="([^"]*)"/gi).map(internal).filter(Boolean)),
    controls: uniq([...html.matchAll(/<(?:input|select|textarea|button)\b[^>]*?\sname="([^"]+)"/gi)].map(m => m[1]))
  };
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

function inventory() {
  const pages = fs.readdirSync(root).filter(f => f.endsWith('.html')).sort();
  const scripts = walk(path.join(root, 'assets', 'js')).filter(f => f.endsWith('.js') && !f.includes(`${path.sep}vendor${path.sep}`));
  const source = [...scripts, ...pages.map(p => path.join(root, p))].map(f => fs.readFileSync(f, 'utf8')).join('\n');
  const key = '["\'`]([a-z][\\w-]*)["\'`]';
  return {
    pages: Object.fromEntries(pages.map(p => [p, readPage(p)])),
    scriptLinks: uniq(matches(scripts.map(f => fs.readFileSync(f, 'utf8')).join('\n'), /["'`]((?:\.\.\/)?[\w/-]+\.html(?:#[\w-]+)?)["'`]/g).map(internal).filter(Boolean)),
    localStorage: uniq([
      ...matches(source, new RegExp(`(?:localStorage|storage)\\s*\\.\\s*(?:getItem|setItem|removeItem|get|set)\\(\\s*${key}`, 'g')),
      ...matches(source, new RegExp(`\\b(?:[A-Z_]*KEY|key)\\s*=\\s*${key}`, 'g')),
      ...matches(source, /\bget\(\s*["'`](qsa-[\w-]+)["'`]/g)
    ]),
    sessionStorage: uniq(matches(source, new RegExp(`sessionStorage\\s*\\.\\s*(?:getItem|setItem|removeItem)\\(\\s*${key}`, 'g')))
  };
}

/* Headings that were reworded on purpose. The old one counts as kept when the new one is on the same page. */
const changed = {
  'Quantum': 'Quantum Science Academy', // the name beside the logo used to be split in two
  /* V15: every page opens with its own short name, the same word as in the menu */
  'Subject coverage, without invented faculty profiles.': 'Faculty',
  'Building The Future Of Smart Education': 'About us', // the old heading is the line below it
  'See the law move': 'Concept Lab',
  'Choose a path, then take the next study step.': 'Course navigator',
  'Choose the programme that matches your goal.': 'Courses',
  'Download the QSA app': 'Get the app',
  'Recall it, then reveal it': 'Formula Vault',
  'One place to find your next study step.': 'Learn',
  'Practise, review and understand.': 'Practice tests',
  'Subject-wise practice workspace': 'Class XI Science'
};
/* Taken out because the owner asked for it. 29 December 2026: the formula drawing board and the sponsorship part of the homepage. 30 December 2026: Quantum AI became one simple chat, without the globe, the subject boxes and their links. */
const removed = { 'index.html': ['concept', 'qsaScratch', 'scholarship', 'sponsorList', 'sponsors', '#concept', 'Scholarship and performance', 'Scholarship and sponsored seats', 'Supported by', 'Two waves add up. Same phase grows them, opposite phase cancels them.'], 'quantum-ai.html': ['course-catalog.html', 'study-studio.html', 'What would you like to understand?'] };
/* Switched off because the owner asked for it. 30 December 2026: Student Login. The full page waits in this folder, so it is that page that must still have everything. */
const waiting = { 'login.html': 'my-material/login-when-ready/login.html' };
const now = inventory();
if (process.argv.includes('--save')) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(now, null, 2) + '\n');
  const all = Object.values(now.pages);
  const sum = k => all.reduce((n, p) => n + p[k].length, 0);
  console.log(`Saved docs/baseline.json: ${all.length} pages, ${sum('sections')} sections, ${sum('ids')} IDs, ${sum('links')} internal links, ${now.localStorage.length} localStorage keys`);
} else {
  const before = JSON.parse(fs.readFileSync(file, 'utf8'));
  let missing = 0;
  const report = (where, what, list) => list.forEach(x => { missing++; console.error(`MISSING ${where}: ${what} ${x}`); });
  for (const [name, old] of Object.entries(before.pages)) {
    let page = now.pages[name];
    if (!page) { report(name, 'page', [name]); continue; }
    if (waiting[name]) { const kept = fs.existsSync(path.join(root, waiting[name])); console.log(`Switched off on request: ${name}. ${kept ? 'The full page is kept in' : 'Not compared, because this copy of the project does not have'} ${waiting[name]}`); if (!kept) continue; page = readPage(waiting[name]); }
    const out = new Set(removed[name]);
    for (const k of ['ids', 'sections', 'links', 'controls']) report(name, k, old[k].filter(x => !page[k === 'sections' ? 'sectionNames' : k].includes(x) && !page[k].includes(x) && !out.has(x)));
    /* A heading counts as kept when every word is there in the same order. Only the sign between words may differ (a dot sign, a comma, a full stop). */
    const words = x => x.replace(/[\s·|,.]+/g, ' ').trim(), kept = new Set(page.headings.map(words));
    report(name, 'heading', old.headings.filter(x => !out.has(x) && !kept.has(words(x)) && !(changed[x] && kept.has(words(changed[x])))));
    if (out.size) console.log(`Taken out on request on ${name}: ${[...out].join(', ')}`);
    for (const x of old.headings) if (!page.headings.includes(x) && kept.has(words(x))) console.log(`Same words, different separator on ${name}: ${x}`);
  }
  /* A key that moved from sessionStorage to localStorage still exists. */
  /* A script link that is gone only counts when its page really existed. Dead links are listed, not counted. */
  const gone = before.scriptLinks.filter(x => !now.scriptLinks.includes(x)), real = x => fs.existsSync(path.join(root, x.split('#')[0].replace(/^\.\.\//, '')));
  gone.filter(x => !real(x)).forEach(x => console.log(`Dead link replaced in scripts: ${x} (this page has never existed in the project)`));
  report('scripts', 'link', gone.filter(real));
  report('scripts', 'localStorage key', before.localStorage.filter(x => !now.localStorage.includes(x)));
  report('scripts', 'sessionStorage key', before.sessionStorage.filter(x => !now.sessionStorage.includes(x) && !now.localStorage.includes(x)));
  console.log(missing ? `${missing} item(s) missing compared with docs/baseline.json` : `Nothing missing compared with docs/baseline.json (${Object.keys(before.pages).length} pages)`);
  process.exitCode = missing ? 1 : 0;
}
