import { $, ask, el, nobatch, pick, testRow, trouble, who } from './common.js';
try {
  const { me } = await ask('/api/me'); who(me); const d = await ask('/api/batches'), b = pick(d.batches, d.role), pupil = d.role === 'student';
  if (!b) $('page').append(nobatch(d.role)); else {
    const list = el('div'), tabs = el('div', { className: 'acc-switch' }); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Kind');
    const show = kind => { for (const x of tabs.children) x.setAttribute('aria-pressed', String(x.dataset.kind === kind)); const all = b.tests.filter(t => t.kind === kind), done = t => t.did === 'done' || t.state === 'over', part = (title, some) => some.length ? [el('h2', { className: 'acc-h2 acc-gap', textContent: title }), el('ul', { className: 'acc-go' }, ...some.map(t => testRow(t, pupil)))] : [];
      list.replaceChildren(...part(pupil ? 'Write now' : 'Open now', all.filter(t => t.state === 'open' && !done(t))), ...part('Coming', all.filter(t => t.state === 'soon')), ...part('Finished', all.filter(done)), ...(all.length ? [] : [el('p', { className: 'acc-empty', textContent: kind === 'test' ? 'There are no tests yet.' : 'There is no practice yet.' })])); };
    for (const [kind, text] of [['test', 'Tests'], ['practice', 'Practice']]) { const x = el('button', { type: 'button', textContent: text, onclick: () => show(kind) }); x.dataset.kind = kind; tabs.append(x); }
    const add = k => el('a', { className: 'btn compact-btn', href: `/teach.html?test=new&kind=${k}&batch=${encodeURIComponent(b.id)}`, textContent: k === 'test' ? 'Make a test' : 'Make a practice' });
    $('page').append(tabs, ...(pupil ? [] : [el('div', { className: 'qsa-actions' }, add('test'), add('practice'))]), list); show('test');
  }
} catch (x) { trouble(x); }
