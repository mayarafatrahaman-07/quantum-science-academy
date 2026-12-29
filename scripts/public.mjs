/* Copies only what visitors may see into the folder "public-site", ready to upload to a host.
     npm run public                              uses the address that index.html names
     npm run public -- https://www.example.in    uses this address for link previews, search engines and the sitemap */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiAddress, guard, isPublic, policy } from './public-files.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'public-site'), stop = m => { console.error(m); process.exit(1); };
const named = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/rel="canonical" href="([^"]+)"/)[1], site = (process.argv[2] || named).replace(/\/+$/, '');
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(site)) stop('Write the address like this: npm run public -- https://www.example.in');
if (fs.existsSync(out) && !fs.existsSync(path.join(out, '_headers'))) stop('There is already a folder "public-site" that this command did not make. Move it away first.');
fs.rmSync(out, { recursive: true, force: true });
let count = 0, size = 0, big = ['', 0]; const pages = [];
const walk = parts => { for (const e of fs.readdirSync(path.join(root, ...parts), { withFileTypes: true })) {
  const p = [...parts, e.name]; if (e.isDirectory()) { if (p[0] === 'assets' || p[0] === '.well-known') walk(p); continue; }
  if (!isPublic(p)) continue;
  const from = path.join(root, ...p), to = path.join(out, ...p), bytes = fs.statSync(from).size; fs.mkdirSync(path.dirname(to), { recursive: true });
  if (p.length === 1 && e.name.endsWith('.html')) fs.writeFileSync(to, page(e.name, fs.readFileSync(from, 'utf8'))); else fs.copyFileSync(from, to);
  count++; size += bytes; if (bytes > big[1]) big = [p.join('/'), bytes];
} };
// link previews (WhatsApp, Facebook) and search engines need whole addresses
const page = (name, html) => {
  html = html.replace(/(property="og:image" content=")(?!https?:)\/?/g, `$1${site}/`); if (/name="robots" content="noindex/.test(html)) return html;
  const address = site + '/' + (name === 'index.html' ? '' : name); pages.push(address);
  html = html.replace(/\n?<link rel="canonical"[^>]*>/, '').replace(/\n?<meta property="og:url"[^>]*>/, '');
  return html.replace(/<link rel="icon"/, `<link rel="canonical" href="${address}">\n<meta property="og:url" content="${address}">\n<link rel="icon"`);
};
walk([]);
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `  <url><loc>${p}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
// Cloudflare Pages and Netlify read this file. They ignore a line that is longer than 2,000 letters.
const made = fs.readdirSync(out).filter(f => f.endsWith('.html')).map(f => fs.readFileSync(path.join(out, f), 'utf8'));
const rules = { ...guard, 'Strict-Transport-Security': 'max-age=31536000', 'Content-Security-Policy': policy(made, apiAddress(fs.readFileSync(path.join(out, 'assets/js/qsa-config.js'), 'utf8'))) };
for (const [k, v] of Object.entries(rules)) if (k.length + v.length > 1990) stop(`The line "${k}" for _headers is too long (${k.length + v.length} letters). Move a script out of the pages into a file.`);
fs.writeFileSync(path.join(out, '_headers'), `/*\n${Object.entries(rules).map(([k, v]) => `  ${k}: ${v}\n`).join('')}/assets/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/js/vendor/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
console.log(`Ready: public-site (${count} files, ${(size / 1048576).toFixed(1)} MB, biggest file ${big[0]} ${(big[1] / 1048576).toFixed(1)} MB) for ${site}`);
