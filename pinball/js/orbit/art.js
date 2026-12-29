/* Orbit Breaker: every picture on the table, drawn with 2D canvas, and the dot-matrix display. */
(function (root) {
'use strict';
const T = root.Orbit.Sim.TABLE, { canvas, path, disc, star, rays, glow } = root.Paint, TAU = Math.PI * 2;
const C = { ink: '#050817', navy: '#0b1233', blue: '#24489c', amber: '#ffab2e', gold: '#ffd884', orange: '#ff7a1c', red: '#d8232a', cream: '#f3e7cf', teal: '#38c9c0', steel: '#b4bcc4', violet: '#7a4fb0' };
const EXO = 'italic 800', text = (g, s, x, y, size, fill, o = {}) => { g.save(); g.font = `${EXO} ${size}px "Exo 2", "Arial Black", sans-serif`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw || size / 5; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); g.restore(); };
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647, bell = r => (r() + r() + r() - 1.5) / 1.5;

// deep space: soft clouds of colour, then stars of every size
function space(g, w, h, seed, n, clouds = [['#1b3a8c', .5], ['#3a2470', .4], ['#0f5a86', .35], ['#5a2a6a', .25]]) {
  const r = dice(seed); g.fillStyle = C.ink; g.fillRect(0, 0, w, h); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const [c, a] = clouds[i % clouds.length], x = r() * w, y = r() * h, q = (.1 + r() * .26) * Math.max(w, h), f = g.createRadialGradient(x, y, 0, x, y, q); g.globalAlpha = a * (.18 + r() * .3); f.addColorStop(0, c); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, b = r(); g.globalAlpha = .25 + r() * .75; g.fillStyle = b < .7 ? '#dfe8ff' : b < .88 ? '#ffd9a0' : '#9fc4ff'; const q = r() < .96 ? .4 + r() * .8 : 1.2 + r() * 1.1; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }
  g.restore();
}
// a star that flares: long thin points, short ones between, and a hot heart
function flare(g, x, y, r, col = C.orange, core = '#fff6da') {
  g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(.3, 'rgba(255,120,30,.35)'); q.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  star(g, x, y, r * .62, 8, .22, Math.PI / 8); g.fillStyle = col; g.fill(); star(g, x, y, r, 4, .1); g.fillStyle = C.gold; g.fill(); star(g, x, y, r * .6, 4, .16); g.fillStyle = core; g.fill();
}
// a river of stars along a line of points
function river(g, pts, n, seed, wide, cols) {
  const r = dice(seed), at = t => { const k = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), u = k - i, p = j => pts[Math.max(0, Math.min(pts.length - 1, j))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [0, 1, 2].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u * u * u)); };
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const p = at(i / 69), q = p[2] * wide * 1.9, f = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], q); g.globalAlpha = .034 * Math.min(1, i / 8, (69 - i) / 8); f.addColorStop(0, cols[1]); f.addColorStop(.5, cols[3]); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(p[0] - q, p[1] - q, q * 2, q * 2); }
  for (let i = 0; i < n; i++) {
    const t = r(), p = at(t), q = at(Math.min(1, t + .012)), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, e = bell(r), w = p[2] * wide, o = e * w, len = 3 + r() * 11, fade = Math.min(1, t * 5, (1 - t) * 5), a = Math.abs(e);
    g.globalAlpha = fade * (.05 + (1 - a) * .15) * (.4 + r() * .6); g.strokeStyle = a < .22 ? cols[0] : a < .5 ? cols[1 + (r() * 2 | 0)] : cols[3]; g.lineWidth = .5 + (1 - a) * r() * 1.7; const x = p[0] - dy / l * o, y = p[1] + dx / l * o; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx / l * len, y + dy / l * len); g.stroke();
  }
  g.restore();
}
function metal(g, x, y, w, h, a = '#8f969d', b = '#3b4046') { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(.45, '#5d646b'); q.addColorStop(.5, '#7c838a'); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, h); }
function bolt(g, x, y, r) { disc(g, x, y, r, '#c9ced3'); disc(g, x + r * .12, y + r * .14, r * .8, '#7d848b'); g.strokeStyle = '#23272b'; g.lineWidth = r * .28; g.beginPath(); g.moveTo(x - r * .5, y - r * .3); g.lineTo(x + r * .5, y + r * .3); g.moveTo(x - r * .3, y + r * .5); g.lineTo(x + r * .3, y - r * .5); g.stroke(); }

/* ---------- lamps set in the playfield ---------- */
const lamps = [], lamp = (name, x, y, r, color, label, o = {}) => lamps.push({ name, x, y, r, color, label, size: (o.pill ? r : r * 1.5) + 8, ...o });
[0, 1, 2].forEach(i => lamp('lock' + i, 143, 190 + i * 32, 12, C.amber, String(i + 1)));
T.faces.forEach((d, i) => lamp('drop' + i, d.x + d.nx * 32, d.y + d.ny * 32, 9.5, C.amber, '', { tri: Math.atan2(-d.nx, d.ny) }));
lamp('lockArrow', 93, 496, 15, C.amber, '', { tri: 0 }); lamp('orbit', 39, 478, 13, C.amber, '', { tri: 0 }); lamp('assist', 378, 492, 15, C.teal, '', { tri: 0 }); lamp('dock', 431, 466, 13, C.amber, '', { tri: 0 }); lamp('pops', 244, 452, 14, C.red, '', { tri: 0 }); lamp('spinner', 39, 446, 8, C.red, '');
['Storm', 'Assist', 'Repair'].forEach((t, i) => lamp('star' + i, 253, 545 + i * 76, 32, C.orange, '', { flare: true, tag: t }));
[[196, 536, -.5], [160, 560, -.55], [204, 578, -.5], [124, 588, -.6], [168, 606, -.55], [134, 636, -.65]].forEach(([x, y, a], i) => lamp('flow' + i, x, y, 11, C.amber, '', { tri: a }));
[[338, 612, .55], [372, 648, .65]].forEach(([x, y, a], i) => lamp('flow' + (i * 3 + 1), x, y, 12, C.amber, '', { tri: a }));
lamp('warp', 346, 545, 33, C.orange, 'Black hole', { pill: 9.5 }); lamp('super', 346, 570, 33, C.red, 'Super', { pill: 9.5 });
[['mult1', '2x', 197, 770], ['mult2', '3x', 253, 782], ['mult3', '5x', 309, 770]].forEach(([n, t, x, y]) => lamp(n, x, y, 15, C.amber, t));
lamp('pin0', 36, 768, 10, C.teal, '', { diamond: true }); lamp('pin1', 470, 768, 10, C.teal, '', { diamond: true });
lamp('again', 253, 862, 22, C.orange, '', { again: true });

function drawLamp(g, l, on) {
  if (l.flare) { if (on) flare(g, l.x, l.y, l.r + 8, C.orange, '#fff'); else { g.save(); g.globalAlpha = .85; star(g, l.x, l.y, l.r * .62, 8, .22, Math.PI / 8); g.fillStyle = '#7a3512'; g.fill(); star(g, l.x, l.y, l.r, 4, .1); g.fillStyle = '#b0642a'; g.fill(); g.restore(); } return; }
  const shape = k => {
    if (l.pill) { g.beginPath(); g.roundRect(l.x - l.r - k, l.y - l.pill - k, (l.r + k) * 2, (l.pill + k) * 2, l.pill + k); }
    else if (l.diamond) path(g, [[l.x, l.y - (l.r + k) * 1.5], [l.x + l.r + k, l.y], [l.x, l.y + (l.r + k) * 1.5], [l.x - l.r - k, l.y]]);
    else if (l.tri !== undefined) { g.save(); g.translate(l.x, l.y); g.rotate(l.tri); const r = l.r + k * 1.5; g.beginPath(); g.moveTo(0, -r * 1.4); g.lineTo(r * .92, r * .7); g.lineTo(-r * .92, r * .7); g.closePath(); g.restore(); }
    else { g.beginPath(); g.arc(l.x, l.y, l.r + k, 0, TAU); }
  };
  g.lineJoin = 'round'; if (!on) { shape(3.4); g.fillStyle = '#07060c'; g.fill(); shape(2.2); g.fillStyle = '#c9923f'; g.fill(); }
  shape(0); g.fillStyle = l.color; g.fill(); g.save(); shape(0); g.clip(); const q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 1.3);
  if (on) { q.addColorStop(0, '#fffbe6'); q.addColorStop(.4, 'rgba(255,240,180,.85)'); q.addColorStop(1, 'rgba(255,200,90,0)'); } else { q.addColorStop(0, 'rgba(20,8,10,.35)'); q.addColorStop(1, 'rgba(14,6,14,.72)'); }
  g.fillStyle = q; g.fillRect(l.x - 60, l.y - 60, 120, 120); g.restore(); const ink = on ? '#2a1203' : C.gold;
  if (l.label) text(g, l.label, l.x, l.y + .6, l.pill ? 11 : l.r * 1.15, ink); if (l.again) { text(g, 'Shoot', l.x, l.y - 6, 12, ink); text(g, 'again', l.x, l.y + 6, 12, ink); }
}

function playfield() {
  const k = 2, [c, g] = canvas(T.W * k, T.H * k); g.scale(k, k); space(g, T.W, T.H, 21, 2600);
  // the galaxy pours from the ramp down to the flippers
  const warm = ['#ffd9a0', '#ff9a54', '#b48ad8', '#3560c4'];
  river(g, [[300, 500, 10], [372, 520, 24], [404, 580, 34], [330, 640, 38], [214, 690, 44], [168, 760, 48], [250, 830, 44], [340, 880, 40], [330, 960, 34], [220, 1010, 40]], 5200, 5, 1, warm);
  river(g, [[290, 480, 8], [318, 540, 18], [296, 600, 16], [240, 620, 8]], 700, 9, 1, warm); river(g, [[440, 610, 6], [360, 700, 26], [280, 742, 18], [230, 760, 6]], 1000, 13, 1, ['#dfe6ff', '#9db8ff', '#c9b8ff', '#4a7be0']); river(g, [[70, 640, 8], [110, 560, 20], [160, 500, 14], [230, 470, 4]], 700, 17, 1, ['#ffe2b8', '#ffb87a', '#8fa8ff', '#3a62c8']);
  // light falls towards the hole
  g.save(); g.globalCompositeOperation = 'lighter'; const H = T.hole, q = g.createRadialGradient(H.x, H.y, 60, H.x, H.y, 230); q.addColorStop(0, 'rgba(255,120,30,.4)'); q.addColorStop(.35, 'rgba(180,50,20,.16)'); q.addColorStop(1, 'rgba(90,20,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 540, 420);
  const r = dice(33); g.lineCap = 'round'; for (let i = 0; i < 520; i++) { const a = r() * TAU, d = 78 + Math.pow(r(), 1.7) * 130, w = .12 + r() * .5; g.globalAlpha = .17 * (1 - (d - 78) / 140); g.strokeStyle = r() < .5 ? '#ffb050' : '#ff6a20'; g.lineWidth = .6 + r() * 1.6; g.beginPath(); g.arc(H.x, H.y, d, a, a + w); g.stroke(); } g.restore();
  // rings round the bumpers
  for (const b of T.bumpers) { const f = g.createRadialGradient(b.x, b.y, 26, b.x, b.y, 58); f.addColorStop(0, 'rgba(255,140,40,.55)'); f.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = f; g.fillRect(b.x - 60, b.y - 60, 120, 120); g.strokeStyle = '#ffb45a'; g.lineWidth = 1.6; disc(g, b.x, b.y, 38); g.stroke(); g.globalAlpha = .5; disc(g, b.x, b.y, 44); g.stroke(); g.globalAlpha = 1; }
  lamps.filter(l => l.flare).forEach(l => { text(g, l.tag, l.x, l.y + 34, 11, C.gold, { line: C.ink, lw: 3 }); });
  const tag = (t, x, y, s = 11, col = C.gold) => text(g, t, x, y, s, col, { line: 'rgba(5,8,23,.85)', lw: 3.4 }); tag('Ball lock', 93, 520, 11); tag('Orbit', 39, 500, 11); tag('Gravity assist', 372, 515, 11); tag('Dock', 431, 487, 11); tag('Bonus', 253, 806, 11);
  for (const x of [36, 470]) tag('Pin', x, 794, 10); for (const x of [36, 82, 424, 470]) { star(g, x, 816, 7, 4, .22); g.fillStyle = C.gold; g.fill(); }
  // gold line round the drain, shooter lane of brushed steel
  g.strokeStyle = '#a9742a'; g.lineWidth = 2; path(g, [[66, 884], [150, 928], [222, 1000]], false); g.stroke(); path(g, [[440, 884], [356, 928], [284, 1000]], false); g.stroke();
  g.fillStyle = '#14161c'; g.fillRect(495, 303, 45, 777); g.fillStyle = '#23262e'; for (let y = 306; y < 1080; y += 3) g.fillRect(498, y, 38, .7); g.fillStyle = C.amber; for (let y = 430; y < 960; y += 62) { path(g, [[517, y], [525, y + 15], [517, y + 10], [509, y + 15]]); g.fill(); }
  lamps.forEach(l => drawLamp(g, l, false)); const [d, h] = canvas(T.W * k, T.H * k); h.scale(k, k); lamps.forEach(l => drawLamp(h, l, true)); Real.age(g, T.W, T.H, .8); return { off: c, on: d };
}

/* ---------- the backglass ---------- */
function logo(g, s, x, y, size) {
  g.save(); g.translate(x, y); g.transform(1, -.05, -.06, 1, 0, 0); g.font = `${EXO} ${size}px "Exo 2", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const S = s.toUpperCase();
  g.lineWidth = size * .2; g.strokeStyle = '#05060f'; g.strokeText(S, 3, 5); g.lineWidth = size * .1; g.strokeStyle = '#d9b27c'; g.strokeText(S, 0, 0); g.lineWidth = size * .045; g.strokeStyle = '#2a0f0a'; g.strokeText(S, 0, 0);
  const q = g.createLinearGradient(0, -size * .4, 0, size * .4); q.addColorStop(0, '#7fb4ff'); q.addColorStop(.3, '#f4f8ff'); q.addColorStop(.49, '#ffffff'); q.addColorStop(.52, '#4a1c12'); q.addColorStop(.72, '#d8641e'); q.addColorStop(1, '#ffe39a'); g.fillStyle = q; g.fillText(S, 0, 0); g.restore();
}
function hole(g, x, y, r, tilt = .34) {
  const rnd = dice(3); g.save(); g.translate(x, y); g.rotate(-.12); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
  const q = g.createRadialGradient(0, 0, r, 0, 0, r * 3.2); q.addColorStop(0, 'rgba(255,120,30,.8)'); q.addColorStop(1, 'rgba(180,30,10,0)'); g.fillStyle = q; g.fillRect(-r * 3.4, -r * 3.4, r * 6.8, r * 6.8);
  const disk = (a0, a1) => { for (let i = 0; i < 900; i++) { const d = r * (1.12 + Math.pow(rnd(), 1.6) * 2.1), a = a0 + rnd() * (a1 - a0), h = d / r; g.globalAlpha = .5 * (1 - (h - 1.1) / 2.3); g.strokeStyle = h < 1.5 ? '#fff0c4' : h < 2.1 ? '#ffab3c' : '#e8481a'; g.lineWidth = 1 + rnd() * r * .03; g.beginPath(); g.ellipse(0, 0, d * 1.25, d * tilt, 0, a, a + .12 + rnd() * .4); g.stroke(); } };
  disk(Math.PI, TAU); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; disc(g, 0, 0, r, '#040208'); g.globalCompositeOperation = 'lighter'; for (const [w, a, c] of [[r * .3, .25, '#ff7a20'], [r * .14, .6, '#ffb84a'], [r * .05, 1, '#fff6d8']]) { g.globalAlpha = a; g.lineWidth = w; g.strokeStyle = c; disc(g, 0, 0, r * 1.05); g.stroke(); } disk(0, Math.PI); g.restore();
}
function station(g, x, y, k) {
  g.save(); g.translate(x, y); g.rotate(-.08); g.scale(k, k); const ring = (w, c, y0 = 0) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, y0, 150, 34, 0, 0, TAU); g.stroke(); };
  ring(17, '#1c2434', 5); ring(13, '#9fb0c6'); ring(5, '#e9f1fb', -3); g.fillStyle = '#ffd27a'; for (let a = 0; a < TAU; a += .16) g.fillRect(Math.cos(a) * 150 - 1.5, Math.sin(a) * 34 + 2, 3.4, 3);
  g.strokeStyle = '#7d8ea6'; g.lineWidth = 6; for (const a of [.3, 1.4, 2.6, 3.7, 4.9]) { g.beginPath(); g.moveTo(0, -4); g.lineTo(Math.cos(a) * 146, Math.sin(a) * 32); g.stroke(); }
  g.fillStyle = '#5b6b84'; g.fillRect(-15, -58, 30, 120); g.fillStyle = '#c4d2e4'; g.fillRect(-15, -58, 11, 120); g.fillStyle = '#8697b0'; g.fillRect(-26, -20, 52, 26); g.fillRect(-9, 60, 18, 34); g.fillRect(-3, -96, 5, 40); disc(g, 0, -98, 5, '#ff6a4a'); g.restore();
}
function peaks(g, w, y, h, seed, lit, dark) {
  const r = dice(seed), P = []; let x = -20; while (x < w + 40) { const u = .25 + r() * .75; P.push([x, y - h * u * .45], [x + 18 + r() * 26, y - h * u]); x += 50 + r() * 60; } P.push([w + 60, y - h * .3]);
  path(g, [[-20, y + 200], ...P, [w + 60, y + 200]]); g.fillStyle = dark; g.fill(); for (let i = 1; i < P.length - 1; i += 2) { const a = P[i], b = P[i + 1], q = P[i - 1]; path(g, [a, [a[0] + (b[0] - a[0]) * .3, a[1] + h * .5], [a[0] - 6, y + 60], [q[0], y + 60], q]); g.fillStyle = lit; g.fill(); }
}
function astronaut(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; const shade = (x0, y0, r, a, b, c) => { const q = g.createRadialGradient(x0, y0, 0, x0, y0, r); q.addColorStop(0, a); q.addColorStop(.6, b); q.addColorStop(1, c); return q; };
  // pack, shoulders
  g.beginPath(); g.moveTo(-230, 260); g.bezierCurveTo(-240, 90, -130, 60, -40, 84); g.lineTo(110, 130); g.bezierCurveTo(190, 150, 230, 210, 240, 260); g.closePath(); g.fillStyle = shade(40, 90, 330, '#eef2f8', '#9aa6b8', '#2f394c'); g.fill();
  g.strokeStyle = '#4a566c'; g.lineWidth = 5; for (const o of [0, 30, 60]) { g.beginPath(); g.moveTo(-200 + o, 250); g.bezierCurveTo(-190 + o, 150, -120 + o, 110, -40 + o, 112); g.stroke(); } g.lineWidth = 15; g.strokeStyle = '#c22a2a'; g.beginPath(); g.moveTo(176, 262); g.bezierCurveTo(170, 200, 130, 168, 84, 150); g.stroke();
  // helmet and collar
  g.beginPath(); g.ellipse(0, 92, 118, 36, .1, 0, TAU); g.fillStyle = '#56627a'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#cfd8e4'; g.stroke();
  g.beginPath(); g.ellipse(0, -20, 142, 136, .1, 0, TAU); g.fillStyle = shade(50, -80, 260, '#ffffff', '#b8c2d2', '#3b465a'); g.fill();
  g.save(); g.beginPath(); g.ellipse(38, -14, 100, 98, .08, 0, TAU); g.lineWidth = 18; g.strokeStyle = '#6a7690'; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#e8eef6'; g.stroke(); g.clip(); g.fillStyle = '#06070f'; g.fillRect(-80, -130, 240, 240); hole(g, 66, -10, 27, .4);
  const s = g.createLinearGradient(-40, -110, 90, 80); s.addColorStop(0, 'rgba(150,190,255,.6)'); s.addColorStop(.3, 'rgba(120,160,255,.08)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(-80, -130, 240, 240); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(34, -16, 82, 3.5, 4.5); g.stroke(); g.restore();
  g.fillStyle = '#39445a'; g.fillRect(-140, -26, 26, 62); g.fillStyle = '#ffb52e'; g.fillRect(-135, -18, 9, 9); g.restore();
}
function backglass() {
  const [c, g] = canvas(1200, 860), W = 1200; space(g, W, 860, 8, 900, [['#1d49a8', .6], ['#4a2a86', .5], ['#0f6a9a', .4], ['#8a3a2a', .3]]);
  // a blue world and its red mountains
  const q = g.createRadialGradient(930, 1190, 560, 930, 1190, 820); q.addColorStop(0, '#0b2c6a'); q.addColorStop(.7, '#2f86d8'); q.addColorStop(.8, '#bfe6ff'); q.addColorStop(.83, 'rgba(90,170,255,.55)'); q.addColorStop(1, 'rgba(40,110,230,0)'); g.fillStyle = q; g.fillRect(400, 300, 800, 330);
  disc(g, 905, 205, 44, '#8fa3bd'); g.save(); disc(g, 905, 205, 44); g.clip(); disc(g, 925, 222, 44, '#4a5c78'); for (const [x, y, r] of [[890, 190, 9], [908, 214, 7], [882, 214, 5]]) disc(g, x, y, r, '#6d819c'); g.restore();
  hole(g, 560, 372, 88); station(g, 925, 362, .95); peaks(g, 1200, 600, 210, 14, '#d06a3e', '#5a1f2a'); 
  astronaut(g, 238, 408, 1.12); flare(g, 1062, 176, 74, '#ff9a3a'); flare(g, 330, 92, 40, '#9fc4ff', '#ffffff');
  logo(g, 'Orbit', 300, 150, 134); logo(g, 'Breaker', 812, 150, 134);
  g.save(); g.transform(1, -.05, 0, 1, 0, 0); const u = g.createLinearGradient(150, 0, 1080, 0); u.addColorStop(0, 'rgba(216,35,42,0)'); u.addColorStop(.2, '#ff4a2a'); u.addColorStop(.8, '#ffb04a'); u.addColorStop(1, 'rgba(255,200,110,0)'); path(g, [[130, 246], [640, 234], [1110, 232], [640, 243]]); g.fillStyle = u; g.fill(); g.restore();
  // speaker panel
  metal(g, 0, 600, W, 260, '#23262c', '#0b0c10'); g.fillStyle = '#c98a2b'; g.fillRect(0, 600, W, 5);
  for (const x of [22, 942]) { g.beginPath(); g.roundRect(x, 640, 236, 172, 12); g.fillStyle = '#0a0a0c'; g.fill(); g.strokeStyle = '#c98a2b'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#2f2a26'; for (let i = 0; i < 17; i++) for (let j = 0; j < 12; j++) { disc(g, x + 22 + i * 12 + (j % 2) * 6, 658 + j * 12.4, 3.6, '#322c27'); } }
  g.beginPath(); g.roundRect(276, 624, 648, 206, 12); g.fillStyle = '#050304'; g.fill(); g.strokeStyle = '#c98a2b'; g.lineWidth = 5; g.stroke(); for (const [x, y] of [[262, 640], [262, 812], [938, 640], [938, 812]]) bolt(g, x, y, 7); return c;
}

/* ---------- the dot-matrix display: 128 by 32 dots, with its own alphabet and little films ---------- */
const GLYPHS = {}; '  0000000000|!00005F0000|\'0000070000|(001C224100|)0041221C00|+08083E0808|,0050300000|-0808080808|.0060600000|/2010080402|03E5149453E|100427F4000|24261514946|32141454B31|41814127F10|52745454539|63C4A494930|70171090503|83649494936|9064949291E|:0036360000|?0201510906|A7E1111117E|B7F49494936|C3E41414122|D7F4141221C|E7F49494941|F7F09090901|G3E4149497A|H7F0808087F|I00417F4100|J2040413F01|K7F08142241|L7F40404040|M7F020C027F|N7F0408107F|O3E4141413E|P7F09090906|Q3E4151215E|R7F09192946|S4649494931|T01017F0101|U3F4040403F|V1F2040201F|W3F4038403F|X6314081463|Y0708700807|Z6151494543'.split('|').forEach(s => { GLYPHS[s[0]] = [0, 1, 2, 3, 4].map(i => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)); });
const DW = 128, DH = 32, CELL = 8;
class Panel {
  constructor() {
    this.wide = 380; [this.canvas, this.g] = canvas(DW * CELL, DH * CELL); [this.small, this.sg] = canvas(DW, DH); this.img = this.sg.createImageData(DW, DH); this.d = new Float32Array(DW * DH); this.wait = 0; this.shown = 0; this.scene = null; this.mask = (() => { const [c, g] = canvas(CELL, CELL); disc(g, CELL / 2, CELL / 2, CELL * .43, '#fff'); return this.g.createPattern(c, 'repeat'); })();
  }
  dot(x, y, v) { x |= 0; y |= 0; if (x >= 0 && x < DW && y >= 0 && y < DH) { const i = y * DW + x; if (v > this.d[i]) this.d[i] = v; } }
  width(s, k = 1) { let w = 0; for (const c of s) w += (c === ',' || c === '.' || c === '\'' || c === ':' ? 4 : c === ' ' ? 4 : 6) * k; return w - k; }
  write(s, x, y, k = 1, v = 1, a = 'c') {
    s = s.toUpperCase(); if (a === 'c') x = Math.round(x - this.width(s, k) / 2); else if (a === 'r') x -= this.width(s, k);
    for (const c of s) { const m = GLYPHS[c] || GLYPHS[' '], thin = c === ',' || c === '.' || c === '\'' || c === ':'; for (let i = thin ? 1 : 0; i < (thin ? 3 : 5); i++) for (let j = 0; j < 7; j++) if (m[i] >> j & 1) for (let p = 0; p < k; p++) for (let q = 0; q < k; q++) this.dot(x + (i - (thin ? 1 : 0)) * k + p, y + j * k + q, v); x += (thin || c === ' ' ? 4 : 6) * k; }
  }
  // words over one or two lines
  lines(s) { if (this.width(s) <= DW - 2) return [s]; const w = s.split(' '); let best = [s], d = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(this.width(a), this.width(b)); if (m < d) { d = m; best = [a, b]; } } return best; }
  vortex(t, k = 1) { for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) { const u = (x - 63.5) * .5, w = y - 15.5, r = Math.hypot(u, w), a = Math.atan2(w, u), v = r < 4 ? 0 : Math.max(0, Math.sin(a * 2 + 22 / (r * .22 + 1) + t * 7)) * Math.min(1, 9 / r) * (r < 6 ? .6 : 1); this.dot(x, y, v * k); } }
  ship(x, y, flame) { const S = ['   #   ', '  ###  ', '  #.#  ', ' ##### ', ' ##### ', ' ##### ', ' ##### ', '#######', '## # ##', '#  #  #']; S.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ' ') this.dot(x + i - 3, y + j, c === '#' ? .9 : .25); })); if (flame) for (let i = 0; i < 26; i++) { const h = Math.random() * 12; this.dot(x + (Math.random() - .5) * (6 - h * .3), y + 10 + h, 1 - h / 14); } }
  play(name, len, data) { this.scene = { name, len, t: 0, data }; }
  on(e) {
    const say = (n, len, d) => this.play(n, len, d);
    if (e.type === 'swallow') say('vortex', 1.5); if (e.type === 'launch') say('launch', 1); if (e.type === 'lock') say('lock', 1.9, e.n); if (e.type === 'multiball') say('burst', 2.6, 'Multiball'); if (e.type === 'jackpot') say('burst', 1.5, 'Jackpot'); if (e.type === 'superjackpot') say('burst', 2.8, 'Super jackpot'); if (e.type === 'liftoff') say('count', 4); if (e.type === 'missionDone') say('burst', 1.6, 'Complete'); if (e.type === 'tilt') say('burst', 2, 'Tilt'); if (e.type === 'start') say('launch', .9);
  }
  film(s, t) {
    const u = s.t / s.len, flick = Math.sin(s.t * 34) > 0;
    if (s.name === 'vortex') this.vortex(t, 1); if (s.name === 'launch') { this.ship(64, 22 - u * u * 50, true); for (let i = 0; i < 20; i++) this.dot((i * 37) % DW, (i * 13 + s.t * 60) % DH, .4); }
    if (s.name === 'lock') { this.write('Ball', 40, 5, 1, .8); this.write('locked', 40, 17, 1, .8); if (flick || u > .4) this.write(String(s.data), 96, 5, 3, 1); for (let i = 0; i < 3; i++) for (let q = -3; q <= 3; q++) for (let w = -3; w <= 3; w++) { const r = Math.hypot(q, w); if (r < 3.5 && (i < s.data || r > 2.4)) this.dot(112 + q, 6 + i * 10 + w, i < s.data ? 1 : .4); } }
    if (s.name === 'burst') { for (let i = 0; i < 80; i++) { const a = i * 2.399, r = ((i * 7 % 31) / 31 + s.t * 1.4) % 1 * 72; this.dot(64 + Math.cos(a) * r, 16 + Math.sin(a) * r * .5, .55 * (r / 72)); } const w = this.lines(s.data), big = w.length === 1 && this.width(s.data, 2) < DW; if (flick || u > .35) w.forEach((q, i) => this.write(q, 64, big ? 9 : w.length > 1 ? 5 + i * 13 : 12, big ? 2 : 1, 1)); if (s.data.length > 9 && flick) for (let x = 0; x < DW; x++) { this.dot(x, 0, .8); this.dot(x, DH - 1, .8); } }
    if (s.name === 'count') { const n = 3 - Math.floor(s.t / .6); if (n > 0) this.write(String(n), 64, 2, 4, 1 - (s.t % .6)); else { this.ship(24, 20 - Math.max(0, s.t - 2.2) * 30, true); this.write('Orbit', 84, 7, 1, 1); this.write('breaker', 84, 18, 1, flick ? 1 : .4); } }
  }
  update(dt, score, message, ball, best, game, t, loud) {
    this.wait -= dt; this.shown = score - this.shown > 5000 ? this.shown + (score - this.shown) * Math.min(1, dt * 9) : score; if (this.scene) { this.scene.t += dt; if (this.scene.t > this.scene.len) this.scene = null; } if (this.wait > 0) return false; this.wait = 1 / 30;
    const d = this.d; for (let i = 0; i < d.length; i++) d[i] *= .3; const s = Math.round(this.shown).toLocaleString('en'), big = this.width(s, 2) <= DW ? 2 : 1;
    if (this.scene) { d.fill(0); this.film(this.scene, t); }
    else if (!game || game.state === 'attract') { const p = t % 16; if (p < 4) { this.write('Orbit', 64, 1, 2); this.write('Breaker', 64, 17, 2); } else if (p < 7) this.vortex(t); else if (p < 11) { this.write(best ? 'High score' : 'Three balls', 64, 4); this.write(best ? best.toLocaleString('en') : 'Free play', 64, 15, best ? 2 : 1); } else if (Math.sin(t * 6) > -.3) this.write('Press start', 64, 12); }
    else if (game.state === 'over') { this.write('Game over', 64, 3); this.write(s, 64, 14, big); }
    else if (loud && message) { const w = this.lines(message); w.forEach((q, i) => this.write(q, 64, w.length > 1 ? 1 + i * 10 : 5, 1, 1)); this.write(s, 126, 24, 1, .55, 'r'); this.write('Ball ' + ball, 2, 24, 1, .35, 'l'); }
    else { this.write(s, 64, big > 1 ? 2 : 7, big); const m = message || ''; if (m && this.width(m) < DW) this.write(m, 64, 23, 1, .55); else { this.write('Ball ' + ball, 2, 23, 1, .45, 'l'); if (best) this.write('Best ' + best.toLocaleString('en'), 126, 23, 1, .3, 'r'); } }
    const p = this.img.data; for (let i = 0; i < d.length; i++) { const v = .075 + Math.min(1, d[i]) * .925; p[i * 4] = 255 * Math.min(1, v * 1.15); p[i * 4 + 1] = 255 * v * (.44 + .2 * v); p[i * 4 + 2] = 255 * v * v * .16; p[i * 4 + 3] = 255; }
    this.sg.putImageData(this.img, 0, 0); const g = this.g; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.drawImage(this.small, 0, 0, DW * CELL, DH * CELL); g.globalCompositeOperation = 'destination-in'; g.fillStyle = this.mask; g.fillRect(0, 0, DW * CELL, DH * CELL); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#080403'; g.fillRect(0, 0, DW * CELL, DH * CELL); return true;
  }
}

/* ---------- plastics, decals and signs ---------- */
function capArt() { const [c, g] = canvas(256, 256); disc(g, 128, 128, 128, '#c21f26'); disc(g, 128, 128, 114, '#f6e6dc'); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; path(g, [[128 + Math.cos(a - .05) * 44, 128 + Math.sin(a - .05) * 44], [128 + Math.cos(a - .11) * 116, 128 + Math.sin(a - .11) * 116], [128 + Math.cos(a + .11) * 116, 128 + Math.sin(a + .11) * 116], [128 + Math.cos(a + .05) * 44, 128 + Math.sin(a + .05) * 44]]); g.fillStyle = '#dd5a58'; g.fill(); } disc(g, 128, 128, 48, '#f6e6dc'); disc(g, 128, 128, 34, '#d8232a'); disc(g, 118, 116, 10, '#ff8a7a'); return c; }
function face() { const [c, g] = canvas(128, 160), q = g.createLinearGradient(0, 0, 0, 160); q.addColorStop(0, '#fff6e2'); q.addColorStop(1, '#d9c6a0'); g.fillStyle = q; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#8d7a58'; g.lineWidth = 5; g.strokeRect(9, 9, 110, 142); path(g, [[64, 26], [106, 80], [64, 134], [22, 80]]); g.fillStyle = '#b3161d'; g.fill(); path(g, [[64, 48], [88, 80], [64, 112], [40, 80]]); g.fillStyle = '#fbe9cd'; g.fill(); path(g, [[64, 62], [78, 80], [64, 98], [50, 80]]); g.fillStyle = '#d8232a'; g.fill(); return c; }
function spinnerArt() { const [c, g] = canvas(256, 192); space(g, 256, 192, 4, 60); flare(g, 128, 96, 84); g.strokeStyle = C.amber; g.lineWidth = 12; g.strokeRect(6, 6, 244, 180); return c; }
function slingArt() { const [c, g] = canvas(256, 512); space(g, 256, 512, 6, 260); flare(g, 74, 330, 92); g.globalAlpha = .9; flare(g, 74, 330, 58, '#ffb04a'); return c; }
function apron() {
  const [c, g] = canvas(1040, 116), q = g.createLinearGradient(0, 0, 0, 116); q.addColorStop(0, '#141826'); q.addColorStop(1, '#080a12'); g.fillStyle = q; g.fillRect(0, 0, 1040, 116); const r = dice(2); for (let i = 0; i < 700; i++) { g.globalAlpha = r() * .6; g.fillStyle = '#5a6a9a'; g.fillRect(r() * 1040, r() * 116, 1.6, 1.6); } g.globalAlpha = 1;
  g.strokeStyle = C.amber; g.lineWidth = 3; for (const o of [0, 13]) for (const s of [-1, 1]) { const x = v => 520 + s * v; path(g, [[x(150), 12 + o * .5], [x(232 + o), 12 + o * .5], [x(276 + o * 1.5), 58], [x(232 + o), 104 - o * .5], [x(150), 104 - o * .5]], false); g.stroke(); }
  text(g, 'ORBIT', 520, 34, 50, C.gold); text(g, 'BREAKER', 520, 80, 50, C.gold); for (const x of [30, 1010]) { bolt(g, x, 26, 11); bolt(g, x, 92, 8); } return c;
}
// the plastics in the corners: a comet on its way out
function corner() { const [c, g] = canvas(320, 168); space(g, 320, 168, 15, 160); g.save(); g.translate(232, 128); g.scale(-1, 1); g.rotate(-.42); g.globalCompositeOperation = 'lighter'; for (const [w, h, col] of [[230, 24, 'rgba(216,64,26,.8)'], [190, 15, '#ff7a1a'], [150, 8, '#ffe08a'], [90, 4, '#ffffff']]) { const q = g.createLinearGradient(-w * .2, 0, w * .8, 0); q.addColorStop(0, col); q.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(w * .8, 0); g.quadraticCurveTo(w * .1, -h, -w * .16, -h * .4); g.quadraticCurveTo(-w * .28, 0, -w * .16, h * .4); g.quadraticCurveTo(w * .1, h, w * .8, 0); g.fill(); } g.restore(); return c; }
function door() { const [c, g] = canvas(600, 440); metal(g, 0, 0, 600, 440, '#2c3038', '#0d0f14'); g.strokeStyle = '#7d848b'; g.lineWidth = 10; g.strokeRect(14, 14, 572, 412); flare(g, 300, 130, 110); text(g, 'FREE PLAY', 300, 268, 58, C.gold); for (const x of [215, 385]) { g.fillStyle = '#ff8a2a'; g.beginPath(); g.roundRect(x - 40, 318, 80, 74, 8); g.fill(); g.fillStyle = '#1a0d04'; g.fillRect(x - 5, 332, 10, 46); } return c; }
function plate(t, w, h, size, lit) { const [c, g] = canvas(w, h); metal(g, 0, 0, w, h); g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 12); g.fillStyle = lit ? '#1a0f04' : '#2b2f35'; g.fill(); g.strokeStyle = lit ? '#e0982f' : '#0c0d10'; g.lineWidth = 5; g.stroke(); text(g, t, w / 2, h / 2 + 4, size, lit ? '#ffc24a' : '#e6ebf0'); return c; }
function flank() { const [c, g] = canvas(1024, 384); space(g, 1024, 384, 12, 300); hole(g, 270, 200, 62); river(g, [[330, 300, 10], [600, 230, 40], [820, 170, 24], [1010, 90, 8]], 900, 3, 1, ['#fff3dc', '#ffcf9a', '#c9b8ff', '#4a7be0']); logo(g, 'Orbit Breaker', 680, 280, 74); return c; }

root.Orbit.Art = { embers: [C.orange, C.gold, '#ff4a10'], C, text, lamps, playfield, backglass, Panel, capArt, face, spinnerArt, slingArt, apron, corner, door, plate, flank, flare, space, hole, logo };
})(self);
