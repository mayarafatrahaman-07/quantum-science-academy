/* The opening, the resting hero and the lens in the app section. One canvas and one renderer for all three.

   The page itself is normal HTML and never waits for this file: a still image is there first, and the 3D
   takes over when it is ready. If it can't (no WebGL, reduced motion, data saver, weak phone), the still stays.

   Scrolling moves the camera. On a first visit the hero is pinned at the top of a runway, which is nothing but
   scroll length. One value, s, says how far down the runway the page is: 0 is the lens, 1 is the homepage. Scroll
   down and the camera goes in, scroll up and it comes back. For a visitor who only watches, the page moves down its
   own runway at film speed. Scrolling is never locked or slowed; only the camera follows it a little softly. */
const root = document.documentElement, $ = s => document.querySelector(s), html = document.body;
const intro = $('#qsaIntro'), stageBox = $('.hero-stage'), canvas = $('#qsaStage'), home = $('#home'), replay = $('.replay'), appBox = $('#app');
const line = $('.opening-line'), scale = $('.opening-scale'), bar = $('.opening-bar'), hint = $('.opening-hint'), veil = $('.opening-veil'), film = $('.opening-film'), skip = $('.opening-skip');
const LINES = ['Look closer.', 'Biology: an onion cell.', 'Chemistry: the DNA in its nucleus.', 'Physics: the electron cloud of one atom.'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), net = navigator.connection || {}, save = !!net.saveData || /(^|-)2g$/.test(net.effectiveType || '');
const touch = matchMedia('(pointer: coarse)').matches, small = Math.min(innerWidth, innerHeight) < 700, tier = small || touch ? 'low' : 'high';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

function canDraw() {
  if (typeof WebGL2RenderingContext === 'undefined') return false;
  try { const c = document.createElement('canvas'), g = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!g) return false; g.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; }
}
const weak = touch && ((navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 3);
const mode = reduce.matches || save ? 'still' : weak || !canDraw() ? 'film' : 'live';
root.dataset.scene = mode;

const seen = () => { try { localStorage.setItem('qsa-intro', '1'); } catch {} };
const shut = on => { for (const n of [$('.header'), $('#main-content'), $('.footer')]) if (n) n.inert = on; };
const say = i => { if (line.dataset.at === String(i)) return; line.dataset.at = i; line.textContent = LINES[i]; line.classList.remove('swap'); void line.offsetWidth; line.classList.add('swap'); };

/* ---------- live 3D ---------- */
let stage = null, parts = null, frame = 0, last = 0, clock = 0, px = 0, py = 0, aimX = 0, aimY = 0, inHero = true, inApp = false, host = 'hero', shot = null, reel = false;
let run = 0, trip = null, arriving = null;   // the runway in pixels, the visitor's place on it, and the arrival after Skip
const T = small ? 5.2 : 9, ARRIVE = small ? 1.45 : 1.7;   // seconds when it plays by itself: phones 5.9 in all, desktop 9.4
const moving = () => !!(trip && (trip.auto || trip.s < 1)) || !!arriving;

async function build(full) {
  const [G, path, atom] = await Promise.all([import('./scene/stage.js'), import('./scene/path.js'), import('./scene/atom.js'), document.fonts?.load('600 20px "Anek Latin Wide"')]);
  parts = { ...path, atom: atom.buildAtom };
  const inner = full ? await deep() : {};
  stage = G.createStage(canvas, { tier, dpr: SHARP, worlds: o => ({ ...Object.fromEntries(Object.entries(inner).map(([k, f]) => [k, f(o)])), atom: parts.atom(o) }) });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(frame); frame = 0; stageBox.classList.remove('live'); $('.app-stage')?.classList.remove('on'); replay.hidden = true; root.dataset.scene = 'still'; clear(Math.max(0, scrollY - run)); finish(); });
  fit(); await stage.warm(); return stage;
}
const deep = async () => { const [c, d] = await Promise.all([import('./scene/cells.js'), import('./scene/dna.js')]); return { cell: c.buildCells, dna: d.buildDna }; };
/* Pixel density: capped, and lowered as far as needed when frames come too slowly, so the move stays smooth. */
const SHARP = tier === 'high' ? 1.75 : 1.6; let cut = 1, took = [], calm = false, size = '';
function fit() {
  const b = canvas.parentElement.getBoundingClientRect(), a = [Math.round(b.width), Math.round(b.height), Math.min(devicePixelRatio || 1, SHARP) * cut, innerWidth / innerHeight]; if (!a[0] || !a[1] || size === String(a)) return;
  size = String(a); stage.resize(...a);
}
function pace(ms, rest) {   // rest: the picture stands still, so phones draw only 30 a second on purpose
  if (ms > 250 || rest !== calm) { calm = rest; took = []; return; } took.push(ms); const n = took.length - 3, first = cut === 1; if (n !== 13 && !(first && n === 5)) return;
  const s = took.slice(3).sort((a, b) => a - b), usual = n === 5 ? s[2] : s.slice(0, 10).reduce((a, b) => a + b) / 10;   // one hiccup is not a slow device
  if (n === 13) took = []; else if (usual < 40) return;
  if (usual > (rest ? 46 : 24) && cut > .42) { took = []; cut = Math.max(.41, cut * clamp(Math.sqrt((rest ? 34 : 15) / usual), first ? .55 : .8, .86)); fit(); }
}

function draw(now) {
  frame = 0; if (document.hidden || !stage) return;
  const dt = Math.min(.05, last ? (now - last) / 1000 : .016), idle = !moving() || !!(trip && !trip.auto && trip.s === place());
  if (idle && tier === 'low' && now - last < 30) { ask(); return; }   // phones rest at 30 frames a second
  if (last) pace(now - last, idle); last = now; clock += dt; px += (aimX - px) * .05; py += (aimY - py) * .05;
  if (host === 'hero') {
    if (arriving) { arriving.at += dt; const l = clamp(arriving.at / ARRIVE); arrive(1 - Math.pow(1 - l, 3)); if (l >= 1) { arriving = null; stage.settle(); finish(); } ask(); return; }
    if (trip && (trip.auto || trip.s < 1 || place() < 1)) { travel(dt); ask(); return; }
    if (inHero) { stage.hero(1, clock, { px, py, scroll: clamp((scrollY - run) / innerHeight) }); ask(); }
  } else if (inApp) { const b = appBox.querySelector('.app-track').getBoundingClientRect(), k = clamp(-b.top / Math.max(1, b.height - innerHeight)); stage.app(clamp(k * 1.12 + clamp(1 - b.top / innerHeight) * .10 - .10), clock, { px }); ask(); }
}
const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };

/* ---------- the runway ---------- */
const place = () => run ? clamp(scrollY / run) : 1, to = y => scrollTo({ top: y, behavior: 'instant' });
const measure = () => { run = root.hasAttribute('data-run') ? home.parentElement.offsetHeight - home.offsetHeight : 0; };
window.qsaTop = () => run;   // where the homepage itself begins, for the progress line and "Back to top"
/* Film time to place: ease in once, cruise, ease out once, then the arrival. */
let landsAt = 0; const timed = t => { const L = parts.LANDING; if (!landsAt) { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; parts.ease(m) < L ? a = m : b = m; } landsAt = a * T; } return t < landsAt ? parts.ease(t / T) : L + (1 - L) * (1 - Math.pow(1 - clamp((t - landsAt) / ARRIVE), 3)); };
const timeAt = s => { timed(0); let a = 0, b = landsAt + ARRIVE; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; timed(m) < s ? a = m : b = m; } return a; };

function travel(dt) {
  const o = trip, L = parts.LANDING;
  if (o.auto) {
    if (o.wrote !== undefined && Math.abs(scrollY - o.wrote) > 3) steer();   // the visitor pulled the scroll bar
    else { o.t += dt * o.speed; o.s = o.t >= landsAt + ARRIVE ? 1 : timed(o.t); to(o.s * run); o.wrote = scrollY; if (o.s >= 1) o.auto = false; }
  }
  if (!o.auto) { const goal = place(); o.s += (goal - o.s) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - o.s) < .0004) o.s = goal; o.still = o.s === goal ? (o.still || 0) + dt : 0; }
  scale.style.setProperty('--at', o.s.toFixed(4)); if (o.fade > 0) o.fade = Math.max(0, o.fade - dt * 2.4);
  if (o.s < L) {
    if (root.dataset.opening !== 'play') { root.dataset.opening = 'play'; replay.hidden = true; shut(true); stage.refill(); fit(); }
    const f = stage.opening(o.s / L * parts.ZOOM, clock); say(f.name); veil.style.opacity = Math.max(step(o.s, L * .945, L * .995), o.fade || 0);
    const text = o.auto ? (f.name ? '' : 'Scroll to move, or just watch.') : o.still > 1.6 ? 'Scroll to go on.' : ''; if (text) hint.textContent = text; bar.classList.toggle('hint', !!text); return;
  }
  arrive((o.s - L) / (1 - L)); if (o.s >= 1) finish();
}
/* The light opens onto the homepage. l runs from 0 to 1. */
function arrive(l) {
  if (root.dataset.opening !== 'land') { root.dataset.opening = 'land'; shut(false); seen(); fit(); }
  stage.hero(l, clock, { px: px * l, py: py * l }); veil.style.opacity = 1 - step(l, .10, .80);
}
function finish() { const had = root.dataset.opening; if (had) seen(); delete root.dataset.opening; veil.style.opacity = ''; shut(false); replay.hidden = root.dataset.scene === 'still'; if (had && document.activeElement === skip) $('.logo')?.focus({ preventScroll: true }); if (stage) fit(); }

/* Any touch of the wheel, a finger or a scroll key hands the camera over to the visitor. */
function steer() { if (trip?.auto) { trip.auto = false; trip.still = 0; } }
/* A tap finishes the move quickly. */
function glide() { if (reel) return filmDone(); const o = trip; if (!o || o.s >= 1) return; o.t = timeAt(o.s); o.speed = clamp((landsAt - o.t) / .9, 1, 9); o.auto = true; o.wrote = undefined; }
/* Skip and Esc: straight to the page, and the runway is gone. */
function leave() { if (reel) return filmDone(); if (!trip || !root.dataset.opening) return; clear(); arriving = { at: 0 }; arrive(0); last = 0; ask(); }
function clear(y = 0) { if (!root.hasAttribute('data-run')) return; run = 0; trip = null; root.removeAttribute('data-run'); to(y); }
/* Once the visitor is reading further down, the runway above is taken away and its worlds are freed. */
function tidy() { if (run && trip && !trip.auto && scrollY > run + innerHeight * 1.1) { clear(scrollY - run); if (root.dataset.opening) finish(); stage?.settle(); } }
let rest = 0; if ('onscrollend' in window) addEventListener('scrollend', tidy); else addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(tidy, 260); }, { passive: true });

addEventListener('wheel', () => reel ? filmDone() : steer(), { passive: true });
addEventListener('touchstart', e => { if (!reel && !e.target.closest?.('.opening-bar')) steer(); }, { passive: true });
addEventListener('touchmove', () => { if (reel) filmDone(); }, { passive: true });
addEventListener('keydown', e => {
  if (!root.dataset.opening || root.dataset.opening === 'wait') return;
  if (e.key === 'Escape') { e.preventDefault(); leave(); } else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) || (e.key === ' ' && e.target !== skip)) reel ? filmDone() : steer();
});
intro.addEventListener('click', e => { if (root.dataset.opening !== 'wait' && !e.target.closest('.opening-bar')) glide(); });
skip.addEventListener('click', leave);
addEventListener('scroll', () => { if (trip) ask(); }, { passive: true });

function begin(fade = 0) {
  const old = trip; host = 'hero'; stageBox.classList.add('live'); measure(); trip = { s: 0, t: 0, auto: scrollY < 4, speed: 1, still: 0, fade }; arriving = null; if (old) trip.auto = true;
  say(0); last = 0; travel(0); ask();
}
async function again() {
  replay.hidden = true; if (mode !== 'live') return runFilm();
  try {
    if (host !== 'hero') moveTo('hero'); if (!stage) await build(true);
    if (!stage.worlds.cell) { const w = await deep(); stage.load(o => ({ cell: w.cell(o), dna: w.dna(o) })); await stage.warm(); }
    root.setAttribute('data-run', ''); history.scrollRestoration = 'manual'; to(0); trip = null; begin(1);
  } catch (e) { console.warn('The 3D opening could not start.', e); clear(); replay.hidden = false; }
}
replay.addEventListener('click', again); window.qsaIntro = again;

/* ---------- the same canvas shows the app through the lens ---------- */
function moveTo(where) {
  const box = where === 'app' ? $('.app-stage') : stageBox; if (host === where || !box) return; box.append(canvas); host = where; $('.app-stage')?.classList.toggle('on', where === 'app'); stageBox.classList.toggle('live', where === 'hero'); fit(); last = 0; ask();
}
function watch() {
  new IntersectionObserver(e => { inHero = e[0].isIntersecting; if (inHero) { if (host === 'app') moveTo('hero'); last = 0; ask(); } }).observe(home);
  if (!appBox) return; const track = appBox.querySelector('.app-track');
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); shot = new Image(); shot.decoding = 'async'; shot.src = 'assets/images/scene/app-in-lens.webp'; shot.decode().then(() => { stage.screen(shot); appBox.classList.add('live'); if (inApp) moveTo('app'); }).catch(() => {}); }, { rootMargin: '120% 0px' }).observe(track);
  new IntersectionObserver(e => { inApp = e[0].isIntersecting; if (inApp && appBox.classList.contains('live') && !moving()) moveTo('app'); last = 0; ask(); }).observe(track);
}

/* ---------- the recorded opening, for weak phones and browsers without 3D ---------- */
const CUES = [.224, .462, .75];   // where the recorded film changes worlds
function runFilm() {
  if (!film) return; const name = 'assets/videos/opening-' + (innerWidth / innerHeight < 1 ? 'phone' : 'wide'); let ok = false; root.dataset.opening = root.dataset.opening === 'wait' ? 'wait' : 'play'; reel = true;
  if (!film.src && !film.childElementCount) for (const [ext, type] of [['webm', 'video/webm; codecs="vp9"'], ['mp4', 'video/mp4']]) { const s = document.createElement('source'); s.src = `${name}.${ext}`; s.type = type; film.append(s); }
  hint.textContent = touch ? 'Tap or swipe to go to the page.' : 'Click or scroll to go to the page.'; bar.classList.add('hint'); film.currentTime = 0; const mark = () => { if (!reel) return; const p = film.currentTime / (film.duration || 6); scale.style.setProperty('--at', (p * .9).toFixed(3)); const i = p < CUES[0] ? 0 : p < CUES[1] ? 1 : p < CUES[2] ? 2 : 3; say(i); bar.classList.toggle('hint', !i); requestAnimationFrame(mark); };
  film.onplaying = () => { ok = true; mark(); film.classList.add('on'); shut(true); if (root.dataset.opening === 'wait') root.dataset.opening = 'play'; };
  film.onended = filmDone; film.onerror = () => { if (!ok) filmDone(); };
  film.load(); film.play().catch(filmDone); setTimeout(() => { if (!ok) filmDone(); }, 4000);
}
function filmDone() { if (!reel) return; reel = false; film.pause(); veil.style.opacity = 1; film.classList.remove('on'); root.dataset.opening = 'land'; shut(false); seen(); requestAnimationFrame(() => { veil.style.transition = 'opacity .7s'; veil.style.opacity = 0; }); setTimeout(() => { delete root.dataset.opening; veil.style.cssText = ''; replay.hidden = false; }, 760); }

/* ---------- start ---------- */
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { aimX = e.clientX / innerWidth * 2 - 1; aimY = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; ask(); } });
function resized() {
  if (!stage) return; if (run) { const was = run, y = scrollY; measure(); if (run !== was) to(y <= was ? y / was * run : y - was + run); if (trip) trip.wrote = undefined; } fit(); ask();
}
let sized = 0; new ResizeObserver(() => { clearTimeout(sized); sized = setTimeout(resized, 60); }).observe(stageBox);

const idle = f => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 200);
async function start() {
  const first = root.dataset.opening === 'wait';
  if (mode === 'still') { window.qsaOpenPage?.(); return; }
  if (mode === 'film') { clear(); if (first) runFilm(); else replay.hidden = false; return; }
  if (!first) await new Promise(idle);
  try {
    await build(first); watch();
    if (root.dataset.opening === 'wait') begin();
    else { delete root.dataset.opening; stage.settle(); stage.hero(1, 0); stageBox.classList.add('live'); replay.hidden = false; ask(); }
  } catch (e) { console.warn('The 3D scene could not start; the still image stays.', e); window.qsaOpenPage?.(); clear(); finish(); stageBox.classList.remove('live'); replay.hidden = true; root.dataset.scene = 'still'; }
}
start();
reduce.addEventListener?.('change', e => {
  if (!e.matches) return; if (reel) filmDone(); clear(Math.max(0, scrollY - run)); arriving = null; cancelAnimationFrame(frame); frame = 0; root.dataset.scene = 'still'; if (root.dataset.opening) finish();
  stage = null; stageBox.classList.remove('live'); appBox?.classList.remove('live'); $('.app-stage')?.classList.remove('on'); replay.hidden = true;
});
export { stage };
