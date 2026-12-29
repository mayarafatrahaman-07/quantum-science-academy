import { $, ask, button, el, say, twice, who } from './common.js';
const TABS = { waiting: 'status=waiting', students: 'status=approved', teachers: 'role=teacher', closed: 'status=blocked' }, EMPTY = { waiting: 'Nobody is waiting.', students: 'Nobody is approved yet.', teachers: 'There are no teachers yet.', closed: 'No account is closed.', log: 'Nothing has happened yet.' };
const HOW = { form: 'Signed a form', visit: 'Came to the centre', call: 'Agreed on the phone' }, day = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
let tab = 'waiting', round = 0, shown = 0, last = 0;
const trouble = x => { if (x.code === 'SIGN_IN') { location.href = '/sign-in.html'; return; } if (x.code === 'NOT_ALLOWED') { $('work').hidden = true; $('title').textContent = 'Only for admins'; } say(x.message); };

const person = p => {
  const change = (what, words, more = {}) => async b => { b.disabled = true; say(); try { await ask('/api/admin/person', { id: p.id, seen: p.version, do: what, ...more }); await list(); say(`${p.name}: ${words}`, true); } catch (x) { if (x.code === 'CHANGED' || x.code === 'NOBODY') await list(); trouble(x); b.disabled = false; } };
  const admin = p.role === 'admin', staff = p.class === 'Staff', facts = [p.role === 'teacher' ? 'Teacher' : p.class && (staff ? 'Asks for a staff account' : p.class), p.adult === false ? 'Under 18' : p.adult ? '18 or older' : null, p.consent && 'Parent: ' + HOW[p.consent].toLowerCase()].filter(Boolean);
  const buttons = el('div', { className: 'acc-do' }), extra = el('div', { className: 'acc-more' });
  if (!admin) {
    if (p.status === 'waiting') {
      if (!p.class) buttons.append(el('p', { className: 'acc-small', textContent: 'Has not filled in the details yet.' }));
      else if (staff) buttons.append(twice('Make teacher', 'Yes, make teacher', change('make teacher', 'is a teacher now.')));
      else if (p.adult) buttons.append(button('Approve', change('approve', 'approved.'), 'primary-btn'));
      else {
        const pick = el('select', { className: 'form-control', id: 'how-' + p.id }, el('option', { value: '', textContent: 'How did the parent agree?' }), ...Object.entries(HOW).map(([value, textContent]) => el('option', { value, textContent })));
        pick.setAttribute('aria-label', 'How did the parent of ' + p.name + ' agree?');
        buttons.append(pick, button('Approve', b => { if (!pick.value) { say('Under 18: first choose how the parent agreed.'); pick.focus(); return; } change('approve', 'approved.', { consent: pick.value })(b); }, 'primary-btn'));
      }
      extra.append(twice('Close account', 'Yes, close it', change('block', 'account closed.')));
    }
    if (p.status === 'approved') { if (p.role === 'teacher') extra.append(twice('Take away teacher role', 'Yes, take it away', change('make student', 'is not a teacher any more, and waits again.'))); else { extra.append(twice('Ask for details again', 'Yes, ask again', change('ask again', 'waits for approval again.'))); if (p.adult) extra.append(twice('Make teacher', 'Yes, make teacher', change('make teacher', 'is a teacher now.'))); } extra.append(twice('Close account', 'Yes, close it', change('block', 'account closed.'))); }
    if (p.status === 'blocked') extra.append(button('Open again', change('unblock', 'waits for approval again.')));
    extra.append(twice('Remove', 'Yes, remove for ever', change('remove', 'removed.')));
  }
  return el('li', { className: 'pane acc-person' }, el('div', { className: 'acc-id' }, el('h2', { textContent: p.name }), el('p', { textContent: facts.join(', ') || (admin ? 'Admin' : 'New') }), el('p', { className: 'acc-small' }, p.email, p.parentPhone ? el('a', { href: 'tel:+91' + p.parentPhone, textContent: 'Parent +91 ' + p.parentPhone }) : null, el('span', { textContent: 'Joined ' + day(p.joined) }))),
    buttons.childNodes.length ? buttons : null, extra.childNodes.length ? el('details', {}, el('summary', { textContent: 'More' }), extra) : null);
};
const WORDS = { joined: 'joined', approve: 'approved', block: 'closed the account of', unblock: 'opened again the account of', 'ask again': 'asked for new details from', 'make teacher': 'gave the teacher role to', 'make student': 'took the teacher role from', remove: 'removed' };
const BATCH = { 'make batch': 'made the batch', 'change batch': 'changed the batch', 'remove batch': 'removed the batch' }, WORK = { 'add note': 'added a note to', 'change note': 'changed a note of', 'remove note': 'removed a note from', 'make test': 'made a test for', 'change test': 'changed a test of', 'remove test': 'removed a test from', 'add class': 'added a class time to', 'remove class': 'removed a class time from', 'add notice': 'put up a notice in', 'remove notice': 'took down a notice in', attendance: 'marked the attendance of', 'add cards': 'added flashcards to', 'remove card': 'removed a flashcard from' };
const about = (l, a, t) => { const b = l.batch || 'a removed batch', last = l.what.match(/^last day (\d.*)/); if (BATCH[l.what]) return `${a} ${BATCH[l.what]} ${l.batch || '(removed)'}`; if (WORK[l.what]) return `${a} ${WORK[l.what]} ${b}`; if (l.what.startsWith('add')) return `${a} added ${t} to ${b}`; if (l.what.startsWith('take out')) return `${a} took ${t} out of ${b}`; return `${a} set the last day of ${t} in ${b} to ${last ? last[1] : "the batch's last day"}`; };
const entry = l => { const [what, how] = l.what.split(', parent agreed: '), a = l.actor || 'A removed person', t = l.target || 'a removed person'; return el('li', { className: 'acc-line' }, el('time', { textContent: day(l.at) }), el('span', { textContent: l.about ? about(l, a, t) : what === 'joined' ? `${a} joined` : `${a} ${WORDS[what] || what} ${t}${how ? '. Parent: ' + HOW[how].toLowerCase() : ''}` })); };

const list = async (more = false) => {
  const mine = ++round, find = $('find').value.trim(); if (!more) shown = last = 0;
  for (const b of $('tabs').children) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } $('findBox').hidden = tab === 'log';
  try {
    const a = await ask(tab === 'log' ? '/api/admin/log' + (last ? '?before=' + last : '') : `/api/admin/people?${TABS[tab]}&from=${shown}&find=${encodeURIComponent(find)}`); if (mine !== round) return;
    const rows = tab === 'log' ? a.lines.map(entry) : a.people.map(person); if (more) $('list').append(...rows); else $('list').replaceChildren(...rows);
    if (tab === 'log') last = a.lines.at(-1)?.id || 0; else { shown += 50; for (const b of document.querySelectorAll('[data-n]')) b.textContent = a.count[b.dataset.n]; }
    $('more').hidden = !a.more; $('empty').hidden = $('list').childElementCount > 0; $('empty').textContent = find && tab !== 'log' ? `Nobody in this list matches "${find}".` : EMPTY[tab]; $('work').hidden = false;
  } catch (x) { if (mine === round) trouble(x); }
};
$('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; $('find').value = ''; say(); list(); });
let wait; $('find').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(list, 250); }); $('findBox').addEventListener('submit', e => { e.preventDefault(); list(); }); $('more').addEventListener('click', () => list(true));
ask('/api/me').then(({ me }) => { who(me); return list(); }).catch(trouble);
