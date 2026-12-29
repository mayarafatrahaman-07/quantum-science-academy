/* Try the accounts on this computer: node accounts/local.mjs, then open http://localhost:8010/sign-in.html
   Everybody here is made up, "Google" is a stand-in, and the data is gone when the program stops. It never listens to other computers. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import worker from './worker.mjs';
import { guard, isPublic } from '../scripts/public-files.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');

/* Node's SQLite with the few D1 commands that worker.mjs uses. A batch is one transaction, as on Cloudflare. */
export const database = (file = ':memory:') => {
  const db = new DatabaseSync(file); db.exec(fs.readFileSync(path.join(here, 'schema.sql'), 'utf8'));
  const run = (sql, v) => { const s = db.prepare(sql); if (/^\s*SELECT/i.test(sql)) return { results: s.all(...v).map(r => ({ ...r })), meta: { changes: 0 } }; return { results: [], meta: { changes: Number(s.run(...v).changes) } }; };
  const make = (sql, v = []) => ({ sql, v, bind: (...x) => make(sql, x), first: async () => run(sql, v).results[0] ?? null, all: async () => run(sql, v), run: async () => run(sql, v) });
  return { raw: db, prepare: sql => make(sql), batch: async list => { db.exec('BEGIN'); try { const r = list.map(s => run(s.sql, s.v)); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
};
/* A stand-in for Google that signs notes with its own key. */
export const madeUpGoogle = async (clientId = 'made-up') => {
  const kind = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, pair = await crypto.subtle.generateKey(kind, true, ['sign', 'verify']);
  const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'local' }, b64 = x => Buffer.from(x).toString('base64url');
  const sign = async (who, head = {}) => { const now = Math.floor(Date.now() / 1000), text = [{ alg: 'RS256', kid: 'local', typ: 'JWT', ...head }, { iss: 'https://accounts.google.com', aud: clientId, iat: now, exp: now + 3600, email_verified: true, ...who }].map(x => b64(JSON.stringify(x))).join('.'); return text + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(text))); };
  return { keys: () => [jwk], sign };
};
const people = [
  ['admin', 'Test Admin'], ['asha', 'Asha (made up)'], ['rahim', 'Rahim (made up)'], ['mitali', 'Mitali (made up)'], ['teacher', 'Test Teacher'], ['stranger', 'A stranger']
].map(([id, name]) => ({ sub: 'made-up-' + id, name, email: `qsa.test.${id}@gmail.com` }));

/* An example to look at: Asha is in the NEET batch, Rahim in the JEE batch, Test Teacher teaches NEET. Mitali and the stranger are new. */
const example = db => {
  const day = n => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10), now = Date.now(), add = (table, ...v) => db.prepare(`INSERT INTO ${table} VALUES (${v.map(() => '?').join(', ')})`).run(...v);
  const person = (id, name, kind, adult, phone, consent, role) => add('people', id, 'made-up-' + id, `qsa.test.${id}@gmail.com`, name, kind, adult, phone, consent, role, 'approved', 1, now);
  person('asha', 'Asha (made up)', 'NEET', 0, '9876543210', 'form', 'student'); person('rahim', 'Rahim (made up)', 'JEE', 1, '9876500000', null, 'student'); person('teacher', 'Test Teacher', 'Staff', 1, null, null, 'teacher');
  add('batches', 'neet', 'NEET example', 'NEET', 'Physics,Chemistry,Biology', day(-60), day(120), 1); add('batches', 'jee', 'JEE example', 'JEE', 'Physics,Chemistry,Mathematics', day(-30), day(200), 1); add('batches', 'old', 'Old WB Board example', 'WB Board', 'Mathematics,English,Bengali', day(-300), day(-20), 1);
  add('students', 'neet', 'asha', null); add('students', 'old', 'asha', null); add('students', 'jee', 'rahim', null); add('teachers', 'neet', 'teacher');
  // classmates who cannot sign in, so that a test has something to compare with
  for (const [id, name] of [['bina', 'Bina (made up)'], ['chandan', 'Chandan (made up)'], ['dipa', 'Dipa (made up)'], ['ershad', 'Ershad (made up)']]) { person(id, name, 'NEET', 1, '9876500001', null, 'student'); add('students', 'neet', id, null); }
  const words = 'This is only an example. It shows that a student of this batch can open the note, and nobody else.\n\nSign in as Test Teacher to add your own notes.';
  for (const [id, title, subject, batch, chapter] of [['neet-1', 'Example note for NEET', 'Biology', 'neet', '1. The cell'], ['neet-2', 'Second example note for NEET', 'Physics', 'neet', '1. Motion in a line'], ['neet-3', 'Third example note for NEET', 'Physics', 'neet', '2. Laws of motion'], ['jee-1', 'Example note for JEE', 'Mathematics', 'jee', '1. Sets'], ['old-1', 'Example note of the old batch', 'English', 'old', '']]) { add('notes', id, title, subject, words, null, chapter, ''); add('note_batches', id, batch); }
  const q = (q, o, a, w) => ({ q, o, a, w }), motion = [q('A bus goes 60 km in 2 hours. What is its average speed?', ['20 km/h', '30 km/h', '60 km/h', '120 km/h'], 1, 'Speed is distance divided by time: 60 km / 2 h = 30 km/h.'), q('Which of these is a vector?', ['Mass', 'Time', 'Velocity', 'Speed'], 2, 'Velocity has a size and a direction. The others have only a size.'), q('A stone starts from rest and gains 10 m/s every second. How fast is it after 3 s?', ['3 m/s', '10 m/s', '13 m/s', '30 m/s'], 3, 'v = u + at = 0 + 10 x 3 = 30 m/s.'), q('What does the slope of a distance and time graph show?', ['Speed', 'Force', 'Mass', 'Energy'], 0, 'The slope is distance divided by time, and that is speed.')];
  const cell = [q('Which part of the cell holds most of its DNA?', ['Cell wall', 'Nucleus', 'Ribosome', 'Vacuole'], 1, 'In plant and animal cells most of the DNA is in the nucleus.'), q('Which of these does an animal cell not have?', ['Cell wall', 'Nucleus', 'Cytoplasm', 'Cell membrane'], 0, 'Plant cells have a cell wall. Animal cells do not.'), q('Where are proteins made?', ['Vacuole', 'Ribosome', 'Cell wall', 'Lysosome'], 1, 'Ribosomes join amino acids to make proteins.')];
  const test = (id, title, subject, chapter, kind, first, last, list) => add('tests', id, 'neet', title, subject, kind === 'practice' ? 240 : 10, 4, -1, day(first), day(last), JSON.stringify(list), chapter, kind, '', ''), tried = (id, who, ago, answers) => add('tries', id, who, now - ago * 864e5, now - ago * 864e5 + 6e5, now - ago * 864e5 + 4e5, JSON.stringify(answers));
  test('t-old', 'Example test: motion', 'Physics', '1. Motion in a line', 'test', -9, -7, motion); test('t-cell', 'Example test: the cell', 'Biology', '1. The cell', 'test', -4, -2, cell); test('t-now', 'Example test: write me', 'Physics', '1. Motion in a line', 'test', 0, 3, motion); test('t-soon', 'Example test: opens soon', 'Biology', '1. The cell', 'test', 5, 6, cell); test('p-1', 'Example practice: the cell', 'Biology', '1. The cell', 'practice', -1, 30, cell);
  tried('t-old', 'asha', 8, { 0: 1, 1: 3, 2: 3 }); tried('t-old', 'bina', 8, { 0: 1, 1: 2, 2: 3, 3: 0 }); tried('t-old', 'chandan', 8, { 0: 1, 1: 3, 2: 0 }); tried('t-old', 'dipa', 8, { 0: 1, 1: 2 }); tried('t-cell', 'asha', 3, { 0: 1, 1: 0, 2: 0 }); tried('t-cell', 'bina', 3, { 0: 1, 1: 1, 2: 1 }); tried('t-cell', 'ershad', 3, { 0: 1 });
  let n = 0; for (const [d, list] of [[1, ['Physics', 'Chemistry']], [2, ['Biology']], [3, ['Chemistry', 'Physics']], [4, ['Biology', 'Physics']], [5, ['Chemistry']], [6, ['Physics', 'Biology']]]) list.forEach((s, i) => add('classes', 'c' + ++n, 'neet', d, ['16:00', '17:45'][i], ['17:30', '19:15'][i], s, 'teacher', 'Room 1', ''));
  add('notices', 'n1', 'neet', 'teacher', 'This is an example notice. Please bring your physics copy on Friday.', now - 36e5 * 5, '[]'); add('notices', 'n2', 'neet', 'teacher', 'Example poll: which chapter should we revise on Saturday?', now - 36e5 * 2, JSON.stringify(['Motion in a line', 'Laws of motion', 'The cell'])); add('votes', 'n2', 'bina', 0); add('votes', 'n2', 'dipa', 2);
  [['Unit of force', 'Newton (N)'], ['v = u + at: what is u?', 'The speed at the start'], ['Slope of a distance and time graph', 'Speed']].forEach((c, i) => add('cards', 'k' + i, 'neet', 'Physics', '1. Motion in a line', ...c)); [['Powerhouse of the cell', 'Mitochondrion'], ['Where proteins are made', 'Ribosome']].forEach((c, i) => add('cards', 'b' + i, 'neet', 'Biology', '1. The cell', ...c));
  for (let i = 24; i > 0; i--) { const d = day(-i); if (new Date(d + 'T12:00Z').getUTCDay()) for (const [k, who] of ['asha', 'bina', 'chandan', 'dipa', 'ershad'].entries()) add('attendance', 'neet', who, d, (i * 7 + k * 5) % 11 > 1 ? 1 : 0); }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const DB = database(); if (!process.env.EMPTY) example(DB.raw);
  const google = await madeUpGoogle(), port = Number(process.env.PORT) || 8010, types = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', webm: 'video/webm', mp4: 'video/mp4', webmanifest: 'application/manifest+json' };
  const file = p => { const parts = p.split('/').filter(Boolean); return parts.length === 1 && fs.existsSync(path.join(here, 'pages', path.basename(p))) ? path.join(here, 'pages', path.basename(p)) : isPublic(parts) ? path.join(root, ...parts) : ''; };
  const env = {
    DB, GOOGLE_CLIENT_ID: 'made-up', OWNER_EMAILS: 'qsa.test.admin@gmail.com', googleKeys: google.keys,
    ASSETS: { fetch: async request => {
      const url = new URL(request.url), p = decodeURIComponent(url.pathname);
      if (p === '/local/people') return Response.json(people.map(({ name, email }, i) => ({ i, name, email })));
      if (p === '/local/sign') { const who = people[url.searchParams.get('i')]; return who ? Response.json({ credential: await google.sign({ ...who, nonce: url.searchParams.get('nonce') }) }) : new Response('', { status: 404 }); }
      const from = p === '/local/google.js' ? path.join(here, 'made-up-google.js') : file(p === '/' ? '/sign-in.html' : p);
      if (!from || !fs.existsSync(from) || !fs.statSync(from).isFile()) return new Response('Not found', { status: 404 });
      return new Response(fs.readFileSync(from), { headers: { 'Content-Type': types[from.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-store', ...guard,
        'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; media-src 'self' blob:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'" } });
    } }
  };
  http.createServer(async (req, res) => {
    try {
      const host = req.headers.host; if (host !== `localhost:${port}`) { res.writeHead(421); return res.end('Open http://localhost:' + port); }
      const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > 2e6) { res.writeHead(413); return res.end(); } parts.push(c); }
      const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      const a = await worker.fetch(new Request(`http://${host}${req.url}`, { method: req.method, headers, body: parts.length ? Buffer.concat(parts) : undefined }), env);
      const out = Object.fromEntries(a.headers); if (a.headers.getSetCookie().length) out['set-cookie'] = a.headers.getSetCookie(); res.writeHead(a.status, out); res.end(Buffer.from(await a.arrayBuffer()));
    } catch (e) { console.error(e.message); if (!res.headersSent) res.writeHead(500); res.end(); }
  }).listen(port, '127.0.0.1', () => console.log(`Accounts, made-up people only: http://localhost:${port}/sign-in.html`));
}
