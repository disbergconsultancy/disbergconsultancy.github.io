/* Comet Rodeo: input, the clock, and the bits of page around the table. */
(function () {
'use strict';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('comet-rodeo.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('comet-rodeo.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const game = new Sim.Game(); let view, scores = store.get('scores', []), muted = store.get('muted', false), tune = store.get('music', true), mode = store.get('view', 0), paused = false, message = 'Press start', until = 0, resting = 'Press start';
if (!Array.isArray(scores)) scores = [];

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
function begin() { Sound.start(); saveScore(); paused = false; game.start(); sheet(null); $('table').focus({ preventScroll: true }); }
let pending = null, overAt = -1e9;
function saveScore() {
  if (pending === null) return;
  const name = ($('name').value.trim() || 'You').slice(0, 8); store.set('name', name);
  scores.push({ name, score: pending }); scores.sort((a, b) => b.score - a.score); scores.length = Math.min(5, scores.length); store.set('scores', scores); pending = null; showScores();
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
function setTune(on) { tune = on; Sound.music(on); store.set('music', on); $('music').textContent = on ? 'Jukebox on' : 'Jukebox off'; $('music').setAttribute('aria-pressed', String(on)); }
function setView(m) { mode = [0, 1, 2].includes(m) ? m : 0; store.set('view', mode); $('view').textContent = 'View: ' + ['follow the ball', 'full table', 'whole machine'][mode]; }
const full = document.documentElement.requestFullscreen && document.fullscreenEnabled;
function fullscreen() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen().catch(() => { $('full').hidden = true; }); }
// a short buzz in the hand, on phones that have one
const BUZZ = { bumper: 14, sling: 12, drop: 10, stand: 8, knock: 45, bullHit: 22, bullUp: 60, impact: 20, grab: 12, ramp: 16, tamed: [40, 30, 40, 30, 90], noon: [60, 60, 60, 60, 120], stampede: [30, 40, 30, 40, 60], jackpot: [40, 30, 40, 30, 80], tilt: 200, nudge: 18, plunge: 15 };
const buzz = e => { if (BUZZ[e.type] && !calm && !muted && navigator.vibrate) try { navigator.vibrate(BUZZ[e.type]); } catch { /* not allowed here */ } };

/* ----- input: several keys or fingers can hold the same flipper ----- */
const held = { l: new Set(), r: new Set(), p: new Set() };
function hold(k, id, on) {
  const s = held[k], was = s.size > 0; on ? s.add(id) : s.delete(id); const is = s.size > 0; if (was === is) return;
  if (k === 'p') game.setPull(is); else game.flip(k === 'l' ? 0 : 1, is);
}
function release() { for (const k in held) { if (k === 'p' && held.p.size) game.pull = 0; for (const id of [...held[k]]) hold(k, id, false); } }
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
table.addEventListener('pointerdown', e => {
  if (!document.body.classList.contains('playing')) return; e.preventDefault(); Sound.start();
  hold(e.clientX < innerWidth / 2 ? 'l' : 'r', e.pointerId, true);
});
$('launch').addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); hold('p', e.pointerId, true); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { for (const k in held) hold(k, e.pointerId, false); });
$('nudge').addEventListener('pointerdown', e => { e.preventDefault(); game.nudge(Math.random() < .5 ? .5 : -.5, -1); });
for (const id of ['table', 'launch', 'nudge']) for (const t of ['contextmenu', 'touchstart']) $(id).addEventListener(t, e => e.preventDefault(), { passive: false });
$('go').onclick = begin; $('again').onclick = begin; $('resume').onclick = () => pause(false); $('restart').onclick = () => { Sound.hush(false); begin(); }; $('music').onclick = () => setTune(!tune); $('view').onclick = () => setView((mode + 1) % 3); $('full').onclick = fullscreen; $('full').hidden = !full; $('halt').onclick = () => pause(!paused); $('sound').onclick = () => setMute(!muted);
addEventListener('pagehide', saveScore);
addEventListener('blur', () => { release(); pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Sound.hush(true); } else if (!paused) Sound.hush(false); });

/* ----- the clock ----- */
let lastT = 0, owed = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now;
  view.slowmo = Math.max(0, (view.slowmo || 0) - dt); const pace = view.slowmo > 0 && !calm ? .3 : 1; // a beat of slow motion for the big moments
  if (!paused) { owed += dt * pace; while (owed >= Sim.DT) { game.step(); owed -= Sim.DT; } }
  for (const e of game.take()) {
    Sound.play(e); view.on(e); buzz(e);
    if (e.type === 'say') { message = e.text; until = now + e.hold * 1000; if (e.hold < 8) $('live').textContent = e.text; }
    if (e.type === 'over') { resting = 'Game over'; if (e.score > best()) view.room.shells += 14; gameOver(e.score); }
  }
  const lane = game.state === 'play' && game.laneBall() && !game.laneBall().auto;
  $('launch').hidden = !lane; $('nudge').hidden = lane;
  if (now > until) message = game.state === 'attract' ? 'Press start' : game.state === 'over' ? 'Game over' : lane ? 'Pull the plunger' : game.noon ? 'High noon' : game.multiball ? 'Stampede: shoot the lasso' : game.noonLit || game.stampedeLit ? 'Shoot the lasso' : game.bull.up ? `Hit the bull: ${Math.ceil(game.bull.t)}` : game.meteorT > 0 ? 'Grab the meteor stones' : game.comboT > 0 ? `Combo: ${Math.ceil(game.comboT)}` : '';
  let v = 0, x = 270, wire = false; if (!paused) for (const b of game.balls) { const s = Math.hypot(b.vx, b.vy); if (!b.held && s > v) { v = s; x = b.x; wire = !!b.rail; } } Sound.rolling(v, x, wire); Sound.gallop(game.multiball);
  view.render(game, paused ? 0 : dt * pace, message, best(), mode);
  $('hud').hidden = game.state === 'attract' || view.scoreInView || view.shot === 'glass' || view.shot === 'over';
}
function fit() { const w = innerWidth, h = innerHeight, touch = matchMedia('(pointer: coarse)').matches; const safe = parseFloat(getComputedStyle($('live')).paddingBottom) || 0;
  const wide = w / h > 1.25, bar = $('halt').getBoundingClientRect().bottom + 6, short = h < 500 && wide, hw = short ? w * .27 : Math.min(440, w - 190), hud = hw * 210 / 1200 + 22;
  $('hud').style.width = hw + 'px';
  view.resize(w, h, { top: w < 1000 && !short ? bar : 14, hud: Math.max(bar, hud), bottom: (touch && !short ? 78 : 8) + safe, sheet: short ? 8 : $('start').offsetHeight + 24 || 260, over: short ? 8 : Math.max(300, h * .4) }, wide); }

showScores(); setMute(muted); setTune(tune); setView(mode); sheet('start');
Promise.all(['400 40px Shrikhand', '400 40px "Bowlby One"', '500 16px Rubik'].map(f => document.fonts.load(f))).catch(() => {}).then(() => {
  try { view = new View(table, calm); } catch (e) { console.error(e); $('start').hidden = true; $('nogl').hidden = false; return; }
  $('hud').append(view.panel.canvas); fit(); addEventListener('resize', fit); document.body.classList.add('ready'); requestAnimationFrame(frame);
  window.cometRodeo = { game, view };
});
})();
