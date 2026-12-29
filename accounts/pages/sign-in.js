import { $, ask, el, say, who } from './common.js';
const CLASSES = ['Class 9', 'Class 10', 'Class 11 Science', 'Class 12 Science', 'NEET', 'JEE', 'Other', 'Staff'];
$('class').append(el('option', { value: '', textContent: 'Choose one' }), ...CLASSES.map(c => el('option', { value: c, textContent: c === 'Staff' ? 'I work at the academy' : c })));
const show = (part, title, line) => { for (const id of ['google', 'details', 'state']) $(id).hidden = id !== part; $('title').textContent = title; $('line').textContent = line; };
const load = src => new Promise((ok, bad) => document.head.append(el('script', { src, onload: ok, onerror: () => bad(new Error('Google sign-in could not load. Check your internet connection, then reload this page.')) })));

/* Google's popup does not work on iPhones and iPads (their browsers block it). There Google's page opens instead and sends the visitor back here.
   An iPad says that it is a Mac, but no Mac has a touch screen. */
const returns = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const ERRORS = { BLOCKED: 'This account is closed. Please call the academy.', FULL: 'Too many people are waiting for approval. Please call the academy.', SIGN_IN_FAILED: 'Google sign-in did not work. Please try again.' };
let ready = false;
const signIn = async () => {
  who(); show('', 'Student Login', 'Sign in with your Google account.');
  try {
    const { clientId, nonce } = await ask('/api/auth/start' + (returns ? '?way=return' : ''));
    if (!ready) { await load(clientId === 'made-up' ? '/local/google.js' : 'https://accounts.google.com/gsi/client'); ready = true; }
    const google = window.google.accounts.id;
    google.initialize({ client_id: clientId, nonce, ...(returns ? { ux_mode: 'redirect', login_uri: location.origin + '/api/auth/return' } : { ux_mode: 'popup' }), callback: async ({ credential }) => { say(); try { open((await ask('/api/auth/google', { credential })).me); } catch (x) { await signIn(); say(x.message); } } });
    $('googleButton').replaceChildren(); google.renderButton($('googleButton'), { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', width: 280 }); $('google').hidden = false;
  } catch (x) { if (x.code === 'NOT_READY') { $('line').textContent = 'Student Login opens soon.'; } else say(x.message); }
};
const phone = () => { $('phoneBox').hidden = $('class').value === 'Staff'; };
const form = me => { show('details', 'Tell us who you are', 'The academy checks this before your account opens.'); $('name').value = me.name === 'No name' ? '' : me.name; $('class').value = me.class || ''; $('phone').value = me.parentPhone || ''; for (const r of document.getElementsByName('adult')) r.checked = me.adult !== null && (r.value === 'yes') === me.adult; phone(); };
const open = me => {
  who(me); const step = (text, state) => el('li', { className: state }, text), link = (text, href, main) => el('a', { className: main ? 'primary-btn' : 'btn', href, textContent: text });
  if (me.status === 'waiting') {
    if (!me.class) return form(me);
    show('state', 'Waiting for approval', 'The academy has your details.');
    $('steps').replaceChildren(step('You signed in', 'done'), step('You sent your details', 'done'), step(me.adult ? 'The academy checks them' : 'The academy talks to your parent and checks them', 'now'), step('Your account opens', ''));
    const change = el('button', { type: 'button', className: 'btn', textContent: 'Change my details' }); change.addEventListener('click', () => form(me)); $('next').replaceChildren(link('Use the free study app', '/app.html', true), change); return;
  }
  const words = { admin: ['Welcome, ' + me.name, 'You are an admin.'], teacher: ['Welcome, ' + me.name, 'You are a teacher here.'], student: ['You are in, ' + me.name, `${me.class}.`] }[me.role];
  show('state', ...words); $('steps').replaceChildren(); $('next').replaceChildren(me.role === 'admin' ? link('Open the admin panel', '/admin.html', true) : link('Open my batch', '/batch.html', true), ...(me.role === 'admin' ? [] : [link('Open the study app', '/app.html')]));
};
$('class').addEventListener('change', phone);
$('details').addEventListener('submit', async e => {
  e.preventDefault(); const adult = document.querySelector('[name=adult]:checked'), button = e.target.querySelector('[type=submit]'); button.disabled = true; say();
  try { open((await ask('/api/me/details', { name: $('name').value, class: $('class').value, adult: adult ? adult.value === 'yes' : null, parentPhone: $('phone').value })).me); $('title').scrollIntoView({ block: 'center' }); }
  catch (x) { if (x.code === 'SIGN_IN') await signIn(); say(x.message); const at = { NAME: $('name'), CLASS: $('class'), AGE: document.getElementsByName('adult')[0], PHONE: $('phone') }[x.code]; if (at) at.focus(); if (x.code === 'LOCKED') start(); }
  button.disabled = false;
});
const start = async () => { try { open((await ask('/api/me')).me); } catch (x) { if (x.code === 'SIGN_IN') await signIn(); else { show('', 'Student Login', ''); say(x.message); } } };
const wrong = new URLSearchParams(location.search).get('error'); if (wrong) history.replaceState(null, '', '/sign-in.html');
await start(); if (wrong) say(ERRORS[wrong] || 'Something went wrong. Please try again.');
