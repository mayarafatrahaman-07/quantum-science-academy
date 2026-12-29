// The shared top and bottom of every page. Website pages use header.html and footer.html, the study app uses app-header.html and app-footer.html.
// Edit a file in scripts/shell, then run: npm run shell
import fs from 'node:fs';
const read = n => fs.readFileSync(new URL(`./shell/${n}.html`, import.meta.url), 'utf8').trim().replace(/\r\n/g, '\n');
const parts = Object.fromEntries(['header', 'app-header', 'footer', 'app-footer'].map(n => [n, read(n)])), root = new URL('../', import.meta.url);
// pages without a tab of their own light up the tab they belong to
const tab = { 'subject.html': 'app.html', 'concept-lab.html': 'learning-hub.html', 'formula-vault.html': 'learning-hub.html', 'study-studio.html': 'learning-hub.html', 'wb-class-xi.html': 'learning-hub.html', 'course-catalog.html': 'learning-hub.html' };
let changed = 0; const missing = [];
for (const page of fs.readdirSync(root).filter(f => f.endsWith('.html')).sort()) {
  const url = new URL(page, root), before = fs.readFileSync(url, 'utf8'); let html = before; const found = [];
  for (const [name, part] of Object.entries(parts)) {
    const marker = new RegExp(`(<!-- shell:${name}[^>]*-->)[\\s\\S]*?(<!-- /shell:${name} -->)`);
    if (!marker.test(html)) continue;
    found.push(name);
    let block = part.replaceAll(`href="${page}"`, `href="${page}" aria-current="page"`);
    if (tab[page] && name === 'app-header') block = block.replace(/(<nav class="tabs"[\s\S]*)/, m => m.replace(`href="${tab[page]}"`, `href="${tab[page]}" aria-current="true"`));
    // these two pages can be shown at any address, so their links must start at the site root
    if (page === 'offline.html' || page === '404.html') block = block.replace(/(href|src)="(?!#|\/|https?:|tel:|mailto:)/g, '$1="/');
    html = html.replace(marker, (_, a, b) => `${a}\n${block}\n${b}`);
  }
  for (const need of ['header', 'footer']) if (!found.some(n => n.endsWith(need))) missing.push(`${page} (${need})`);
  if (html !== before) { fs.writeFileSync(url, html); changed++; }
}
console.log(`Header and footer written: ${changed} page(s) changed.`);
if (missing.length) { console.error('No shell marker in: ' + missing.join(', ')); process.exitCode = 1; }
