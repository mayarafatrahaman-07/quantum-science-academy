import { play } from './quiz.js';
import { $, ask, button, el, nobatch, pick, row, trouble, who } from './common.js';
try {
  const { me } = await ask('/api/me'); who(me); const d = await ask('/api/batches'), b = pick(d.batches, d.role);
  if (d.role !== 'student') $('title').textContent = 'Only for students'; else if (!b) $('page').append(nobatch(d.role)); else {
    const notes = b.notes.filter(x => x.saved), mine = (await ask('/api/bank?batch=' + encodeURIComponent(b.id))).saved.slice(0, 100), questions = mine.length ? (await ask('/api/bank', { batch: b.id, list: mine })).questions : [], box = el('div'), part = (t, ...x) => el('section', { className: 'acc-sec' }, el('h2', { className: 'acc-h2', textContent: t }), ...x), start = () => play(questions, box, { end: () => box.replaceChildren(el('p', { textContent: 'That was the last one.' }), button('Again', start)) });
    $('page').append(part('Notes', notes.length ? el('ul', { className: 'acc-go' }, ...notes.map(x => row(x.video ? 'video' : x.file || 'note', '/batch.html?note=' + encodeURIComponent(x.id), x.title, [x.subject, x.chapter].filter(Boolean).join(', '), ''))) : el('p', { className: 'acc-small', textContent: 'Open a note and press Save. It comes here.' })), part('Questions', questions.length ? box : el('p', { className: 'acc-small', textContent: 'Press Save under a right answer. The question comes here.' }))); if (questions.length) start();
  }
} catch (x) { trouble(x); }
