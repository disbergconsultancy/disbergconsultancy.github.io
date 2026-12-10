// Line Studio: draw (or trace) a stroke out of the line, preview it in the real game, export it.
import { loadLibrary, createGame } from '../game/game.js';
import { parseShape } from '../engine/shape.js';
import { rdp, chaikin, bbox } from '../engine/geom.js';
import { path } from '../engine/draw.js';

const $ = id => document.getElementById(id);
// The board is 640 x 400 drawing units; the ground is at y 320; one board unit is half a game unit,
// so the ghost walker is drawn at the same scale as everything you draw.
const BW = 640, BH = 400, GY = 320, UNIT = 0.5;
const board = $('board'), bx = board.getContext('2d');
let keys = [[]], cur = 0, raw = null, lib = null, game = null, ghost = null;

// ---------- turning a hand-drawn stroke into a line-native one ----------
function finish(pts, closed, cornerDeg = 75) {
  if (pts.length < 2) return [];
  let r = rdp(pts, 1.4);
  if (closed) {
    if (r.length < 3) return [];
    const ar = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    if (ar < 0) r.reverse(); // the same turning direction for every keyframe, so they morph
    r = chaikin(r, 3, { closed: true, cornerDeg });
    let lo = 0; r.forEach((p, i) => { if (p[1] < r[lo][1]) lo = i; });
    r = [...r.slice(lo), ...r.slice(0, lo)]; r.push(r[0].slice());
    return r.map(p => [p[0], p[1]]);
  }
  r = r.map(p => [p[0], Math.max(0, p[1])]);
  if (r[0][1] > 1) r.unshift([r[0][0], 0]); else r[0][1] = 0;
  const e = r[r.length - 1]; if (e[1] > 1) r.push([e[0], 0]); else e[1] = 0;
  if (r[0][0] > r[r.length - 1][0]) r.reverse(); // always ground to ground, left to right
  r = [[r[0][0] - 14, 0], ...r, [r[r.length - 1][0] + 14, 0]]; // room for the line to curve in and out
  r = chaikin(r, 3, { cornerDeg });
  r[0][1] = 0; r[r.length - 1][1] = 0;
  if ($('role').value === 'terrain') r = walkable(r);
  return r.map(p => [p[0], p[1]]);
}
const closed = () => $('role').value === 'flyer';
// Terrain must be walkable: keep the top edge of the drawing and turn steep walls into ramps.
function walkable(r) {
  const x0 = r[0][0], x1 = r[r.length - 1][0], step = 2, h = [];
  for (let x = x0; x <= x1; x += step) {
    let y = 0;
    for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) y = Math.max(y, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }
    h.push(y);
  }
  // keep the drawn height: widen the base until the walker can take the slopes (up to 3x)
  let steep = 0; for (let i = 1; i < h.length; i++) steep = Math.max(steep, Math.abs(h[i] - h[i - 1]) / step);
  const widen = Math.min(3, Math.max(1, steep / 0.55)), xc = (x0 + x1) / 2;
  if (widen > 1) { const H2 = []; for (let j = 0; j < h.length * widen; j++) { const u = j / widen, i = Math.floor(u), f = u - i; H2.push((h[i] ?? 0) * (1 - f) + (h[i + 1] ?? 0) * f); } h.splice(0, h.length, ...H2); }
  const X0 = xc - (x1 - x0) * widen / 2;
  const m = 0.55 * step; // the steepest slope the walker can take
  for (let i = 1; i < h.length; i++) h[i] = Math.min(h[i], h[i - 1] + m);
  for (let i = h.length - 2; i >= 0; i--) h[i] = Math.min(h[i], h[i + 1] + m);
  let pts = h.map((y, i) => [X0 + i * step, y]);
  const pad = Math.max(...h) / 0.55 * 0.5; // ease the feet out a little further
  pts = [[X0 - pad, 0], ...pts, [X0 + (h.length - 1) * step + pad, 0]];
  pts = chaikin(rdp(pts, 0.6), 3, { cornerDeg: 179 });
  pts[0][1] = 0; pts[pts.length - 1][1] = 0;
  return pts.map(p => [p[0], p[1]]);
}

// ---------- the board ----------
function toBoard(e) {
  const r = board.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * BW, GY - (e.clientY - r.top) / r.height * BH];
}
board.addEventListener('pointerdown', e => { board.setPointerCapture(e.pointerId); raw = [toBoard(e)]; drawBoard(); });
board.addEventListener('pointermove', e => { if (raw) { raw.push(toBoard(e)); drawBoard(); } });
const up = () => { if (!raw) return; const s = finish(raw, closed()); raw = null; if (s.length) { keys[cur] = s; changed(); } drawBoard(); };
board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);

function drawBoard() {
  const s = board.width / BW;
  bx.setTransform(s, 0, 0, s, 0, 0);
  bx.fillStyle = '#000'; bx.fillRect(0, 0, BW, BH);
  bx.lineCap = bx.lineJoin = 'round';
  const P = pts => pts.map(p => [p[0], GY - p[1], 0, 0]);
  if (ghost) { // the walker, life size, for scale
    bx.strokeStyle = '#3a3a3a'; bx.lineWidth = 2; bx.beginPath();
    const G = q => [70 + q[0] / UNIT, GY - q[1] / UNIT, 0, q[2] || 0];
    path(bx, ghost.line.map(G)); for (const a of Object.values(ghost.acc)) if (a.some(p => p[1] > 1)) path(bx, a.map(G));
    bx.stroke();
  }
  bx.strokeStyle = '#c8c8c8'; bx.lineWidth = 2.5;
  const k = keys[cur];
  if (cur > 0 && keys[cur - 1].length) { bx.strokeStyle = '#555'; bx.setLineDash([4, 5]); bx.beginPath(); path(bx, P(keys[cur - 1])); bx.stroke(); bx.setLineDash([]); bx.strokeStyle = '#c8c8c8'; }
  bx.beginPath();
  if (!closed() && k.length) { bx.moveTo(0, GY); bx.lineTo(k[0][0], GY); path(bx, P(k)); bx.lineTo(BW, GY); }
  else { bx.moveTo(0, GY); bx.lineTo(BW, GY); if (k.length) { bx.moveTo(k[0][0], GY - k[0][1]); path(bx, P(k)); } }
  bx.stroke();
  if (raw) { bx.strokeStyle = '#f0b35a'; bx.lineWidth = 1.5; bx.beginPath(); path(bx, P(raw)); bx.stroke(); }
  bx.fillStyle = '#666'; bx.font = '600 20px Caveat, cursive';
  bx.fillText(keys.length > 1 ? 'Keyframe ' + (cur + 1) + ' of ' + keys.length + (cur > 0 ? ' · dashed: the one before' : '') : (k.length ? '' : (closed() ? 'Draw a closed shape in the air' : 'Start on the line, draw your thing, come back down to the line')), 12, BH - 12);
}
function renderKeys() {
  $('keys').innerHTML = '';
  keys.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; b.className = i === cur ? 'on' : ''; b.setAttribute('aria-pressed', i === cur); b.onclick = () => { cur = i; renderKeys(); drawBoard(); }; $('keys').appendChild(b); });
  $('delKey').disabled = keys.length < 2;
}
$('addKey').onclick = () => { keys.push(keys[cur].map(p => p.slice())); cur = keys.length - 1; renderKeys(); drawBoard(); $('boardNote').textContent = 'Redraw it in its next position'; };
$('delKey').onclick = () => { if (keys.length < 2) return; keys.splice(cur, 1); cur = Math.max(0, cur - 1); renderKeys(); drawBoard(); changed(); };
$('clear').onclick = () => { keys = [[]]; cur = 0; renderKeys(); drawBoard(); changed(); };
$('role').onchange = () => { keys = keys.map(k => k.length ? finish(k, closed(), 60) : k); drawBoard(); changed(); };
['name', 'fps'].forEach(id => $(id).onchange = changed);

// ---------- export: the same shape format the game's own objects use ----------
function svgText() {
  const ks = keys.filter(k => k.length > 1);
  if (!ks.length) return null;
  const f = n => Math.round(n * 10) / 10, name = ($('name').value || 'thing').replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'thing';
  const b = bbox(ks[0]), ox = closed() ? (b.x0 + b.x1) / 2 : (ks[0][0][0] + ks[0][ks[0].length - 1][0]) / 2, oy = closed() ? GY - (b.y0 + b.y1) / 2 : GY;
  const attrs = closed() ? `data-closed="1" data-origin-x="${f(ox)}" data-origin-y="${f(oy)}"` : `data-ground="${GY}" data-origin-x="${f(ox)}"`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" data-name="${name}" ${attrs} data-unit="${UNIT}" data-points="${closed() ? 150 : 180}">\n`;
  s += `  <!-- One Line shape "${name}", drawn in Line Studio. One layer per keyframe; each holds ONE stroke (class="line").\n       ${closed() ? 'A closed loop that starts and ends at its lowest point, where it leaves the line.' : 'It starts and ends on the ground (y ' + GY + '), where it is spliced into the line.'} -->\n`;
  s += `  <rect width="${BW}" height="${BH}" fill="#000"/>\n  <line x1="0" y1="${GY}" x2="${BW}" y2="${GY}" stroke="#444" stroke-dasharray="6 6"/>\n`;
  ks.forEach((k, i) => { s += `  <g data-key="k${i + 1}" fill="none" stroke="#c8c8c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">\n    <path class="line" d="M${k.map(p => f(p[0]) + ' ' + f(GY - p[1])).join(' L')}"/>\n  </g>\n`; });
  return { name, svg: s + '</svg>\n' };
}
function entry() {
  const x = svgText(); if (!x) return null;
  const role = $('role').value;
  const e = { name: x.name, file: x.name + '.svg', role, weight: 0.3, fps: +$('fps').value || 2 };
  if (role === 'obstacle' || role === 'decor') e.enter = 'rise';
  if (role === 'flyer') e.altitude = [250, 275];
  return { e, svg: x.svg };
}

// ---------- preview: the real game, with only this thing in it ----------
let timer = 0, stats = null;
function changed() {
  clearTimeout(timer);
  timer = setTimeout(restart, 150);
}
function restart() {
  if (!lib) return;
  game?.stop();
  const x = entry();
  const canvas = $('preview');
  if (!x) { game = null; checks(null); return; }
  let def;
  try { def = { ...x.e, shape: parseShape(x.svg) }; } catch (err) { $('hint').textContent = 'Could not read the drawing: ' + err.message; return; }
  const pool = [def];
  game = createGame({ canvas, lib: { ...lib, defs: [...lib.defs.filter(d => d.name !== def.name), ...pool.filter(Boolean)] }, demo: true, only: pool.filter(Boolean).map(d => d.name) });
  game.G.state = 'play';
  stats = { start: performance.now() };
  checks(def);
}
function checks(def) {
  const li = (cls, mark, text) => `<li class="${cls}"><span class="m">${mark}</span><span>${text}</span></li>`;
  if (!def || !game) { for (const id of ['play', 'download', 'copy']) $(id).disabled = true; $('checks').innerHTML = li('wait', '·', 'Draw something on the board to see it in the game.'); $('stats').textContent = ''; return; }
  const G = game.G, role = def.role, n = def.shape.keys.length, tries = G.cleared + G.deaths, met = G.met + G.deaths;
  const out = [li('ok', '✓', closed() ? 'One closed loop, pulled out of the line before it flies' : 'One stroke, ground to ground: it is spliced into the line'),
    li('ok', '✓', n > 1 ? n + ' keyframes, morphing in a loop' : 'One keyframe (add more to animate it)')];
  out.push(G.crossings ? li('warn', '!', 'The walker\'s line crossed it in ' + G.crossings + ' frames.') : li(met ? 'ok' : 'wait', met ? '✓' : '·', 'No lines crossing' + (met ? '' : ' (watching…)')));
  if (role === 'obstacle' || role === 'flyer') {
    const rate = tries ? G.deaths / tries : 0;
    out.push(tries < 3 ? li('wait', '·', 'Watching the walker try it…') : rate < 0.34 ? li('ok', '✓', `Clearable: the walker got past ${G.cleared} of ${tries}`)
      : li('warn', '!', `Hard: the walker got past only ${G.cleared} of ${tries}. ${role === 'flyer' ? 'Flyers fly high; jumping into one ends the walk.' : 'Make it lower or narrower.'}`));
  } else out.push(G.deaths ? li('warn', '!', 'The walker fell ' + G.deaths + ' times on it') : li('ok', '✓', role === 'terrain' ? 'The walker walks over it' : 'It lies down as the walker passes'));
  $('checks').innerHTML = out.join('');
  const ready = met > 0 && !G.crossings;
  for (const id of ['play', 'download', 'copy']) $(id).disabled = !ready;
  if (!ready && !G.crossings) $('hint').textContent = 'Export unlocks once the walker has met it and no lines crossed.';
  else if (G.crossings) $('hint').textContent = 'Lines crossed: redraw it so the walker can pass without touching it.';
  else if ($('hint').textContent.startsWith('Export unlocks')) $('hint').textContent = '';
  $('stats').textContent = tries ? `${G.cleared} passed · ${G.deaths} fell` : '';
}
setInterval(() => { if (game) { const x = entry(); if (x) checks({ role: x.e.role, shape: { keys: keys.filter(k => k.length > 1) } }); } }, 600);

// ---------- buttons ----------
$('play').onclick = () => {
  const x = entry(); if (!x) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem('oneline-custom') || '[]'); } catch (e) {}
  list = list.filter(c => c.name !== x.e.name); list.push({ ...x.e, svg: x.svg });
  try { localStorage.setItem('oneline-custom', JSON.stringify(list)); } catch (e) { $('hint').textContent = 'Could not save it in this browser.'; return; }
  location.href = 'index.html';
};
$('download').onclick = () => {
  const x = entry(); if (!x) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([x.svg], { type: 'image/svg+xml' })); a.download = x.e.file; a.click();
  $('hint').textContent = 'Put ' + x.e.file + ' in shapes/ and add its entry to shapes/objects.json.';
};
$('copy').onclick = async () => {
  const x = entry(); if (!x) return;
  try { await navigator.clipboard.writeText(JSON.stringify(x.e)); $('hint').textContent = 'Copied: ' + JSON.stringify(x.e); }
  catch (e) { $('hint').textContent = JSON.stringify(x.e); }
};

// ---------- tracing a silhouette (a first draft: tracing gives an outline, drawing gives a line) ----------
function traceCanvas(c, mode) {
  const res = window.Lineify.fromImageData(c.getContext('2d').getImageData(0, 0, c.width, c.height), { mode, simplify: 1.6, smooth: 2 });
  const b = res.bbox, s = Math.min(200 / (b.y1 - b.y0), 380 / (b.x1 - b.x0)), cx = (b.x0 + b.x1) / 2;
  const pts = res.path.map(p => [320 + (p[0] - cx) * s, res.floating ? 180 - (p[1] - (b.y0 + b.y1) / 2) * s : (res.ground - p[1]) * s]);
  return { pts, floating: res.floating };
}
function useTrace(t) {
  $('role').value = t.floating ? 'flyer' : ($('role').value === 'flyer' ? 'obstacle' : $('role').value);
  keys[cur] = finish(t.pts, t.floating, 60);
  renderKeys(); drawBoard(); changed();
}
$('file').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const img = new Image();
  img.onload = () => { const c = document.createElement('canvas'), s = Math.min(1, 400 / Math.max(img.width, img.height)); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); try { useTrace(traceCanvas(c, 'auto')); $('name').value = f.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 24) || 'thing'; changed(); } catch (err) { $('hint').textContent = err.message; } URL.revokeObjectURL(img.src); };
  img.src = URL.createObjectURL(f);
};
const EXAMPLES = {
  cactus() { // as if drawn: up the trunk, out along the arms, over the top and down
    $('role').value = 'obstacle'; $('name').value = 'cactus'; $('fps').value = 2;
    const pts = [[300, 0], [300, 60], [276, 60], [270, 66], [270, 120], [276, 128], [282, 120], [282, 84], [300, 84], [300, 140], [306, 150], [318, 150], [324, 140],
      [324, 105], [342, 105], [342, 135], [348, 142], [354, 135], [354, 88], [348, 80], [324, 80], [324, 0]];
    keys = [finish(pts, false, 100), finish(pts.map(p => [p[0] + (p[1] > 60 ? Math.sin(p[1] / 30) * 2 : 0), p[1] * (p[1] > 60 ? 0.97 : 1)]), false, 100)];
  },
  bird() { // a silhouette, traced
    const c = document.createElement('canvas'); c.width = c.height = 400; const g = c.getContext('2d');
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 400, 400); g.fillStyle = '#111';
    g.beginPath(); g.ellipse(205, 222, 88, 38, -0.08, 0, 7); g.fill();
    g.beginPath(); g.arc(118, 196, 32, 0, 7); g.fill();
    g.beginPath(); g.moveTo(92, 188); g.lineTo(46, 202); g.lineTo(92, 208); g.fill();
    g.beginPath(); g.moveTo(280, 214); g.lineTo(348, 178); g.lineTo(334, 218); g.lineTo(352, 252); g.lineTo(278, 236); g.fill();
    g.beginPath(); g.moveTo(170, 208); g.quadraticCurveTo(210, 120, 286, 70); g.quadraticCurveTo(272, 150, 250, 214); g.fill();
    $('name').value = 'sparrow'; $('fps').value = 2;
    const t = traceCanvas(c, 'float'); keys = [finish(t.pts, true, 60)]; $('role').value = 'flyer';
  }
};
document.querySelectorAll('[data-example]').forEach(b => b.onclick = () => { EXAMPLES[b.dataset.example](); cur = 0; renderKeys(); drawBoard(); changed(); });

// ---------- start ----------
renderKeys(); drawBoard();
loadLibrary('../shapes/'.replace('../', '')).then(L => {
  lib = L; ghost = L.hero.mix('stand', 'stand', 0); drawBoard();
  EXAMPLES.cactus(); renderKeys(); drawBoard(); restart();
}).catch(e => { $('hint').textContent = 'Could not load the game: open this page from a web server.'; console.error(e); });
window.LineStudio = { keys: () => keys, entry, game: () => game, example: n => { EXAMPLES[n](); cur = 0; renderKeys(); drawBoard(); restart(); } };
