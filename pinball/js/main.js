/* Which machine you play, input, the clock, and the bits of page around the table. */
(function () {
'use strict';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
// settings are shared by all machines; scores belong to one
const store = { get: (k, d) => read('comet-rodeo.' + k, d), set: (k, v) => write('comet-rodeo.' + k, v) }, MACHINES = { comet: Comet.machine, orbit: Orbit.machine, manor: Manor.machine };
let machine, game, view, renderer, scores, muted = store.get('muted', false), tune = store.get('music', true), mode = store.get('view', 0), paused = false, message = 'Press start', until = 0;

/* ----- page ----- */
function showScores() {
  for (const el of document.querySelectorAll('.scores')) {
    el.textContent = '';
    if (!scores.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = 'No scores yet. The first one is yours.'; el.append(li); }
    for (const s of scores) { const li = document.createElement('li'), b = document.createElement('b'), i = document.createElement('span'); b.textContent = s.name; i.textContent = Number(s.score).toLocaleString('en'); li.append(b, i); el.append(li); }
  }
}
const best = () => (scores[0] ? scores[0].score : 0);
function sheet(name) { for (const id of ['start', 'over', 'pause']) $(id).hidden = id !== name; document.body.classList.toggle('playing', !name); }
function begin() { if (!view) return; Sound.start(); saveScore(); paused = false; game.start(); sheet(null); $('table').focus({ preventScroll: true }); }
let pending = null, overAt = -1e9;
function saveScore() {
  if (pending === null) return;
  const name = ($('name').value.trim() || 'You').slice(0, 8); store.set('name', name);
  scores.push({ name, score: pending }); scores.sort((a, b) => b.score - a.score); scores.length = Math.min(5, scores.length); write(machine.key + 'scores', scores); pending = null; showScores();
}
function gameOver(score) {
  const makes = score > 0 && (scores.length < 5 || score > scores[4].score);
  $('final').textContent = score.toLocaleString('en'); $('verdict').textContent = makes ? (score > best() ? 'New best score' : 'You made the board') : 'Game over';
  $('sign').hidden = !makes; $('name').value = store.get('name', ''); pending = makes ? score : null; $('live').textContent = `Game over. ${score} points.`;
  sheet('over');
  // wait a moment, so keys still being mashed do not end up in the name or start a new game
  if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => { if (!$('over').hidden) makes ? $('name').select() : $('again').focus({ preventScroll: true }); }, 900);
  overAt = performance.now();
}
function pause(on) { if (on === paused || (on && game.state !== 'play' && game.state !== 'bonus')) return; paused = on; release(); Sound.rolling(0); Sound.hush(on); sheet(on ? 'pause' : null); if (on) $('resume').focus({ preventScroll: true }); }
function setMute(m) { muted = m; Sound.mute(m); store.set('muted', m); $('sound').setAttribute('aria-pressed', String(!m)); $('sound').classList.toggle('off', m); }
function setTune(on) { tune = on; Sound.music(on); store.set('music', on); $('music').textContent = machine.music + (on ? ' on' : ' off'); $('music').setAttribute('aria-pressed', String(on)); }
function setView(m) { mode = [0, 1, 2].includes(m) ? m : 0; store.set('view', mode); $('view').textContent = 'View: ' + ['follow the ball', 'full table', 'whole machine'][mode]; }
const full = document.documentElement.requestFullscreen && document.fullscreenEnabled;
function fullscreen() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen().catch(() => { $('full').hidden = true; }); }
// a short buzz in the hand, on phones that have one
const BUZZ = { bumper: 14, sling: 12, drop: 10, stand: 8, knock: 45, ramp: 16, tilt: 200, nudge: 18, plunge: 15, pin: 50, draw: 4 };
const buzz = e => { const b = machine.buzz[e.type] || BUZZ[e.type]; if (b && !calm && !muted && navigator.vibrate) try { navigator.vibrate(b); } catch { /* not allowed here */ } };

/* ----- the row of machines: walk to another one ----- */
function choose(id) {
  machine = MACHINES[id]; store.set('machine', id); game = new machine.Game(); scores = read(machine.key + 'scores', []); if (!Array.isArray(scores)) scores = [];
  document.body.dataset.machine = id; document.title = machine.name + ' pinball'; Sound.use(id); setTune(tune); showScores();
  for (const b of document.querySelectorAll('.pick button')) b.setAttribute('aria-pressed', String(b.dataset.id === id));
  for (const s of document.querySelectorAll('.swap')) s.replaceChildren(...Object.values(MACHINES).filter(m => m.id !== id).map(m => { const b = document.createElement('button'); b.textContent = 'Play ' + m.name; b.onclick = () => walk(m.id); return b; }));
  $('how').replaceChildren(...machine.how.map(([a, t]) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = a; li.append(b, t); return li; }));
}
const loading = f => { $('go').disabled = f < 1; $('go').textContent = f < 1 ? 'Loading ' + Math.round(f * 100) + '%' : 'Start game'; };
function failed(e) { console.error(e); if (renderer) { $('nogl').firstElementChild.textContent = 'The machines could not be loaded'; $('nogl').lastElementChild.textContent = 'Check your connection, then open this page again.'; } $('start').hidden = true; $('nogl').hidden = false; }
async function setup() {
  // if one machine cannot be fetched, stand in front of another
  let busy = true, ok = false; loading(0); for (const id of [machine.id, ...Object.keys(MACHINES).filter(k => k !== machine.id)]) { if (id !== machine.id) choose(id); try { await machine.load(f => { if (busy) loading(f); }); ok = true; break; } catch (e) { console.error(e); $('live').textContent = machine.name + ' could not be loaded'; } }
  busy = false; loading(1); if (!ok) throw new Error('nothing could be loaded');
  view = new machine.View(renderer, calm); $('hud').replaceChildren(view.panel.canvas); fit();
  // draw it once out of sight, so the first moments are smooth
  view.render(game, 0, message, best(), mode);
}
// walk into the hall first; the card with the start button comes when you reach the machine, or as soon as you touch or press anything
let came = false;
function arrive() {
  if (came || calm) return; came = true; const b = document.body, show = () => { clearTimeout(late); b.classList.remove('arriving'); removeEventListener('pointerdown', show); removeEventListener('keydown', show); }, late = setTimeout(show, 4300);
  b.classList.add('arriving'); addEventListener('pointerdown', show); addEventListener('keydown', show);
}
let walking = false;
function walk(id) {
  if (walking || id === machine.id || !view) return; walking = true; saveScore(); release(); Sound.rolling(0); Sound.gallop(false); Sound.hush(false); document.body.classList.remove('ready'); $('hud').hidden = true; sheet('start'); paused = false;
  setTimeout(() => { const old = view; view = null; old.dispose(); choose(id); requestAnimationFrame(async () => { try { await setup(); } catch (e) { return failed(e); } arrive(); document.body.classList.add('ready'); walking = false; const b = document.querySelector('.pick [aria-pressed=true]'); if (b) b.focus({ preventScroll: true }); }); }, calm ? 60 : 420);
}

/* ----- input: several keys or fingers can hold the same flipper ----- */
const held = { l: new Set(), r: new Set(), p: new Set() };
function hold(k, id, on) {
  const s = held[k], was = s.size > 0; on ? s.add(id) : s.delete(id); const is = s.size > 0; if (was === is) return;
  if (k === 'p') game.setPull(is); else game.flip(k === 'l' ? 0 : 1, is);
}
function release() { letGo(false); for (const k in held) { if (k === 'p' && held.p.size) game.pull = 0; for (const id of [...held[k]]) hold(k, id, false); } }
const KEYS = { ArrowLeft: 'l', KeyZ: 'l', ShiftLeft: 'l', ArrowRight: 'r', Slash: 'r', KeyM: 'r', ShiftRight: 'r', Space: 'p', ArrowDown: 'p', Enter: 'p' };
const NUDGE = { KeyA: [1, -.35], KeyD: [-1, -.35], ArrowUp: [0, -1], KeyW: [0, -1] };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.code === 'Enter') { e.preventDefault(); begin(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyC' && !e.repeat) return setView((mode + 1) % 3);
  if (e.code === 'KeyF' && !e.repeat && full) return fullscreen();
  if (e.code === 'KeyJ' && !e.repeat) return setTune(!tune);
  if (e.code === 'KeyS' && !e.repeat) return setMute(!muted);
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) return pause(!paused);
  const k = KEYS[e.code], n = NUDGE[e.code]; if (!k && !n) return;
  const sheetOpen = !document.body.classList.contains('playing');
  if (sheetOpen) { if (k === 'p' && performance.now() - overAt > 900 && e.code !== 'ArrowDown' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SUMMARY' && !e.repeat) { e.preventDefault(); paused ? pause(false) : begin(); } return; }
  if (e.target.tagName === 'BUTTON' && k === 'p') e.target.blur();
  e.preventDefault(); if (e.repeat) return; Sound.start(); if (k) hold(k, e.code, true); else game.nudge(...n);
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) hold(k, e.code, false); });
const table = $('table');
// the plunger: take hold of it, or of the table near it, and pull towards you. The further you pull, the harder it hits
let drag = null, launches = store.get('launches', 0);
const waiting = () => game.state === 'play' && !paused && game.laneBall() && !game.laneBall().auto, reach = () => Math.max(90, Math.min(190, innerHeight * .2));
function near(e) { if (!view || !waiting()) return false; const k = view.knobAt(); return e.clientX > Math.min(k.x - 130, innerWidth * .6) && e.clientY > k.y - innerHeight * .55; }
function letGo(fire) { if (!drag) return; drag = null; table.style.cursor = ''; if (!fire) game.drawPull(0); else if (game.pull > .03) { launches++; store.set('launches', launches); } game.setPull(false); }
table.addEventListener('pointermove', e => {
  if (drag && drag.id === e.pointerId) { if (!waiting()) return letGo(false); game.drawPull((e.clientY - drag.y) / drag.len); }
  else if (e.pointerType === 'mouse' && !drag) table.style.cursor = document.body.classList.contains('playing') && near(e) ? 'grab' : '';
});
table.addEventListener('pointerdown', e => {
  if (!document.body.classList.contains('playing')) return; e.preventDefault(); Sound.start();
  if (!drag && !game.pulling && near(e)) { drag = { id: e.pointerId, y: e.clientY, len: Math.min(reach(), Math.max(60, innerHeight - e.clientY - 6)) }; table.style.cursor = 'grabbing'; try { table.setPointerCapture(e.pointerId); } catch { /* it has already gone */ } game.drawPull(0); return; }
  hold(e.clientX < innerWidth / 2 ? 'l' : 'r', e.pointerId, true);
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (drag && drag.id === e.pointerId) letGo(t === 'pointerup'); for (const k in held) hold(k, e.pointerId, false); });
$('nudge').addEventListener('pointerdown', e => { e.preventDefault(); game.nudge(Math.random() < .5 ? .5 : -.5, -1); });
for (const id of ['table', 'nudge']) for (const t of ['contextmenu', 'touchstart']) $(id).addEventListener(t, e => e.preventDefault(), { passive: false });
$('go').onclick = begin; $('again').onclick = begin; $('resume').onclick = () => pause(false); $('restart').onclick = () => { Sound.hush(false); begin(); }; $('music').onclick = () => setTune(!tune); $('view').onclick = () => setView((mode + 1) % 3); for (const b of document.querySelectorAll('.pick button')) b.onclick = () => walk(b.dataset.id); $('full').onclick = fullscreen; $('full').hidden = !full; $('halt').onclick = () => pause(!paused); $('sound').onclick = () => setMute(!muted);
addEventListener('pagehide', saveScore);
addEventListener('blur', () => { release(); pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Sound.hush(true); } else if (!paused) Sound.hush(false); });

/* ----- the clock ----- */
let lastT = 0, owed = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now; if (!view) return;
  view.slowmo = Math.max(0, (view.slowmo || 0) - dt); const pace = view.slowmo > 0 && !calm ? .3 : 1; // a beat of slow motion for the big moments
  if (!paused) { owed += dt * pace; while (owed >= Engine.DT) { game.step(); owed -= Engine.DT; } }
  for (const e of game.take()) {
    Sound.play(e); view.on(e); buzz(e);
    if (e.type === 'say') { message = e.text; until = now + e.hold * 1000; if (e.hold < 8) $('live').textContent = e.text; }
    if (e.type === 'over') { if (e.score > best()) view.celebrate(); gameOver(e.score); }
  }
  const lane = game.state === 'play' && game.laneBall() && !game.laneBall().auto;
  $('nudge').hidden = !!lane;
  view.loud = now <= until; if (!view.loud) message = game.state === 'attract' ? 'Press start' : game.state === 'over' ? 'Game over' : lane ? 'Pull the plunger' : machine.status(game);
  let v = 0, x = 270, wire = false; if (!paused) for (const b of game.balls) { const s = Math.hypot(b.vx, b.vy); if (!b.held && s > v) { v = s; x = b.x; wire = !!b.rail; } } Sound.rolling(v, x, wire); Sound.gallop(game.multiball);
  view.render(game, paused ? 0 : dt * pace, message, best(), mode);
  // show how, until you have done it a few times
  const hint = lane && !drag && !paused && !game.pulling && launches < 3 && view.follow.hand > .97; $('pull').hidden = !hint; if (hint) { const k = view.knobAt(); $('pull').style.left = Math.max(8, k.x - k.r - 22 - $('pull').offsetWidth) + 'px'; $('pull').style.top = Math.min(innerHeight - 90, k.y - 50) + 'px'; }
  $('hud').hidden = game.state === 'attract' || view.scoreInView || view.shot === 'glass' || view.shot === 'over';
}
function fit() { if (!view) return; const w = innerWidth, h = innerHeight, touch = matchMedia('(pointer: coarse)').matches; const safe = parseFloat(getComputedStyle($('live')).paddingBottom) || 0;
  const wide = w / h > 1.25, bar = $('halt').getBoundingClientRect().bottom + 6, short = h < 500 && wide, hw = short ? w * .27 : Math.min(view.panel.wide, w - 190), hud = hw * view.panel.canvas.height / view.panel.canvas.width + 22;
  $('hud').style.width = hw + 'px';
  view.resize(w, h, { top: w < 1000 && !short ? bar : 14, hud: Math.max(bar, hud), bottom: (touch && !short ? 78 : 8) + safe, sheet: short ? 8 : $('start').offsetHeight + 24 || 260, over: short ? 8 : Math.max(300, h * .4) }, wide); }

const asked = store.get('machine', 'comet'); choose(MACHINES[asked] ? asked : 'comet'); setMute(muted); setView(mode); sheet('start');
Promise.all([...Object.values(MACHINES).flatMap(m => m.fonts), '500 16px Rubik'].map(f => document.fonts.load(f))).catch(() => {}).then(async () => {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: table, antialias: false, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); await setup();
  } catch (e) { return failed(e); }
  addEventListener('resize', fit); arrive(); document.body.classList.add('ready'); requestAnimationFrame(frame);
  window.pinball = { get game() { return game; }, get view() { return view; }, get machine() { return machine; }, renderer, walk };
});
})();
