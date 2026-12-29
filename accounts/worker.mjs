/* The accounts server: Google sign-in, waiting list, approval, roles and the log.
   It runs on Cloudflare (as _worker.js) and on this computer (local.mjs). Settings:
     DB                the D1 database made with schema.sql
     GOOGLE_CLIENT_ID  the public ID of the academy's Google sign-in
     OWNER_EMAILS      the admins' Google addresses, separated by commas (keep it as a secret)
   Every request is checked here again. A page only shows things; it never decides anything. */
const HOUR = 3600e3, DAY = 24 * HOUR, WAITING_LIMIT = 300, PAGE = 50;
export const EXAMS = ['WB Board', 'NEET', 'JEE', 'Foundation'], SUBJECTS = ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Bengali'];
export const CLASSES = ['Class 9', 'Class 10', 'Class 11 Science', 'Class 12 Science', 'NEET', 'JEE', 'Other', 'Staff'];
const SESSION = '__Host-qsa', NONCE = '__Host-qsa-nonce';

const reply = (status, data, cookies = []) => {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(JSON.stringify(data), { status, headers });
};
class Refuse extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
const no = (status, code, message) => { throw new Refuse(status, code, message); };

const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const sha = async text => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const cookie = (name, value, seconds, site = 'Lax') => `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=${site}; Max-Age=${seconds}`;
const anyCookie = (request, name) => { for (const part of (request.headers.get('Cookie') || '').split(';')) { const at = part.indexOf('='); if (part.slice(0, at).trim() === name) return part.slice(at + 1).trim(); } return ''; };
const readCookie = (request, name) => { const value = anyCookie(request, name); return /^[0-9a-f]{64}$/.test(value) ? value : ''; };

/* ---- Google ---- */
const unpack = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
let kept = { until: 0, keys: [] };
const googleKeys = async () => {
  if (kept.until > Date.now()) return kept.keys;
  const answer = await fetch('https://www.googleapis.com/oauth2/v3/certs'); if (!answer.ok) throw new Error('Google keys: ' + answer.status);
  const age = Number((answer.headers.get('Cache-Control') || '').match(/max-age=(\d+)/)?.[1] || 300);
  kept = { until: Date.now() + Math.min(age, 86400) * 1000, keys: (await answer.json()).keys }; return kept.keys;
};
/* Google's signed note says who signed in. Every line of it is checked, or anybody could write one. */
const checkGoogle = async (note, env, nonce) => {
  const bad = () => no(401, 'SIGN_IN_FAILED', 'Google sign-in did not work. Please try again.');
  if (typeof note !== 'string' || note.length > 4096 || !nonce) bad();
  const parts = note.split('.'); if (parts.length !== 3) bad();
  let head, who, sign; try { [head, who] = parts.slice(0, 2).map(p => JSON.parse(new TextDecoder().decode(unpack(p)))); sign = unpack(parts[2]); } catch { bad(); }
  if (!head || !who || head.alg !== 'RS256') bad();
  // env.googleKeys is a function only in local.mjs and the tests. A setting on Cloudflare is always text, so it can never stand in for Google there.
  const keys = await (typeof env.googleKeys === 'function' ? env.googleKeys() : googleKeys()), jwk = keys.find(k => k.kid === head.kid && k.kty === 'RSA'); if (!jwk) bad();
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sign, new TextEncoder().encode(parts[0] + '.' + parts[1]))) bad();
  const now = Date.now() / 1000;
  if (!env.GOOGLE_CLIENT_ID || who.aud !== env.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(who.iss)) bad();
  if (!(who.exp > now) || !(who.iat < now + 300) || who.nonce !== await sha(nonce)) bad();
  if (typeof who.sub !== 'string' || !who.sub || typeof who.email !== 'string' || who.email_verified !== true) bad();
  return who;
};

/* ---- People ---- */
/* An admin is somebody whose address is in OWNER_EMAILS. No button, page or database line can make one. Only addresses that Google itself runs
   (Gmail) count: for another address Google cannot promise that it still belongs to the same person. */
const isOwner = (env, email) => /@gmail\.com$/i.test(email) && String(env.OWNER_EMAILS || '').toLowerCase().split(',').map(x => x.trim()).includes(email.toLowerCase());
const roleOf = (env, p) => isOwner(env, p.email) ? 'admin' : p.role;
const statusOf = (env, p) => isOwner(env, p.email) ? 'approved' : p.status;
const mine = (env, p) => ({ name: p.name, email: p.email, class: p.class, adult: p.adult === null ? null : !!p.adult, parentPhone: p.parent_phone, role: roleOf(env, p), status: statusOf(env, p) });
const signedIn = async (request, env) => {
  const token = readCookie(request, SESSION); if (!token) no(401, 'SIGN_IN', 'Please sign in.');
  const p = await env.DB.prepare('SELECT p.*, s.hash AS session, s.started FROM sessions s JOIN people p ON p.id = s.person WHERE s.hash = ? AND s.ends > ?').bind(await sha(token), Date.now()).first();
  if (!p) no(401, 'SIGN_IN', 'Please sign in.');
  // staff see other people's details, so they sign in again after 12 hours
  if (roleOf(env, p) !== 'student' && p.started < Date.now() - 12 * HOUR) no(401, 'SIGN_IN', 'Please sign in again.');
  return p;
};
const admin = async (request, env) => { const p = await signedIn(request, env); if (roleOf(env, p) !== 'admin') no(403, 'NOT_ALLOWED', 'Only an admin can open this.'); return p; };
const line = (env, actor, target, what, where = '', values = []) => env.DB.prepare(`INSERT INTO log (at, actor, target, what) SELECT ?, ?, ?, ? ${where}`).bind(Date.now(), actor, target, what, ...values);

const batchLine = (env, actor, batch, what, target = '', where = '', values = []) => env.DB.prepare(`INSERT INTO log (at, actor, target, what, batch) SELECT ?, ?, ?, ?, ? ${where}`).bind(Date.now(), actor, target, what, batch, ...values);

/* Changes come only from our own pages, as JSON. A form on another website cannot send that. */
const own = request => { if (request.headers.get('Origin') !== new URL(request.url).origin) no(403, 'WRONG_PAGE', 'This request did not come from the academy website.'); };
const body = async (request, most = 8192) => {
  own(request);
  if (!/^application\/json\b/i.test(request.headers.get('Content-Type') || '')) no(415, 'WRONG_FORM', 'Wrong kind of request.');
  if (Number(request.headers.get('Content-Length') || 0) > most) no(413, 'TOO_LONG', 'That is too long.');
  const text = await request.text(); if (text.length > most) no(413, 'TOO_LONG', 'That is too long.');
  let data; try { data = JSON.parse(text); } catch { } if (!data || typeof data !== 'object' || Array.isArray(data)) no(400, 'WRONG_FORM', 'Wrong kind of request.'); return data;
};
const clean = (value, most) => typeof value === 'string' ? value.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, m => /^[\u200c\u200d]+$/.test(m) ? m : ' ').replace(/\s+/g, ' ').trim().slice(0, most) : '';

/* ---- Batches ---- */
const today = () => new Date(Date.now() + 5.5 * HOUR).toISOString().slice(0, 10); // the day in India
const isDay = d => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const show = b => ({ id: b.id, name: b.name, exam: b.exam, subjects: b.subjects.split(','), first: b.first, last: b.last, state: b.first > today() ? 'soon' : b.last < today() ? 'over' : 'open' });
/* The one place that decides whose batches are open. Everything inside a batch must ask here, at every request:
   approved? in this batch? between the first and the last day? A teacher has no days, only their own batches. An admin opens all. */
const openBatches = (env, p) => {
  if (statusOf(env, p) !== 'approved') return { sql: 'SELECT id FROM batches WHERE 0', values: [] };
  const role = roleOf(env, p), day = today();
  if (role === 'admin') return { sql: 'SELECT id FROM batches', values: [] };
  if (role === 'teacher') return { sql: 'SELECT batch FROM teachers WHERE person = ?', values: [p.id] };
  return { sql: 'SELECT b.id FROM students s JOIN batches b ON b.id = s.batch WHERE s.person = ? AND b.first <= ? AND b.last >= ? AND (s.last IS NULL OR s.last >= ?)', values: [p.id, day, day, day] };
};
/* May this person teach in this batch? The answer comes from openBatches, like everything else. */
const teaches = async (env, p, batch) => {
  if (roleOf(env, p) === 'student' || statusOf(env, p) !== 'approved') no(403, 'NOT_ALLOWED', 'Only teachers can do this.');
  const open = openBatches(env, p); return (typeof batch === 'string' && await env.DB.prepare(`SELECT * FROM batches WHERE id = ? AND id IN (${open.sql})`).bind(batch, ...open.values).first()) || no(404, 'NO_BATCH', 'This is not one of your batches.');
};
/* Long text keeps its lines, but no hidden signs. */
const long = (value, most) => typeof value === 'string' ? value.replace(/\r\n?/g, '\n').normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, most) : '';
const subjectOf = (d, batch) => batch.subjects.split(',').includes(d.subject) ? d.subject : no(400, 'SUBJECT', 'Please choose a subject of this batch.');
/* A file that this person has just uploaded and that nothing holds yet. */
const looseFile = async (env, p, id, picture) => { if (!id) return null; const f = typeof id === 'string' && await env.DB.prepare('SELECT id, type FROM files WHERE id = ? AND person = ? AND used = 0').bind(id, p.id).first(); if (!f || (picture && f.type === 'application/pdf')) no(400, 'FILE', 'Please choose the file again.'); return f.id; };
const hold = (env, id) => env.DB.prepare('UPDATE files SET used = 1 WHERE id = ?').bind(id);
const kindOf = b => { const s = String.fromCharCode(...b.slice(0, 12)); return s.startsWith('%PDF-') ? 'application/pdf' : s.startsWith('\xff\xd8\xff') ? 'image/jpeg' : s.startsWith('\x89PNG\r\n\x1a\n') ? 'image/png' : s.startsWith('RIFF') && s.slice(8) === 'WEBP' ? 'image/webp' : ''; };

/* ---- Tests ---- */
const testForm = (d, batch) => {
  const kind = d.kind === 'practice' ? 'practice' : 'test', title = clean(d.title, 80), minutes = kind === 'practice' ? 240 : Number(d.minutes); if (title.length < 2) no(400, 'TITLE', 'Please give the test a name.');
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) no(400, 'MINUTES', 'Please choose from 1 to 240 minutes.');
  const marks = { '4-1': [4, -1], '1-0': [1, 0], '2-0': [2, 0] }[d.marks]; if (!marks) no(400, 'MARKS', 'Please choose the marks.');
  if (!isDay(d.first)) no(400, 'FIRST', 'Please choose the first day.'); if (!isDay(d.last) || d.last < d.first) no(400, 'LAST', 'Please choose a last day that is not before the first day.');
  if (d.first < batch.first || d.last > batch.last) no(400, d.first < batch.first ? 'FIRST' : 'LAST', "The test's days are outside the batch's days.");
  if (!Array.isArray(d.questions) || !d.questions.length || d.questions.length > 100) no(400, 'QUESTIONS', 'A test needs from 1 to 100 questions.');
  const questions = d.questions.map((x, i) => { const bad = m => no(400, 'QUESTION_' + (i + 1), `Question ${i + 1}: ${m}`), q = long(x?.q, 1500), o = Array.isArray(x?.o) && x.o.length === 4 ? x.o.map(y => long(y, 300)) : []; if (!q) bad('please write the question.'); if (o.length !== 4 || o.some(y => !y)) bad('please write all four answers.'); if (new Set(o).size !== 4) bad('two answers are the same.'); if (![0, 1, 2, 3].includes(x.a)) bad('please mark the right answer.'); return { q, o, a: x.a, w: long(x.w, 1500) }; });
  return [title, subjectOf(d, batch), minutes, ...marks, d.first, d.last, JSON.stringify(questions), clean(d.chapter, 80), kind, kind === 'practice' ? clean(d.source, 40) : ''];
};
/* Marks need only t.rights (see schema.sql), never the questions. "answers" is read once by whoever calls. */
const mark = (t, a) => { const q = [...t.rights], out = { right: 0, wrong: 0, empty: 0 }; q.forEach((x, i) => { if (a[i] === undefined) out.empty++; else if (a[i] === Number(x)) out.right++; else out.wrong++; }); return { ...out, score: out.right * t.right_marks + out.wrong * t.wrong_marks, total: q.length * t.right_marks }; };
/* The columns of a test for lists and marks: everything but the questions, which are long. */
const LIGHT = 'id, batch, title, subject, minutes, right_marks, wrong_marks, first, last, chapter, kind, source, rights', light = LIGHT.split(', ').map(x => 't.' + x).join(', ');
const over = r => !!r.finished || Date.now() > r.ends;
/* When may this student see the right answers? In a practice as soon as it is finished, in a test when nobody can write it any more. */
const shown = (t, r) => t.last < today() || (t.kind === 'practice' && !!r && over(r));
const testInfo = t => ({ id: t.id, kind: t.kind, title: t.title, chapter: t.chapter, source: t.source, subject: t.subject, minutes: t.minutes, marks: `${t.right_marks}${t.wrong_marks || '-0'}`, first: t.first, last: t.last, state: t.first > today() ? 'soon' : t.last < today() ? 'over' : 'open' });
/* A test that is open for this person's batches, or the same "not there" for everything else. */
const oneTest = async (env, p, id, columns = '*') => { const open = openBatches(env, p); return (typeof id === 'string' && await env.DB.prepare(`SELECT ${columns} FROM tests WHERE id = ? AND batch IN (${open.sql})`).bind(id, ...open.values).first()) || no(404, 'NOT_OPEN', 'This test is not open for you.'); };
const myTry = (env, p, t) => env.DB.prepare('SELECT * FROM tries WHERE test = ? AND person = ?').bind(t.id, p.id).first();
const student = async (request, env) => { const p = await signedIn(request, env); if (roleOf(env, p) !== 'student') no(403, 'NOT_ALLOWED', 'Only students can do this.'); return p; };
const answersOf = (d, count) => { const out = {}; if (!d.answers || typeof d.answers !== 'object') no(400, 'WRONG_FORM', 'Wrong kind of request.'); for (const [k, v] of Object.entries(d.answers)) if (/^\d{1,3}$/.test(k) && k < count && [0, 1, 2, 3].includes(v)) out[Number(k)] = v; return JSON.stringify(out); };

/* ---- Doubts ---- */
const oneDoubt = async (env, p, id) => { const open = openBatches(env, p); return (typeof id === 'string' && await env.DB.prepare(`SELECT d.*, a.name, b.name AS batch_name FROM doubts d JOIN people a ON a.id = d.person JOIN batches b ON b.id = d.batch WHERE d.id = ? AND d.batch IN (${open.sql}) AND (? OR d.person = ?)`).bind(id, ...open.values, roleOf(env, p) === 'student' ? 0 : 1, p.id).first()) || no(404, 'NOT_OPEN', 'This doubt is not open for you.'); };
const tooMany = async (env, p, table, most) => { const { n } = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE person = ? AND at > ?`).bind(p.id, Date.now() - DAY).first(); if (n >= most) no(429, 'TOO_MANY', 'That is enough for one day. Please go on tomorrow.'); };
const addLine = (env, p, doubt, text, file) => env.DB.prepare('INSERT INTO lines (doubt, person, staff, text, file, at) VALUES (?, ?, ?, ?, ?, ?)').bind(doubt, p.id, roleOf(env, p) === 'student' ? 0 : 1, text, file, Date.now());

/* Single questions out of many tests: [[test, number], ...]. Only the caller knows whether the student may see them. */
const questionsOf = async (env, list) => list.length ? (await env.DB.prepare("SELECT json_extract(t.questions, '$[' || json_extract(w.value, '$[1]') || ']') AS x FROM json_each(?) w JOIN tests t ON t.id = json_extract(w.value, '$[0]') ORDER BY w.key").bind(JSON.stringify(list)).all()).results.map(r => JSON.parse(r.x)) : [];
/* Everything about one student in one batch: the student's own page, and the report for the parents. */
const progressOf = async (env, b, person, book = true) => {
  const [tries, learned, days] = await env.DB.batch([env.DB.prepare(`SELECT ${light}, r.started, r.ends, r.finished, r.answers FROM tries r JOIN tests t ON t.id = r.test WHERE r.person = ? AND t.batch = ? ORDER BY r.started`).bind(person, b.id), env.DB.prepare('SELECT test, question FROM learned WHERE person = ?').bind(person), env.DB.prepare('SELECT day, here FROM attendance WHERE person = ? AND batch = ? ORDER BY day').bind(person, b.id)]);
  const done = tries.results.filter(over).map(t => { const a = JSON.parse(t.answers); return { ...t, a, sum: mark(t, a) }; }), known = new Set(learned.results.map(x => x.test + ' ' + x.question)), subjects = b.subjects.split(',').map(subject => { const sum = { subject, right: 0, wrong: 0, empty: 0 }; for (const t of done) if (t.subject === subject) { sum.right += t.sum.right; sum.wrong += t.sum.wrong; sum.empty += t.sum.empty; } return sum; });
  const wrong = book ? done.filter(t => shown(t, t)).flatMap(t => [...t.rights].map((x, i) => ({ t, i, a: Number(x), mine: t.a[i] })).filter(x => x.mine !== undefined && x.mine !== x.a && !known.has(t.id + ' ' + x.i))).reverse().slice(0, 100) : [];
  const texts = await questionsOf(env, wrong.map(x => [x.t.id, x.i])), mistakes = wrong.map(({ t, i, mine }, n) => ({ test: t.id, i, title: t.title, subject: t.subject, chapter: t.chapter, ...texts[n], mine }));
  return { batch: { id: b.id, name: b.name }, tests: done.filter(t => t.kind === 'test').map(t => ({ id: t.id, title: t.title, subject: t.subject, at: t.started, ...t.sum })), subjects, attendance: days.results.map(x => ({ day: x.day, here: !!x.here })), mistakes };
};
/* The tests whose right answers this student may see already. */
const openTests = async (env, p, b) => { const { results } = await env.DB.prepare(`SELECT ${light}, r.started, r.ends, r.finished FROM tests t LEFT JOIN tries r ON r.test = t.id AND r.person = ? WHERE t.batch = ? AND t.first <= ?`).bind(p.id, b.id, today()).all(); return results.filter(t => shown(t, t.started ? t : null)); };
const savedOf = async (env, p) => (await env.DB.prepare("SELECT thing, question FROM marks WHERE person = ? AND kind = 'saved' AND question >= 0").bind(p.id).all()).results;
const openBatch = async (env, p, id) => { const open = openBatches(env, p); return (typeof id === 'string' && await env.DB.prepare(`SELECT * FROM batches WHERE id = ? AND id IN (${open.sql})`).bind(id, ...open.values).first()) || no(404, 'NO_BATCH', 'This is not one of your open batches.'); };
/* Live classes run on a service that the teacher already uses. Only these addresses are allowed. */
const liveLink = value => { const text = typeof value === 'string' ? value.trim() : ''; if (!text) return ''; let u; try { u = new URL(text); } catch {} if (!u || u.protocol !== 'https:' || u.username || u.port || text.length > 300 || !/^(meet\.google\.com|([\w-]+\.)?zoom\.us|(www\.|m\.)?youtube\.com|youtu\.be)$/.test(u.hostname)) no(400, 'LINK', 'Please paste a Google Meet, Zoom or YouTube link.'); return u.href; };
const later = days => new Date(Date.parse(today()) + days * DAY).toISOString().slice(0, 10);

const batchForm = d => {
  const name = clean(d.name, 60), subjects = Array.isArray(d.subjects) ? SUBJECTS.filter(s => d.subjects.includes(s)) : [];
  if (name.length < 2) no(400, 'NAME', 'Please give the batch a name.');
  if (!EXAMS.includes(d.exam)) no(400, 'EXAM', 'Please choose what this batch prepares for.');
  if (!subjects.length) no(400, 'SUBJECTS', 'Please choose at least one subject.');
  if (!isDay(d.first)) no(400, 'FIRST', 'Please choose the first day.');
  if (!isDay(d.last)) no(400, 'LAST', 'Please choose the last day.');
  if (d.last < d.first) no(400, 'LAST', 'The last day is before the first day.');
  return [name, d.exam, subjects.join(','), d.first, d.last];
};
const oneBatch = async (env, id) => (typeof id === 'string' && await env.DB.prepare('SELECT * FROM batches WHERE id = ?').bind(id).first()) || no(404, 'NO_BATCH', 'This batch is not in the list any more.');

/* Somebody comes in with Google's note. Two ways lead here: the page sends it (popup), or Google does (iPhone). */
const enter = async (env, note, nonce) => {
  const who = await checkGoogle(note, env, nonce), db = env.DB, now = Date.now(), email = who.email.toLowerCase();
  let p = await db.prepare('SELECT * FROM people WHERE google_id = ?').bind(who.sub).first();
  if (!p) {
    const id = random().slice(0, 24), made = await db.prepare(`INSERT INTO people (id, google_id, email, name, joined) SELECT ?, ?, ?, ?, ? WHERE ? OR (SELECT COUNT(*) FROM people WHERE status = 'waiting') < ? ON CONFLICT (google_id) DO NOTHING`)
      .bind(id, who.sub, email, clean(who.name, 80) || 'No name', now, isOwner(env, email) ? 1 : 0, WAITING_LIMIT).run();
    p = await db.prepare('SELECT * FROM people WHERE google_id = ?').bind(who.sub).first();
    if (!p) no(503, 'FULL', 'Too many people are waiting for approval. Please call the academy.');
    if (made.meta.changes) await line(env, id, id, 'joined').run();
  } else if (p.email !== email) { await db.prepare('UPDATE people SET email = ? WHERE id = ?').bind(email, p.id).run(); p.email = email; }
  if (statusOf(env, p) === 'blocked') no(403, 'BLOCKED', 'This account is closed. Please call the academy.');
  const token = random(), life = roleOf(env, p) === 'student' ? 30 * DAY : 12 * HOUR;
  await db.batch([db.prepare('DELETE FROM sessions WHERE ends <= ?').bind(now), db.prepare('INSERT INTO sessions (hash, person, started, ends) VALUES (?, ?, ?, ?)').bind(await sha(token), p.id, now, now + life)]);
  return { me: mine(env, p), cookies: [cookie(SESSION, token, life / 1000), cookie(NONCE, '', 0)] };
};

const routes = {
  'GET /api/auth/start': async (request, env) => {
    if (!env.GOOGLE_CLIENT_ID) no(503, 'NOT_READY', 'Student Login is not open yet.');
    // on the iPhone way Google's page brings the visitor back, and only a cookie with SameSite=None comes along
    const nonce = random(); return reply(200, { clientId: env.GOOGLE_CLIENT_ID, nonce: await sha(nonce) }, [cookie(NONCE, nonce, 600, new URL(request.url).searchParams.get('way') === 'return' ? 'None' : 'Lax')]);
  },
  'POST /api/auth/google': async (request, env) => { const { me, cookies } = await enter(env, (await body(request)).credential, readCookie(request, NONCE)); return reply(200, { me }, cookies); },
  /* iPhones block Google's popup, so there Google's own page sends the note here as a form and the visitor comes back.
     It comes from Google and not from our page. Two things show that this browser really began here: the token that Google's script
     left in a cookie and in the form, and the number inside Google's signed note, which must fit our own cookie. */
  'POST /api/auth/return': async (request, env) => {
    const back = (where, cookies = []) => { const headers = new Headers({ Location: '/sign-in.html' + where, 'Cache-Control': 'no-store' }); for (const c of cookies) headers.append('Set-Cookie', c); return new Response(null, { status: 303, headers }); };
    try {
      const bad = () => no(401, 'SIGN_IN_FAILED', 'Google sign-in did not work. Please try again.');
      if (!/^application\/x-www-form-urlencoded\b/i.test(request.headers.get('Content-Type') || '') || Number(request.headers.get('Content-Length') || 0) > 8192) bad();
      const text = await request.text(); if (text.length > 8192) bad(); const form = new URLSearchParams(text), token = anyCookie(request, 'g_csrf_token'); if (!token || form.get('g_csrf_token') !== token) bad();
      return back('', (await enter(env, form.get('credential'), readCookie(request, NONCE))).cookies);
    } catch (e) { if (!(e instanceof Refuse)) console.error('/api/auth/return', e.message); return back('?error=' + (e instanceof Refuse ? e.code : 'TROUBLE'), [cookie(NONCE, '', 0)]); }
  },
  'POST /api/auth/leave': async (request, env) => {
    await body(request); const token = readCookie(request, SESSION); if (token) await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(await sha(token)).run();
    return reply(200, { ok: true }, [cookie(SESSION, '', 0)]);
  },
  'GET /api/me': async (request, env) => reply(200, { me: mine(env, await signedIn(request, env)) }),
  'POST /api/me/details': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request), name = clean(d.name, 80), phone = String(d.parentPhone || '').replace(/[\s-]/g, '').replace(/^(\+91|0)(?=\d{10}$)/, '');
    if (statusOf(env, p) !== 'waiting') no(409, 'LOCKED', 'Your details are already checked. Please ask the academy to change them.');
    if (name.length < 2) no(400, 'NAME', 'Please write your full name.');
    if (!CLASSES.includes(d.class)) no(400, 'CLASS', 'Please choose your class.');
    if (typeof d.adult !== 'boolean') no(400, 'AGE', 'Please tell us if you are 18 or older.');
    if (d.class === 'Staff' && !d.adult) no(400, 'AGE', 'Staff must be 18 or older.');
    if (d.class !== 'Staff' && !/^[6-9]\d{9}$/.test(phone)) no(400, 'PHONE', "Please write a parent's 10-digit mobile number.");
    // new details need a new look, so an old consent does not count any more
    const done = await env.DB.prepare(`UPDATE people SET name = ?, class = ?, adult = ?, parent_phone = ?, consent = NULL, version = version + 1 WHERE id = ? AND status = 'waiting'`).bind(name, d.class, d.adult ? 1 : 0, d.class === 'Staff' ? null : phone, p.id).run();
    if (!done.meta.changes) no(409, 'LOCKED', 'Your details are already checked. Please ask the academy to change them.');
    return reply(200, { me: mine(env, await signedIn(request, env)) });
  },

  'GET /api/admin/people': async (request, env) => {
    await admin(request, env); const q = new URL(request.url).searchParams, status = q.get('status'), find = clean(q.get('find') || '', 60), from = Math.max(0, parseInt(q.get('from'), 10) || 0), where = [], values = [];
    if (['waiting', 'approved', 'blocked'].includes(status)) { where.push('status = ?'); values.push(status); }
    if (q.get('role') === 'teacher') where.push(`role = 'teacher'`);
    if (find) { where.push(`(name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR parent_phone LIKE ? ESCAPE '\\')`); const like = '%' + find.replace(/[\\%_]/g, '\\$&') + '%'; values.push(like, like, like); }
    const [list, counts] = await env.DB.batch([
      env.DB.prepare(`SELECT * FROM people ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY joined ${status === 'waiting' ? 'ASC' : 'DESC'}, id LIMIT ? OFFSET ?`).bind(...values, PAGE + 1, from),
      env.DB.prepare('SELECT status, role, email, COUNT(*) AS n FROM people GROUP BY status, role, CASE WHEN status = \'waiting\' THEN email END')
    ]);
    const count = { waiting: 0, approved: 0, blocked: 0, teachers: 0 };
    for (const c of counts.results) { if (c.status === 'waiting' && isOwner(env, c.email)) continue; count[c.status] += c.n; if (c.role === 'teacher') count.teachers += c.n; }
    return reply(200, { count, more: list.results.length > PAGE, people: list.results.slice(0, PAGE).filter(p => !(status && isOwner(env, p.email))).map(p => ({ id: p.id, version: p.version, joined: p.joined, consent: p.consent, ...mine(env, p) })) });
  },
  'POST /api/admin/person': async (request, env) => {
    const boss = await admin(request, env), d = await body(request), db = env.DB;
    const p = typeof d.id === 'string' ? await db.prepare('SELECT * FROM people WHERE id = ?').bind(d.id).first() : null; if (!p) no(404, 'NOBODY', 'This person is not in the list any more.');
    if (isOwner(env, p.email)) no(403, 'ADMIN', "An admin's account cannot be changed here.");
    // "seen" is the version the admin looked at. If the student has changed something since then, the admin looks again first.
    if (d.seen !== p.version) no(409, 'CHANGED', 'These details have just changed. Please look again.');
    let set, need, values = [], what = d.do;
    switch (d.do) {
      case 'approve': {
        if (!p.class || p.adult === null) no(409, 'NO_DETAILS', 'This person has not filled in the details yet.');
        if (p.class === 'Staff') no(409, 'STAFF', 'This person asked for a staff account. Use "Make teacher".');
        if (!p.adult && !['form', 'visit', 'call'].includes(d.consent)) no(400, 'CONSENT', "This student is under 18. First write down how the parent agreed.");
        need = 'waiting'; set = `status = 'approved', consent = ?`; values = [p.adult ? null : d.consent]; if (!p.adult) what = 'approve, parent agreed: ' + d.consent; break;
      }
      case 'block': if (p.status === 'blocked') no(409, 'CHANGED', 'This account is already closed.'); need = p.status; set = `status = 'blocked'`; break;
      case 'unblock': need = 'blocked'; set = `status = 'waiting', role = 'student', consent = NULL`; break;
      case 'ask again': need = 'approved'; set = `status = 'waiting', role = 'student', consent = NULL`; break;
      case 'make teacher': if (p.role === 'teacher') no(409, 'CHANGED', 'This person is a teacher already.'); if (p.adult !== 1) no(409, 'AGE', 'A teacher must first say that they are 18 or older.'); if (p.status === 'blocked') no(409, 'CHANGED', 'Open this account first.'); need = p.status; set = `role = 'teacher', status = 'approved'`; break;
      case 'make student': if (p.role !== 'teacher') no(409, 'CHANGED', 'This person is a student already.'); need = p.status; set = `role = 'student', status = 'waiting', class = NULL`; break;
      case 'remove': need = p.status; break;
      default: no(400, 'WRONG_FORM', 'Wrong kind of request.');
    }
    if (p.status !== need) no(409, 'CHANGED', 'This account has just changed. Please look again.');
    // One transaction: the line in the log, then the change. Both look for the same version, so either both happen or none.
    const match = 'FROM people WHERE id = ? AND version = ?', out = db.prepare('DELETE FROM sessions WHERE person = ?').bind(p.id);
    const steps = [line(env, boss.id, p.id, what, match, [p.id, p.version])];
    // somebody who leaves the role or the academy leaves the batches too
    const gone = { remove: ['students', 'teachers'], 'make student': ['teachers'], 'make teacher': ['students'] }[d.do] || [];
    for (const t of gone) steps.push(db.prepare(`DELETE FROM ${t} WHERE person IN (SELECT id ${match})`).bind(p.id, p.version));
    const at = steps.length;
    if (d.do === 'remove') steps.push(db.prepare('DELETE ' + match).bind(p.id, p.version)); else steps.push(db.prepare(`UPDATE people SET ${set}, version = version + 1 WHERE id = ? AND version = ?`).bind(...values, p.id, p.version));
    if (d.do !== 'approve') steps.push(out); // a new role or a closed account counts at once, on every device
    const done = await db.batch(steps); if (!done[at].meta.changes) no(409, 'CHANGED', 'This account has just changed. Please look again.');
    return reply(200, { ok: true });
  },
  'GET /api/batches': async (request, env) => {
    const p = await signedIn(request, env), role = roleOf(env, p); if (statusOf(env, p) !== 'approved') no(403, 'WAIT', 'Your account is not approved yet.');
    const { results } = role === 'admin' ? await env.DB.prepare('SELECT * FROM batches ORDER BY last DESC').all()
      : role === 'teacher' ? await env.DB.prepare('SELECT b.* FROM teachers t JOIN batches b ON b.id = t.batch WHERE t.person = ? ORDER BY b.last DESC').bind(p.id).all()
      : await env.DB.prepare('SELECT b.id, b.name, b.exam, b.subjects, b.first, MIN(b.last, COALESCE(s.last, b.last)) AS last FROM students s JOIN batches b ON b.id = s.batch WHERE s.person = ? ORDER BY last DESC').bind(p.id).all();
    const open = openBatches(env, p), [notes, names, others, tests, tries, doubts, classes, notices, votes, marks, cards] = await env.DB.batch([
      env.DB.prepare(`SELECT nb.batch, n.id, n.title, n.subject, n.chapter, n.video <> '' AS video, (SELECT type FROM files WHERE id = n.file) AS file FROM note_batches nb JOIN notes n ON n.id = nb.note WHERE nb.batch IN (${open.sql}) ORDER BY n.chapter, n.title`).bind(...open.values),
      env.DB.prepare(`SELECT t.batch, a.name, a.id FROM teachers t JOIN people a ON a.id = t.person WHERE t.batch IN (${open.sql}) ORDER BY a.name`).bind(...open.values),
      env.DB.prepare(`SELECT s.batch, a.name FROM students s JOIN people a ON a.id = s.person WHERE ? AND a.status = 'approved' AND s.batch IN (${open.sql}) ORDER BY a.name`).bind(role === 'student' ? 0 : 1, ...open.values),
      env.DB.prepare(`SELECT ${LIGHT} FROM tests WHERE batch IN (${open.sql}) ORDER BY last DESC, title`).bind(...open.values),
      env.DB.prepare('SELECT * FROM tries WHERE person = ?').bind(p.id),
      env.DB.prepare(`SELECT batch, COUNT(*) AS n FROM doubts WHERE waits = ? AND (? OR person = ?) AND batch IN (${open.sql}) GROUP BY batch`).bind(role === 'student' ? 0 : 1, role === 'student' ? 0 : 1, p.id, ...open.values),
      env.DB.prepare(`SELECT c.*, a.name FROM classes c LEFT JOIN teachers t ON t.batch = c.batch AND t.person = c.teacher LEFT JOIN people a ON a.id = t.person WHERE c.batch IN (${open.sql}) ORDER BY c.day, c.start`).bind(...open.values),
      env.DB.prepare(`SELECT n.id, n.batch, n.text, n.at, n.choices, a.name FROM notices n LEFT JOIN people a ON a.id = n.person WHERE n.batch IN (${open.sql}) ORDER BY n.at DESC LIMIT 60`).bind(...open.values),
      env.DB.prepare(`SELECT v.notice, v.choice, COUNT(*) AS n, MAX(v.person = ?) AS mine FROM votes v JOIN notices n ON n.id = v.notice WHERE n.batch IN (${open.sql}) GROUP BY v.notice, v.choice`).bind(p.id, ...open.values),
      env.DB.prepare('SELECT kind, thing FROM marks WHERE person = ? AND question = -1').bind(p.id),
      env.DB.prepare(`SELECT c.batch, COUNT(*) AS n, SUM(d.next IS NULL OR d.next <= ?) AS due FROM cards c LEFT JOIN card_days d ON d.card = c.id AND d.person = ? WHERE c.batch IN (${open.sql}) GROUP BY c.batch`).bind(today(), p.id, ...open.values)
    ]), of = (list, b) => list.results.filter(x => x.batch === b.id);
    const kept = new Set(marks.results.map(m => m.kind + ' ' + m.thing)), has = (kind, id) => kept.has(kind + ' ' + id), poll = (id, choices) => { if (!choices.length) return {}; const got = votes.results.filter(v => v.notice === id), mine = got.find(v => v.mine)?.choice ?? null; return { choices, mine, ...(role !== 'student' || mine !== null ? { count: choices.map((x, i) => got.find(v => v.choice === i)?.n || 0) } : {}) }; }; // a student sees the numbers after voting
    return reply(200, { role, today: today(), batches: results.map(b => ({ ...show(b), notes: of(notes, b).map(({ id, title, subject, chapter, video, file }) => ({ id, title, subject, chapter, video: !!video, file: file === 'application/pdf' ? 'pdf' : file ? 'picture' : '', done: has('done', id), saved: has('saved', id) })), cards: { all: of(cards, b)[0]?.n || 0, due: of(cards, b)[0]?.due || 0 }, classes: of(classes, b).map(({ id, day, start, ends, subject, place, name, link }) => ({ id, day, start, ends, subject, place, link, teacher: name || '' })), notices: of(notices, b).slice(0, 10).map(({ id, text, at, name, choices }) => ({ id, text, at, name: name || 'The academy', ...poll(id, JSON.parse(choices)) })), teachers: of(names, b).map(x => x.name), doubts: of(doubts, b)[0]?.n || 0,
      tests: of(tests, b).map(t => { const r = tries.results.find(x => x.test === t.id); return { ...testInfo(t), questions: t.rights.length, ...(role === 'student' ? { did: r ? over(r) ? 'done' : 'started' : '', ...(r && over(r) ? mark(t, JSON.parse(r.answers)) : {}) } : {}) }; }), ...(role === 'student' ? {} : { students: of(others, b).map(x => x.name), staff: of(names, b).map(({ id, name }) => ({ id, name })) }) })) });
  },
  'GET /api/note': async (request, env) => {
    const p = await signedIn(request, env), open = openBatches(env, p), id = new URL(request.url).searchParams.get('id') || '';
    const n = await env.DB.prepare(`SELECT n.id, n.title, n.subject, n.text, n.chapter, n.video, n.file, (SELECT type FROM files WHERE id = n.file) AS type, (SELECT batch FROM note_batches WHERE note = n.id LIMIT 1) AS batch FROM notes n WHERE n.id = ? AND (? OR EXISTS (SELECT 1 FROM note_batches nb WHERE nb.note = n.id AND nb.batch IN (${open.sql})))`).bind(id, roleOf(env, p) === 'admin' ? 1 : 0, ...open.values).first();
    // the same answer for "not yours" and "not there", so nobody can find out what exists
    if (!n) no(404, 'NOT_OPEN', 'This note is not open for you. It may belong to another batch, or your batch may have ended.');
    const { results: my } = await env.DB.prepare('SELECT kind FROM marks WHERE person = ? AND thing = ? AND question = -1').bind(p.id, id).all(); return reply(200, { note: n, change: roleOf(env, p) !== 'student', done: my.some(m => m.kind === 'done'), saved: my.some(m => m.kind === 'saved') });
  },

  /* a file is as open as the note or the doubt that holds it */
  'GET /api/file': async (request, env) => {
    const p = await signedIn(request, env), open = openBatches(env, p), role = roleOf(env, p), id = new URL(request.url).searchParams.get('id') || '';
    const f = await env.DB.prepare(`SELECT f.type, f.data FROM files f WHERE f.id = ? AND (
      EXISTS (SELECT 1 FROM notes n JOIN note_batches nb ON nb.note = n.id WHERE n.file = f.id AND nb.batch IN (${open.sql})) OR
      EXISTS (SELECT 1 FROM lines l JOIN doubts d ON d.id = l.doubt WHERE l.file = f.id AND d.batch IN (${open.sql}) AND (? OR d.person = ?)))`).bind(id, ...open.values, ...open.values, role === 'student' ? 0 : 1, p.id).first();
    if (!f) no(404, 'NOT_OPEN', 'This file is not open for you.');
    const pdf = f.type === 'application/pdf';
    return new Response(Uint8Array.fromBase64(f.data), { headers: { 'Content-Type': f.type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'Cross-Origin-Resource-Policy': 'same-origin', 'Content-Disposition': pdf ? 'attachment; filename="note.pdf"' : 'inline' } });
  },
  'POST /api/file': async (request, env) => {
    own(request); const p = await signedIn(request, env), open = openBatches(env, p), staff = roleOf(env, p) !== 'student', most = staff ? 1450000 : 800000;
    if (!await env.DB.prepare(`SELECT 1 AS yes FROM (${open.sql}) LIMIT 1`).bind(...open.values).first()) no(403, 'NOT_ALLOWED', 'You need an open batch for this.');
    const big = () => no(413, 'TOO_BIG', staff ? 'This file is too big. The most is 1.45 MB. A PDF can be made smaller, or split into parts.' : 'This picture is too big.');
    if (Number(request.headers.get('Content-Length') || 0) > most) big(); await tooMany(env, p, 'files', staff ? 100 : 20);
    const data = new Uint8Array(await request.arrayBuffer()); if (data.length > most) big(); const type = kindOf(data); // what it is, not what its name says
    if (!type || (!staff && type === 'application/pdf')) no(400, 'FILE', staff ? 'Please choose a PDF or a picture.' : 'Please choose a picture.');
    const id = random().slice(0, 32); await env.DB.batch([env.DB.prepare('DELETE FROM files WHERE used = 0 AND at < ?').bind(Date.now() - DAY), env.DB.prepare('INSERT INTO files (id, person, type, at, data) VALUES (?, ?, ?, ?, ?)').bind(id, p.id, type, Date.now(), data.toBase64())]);
    return reply(200, { id, type });
  },

  'POST /api/teach/note': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request, 60000), db = env.DB;
    let old = null, batch;
    if (d.do === 'add') batch = await teaches(env, p, d.batch);
    else if (d.do === 'change' || d.do === 'remove') {
      if (roleOf(env, p) === 'student') no(403, 'NOT_ALLOWED', 'Only teachers can do this.');
      const { results } = await db.prepare('SELECT n.file, nb.batch FROM notes n JOIN note_batches nb ON nb.note = n.id WHERE n.id = ?').bind(String(d.id)).all(); if (!results.length) no(404, 'NOT_OPEN', 'This note is not there any more.');
      for (const r of results) batch = await teaches(env, p, r.batch); old = results[0]; // a note in two batches needs a teacher of both
    } else no(400, 'WRONG_FORM', 'Wrong kind of request.');
    if (d.do === 'remove') { await db.batch([batchLine(env, p.id, batch.id, 'remove note'), db.prepare('DELETE FROM notes WHERE id = ?').bind(d.id)]); return reply(200, { ok: true }); }
    const title = clean(d.title, 100), text = long(d.text, 20000), subject = subjectOf(d, batch); if (title.length < 2) no(400, 'TITLE', 'Please give the note a title.');
    const same = old && d.file && d.file === old.file, file = same ? old.file : await looseFile(env, p, d.file); const link = typeof d.video === 'string' ? d.video.trim() : '', video = link ? /^(?:https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[\w=&%-]*&)?v=|live\/|shorts\/|embed\/)|youtu\.be\/))?([\w-]{11})(?:[?&#].*)?$/.exec(link)?.[1] || no(400, 'VIDEO', 'Please paste the link of a YouTube video.') : '', chapter = clean(d.chapter, 80);
    if (!text && !file && !video) no(400, 'TEXT', 'Please write something, choose a file or add a video.');
    const id = old ? d.id : random().slice(0, 24);
    await db.batch([...(old ? [db.prepare('UPDATE notes SET title = ?, subject = ?, text = ?, file = ?, chapter = ?, video = ? WHERE id = ?').bind(title, subject, text, file, chapter, video, id)] : [db.prepare('INSERT INTO notes (id, title, subject, text, file, chapter, video) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, title, subject, text, file, chapter, video), db.prepare('INSERT INTO note_batches (note, batch) VALUES (?, ?)').bind(id, batch.id)]), ...(file && !same ? [hold(env, file)] : []), batchLine(env, p.id, batch.id, old ? 'change note' : 'add note')]);
    return reply(200, { id });
  },
  'GET /api/teach/test': async (request, env) => {
    const p = await signedIn(request, env); if (roleOf(env, p) === 'student') no(403, 'NOT_ALLOWED', 'Only teachers can do this.');
    const t = await oneTest(env, p, new URL(request.url).searchParams.get('id')), { results } = await env.DB.prepare('SELECT r.*, a.name FROM tries r JOIN people a ON a.id = r.person WHERE r.test = ? ORDER BY a.name').bind(t.id).all(), questions = JSON.parse(t.questions);
    const done = new Map(results.filter(over).map(r => [r, JSON.parse(r.answers)])), sheets = [...done.values()], wrong = questions.map((x, i) => sheets.filter(a => a[i] !== undefined && a[i] !== x.a).length);
    return reply(200, { test: { ...testInfo(t), batch: t.batch, questions }, locked: results.length > 0, wrong, tries: results.map(r => done.has(r) ? { name: r.name, done: true, ...mark(t, done.get(r)) } : { name: r.name, done: false }) });
  },
  'POST /api/teach/test': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request, 400000), db = env.DB; if (roleOf(env, p) === 'student') no(403, 'NOT_ALLOWED', 'Only teachers can do this.');
    if (d.do === 'make') { const b = await teaches(env, p, d.batch), id = random().slice(0, 24); await db.batch([db.prepare('INSERT INTO tests (id, batch, title, subject, minutes, right_marks, wrong_marks, first, last, questions, chapter, kind, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, b.id, ...testForm(d, b)), batchLine(env, p.id, b.id, 'make test')]); return reply(200, { id }); }
    const t = await oneTest(env, p, d.id), b = await teaches(env, p, t.batch);
    if (d.do === 'remove') { await db.batch([batchLine(env, p.id, b.id, 'remove test'), db.prepare('DELETE FROM tests WHERE id = ?').bind(t.id)]); return reply(200, { ok: true }); }
    if (d.do !== 'change') no(400, 'WRONG_FORM', 'Wrong kind of request.');
    // once a student has begun, the questions stay as they are, or two students would write different tests
    const free = 'NOT EXISTS (SELECT 1 FROM tries WHERE test = ?)', done = await db.batch([batchLine(env, p.id, b.id, 'change test', '', 'WHERE ' + free, [t.id]), db.prepare('UPDATE tests SET title = ?, subject = ?, minutes = ?, right_marks = ?, wrong_marks = ?, first = ?, last = ?, questions = ?, chapter = ?, kind = ?, source = ? WHERE id = ? AND ' + free).bind(...testForm(d, b), t.id, t.id)]);
    if (!done[1].meta.changes) no(409, 'LOCKED', 'A student has already begun this test, so it cannot be changed.'); return reply(200, { id: t.id });
  },

  'GET /api/test': async (request, env) => {
    const p = await student(request, env), t = await oneTest(env, p, new URL(request.url).searchParams.get('id')), r = await myTry(env, p, t), info = { ...testInfo(t), questions: t.rights.length };
    const open = shown(t, r), questions = open ? JSON.parse(t.questions) : [], a = r ? JSON.parse(r.answers) : {}; if (open) info.saved = (await env.DB.prepare("SELECT question FROM marks WHERE person = ? AND kind = 'saved' AND thing = ? AND question >= 0").bind(p.id, t.id).all()).results.map(x => x.question); // see "shown"
    if (!r || !over(r)) return reply(200, { test: info, saved: info.saved || [], did: r ? 'started' : '', ...(open && !r ? { solutions: questions.map(x => ({ ...x, mine: null })) } : {}) });
    let batch; if (t.kind === 'test' && t.last < today()) { const all = (await env.DB.prepare('SELECT answers FROM tries WHERE test = ?').bind(t.id).all()).results.map(x => mark(t, JSON.parse(x.answers)).score), mine = mark(t, a).score; if (all.length > 2) batch = { count: all.length, average: Math.round(all.reduce((x, y) => x + y, 0) / all.length * 10) / 10, best: Math.max(...all), rank: 1 + all.filter(x => x > mine).length }; } // no names, and nothing at all when only two have written
    return reply(200, { test: info, saved: info.saved || [], did: 'done', result: mark(t, a), seconds: Math.round((Math.min(r.finished || r.ends, r.ends) - r.started) / 1000), ...(batch ? { batch } : {}), ...(open ? { solutions: questions.map((x, i) => ({ ...x, mine: a[i] ?? null })) } : {}) });
  },
  // a try never runs past midnight of the last day, because then the solutions open
  'POST /api/test/start': async (request, env) => {
    const p = await student(request, env), t = await oneTest(env, p, (await body(request)).id), now = Date.now(); let r = await myTry(env, p, t);
    if (!r) { if (testInfo(t).state !== 'open') no(409, 'DAYS', t.first > today() ? 'This test is not open yet.' : 'This test has ended.'); await env.DB.prepare('INSERT INTO tries (test, person, started, ends) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(t.id, p.id, now, Math.min(now + (t.kind === 'practice' ? 4e11 : t.minutes * 60000), Date.parse(t.last + 'T23:59:59+05:30'))).run(); r = await myTry(env, p, t); }
    if (over(r)) no(409, 'DONE', 'You have already written this test.');
    return reply(200, { test: testInfo(t), left: r.ends - now, answers: JSON.parse(r.answers), questions: JSON.parse(t.questions).map(({ q, o }) => ({ q, o })) });
  },
  'POST /api/test/save': async (request, env) => {
    const p = await student(request, env), d = await body(request), t = await oneTest(env, p, d.id, LIGHT), answers = answersOf(d, t.rights.length), now = Date.now();
    const done = await env.DB.prepare('UPDATE tries SET answers = ?, finished = ? WHERE test = ? AND person = ? AND finished IS NULL AND ends + 5000 >= ?').bind(answers, d.finish === true ? now : null, t.id, p.id, now).run(); // five seconds for a slow line
    if (!done.meta.changes) no(409, 'DONE', 'The time is over. The answers that were saved before count.'); return reply(200, { ok: true });
  },

  /* the student's own page: marks, subjects, attendance and the mistake book */
  'GET /api/progress': async (request, env) => {
    const p = await student(request, env), open = openBatches(env, p), id = new URL(request.url).searchParams.get('batch') || '';
    const b = await env.DB.prepare(`SELECT * FROM batches WHERE id = ? AND id IN (${open.sql})`).bind(id, ...open.values).first(); if (!b) no(404, 'NO_BATCH', 'This is not one of your open batches.');
    return reply(200, await progressOf(env, b, p.id));
  },
  'POST /api/learned': async (request, env) => {
    const p = await student(request, env), d = await body(request), t = await oneTest(env, p, d.id, LIGHT), r = await myTry(env, p, t); if (!r || !shown(t, r) || !Number.isInteger(d.i) || d.i < 0 || d.i >= t.rights.length) no(400, 'WRONG_FORM', 'Wrong kind of request.');
    await env.DB.prepare('INSERT INTO learned (test, person, question) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(t.id, p.id, d.i).run(); return reply(200, { ok: true });
  },

  /* ---- Timetable, notices and attendance: the teachers of the batch and the admins ---- */
  'POST /api/teach/class': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request), b = await teaches(env, p, d.batch), db = env.DB;
    if (d.do === 'remove') { await db.batch([batchLine(env, p.id, b.id, 'remove class'), db.prepare('DELETE FROM classes WHERE id = ? AND batch = ?').bind(String(d.id), b.id)]); return reply(200, { ok: true }); }
    if (d.do !== 'add') no(400, 'WRONG_FORM', 'Wrong kind of request.'); const time = x => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x), subject = subjectOf(d, b), place = clean(d.place, 60), link = liveLink(d.link);
    if (![0, 1, 2, 3, 4, 5, 6].includes(d.day)) no(400, 'DAY', 'Please choose the day.'); if (!time(d.start)) no(400, 'START', 'Please choose when the class starts.'); if (!time(d.ends) || d.ends <= d.start) no(400, 'ENDS', 'The class must end after it starts.');
    const teacher = d.teacher || null; if (teacher && !await db.prepare('SELECT 1 AS yes FROM teachers WHERE batch = ? AND person = ?').bind(b.id, String(teacher)).first()) no(400, 'TEACHER', 'This teacher is not in the batch.');
    if (await db.prepare('SELECT 1 AS yes FROM classes WHERE batch = ? AND day = ? AND start < ? AND ends > ?').bind(b.id, d.day, d.ends, d.start).first()) no(409, 'CLASH', 'This batch already has a class at that time.');
    const id = random().slice(0, 24); await db.batch([db.prepare('INSERT INTO classes (id, batch, day, start, ends, subject, teacher, place, link) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, b.id, d.day, d.start, d.ends, subject, teacher, place, link), batchLine(env, p.id, b.id, 'add class')]); return reply(200, { id });
  },
  'POST /api/teach/notice': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request), b = await teaches(env, p, d.batch), db = env.DB;
    if (d.do === 'remove') { await db.batch([batchLine(env, p.id, b.id, 'remove notice'), db.prepare('DELETE FROM notices WHERE id = ? AND batch = ?').bind(String(d.id), b.id)]); return reply(200, { ok: true }); }
    if (d.do !== 'add') no(400, 'WRONG_FORM', 'Wrong kind of request.'); const text = long(d.text, 600); if (text.length < 3) no(400, 'TEXT', 'Please write the notice.'); const choices = Array.isArray(d.choices) ? d.choices.map(x => clean(x, 80)).filter(Boolean) : []; if (choices.length === 1 || choices.length > 5 || new Set(choices).size !== choices.length) no(400, 'CHOICES', 'A poll needs from two to five different answers.');
    const id = random().slice(0, 24); await db.batch([db.prepare('INSERT INTO notices (id, batch, person, text, at, choices) VALUES (?, ?, ?, ?, ?, ?)').bind(id, b.id, p.id, text, Date.now(), JSON.stringify(choices)), batchLine(env, p.id, b.id, 'add notice')]); return reply(200, { id });
  },
  'POST /api/teach/cards': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request, 60000), b = await teaches(env, p, d.batch), db = env.DB;
    if (d.do === 'remove') { await db.batch([batchLine(env, p.id, b.id, 'remove card'), db.prepare('DELETE FROM cards WHERE id = ? AND batch = ?').bind(String(d.id), b.id)]); return reply(200, { ok: true }); }
    if (d.do !== 'add') no(400, 'WRONG_FORM', 'Wrong kind of request.'); const subject = subjectOf(d, b), chapter = clean(d.chapter, 80), list = Array.isArray(d.cards) ? d.cards.map(x => [clean(x?.front, 200), clean(x?.back, 400)]) : [];
    if (!list.length || list.length > 60) no(400, 'CARDS', 'Please write from 1 to 60 cards.'); const bad = list.findIndex(x => !x[0] || !x[1]); if (bad >= 0) no(400, 'CARDS', `Card ${bad + 1} needs a question and an answer, with a | between them.`);
    await db.batch([...list.map(x => db.prepare('INSERT INTO cards (id, batch, subject, chapter, front, back) VALUES (?, ?, ?, ?, ?, ?)').bind(random().slice(0, 24), b.id, subject, chapter, ...x)), batchLine(env, p.id, b.id, 'add cards')]); return reply(200, { ok: true });
  },
  /* The report for the parents: the same numbers the student sees, without the questions. */
  'GET /api/teach/report': async (request, env) => {
    const p = await signedIn(request, env), q = new URL(request.url).searchParams, b = await teaches(env, p, q.get('batch'));
    const { results } = await env.DB.prepare("SELECT a.id, a.name FROM students s JOIN people a ON a.id = s.person WHERE s.batch = ? AND a.status = 'approved' ORDER BY a.name").bind(b.id).all(), who = results.find(x => x.id === q.get('person')); if (!q.get('person')) return reply(200, { students: results });
    if (!who) no(404, 'NO_STUDENT', 'This student is not in the batch.'); const { mistakes, ...rest } = await progressOf(env, b, who.id, false); return reply(200, { name: who.name, today: today(), ...rest });
  },

  /* ---- The student's own tools ---- */
  'GET /api/cards': async (request, env) => {
    const p = await signedIn(request, env), b = await openBatch(env, p, new URL(request.url).searchParams.get('batch'));
    const { results } = await env.DB.prepare('SELECT c.id, c.subject, c.chapter, c.front, c.back, d.box, d.next FROM cards c LEFT JOIN card_days d ON d.card = c.id AND d.person = ? WHERE c.batch = ? ORDER BY c.subject, c.chapter, c.rowid').bind(p.id, b.id).all();
    return reply(200, { role: roleOf(env, p), batch: { id: b.id, name: b.name, subjects: b.subjects.split(',') }, cards: results.map(({ next, box, ...c }) => ({ ...c, due: !next || next <= today(), box: box ?? 0 })) });
  },
  'POST /api/card': async (request, env) => {
    const p = await student(request, env), d = await body(request), open = openBatches(env, p), c = typeof d.id === 'string' && await env.DB.prepare(`SELECT c.id, COALESCE(x.box, 0) AS box, x.next FROM cards c LEFT JOIN card_days x ON x.card = c.id AND x.person = ? WHERE c.id = ? AND c.batch IN (${open.sql})`).bind(p.id, d.id, ...open.values).first(); if (!c) no(404, 'NOT_OPEN', 'This card is not open for you.');
    if (typeof d.knew !== 'boolean') no(400, 'WRONG_FORM', 'Wrong kind of request.'); const box = d.knew ? Math.min(5, c.next > today() ? c.box : c.box + 1) : 0; // tapping twice on one day does not count twice
    await env.DB.prepare('INSERT INTO card_days (card, person, box, next) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET box = excluded.box, next = excluded.next').bind(c.id, p.id, box, later([0, 1, 3, 7, 14, 30][box])).run(); return reply(200, { box });
  },
  'POST /api/mark': async (request, env) => {
    const p = await student(request, env), d = await body(request), open = openBatches(env, p); if (!['done', 'saved'].includes(d.kind) || typeof d.on !== 'boolean' || typeof d.thing !== 'string') no(400, 'WRONG_FORM', 'Wrong kind of request.'); let question = -1;
    if (d.question === undefined) { if (!await env.DB.prepare(`SELECT 1 AS yes FROM note_batches WHERE note = ? AND batch IN (${open.sql})`).bind(d.thing, ...open.values).first()) no(404, 'NOT_OPEN', 'This note is not open for you.'); }
    else { const t = await oneTest(env, p, d.thing, LIGHT); if (d.kind !== 'saved' || !Number.isInteger(d.question) || d.question < 0 || d.question >= t.rights.length || !shown(t, await myTry(env, p, t))) no(400, 'WRONG_FORM', 'Wrong kind of request.'); question = d.question; }
    await env.DB.prepare(d.on ? 'INSERT INTO marks (person, kind, thing, question) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING' : 'DELETE FROM marks WHERE person = ? AND kind = ? AND thing = ? AND question = ?').bind(p.id, d.kind, d.thing, question).run(); return reply(200, { ok: true });
  },
  /* What is open for own practice, past questions and saved questions: first only how many there are, then the chosen ones with their answers. */
  'GET /api/bank': async (request, env) => {
    const p = await student(request, env), b = await openBatch(env, p, new URL(request.url).searchParams.get('batch')), tests = await openTests(env, p, b), size = new Map(tests.map(t => [t.id, t.rights.length]));
    return reply(200, { batch: { id: b.id, name: b.name, subjects: b.subjects.split(',') }, tests: tests.map(t => ({ id: t.id, subject: t.subject, chapter: t.chapter, source: t.source, questions: t.rights.length })), saved: (await savedOf(env, p)).filter(x => x.question < (size.get(x.thing) || 0)).map(x => [x.thing, x.question]) });
  },
  'POST /api/bank': async (request, env) => {
    const p = await student(request, env), d = await body(request), b = await openBatch(env, p, d.batch), tests = new Map((await openTests(env, p, b)).map(t => [t.id, t])), saved = new Set((await savedOf(env, p)).map(x => x.thing + ' ' + x.question));
    if (!Array.isArray(d.list) || !d.list.length || d.list.length > 100 || d.list.some(x => !Array.isArray(x) || !tests.has(x[0]) || !Number.isInteger(x[1]) || x[1] < 0 || x[1] >= tests.get(x[0]).rights.length)) no(400, 'WRONG_FORM', 'Wrong kind of request.');
    const texts = await questionsOf(env, d.list.map(x => [x[0], x[1]])); return reply(200, { questions: d.list.map(([id, i], n) => { const t = tests.get(id); return { test: id, i, title: t.title, subject: t.subject, chapter: t.chapter, source: t.source, ...texts[n], saved: saved.has(id + ' ' + i) }; }) });
  },
  'GET /api/tasks': async (request, env) => { const p = await student(request, env); return reply(200, { today: today(), tasks: (await env.DB.prepare('SELECT id, day, text, done FROM tasks WHERE person = ? AND (day >= ? OR done = 0) ORDER BY day, rowid').bind(p.id, today()).all()).results.map(x => ({ ...x, done: !!x.done })) }); },
  'POST /api/tasks': async (request, env) => {
    const p = await student(request, env), d = await body(request), db = env.DB; if (statusOf(env, p) !== 'approved') no(403, 'WAIT', 'Your account is not approved yet.');
    if (d.do === 'add') { const text = clean(d.text, 120); if (!text) no(400, 'TEXT', 'Please write what you want to do.'); if (!isDay(d.day) || d.day < today() || d.day > later(60)) no(400, 'DAY', 'Please choose a day from today on.'); const { n } = await db.prepare('SELECT COUNT(*) AS n FROM tasks WHERE person = ?').bind(p.id).first(); if (n >= 200) { await db.prepare('DELETE FROM tasks WHERE person = ? AND done = 1').bind(p.id).run(); if ((await db.prepare('SELECT COUNT(*) AS n FROM tasks WHERE person = ?').bind(p.id).first()).n >= 200) no(429, 'TOO_MANY', 'Your plan is full. Please finish something first.'); } await db.prepare('INSERT INTO tasks (id, person, day, text) VALUES (?, ?, ?, ?)').bind(random().slice(0, 24), p.id, d.day, text).run(); }
    else if (d.do === 'done') await db.prepare('UPDATE tasks SET done = ? WHERE id = ? AND person = ?').bind(d.on === false ? 0 : 1, String(d.id), p.id).run(); else if (d.do === 'remove') await db.prepare('DELETE FROM tasks WHERE id = ? AND person = ?').bind(String(d.id), p.id).run(); else no(400, 'WRONG_FORM', 'Wrong kind of request.'); return reply(200, { ok: true });
  },
  'POST /api/vote': async (request, env) => {
    const p = await student(request, env), d = await body(request), open = openBatches(env, p), n = typeof d.id === 'string' && await env.DB.prepare(`SELECT choices FROM notices WHERE id = ? AND batch IN (${open.sql})`).bind(d.id, ...open.values).first(); if (!n) no(404, 'NOT_OPEN', 'This poll is not open for you.');
    if (!Number.isInteger(d.choice) || d.choice < 0 || d.choice >= JSON.parse(n.choices).length) no(400, 'WRONG_FORM', 'Wrong kind of request.'); await env.DB.prepare('INSERT INTO votes (notice, person, choice) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET choice = excluded.choice').bind(d.id, p.id, d.choice).run(); return reply(200, { ok: true });
  },
  'GET /api/teach/attendance': async (request, env) => {
    const p = await signedIn(request, env), q = new URL(request.url).searchParams, b = await teaches(env, p, q.get('batch')), day = q.get('day'); if (!isDay(day)) no(400, 'DAY', 'Please choose a day.');
    const { results } = await env.DB.prepare("SELECT a.id, a.name, x.here, (SELECT COUNT(*) FROM attendance WHERE batch = s.batch AND person = a.id) AS days, (SELECT SUM(here) FROM attendance WHERE batch = s.batch AND person = a.id) AS came FROM students s JOIN people a ON a.id = s.person LEFT JOIN attendance x ON x.batch = s.batch AND x.person = a.id AND x.day = ? WHERE s.batch = ? AND a.status = 'approved' ORDER BY a.name").bind(day, b.id).all();
    return reply(200, { day, students: results.map(x => ({ ...x, here: x.here === null ? null : !!x.here, came: x.came || 0 })) });
  },
  'POST /api/teach/attendance': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request, 40000), b = await teaches(env, p, d.batch), db = env.DB; if (!isDay(d.day) || d.day > today() || d.day < b.first || d.day > b.last) no(400, 'DAY', 'Please choose a day of this batch that is not in the future.');
    if (!Array.isArray(d.list) || !d.list.length || d.list.length > 300 || d.list.some(x => typeof x?.id !== 'string' || typeof x.here !== 'boolean')) no(400, 'LIST', 'Please mark at least one student.');
    await db.batch([...d.list.map(x => db.prepare('INSERT INTO attendance (batch, person, day, here) SELECT batch, person, ?, ? FROM students WHERE batch = ? AND person = ? ON CONFLICT DO UPDATE SET here = excluded.here').bind(d.day, x.here ? 1 : 0, b.id, x.id)), batchLine(env, p.id, b.id, 'attendance')]); return reply(200, { ok: true });
  },

  'GET /api/doubts': async (request, env) => {
    const p = await signedIn(request, env), open = openBatches(env, p), role = roleOf(env, p), batch = new URL(request.url).searchParams.get('batch') || '';
    const b = await env.DB.prepare(`SELECT * FROM batches WHERE id = ? AND id IN (${open.sql})`).bind(batch, ...open.values).first(); if (!b) no(404, 'NO_BATCH', 'This is not one of your open batches.');
    const { results } = await env.DB.prepare('SELECT d.id, d.subject, d.waits, d.at, a.name, (SELECT substr(text, 1, 140) FROM lines WHERE doubt = d.id ORDER BY id LIMIT 1) AS text FROM doubts d JOIN people a ON a.id = d.person WHERE d.batch = ? AND (? OR d.person = ?) ORDER BY d.waits = ? DESC, d.at DESC LIMIT 100').bind(b.id, role === 'student' ? 0 : 1, p.id, role === 'student' ? 0 : 1).all();
    return reply(200, { role, batch: { id: b.id, name: b.name, subjects: b.subjects.split(',') }, doubts: results.map(x => ({ ...x, waits: !!x.waits })) });
  },
  'GET /api/doubt': async (request, env) => {
    const p = await signedIn(request, env), d = await oneDoubt(env, p, new URL(request.url).searchParams.get('id'));
    const { results } = await env.DB.prepare('SELECT l.staff, l.text, l.file, l.at, a.name FROM lines l LEFT JOIN people a ON a.id = l.person WHERE l.doubt = ? ORDER BY l.id').bind(d.id).all();
    return reply(200, { role: roleOf(env, p), doubt: { id: d.id, batch: d.batch, batchName: d.batch_name, subject: d.subject, name: d.name, waits: !!d.waits }, lines: results.map(x => ({ ...x, staff: !!x.staff })) });
  },
  'POST /api/doubt': async (request, env) => {
    const p = await student(request, env), d = await body(request, 16000), open = openBatches(env, p), b = typeof d.batch === 'string' && await env.DB.prepare(`SELECT * FROM batches WHERE id = ? AND id IN (${open.sql})`).bind(d.batch, ...open.values).first(); if (!b) no(404, 'NO_BATCH', 'This is not one of your open batches.');
    const subject = subjectOf(d, b), text = long(d.text, 3000); if (text.length < 3) no(400, 'TEXT', 'Please write your doubt.'); await tooMany(env, p, 'lines', 30); const file = await looseFile(env, p, d.file, true), id = random().slice(0, 24);
    await env.DB.batch([env.DB.prepare('INSERT INTO doubts (id, batch, person, subject, at) VALUES (?, ?, ?, ?, ?)').bind(id, b.id, p.id, subject, Date.now()), addLine(env, p, id, text, file), ...(file ? [hold(env, file)] : [])]); return reply(200, { id });
  },
  'POST /api/doubt/line': async (request, env) => {
    const p = await signedIn(request, env), d = await body(request, 16000), one = await oneDoubt(env, p, d.id), text = long(d.text, 3000), pupil = roleOf(env, p) === 'student'; if (!text) no(400, 'TEXT', 'Please write something.');
    await tooMany(env, p, 'lines', pupil ? 30 : 500); const file = await looseFile(env, p, d.file, true);
    await env.DB.batch([addLine(env, p, one.id, text, file), env.DB.prepare('UPDATE doubts SET waits = ?, at = ? WHERE id = ?').bind(pupil ? 1 : 0, Date.now(), one.id), ...(file ? [hold(env, file)] : [])]); return reply(200, { ok: true });
  },

  'GET /api/admin/batches': async (request, env) => {
    await admin(request, env); const { results } = await env.DB.prepare('SELECT b.*, (SELECT COUNT(*) FROM students s WHERE s.batch = b.id) AS n, (SELECT COUNT(*) FROM note_batches x WHERE x.batch = b.id) AS notes FROM batches b ORDER BY b.last DESC, b.name').all();
    return reply(200, { today: today(), batches: results.map(b => ({ ...show(b), students: b.n, notes: b.notes })) });
  },
  'GET /api/admin/batch': async (request, env) => {
    await admin(request, env); const b = await oneBatch(env, new URL(request.url).searchParams.get('id'));
    const [students, teachers] = await env.DB.batch([
      env.DB.prepare('SELECT p.id, p.name, p.class, p.email, p.status, s.last FROM students s JOIN people p ON p.id = s.person WHERE s.batch = ? ORDER BY p.name').bind(b.id),
      env.DB.prepare('SELECT p.id, p.name, p.email, p.status FROM teachers t JOIN people p ON p.id = t.person WHERE t.batch = ? ORDER BY p.name').bind(b.id)
    ]);
    return reply(200, { today: today(), batch: { ...show(b), version: b.version }, students: students.results, teachers: teachers.results });
  },
  'GET /api/admin/choose': async (request, env) => {
    await admin(request, env); const q = new URL(request.url).searchParams, b = await oneBatch(env, q.get('batch')), role = q.get('role') === 'teacher' ? 'teacher' : 'student', like = '%' + clean(q.get('find') || '', 60).replace(/[\\%_]/g, '\\$&') + '%';
    const { results } = await env.DB.prepare(`SELECT id, name, class, email FROM people WHERE status = 'approved' AND role = ? AND id NOT IN (SELECT person FROM ${role}s WHERE batch = ?) AND (name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\') ORDER BY name LIMIT 20`).bind(role, b.id, like, like).all();
    return reply(200, { people: results.filter(p => !isOwner(env, p.email)) });
  },
  'POST /api/admin/batch': async (request, env) => {
    const boss = await admin(request, env), d = await body(request), db = env.DB;
    if (d.do === 'make') { const id = random().slice(0, 24), v = batchForm(d); await db.batch([db.prepare('INSERT INTO batches (id, name, exam, subjects, first, last) VALUES (?, ?, ?, ?, ?, ?)').bind(id, ...v), batchLine(env, boss.id, id, 'make batch')]); return reply(200, { id }); }
    if (!['change', 'remove'].includes(d.do)) no(400, 'WRONG_FORM', 'Wrong kind of request.');
    const b = await oneBatch(env, d.id), match = 'FROM batches WHERE id = ? AND version = ?', at = [b.id, d.seen]; if (d.seen !== b.version) no(409, 'CHANGED', 'This batch has just changed. Please look again.');
    const steps = d.do === 'remove'
      ? [batchLine(env, boss.id, b.id, 'remove batch', '', match, at), db.prepare(`DELETE FROM notes WHERE id IN (SELECT note FROM note_batches WHERE batch IN (SELECT id ${match})) AND id NOT IN (SELECT note FROM note_batches WHERE batch <> ?)`).bind(...at, b.id), ...['students', 'teachers', 'note_batches', 'tests', 'doubts', 'classes', 'notices', 'attendance', 'cards'].map(t => db.prepare(`DELETE FROM ${t} WHERE batch IN (SELECT id ${match})`).bind(...at)), db.prepare('DELETE ' + match).bind(...at)]
      : [batchLine(env, boss.id, b.id, 'change batch', '', match, at), db.prepare('UPDATE batches SET name = ?, exam = ?, subjects = ?, first = ?, last = ?, version = version + 1 WHERE id = ? AND version = ?').bind(...batchForm(d), ...at)];
    if (!(await db.batch(steps)).at(-1).meta.changes) no(409, 'CHANGED', 'This batch has just changed. Please look again.');
    return reply(200, { id: b.id });
  },
  'POST /api/admin/member': async (request, env) => {
    const boss = await admin(request, env), d = await body(request), db = env.DB, b = await oneBatch(env, d.batch), table = { student: 'students', teacher: 'teachers' }[d.role]; if (!table || typeof d.person !== 'string') no(400, 'WRONG_FORM', 'Wrong kind of request.');
    const here = `FROM ${table} WHERE batch = ? AND person = ?`, at = [b.id, d.person]; let log, change;
    if (d.do === 'add') { // only somebody who has this role and is approved at this very moment
      const from = `FROM people WHERE id = ? AND role = ? AND status = 'approved' AND NOT EXISTS (SELECT 1 ${here})`, v = [d.person, d.role, ...at];
      log = batchLine(env, boss.id, b.id, `add ${d.role}`, d.person, from, v); change = db.prepare(`INSERT INTO ${table} (batch, person) SELECT ?, id ${from}`).bind(b.id, ...v);
    } else if (d.do === 'take out') { log = batchLine(env, boss.id, b.id, `take out ${d.role}`, d.person, here, at); change = db.prepare('DELETE ' + here).bind(...at);
    } else if (d.do === 'last day' && d.role === 'student') { // an own last day can only be earlier than the batch's, never later
      const last = d.last || null; if (last && !isDay(last)) no(400, 'LAST', 'Please choose the last day.'); if (last && (last < b.first || last > b.last)) no(400, 'LAST', "This day is outside the batch's days.");
      log = batchLine(env, boss.id, b.id, last ? 'last day ' + last : 'last day of the batch', d.person, here, at); change = db.prepare('UPDATE students SET last = ? WHERE batch = ? AND person = ?').bind(last, ...at);
    } else no(400, 'WRONG_FORM', 'Wrong kind of request.');
    if (!(await db.batch([log, change]))[1].meta.changes) no(409, 'CHANGED', d.do === 'add' ? 'This person is in the batch already, or is not approved.' : 'This person is not in the batch any more.');
    return reply(200, { ok: true });
  },
  'GET /api/admin/log': async (request, env) => {
    await admin(request, env); const before = parseInt(new URL(request.url).searchParams.get('before'), 10) || Number.MAX_SAFE_INTEGER;
    const { results } = await env.DB.prepare('SELECT l.id, l.at, l.what, l.batch IS NOT NULL AS about, b.name AS batch, a.name AS actor, t.name AS target FROM log l LEFT JOIN batches b ON b.id = l.batch LEFT JOIN people a ON a.id = l.actor LEFT JOIN people t ON t.id = l.target WHERE l.id < ? ORDER BY l.id DESC LIMIT ?').bind(before, PAGE + 1).all();
    return reply(200, { more: results.length > PAGE, lines: results.slice(0, PAGE) });
  }
};

export const handle = async (request, env) => {
  const path = new URL(request.url).pathname, route = Object.hasOwn(routes, `${request.method} ${path}`) && routes[`${request.method} ${path}`];
  if (!route) return reply(404, { error: 'NOT_FOUND', message: 'There is nothing here.' });
  try { return await route(request, env); } catch (e) {
    if (e instanceof Refuse) return reply(e.status, { error: e.code, message: e.message });
    console.error(path, e.message); return reply(500, { error: 'TROUBLE', message: 'Something went wrong. Please try again.' });
  }
};
export default { fetch: (request, env) => new URL(request.url).pathname.startsWith('/api/') ? handle(request, env) : env.ASSETS.fetch(request) };
