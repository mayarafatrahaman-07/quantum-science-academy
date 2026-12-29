/* Small helpers for the account pages. Names and other words from people are always put in as text, never as HTML. */
export const $ = id => document.getElementById(id);
export const el = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside.filter(x => x !== null && x !== undefined)); return e; };
export const say = (text = '', good = false) => { const p = $('say'); p.textContent = text; p.hidden = !text; p.classList.toggle('good', good); };
export const ask = async (path, data) => {
  let answer; try { answer = await fetch(path, data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {}); } catch { throw Object.assign(new Error('No internet. Please check your connection and try again.'), { code: 'OFFLINE' }); }
  const d = await answer.json().catch(() => ({})); if (!answer.ok) throw Object.assign(new Error(d.message || 'Something went wrong. Please try again.'), { code: d.error, status: answer.status }); return d;
};
export const button = (text, act, kind = 'btn') => { const b = el('button', { type: 'button', className: kind + ' compact-btn', textContent: text }); b.addEventListener('click', () => act(b)); return b; };
/* a step that is hard to take back asks once more, on the same button */
export const twice = (text, sure, act) => button(text, b => { if (b.dataset.sure) return act(b); b.dataset.sure = '1'; b.textContent = sure; b.classList.add('danger'); setTimeout(() => { delete b.dataset.sure; b.textContent = text; b.classList.remove('danger'); }, 5000); });
export const date = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
/* The batch as a line from its first day to its last, filled up to today. */
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const span = (b, today) => { const fill = el('i'), left = days(today, b.last), until = days(today, b.first), word = n => n === 1 ? '1 day' : n + ' days'; fill.style.width = b.state === 'soon' ? '0' : b.state === 'over' ? '100%' : Math.round((days(b.first, today) + 1) / (days(b.first, b.last) + 1) * 100) + '%';
  return el('div', { className: 'acc-span ' + b.state }, el('p', {}, el('span', { textContent: date(b.first) }), el('strong', { textContent: b.state === 'soon' ? 'Opens in ' + word(until) : b.state === 'over' ? 'Ended' : left === 0 ? 'Last day today' : word(left) + ' left' }), el('span', { textContent: date(b.last) })), el('span', { className: 'bar', ariaHidden: 'true' }, fill)); };
/* Sends a file and gives back its ID. Pictures are made smaller first: phone photos are often 5 MB. */
export const send = async (file, most = 1450000) => {
  let data = file;
  if (file.type.startsWith('image/')) { let pic; try { pic = await createImageBitmap(file); } catch { throw new Error('This picture could not be opened. Please choose a JPEG or PNG picture.'); }
    for (const side of [1800, 1300, 900]) { const k = Math.min(1, side / Math.max(pic.width, pic.height)), c = el('canvas', { width: Math.round(pic.width * k), height: Math.round(pic.height * k) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(pic, 0, 0, c.width, c.height); data = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); if (data.size <= most) break; } }
  if (data.size > most) throw new Error('This file is too big. The most is 1.45 MB. A PDF can be made smaller, or split into parts.');
  let a; try { a = await fetch('/api/file', { method: 'POST', headers: { 'Content-Type': data.type || 'application/octet-stream' }, body: data }); } catch { throw new Error('No internet. Please check your connection and try again.'); }
  const d = await a.json().catch(() => ({})); if (!a.ok) throw Object.assign(new Error(d.message || 'The file could not be sent.'), { code: d.error }); return d.id;
};
export const picture = (id, alt) => el('a', { href: '/api/file?id=' + id, target: '_blank', rel: 'noopener', className: 'acc-photo' }, el('img', { src: '/api/file?id=' + id, alt, loading: 'lazy' }));
export const parts = text => text.split(/\n{2,}/).map(x => el('p', { textContent: x, className: 'acc-lines' }));
export const options = (box, list, first = 'Choose one') => box.replaceChildren(...(list.length > 1 ? [el('option', { value: '', textContent: first })] : []), ...list.map(x => el('option', { textContent: x })));
/* Icons drawn for QSA: one line, round ends, one amber dot like the dot in the logo. */
const DRAW = { home: ['M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 12, 14.5], study: ['M4 6c3-1 6-1 8 1 2-2 5-2 8-1v12c-3-1-6-1-8 1-2-2-5-2-8-1zM12 7v5', 12, 15.5], test: ['M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 9h6M9 13h3', 15, 15.5], doubt: ['M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 12, 10.5], progress: ['M4 19h16M6 15l4-4 3 2.5L18 7', 18, 7], class: ['M5 6h14v13H5zM5 10h14M9 4v3M15 4v3', 15, 14.5], people: ['M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5', 17.5, 10], note: ['M7 4h7l4 4v12H7zM14 4v4h4', 12.5, 14.5], pdf: ['M7 4h7l4 4v12H7zM10 12h5M10 15.5h2', 15, 15.5], picture: ['M4 6h16v12H4zM5 17l5-5 3 3 2-2 4 4', 15.5, 9.5], video: ['M4 6h16v12H4zM10 9.5v5l4.5-2.5z', 17.5, 8.5], card: ['M4 8h12v11H4zM8 5h12v11', 10, 13.5], save: ['M7 4h10v16l-5-4-5 4z', 12, 9.5], past: ['M12 4a8 8 0 1 0 8 8M12 8v4l3 2M16 4l4 1-1 4', 12, 12], report: ['M6 4h12v16H6zM9 16v-3M12 16V9M15 16v-5', 15, 8], plan: ['M5 5h14v14H5zM8 12l3 3 5-6', 17, 7], practice: ['M5 19l1-4L15 6l3 3-9 9z', 18, 18] };
export const icon = name => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'), [d, x, y] = DRAW[name]; s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'acc-icon'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 1.6); s.append(p, c); return s; };
const TABS = { student: [['home', 'Home', '/batch.html'], ['study', 'Study', '/study.html'], ['test', 'Tests', '/tests.html'], ['doubt', 'Doubts', '/doubts.html'], ['progress', 'Progress', '/progress.html']], teacher: [['home', 'Home', '/batch.html'], ['study', 'Study', '/study.html'], ['test', 'Tests', '/tests.html'], ['doubt', 'Doubts', '/doubts.html'], ['class', 'Class', '/class.html']], admin: [['people', 'People', '/admin.html'], ['class', 'Batches', '/batches.html'], ['home', 'Teaching', '/batch.html'], ['test', 'Tests', '/tests.html'], ['doubt', 'Doubts', '/doubts.html']] };
export const who = me => {
  $('who').hidden = !me; if (!me) return; $('whoName').textContent = me.name; if (!document.body.classList.contains('acc-admin') || document.querySelector('.acc-dock')) return;
  const near = { '/teach.html': new URLSearchParams(location.search).has('test') ? '/tests.html' : '/study.html', '/test.html': '/tests.html', '/practice.html': '/study.html', '/saved.html': '/study.html', '/cards.html': me.role === 'admin' ? '/batch.html' : '/study.html', '/report.html': me.role === 'admin' ? '/batch.html' : '/class.html', '/study.html': me.role === 'admin' ? '/batch.html' : '/study.html', '/class.html': me.role === 'admin' ? '/batch.html' : '/class.html' }[location.pathname] || location.pathname;
  const nav = el('nav', { className: 'acc-dock' }, ...TABS[me.role].map(([name, text, href]) => { const a = el('a', { href }, icon(name), el('span', { textContent: text })); if (href === near) a.setAttribute('aria-current', href === location.pathname && !location.search ? 'page' : 'true'); return a; })); nav.setAttribute('aria-label', 'Main'); $('who').before(nav); document.body.classList.add('has-dock');
};
/* The batch a person is looking at. It stays chosen on every page. */
export const pick = (list, role) => {
  const open = role === 'student' ? list.filter(b => b.state === 'open') : list, asked = new URLSearchParams(location.search).get('batch'); let kept = null; try { kept = localStorage.getItem('qsa_batch'); } catch {}
  if (asked && !open.some(b => b.id === asked)) throw Object.assign(new Error('This is not one of your open batches.'), { code: 'NO_BATCH' });
  const b = open.find(x => x.id === (asked || kept)) || open.find(x => x.state === 'open') || open[0] || null; if (b) try { localStorage.setItem('qsa_batch', b.id); } catch {}
  if (open.length > 1 && !$('whichBatch')) { const s = el('select', { id: 'whichBatch', className: 'acc-which', ariaLabel: 'Batch' }, ...open.map(x => el('option', { value: x.id, textContent: x.name, selected: x === b }))); s.addEventListener('change', () => { location.href = location.pathname + '?batch=' + encodeURIComponent(s.value); }); $('title').before(s); } return b;
};
export const trouble = x => { if (x.code === 'SIGN_IN' || x.code === 'WAIT') location.href = '/sign-in.html'; else { if (x.code === 'NOT_OPEN' || x.code === 'NO_BATCH') $('title').textContent = 'This is locked'; say(x.message); } };
export const nobatch = role => el('p', { className: 'acc-empty', textContent: role === 'student' ? 'You are not in an open batch now. The academy will add you.' : 'There is no batch yet.' });
/* The 3D object of a subject, dark or light like the page. */
const THING = { Physics: 'gyro', Chemistry: 'flask', Biology: 'dna', Mathematics: 'solid', English: 'book', Bengali: 'akshar' };
export const thing = subject => { const light = document.documentElement.dataset.theme !== 'dark'; return el('img', { src: '/assets/images/study/' + (light ? 'light-' : '') + (THING[subject] || 'book') + '.webp', alt: '', loading: 'lazy', width: 720, height: 880 }); };
export const row = (kind, href, title, small, side, strong) => el('li', {}, el('a', { href, className: 'acc-row' }, el('i', {}, icon(kind)), el('span', {}, el('b', { textContent: title }), small ? el('small', { textContent: small }) : null), side ? el('em', { textContent: side, className: strong ? 'on' : '' }) : null));
/* Times and days in India */
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const hour = t => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
export const nowTime = () => new Date(Date.now() + 198e5).toISOString().slice(11, 16);
export const weekday = d => new Date(d + 'T12:00:00Z').getUTCDay();
export const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
/* what is written under a test in a list */
export const testSide = (t, pupil) => t.did === 'done' ? t.score + ' of ' + t.total : t.did === 'started' ? 'Go on' : t.state === 'soon' ? 'Opens ' + date(t.first).slice(0, -5) : t.state === 'over' ? pupil ? 'Not written' : 'Ended' : pupil ? 'Start' : 'Open';
const short = d => date(d).slice(0, -5).replace(' ', '\u00a0');
/* a button that stays on: Save, Mark as done */
export const keep = (data, on, texts) => { const b = el('button', { type: 'button', className: 'btn compact-btn acc-keep' }), draw = () => { b.textContent = texts[on ? 1 : 0]; b.setAttribute('aria-pressed', String(on)); }; b.addEventListener('click', async () => { b.disabled = true; try { await ask('/api/mark', { ...data, on: !on }); on = !on; draw(); } catch (x) { say(x.message); } b.disabled = false; }); draw(); return b; };
export const testRow = (t, pupil) => row(t.kind === 'practice' ? 'practice' : 'test', (pupil ? '/test.html?id=' : '/teach.html?test=') + encodeURIComponent(t.id), t.title, [t.source, t.subject, t.questions + (t.questions === 1 ? ' question' : ' questions'), ...(t.kind === 'practice' ? [] : [t.minutes + ' min', 'until ' + short(t.last)])].filter(Boolean).join(', '), testSide(t, pupil), pupil && t.state === 'open' && t.did !== 'done');
$('leave').addEventListener('click', async e => { e.target.disabled = true; try { await ask('/api/auth/leave', {}); location.href = '/sign-in.html'; } catch (x) { say(x.message); e.target.disabled = false; } });
