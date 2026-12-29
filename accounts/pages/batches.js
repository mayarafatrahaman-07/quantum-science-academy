import { $, ask, button, date, el, say, span, twice, who } from './common.js';
const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Bengali'], many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
$('subjects').append(...SUBJECTS.map(s => el('label', { className: 'check' }, el('input', { type: 'checkbox', name: 'subject', value: s }), el('span', { textContent: s }))));
let now = null, editing = null, adding = '';
const trouble = x => { if (x.code === 'SIGN_IN') { location.href = '/sign-in.html'; return; } if (x.code === 'NOT_ALLOWED') $('title').textContent = 'Only for admins'; say(x.message); };
const show = part => { for (const id of ['list', 'one', 'form']) $(id).hidden = id !== part; $('make').hidden = part !== 'list'; if (part !== 'list') $('empty').hidden = true; };

const all = async () => { const { batches, today } = await ask('/api/admin/batches'); now = null; $('title').textContent = 'Batches'; show('list'); $('empty').hidden = batches.length > 0;
  $('list').replaceChildren(...batches.map(b => el('li', { className: 'pane acc-batch' }, el('div', {}, el('h2', {}, el('a', { href: '#' + b.id, textContent: b.name })), el('p', { textContent: `${b.exam}: ${b.subjects.join(', ')}` }), el('p', { className: 'acc-small', textContent: `${many(b.students, 'student')}, ${many(b.notes, 'note')}` })), span(b, today)))); };
const change = (path, data, words) => async b => { b.disabled = true; say(); try { await ask('/api/admin/' + path, data); await (data.do === 'remove' ? leave() : one(now.batch.id)); say(words, true); } catch (x) { if (x.code === 'CHANGED' && now) await one(now.batch.id).catch(() => {}); trouble(x); b.disabled = false; } };
const leave = async () => { history.replaceState(null, '', location.pathname); await all(); };
const row = (p, role) => {
  const b = now.batch, me = { role, person: p.id, batch: b.id }, act = el('div', { className: 'do' });
  if (role === 'student') { const day = el('input', { type: 'date', value: p.last || b.last, min: b.first, max: b.last }); day.addEventListener('change', () => { if (day.value) change('member', { ...me, do: 'last day', last: day.value === b.last ? '' : day.value }, `${p.name}: last day ${date(day.value)}.`)(day); }); act.append(el('label', {}, 'Until', day)); day.setAttribute('aria-label', 'Last day of ' + p.name); }
  act.append(twice('Take out', 'Yes, take out', change('member', { ...me, do: 'take out' }, `${p.name} is not in this batch any more.`)));
  return el('li', {}, el('div', { className: 'who' }, p.name, el('small', { textContent: [p.class !== 'Staff' && p.class, p.status !== 'approved' && 'Account not approved now, so nothing opens', p.email].filter(Boolean).join(', ') })), act);
};
const one = async id => { now = await ask('/api/admin/batch?id=' + encodeURIComponent(id)); const b = now.batch; show('one'); $('title').textContent = b.name; $('oneDays').replaceChildren(`${b.exam}: ${b.subjects.join(', ')}`); document.querySelector('#one .acc-span')?.remove(); $('oneDays').after(span(b, now.today));
  for (const role of ['student', 'teacher']) { const list = now[role + 's']; $(role + 's').replaceChildren(...list.map(p => row(p, role))); $(role + 'sN').textContent = list.length; }
  const back = el('a', { className: 'btn', href: '/batches.html', textContent: 'All batches' }); $('oneDo').replaceChildren(button('Change name, subjects or days', () => form(b)), twice('Remove batch', 'Yes, remove it with all notes, tests and doubts', change('batch', { do: 'remove', id: b.id, seen: b.version }, `${b.name} is removed. The students keep their accounts.`)), back); };

const form = b => { say(); editing = b; show('form'); $('title').textContent = b ? 'Change ' + b.name : 'New batch'; $('name').value = b?.name || ''; $('exam').value = b?.exam || ''; $('first').value = b?.first || ''; $('last').value = b?.last || ''; for (const c of document.getElementsByName('subject')) c.checked = !!b?.subjects.includes(c.value); $('name').focus(); };
$('make').addEventListener('click', () => form(null));
$('cancel').addEventListener('click', () => { say(); open(); });
$('form').addEventListener('submit', async e => { e.preventDefault(); const save = e.target.querySelector('[type=submit]'); save.disabled = true; say();
  try { const { id } = await ask('/api/admin/batch', { do: editing ? 'change' : 'make', id: editing?.id, seen: editing?.version, name: $('name').value, exam: $('exam').value, subjects: [...document.getElementsByName('subject')].filter(c => c.checked).map(c => c.value), first: $('first').value, last: $('last').value }); history.replaceState(null, '', '#' + id); await one(id); say(editing ? 'Saved.' : 'The batch is ready. Now add students.', true); }
  catch (x) { trouble(x); ({ NAME: $('name'), EXAM: $('exam'), SUBJECTS: document.getElementsByName('subject')[0], FIRST: $('first'), LAST: $('last') })[x.code]?.focus(); } save.disabled = false; });

let round = 0; const pickSay = text => { $('pickSay').textContent = text; $('pickSay').hidden = !text; };
const choose = async () => { const mine = ++round; try { const { people } = await ask(`/api/admin/choose?batch=${now.batch.id}&role=${adding}&find=${encodeURIComponent($('find').value.trim())}`); if (mine !== round) return;
  $('found').replaceChildren(...people.length ? people.map(p => el('li', {}, el('div', { className: 'who' }, p.name, el('small', { textContent: [p.class !== 'Staff' && p.class, p.email].filter(Boolean).join(', ') })), button('Add', async b => { b.disabled = true; pickSay(''); try { await ask('/api/admin/member', { do: 'add', role: adding, person: p.id, batch: now.batch.id }); b.textContent = 'Added'; } catch (x) { pickSay(x.message); b.disabled = false; } }))) : [el('li', { textContent: adding === 'student' ? 'No approved student to add. Approve new students under People first.' : 'No teacher to add. Give the teacher role under People first.' })]); } catch (x) { pickSay(x.message); } };
for (const b of document.querySelectorAll('[data-add]')) b.addEventListener('click', () => { adding = b.dataset.add; say(); pickSay(''); $('pickTitle').textContent = (adding === 'student' ? 'Add students to ' : 'Add a teacher to ') + now.batch.name; $('find').value = ''; $('found').replaceChildren(); $('pick').showModal(); choose(); });
let wait; $('find').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(choose, 250); }); $('done').addEventListener('click', () => $('pick').close()); $('pick').addEventListener('close', () => one(now.batch.id).catch(trouble));

const open = () => (location.hash.length > 1 ? one(location.hash.slice(1)) : all()).catch(async x => { trouble(x); if (x.code === 'NO_BATCH') await leave().catch(trouble); });
addEventListener('hashchange', () => { say(); open(); }); ask('/api/me').then(({ me }) => { who(me); return open(); }).catch(trouble);
