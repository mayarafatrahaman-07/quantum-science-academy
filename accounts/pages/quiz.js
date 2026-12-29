/* One question at a time with the answer at once. Used by the mistake book, own practice and saved questions. */
import { ask, button, el, keep } from './common.js';
const LETTERS = ['A', 'B', 'C', 'D'];
export const play = (list, box, { book = false, end } = {}) => {
  let at = 0, right = 0; const total = list.length;
  const draw = () => {
    if (book ? !list.length : at >= total) { if (end) return end(right, total); return box.replaceChildren(el('p', { className: 'acc-small', textContent: 'Your book is empty. Questions you get wrong come here, so you can try them again.' })); }
    const m = book ? list[0] : list[at], status = el('div'); status.setAttribute('role', 'status');
    const options = m.o.map((o, k) => el('button', { type: 'button', className: 'acc-try', onclick: async () => {
      const ok = k === m.a; options.forEach((x, i) => { x.disabled = true; if (i === m.a) x.classList.add('right'); else if (i === k) x.classList.add('wrong'); }); if (ok) right++;
      let text = ok ? 'Right.' : `Not yet. The right answer is ${LETTERS[m.a]}.`; if (book) text = ok ? 'Right. This question leaves your book.' : 'Not yet. It stays in your book.'; if (ok && book) try { await ask('/api/learned', { id: m.test, i: m.i }); } catch (x) { text = 'Right, but this could not be saved. ' + x.message; }
      const last = book ? ok && list.length === 1 : at === total - 1; status.replaceChildren(el('p', { className: ok ? 'acc-ok' : 'acc-no', textContent: text }), ...(m.w ? [el('p', { className: 'acc-lines', textContent: m.w })] : []), el('div', { className: 'qsa-actions' }, button(last ? book ? 'Close' : 'See result' : 'Next question', () => { if (book) list = ok ? list.slice(1) : [...list.slice(1), m]; else at++; draw(); }, 'primary-btn'), ...(m.saved === undefined ? [] : [keep({ kind: 'saved', thing: m.test, question: m.i }, m.saved, ['Save', 'Saved'])]))); } }, el('b', { textContent: LETTERS[k] }), el('span', { textContent: o })));
    box.replaceChildren(el('div', { className: 'pane acc-card' }, el('p', { className: 'acc-small', textContent: `${[m.source, m.subject, m.chapter].filter(Boolean).join(', ')}. ${book ? list.length === 1 ? 'The last one' : list.length + ' in your book' : `Question ${at + 1} of ${total}`}` }), el('p', { className: 'acc-lines acc-q-text', textContent: m.q }), ...options, status));
  }; draw();
};
export const mix = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
