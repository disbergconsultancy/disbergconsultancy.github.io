/* Orbit Breaker: everything that is printed. Bare wood stays transparent here. */
(function (root) {
'use strict';
const { C, text, lamps } = root.Orbit.Art, T = root.Orbit.Sim.TABLE, H = T.hole, { canvas, path, disc, star, rays, glow } = root.Paint, { rng: dice, ink, dots, insert, card, big, lift, swirl, TAU } = root.Print, INK = '#070a1c', EXO = 'italic 800';
const bell = r => (r() + r() + r() - 1.5) / 1.5;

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
function backglass(k) {
  const [c, g] = canvas(1200 * k, 860 * k), W = 1200; g.scale(k, k); space(g, W, 860, 8, 900, [['#1d49a8', .6], ['#4a2a86', .5], ['#0f6a9a', .4], ['#8a3a2a', .3]]);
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

function spinnerArt() { const [c, g] = canvas(256, 192); space(g, 256, 192, 4, 60); flare(g, 128, 96, 84); g.strokeStyle = C.amber; g.lineWidth = 12; g.strokeRect(6, 6, 244, 180); return c; }

/* ---------- the playfield ---------- */
const GOLD = '#e9b25a', label = (g, l, c) => { if (l.label) text(g, l.label, l.x, l.y + .6, l.pill ? 11 : l.r * 1.15, c); if (l.again) { text(g, 'Shoot', l.x, l.y - 6, 12, c); text(g, 'again', l.x, l.y + 6, 12, c); } };
function field(k) {
  const [c, g] = canvas(T.W * k, T.H * k); g.scale(k, k); space(g, T.W, T.H, 21, 3200, [['#2450b4', .62], ['#4a2c90', .5], ['#1470a4', .45], ['#6a3078', .35]]);
  // the galaxy pours from the ramp down to the flippers
  const warm = ['#ffd9a0', '#ff9a54', '#b48ad8', '#3560c4'];
  river(g, [[300, 500, 10], [372, 520, 24], [404, 580, 34], [330, 640, 38], [214, 690, 44], [168, 760, 48], [250, 830, 44], [340, 880, 40], [330, 960, 34], [220, 1010, 40]], 9000, 5, 1, warm);
  river(g, [[290, 480, 8], [318, 540, 18], [296, 600, 16], [240, 620, 8]], 1100, 9, 1, warm); river(g, [[440, 610, 6], [360, 700, 26], [280, 742, 18], [230, 760, 6]], 1600, 13, 1, ['#dfe6ff', '#9db8ff', '#c9b8ff', '#4a7be0']); river(g, [[70, 640, 8], [110, 560, 20], [160, 500, 14], [230, 470, 4]], 1100, 17, 1, ['#ffe2b8', '#ffb87a', '#8fa8ff', '#3a62c8']);
  // matter falls towards the hole, ring after ring
  const r = dice(33); g.lineCap = 'butt'; for (let i = 0; i < 1500; i++) { const u = r(), d = 74 + Math.pow(u, 1.5) * 128, a = r() * TAU, w = .06 + r() * .5; g.globalAlpha = Math.max(.05, .85 * (1 - (d - 74) / 132)) * (.35 + r() * .65); g.strokeStyle = d < 92 ? (r() < .5 ? '#ffe7a8' : '#ffb440') : r() < .6 ? '#ff8a2a' : r() < .5 ? '#d8391c' : '#ffb440'; g.lineWidth = .5 + r() * 2.2; g.beginPath(); g.arc(H.x, H.y, d, a, a + w); g.stroke(); } g.globalAlpha = 1;
  for (const [d, w, q] of [[76, 3, '#ffe7a8'], [206, 1.4, GOLD], [211, .8, GOLD]]) { disc(g, H.x, H.y, d); g.strokeStyle = q; g.lineWidth = w; g.stroke(); }
  // a printed target under each bumper
  T.bumpers.forEach(b => { disc(g, b.x, b.y, 46, INK); disc(g, b.x, b.y, 45, GOLD); disc(g, b.x, b.y, 43.4, '#8f1a1c'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; path(g, [[b.x, b.y], [b.x + Math.cos(a - .06) * 42, b.y + Math.sin(a - .06) * 42], [b.x + Math.cos(a + .06) * 42, b.y + Math.sin(a + .06) * 42]]); g.fillStyle = '#ff8a2a'; g.fill(); } disc(g, b.x, b.y, 37, INK); disc(g, b.x, b.y, 36, '#ffd884'); });
  const l2 = lift(c, .8, 1.12), t = l2.getContext('2d'); void t;
  // sharp line work over the painted sky: orbits, and a frame round each group of lights
  g.strokeStyle = GOLD; g.lineWidth = 1.3; const orb = (x, y, a, b, q, s, e) => { g.beginPath(); g.ellipse(x, y, a, b, q, s, e); g.stroke(); }; g.save(); g.beginPath(); g.rect(0, 0, 494, 1080); g.clip(); orb(253, 621, 118, 156, 0, 0, TAU); g.lineWidth = .7; orb(253, 621, 122, 160, 0, 0, TAU); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = i % 5 ? 4 : 9; g.lineWidth = i % 5 ? .8 : 1.6; g.beginPath(); g.moveTo(253 + Math.cos(a) * 122, 621 + Math.sin(a) * 160); g.lineTo(253 + Math.cos(a) * (122 + q), 621 + Math.sin(a) * (160 + q)); g.stroke(); }
  for (const [a, s, col] of [[.4, 7, '#7fb4ff'], [2.9, 10, '#ff8a4a'], [4.1, 5, '#ffe7a8']]) { const x = 253 + Math.cos(a) * 120, y = 621 + Math.sin(a) * 158; disc(g, x, y, s + 1.2, INK); disc(g, x, y, s, col); g.save(); disc(g, x, y, s); g.clip(); disc(g, x + s * .6, y + s * .5, s, 'rgba(10,10,40,.55)'); g.restore(); } g.restore();
  // a gold and black line round the drain
  for (const [w, q] of [[6, INK], [3.4, GOLD]]) { g.strokeStyle = q; g.lineWidth = w; path(g, [[66, 884], [150, 928], [222, 1000]], false); g.stroke(); path(g, [[440, 884], [356, 928], [284, 1000]], false); g.stroke(); }
  const tag = (t, x, y, s = 11, col = C.gold) => text(g, t, x, y, s, col, { line: INK, lw: 3 }); tag('Ball lock', 93, 520); tag('Orbit', 39, 500); tag('Gravity assist', 372, 515); tag('Dock', 431, 487); tag('Bonus', 253, 806);
  for (const x of [36, 470]) tag('Pin', x, 791, 10);
  // the shooter lane is bare wood, with printed arrows
  g.clearRect(495, 303, 45, 777); for (let y = 430; y < 960; y += 62) { path(g, [[517, y], [527, y + 20], [517, y + 14], [507, y + 20]]); g.fillStyle = '#17307a'; g.fill(); } g.beginPath(); g.moveTo(496, 303); g.lineTo(496, 1080); ink(g, 2, INK);
  for (const [x, y] of [36, 82, 424, 470].map(x => [x, 815])) { g.beginPath(); g.roundRect(x - 2.4, y - 15, 4.8, 30, 2.4); g.fillStyle = '#050408'; g.fill(); ink(g, .8, '#8a6a44'); }
  for (const d of T.faces) { g.save(); g.translate(d.x, d.y); g.rotate(Math.atan2(d.b[1] - d.a[1], d.b[0] - d.a[0])); g.fillStyle = '#050408'; g.fillRect(-d.w / 2 + .6, -7, d.w - 1.2, 13); g.restore(); }
  lamps.forEach(l => { insert(g, l, false, GOLD, INK); label(g, l, '#fff0c8'); }); lamps.filter(l => l.flare).forEach(l => tag(l.tag, l.x, l.y + 35));
  const [d, h] = canvas(T.W * k / 2, T.H * k / 2); h.scale(k / 2, k / 2); lamps.forEach(l => { insert(h, l, true); label(h, l, '#2a1203'); });
  return { field: c, lit: d };
}

/* ---------- printed plastics, all cut out of one picture that lies over the table ---------- */
function planet(g, x, y, r, a, b, ring) { disc(g, x, y, r + 1.4, INK); disc(g, x, y, r, a); g.save(); disc(g, x, y, r); g.clip(); disc(g, x + r * .5, y + r * .45, r * 1.05, b); for (let i = -2; i < 3; i++) { g.beginPath(); g.ellipse(x, y + i * r * .36, r * 1.1, r * .12, -.2, 0, TAU); g.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,20,.14)'; g.fill(); } g.restore(); if (ring) { g.beginPath(); g.ellipse(x, y, r * 1.9, r * .42, -.35, -.35, Math.PI + .35); ink(g, r * .34, INK); g.beginPath(); g.ellipse(x, y, r * 1.9, r * .42, -.35, -.35, Math.PI + .35); ink(g, r * .22, ring); } }
function plastics(k) {
  const [c, g] = canvas(T.W * k, 900 * k); g.scale(k, k); g.lineJoin = 'round'; space(g, 540, 900, 6, 2200, [['#2c62d8', .8], ['#6a34b4', .7], ['#1688c0', .6], ['#8a3a90', .5]]); lift(c, .72, 1.1);
  // slings: a planet with a ring over a burning horizon
  for (const [t, s] of [[T.slingL, 1], [T.slingR, -1]]) { g.save(); g.beginPath(); g.rect(s > 0 ? 80 : 310, 720, 116, 170); g.clip(); const x = s > 0 ? 122 : 384, q = g.createLinearGradient(0, 780, 0, 885); q.addColorStop(0, 'rgba(255,120,30,0)'); q.addColorStop(.6, 'rgba(255,120,30,.75)'); q.addColorStop(1, '#ffd070'); g.fillStyle = q; g.fillRect(60, 720, 400, 170); planet(g, x, 836, 15, '#ff9a4a', '#b32a1c', '#ffe0a0'); flare(g, x - 8 * s, 788, 17, '#9fc4ff'); g.restore(); void t; }
  // over the two banks of targets: hazard stripes and a number plate
  const stripes = (x, y, w, h, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = '#ffb52e'; g.fillRect(0, 0, w, h); g.fillStyle = INK; for (let i = -h; i < w; i += h * 1.6) { path(g, [[i, h], [i + h, 0], [i + h * 1.8, 0], [i + h * .8, h]]); g.fill(); } g.restore(); };
  stripes(128, 453, 90, 11, -.47); stripes(286, 421, 74, 11, .47); g.save(); g.translate(150, 426); g.rotate(.1); text(g, 'STORM', 6, 0, 15, '#ffe7b0', { line: INK, lw: 4 }); g.restore(); g.save(); g.translate(326, 415); g.rotate(.45); text(g, 'HULL', 0, 0, 14, '#ffe7b0', { line: INK, lw: 4 }); g.restore();
  // the deck round the launch pad: plates, rivets, a painted ring
  g.save(); g.beginPath(); g.rect(340, 70, 130, 335); g.clip(); g.fillStyle = '#5d6b80'; g.fillRect(340, 70, 130, 335); const r = dice(8); for (let y = 70; y < 400; y += 27) for (let x = 340; x < 470; x += 33) { const v = 80 + r() * 34; g.fillStyle = `rgb(${v},${v + 12},${v + 30})`; g.fillRect(x + .6, y + .6, 31.8, 25.8); g.fillStyle = 'rgba(0,0,10,.5)'; for (const [a, b] of [[4, 4], [29, 4], [4, 23], [29, 23]]) disc(g, x + a, y + b, .9, 'rgba(0,0,10,.5)'); }
  disc(g, 409, 232, 45); ink(g, 5, '#ffb52e'); disc(g, 409, 232, 45); g.setLineDash([9, 9]); ink(g, 5, INK); g.setLineDash([]); g.save(); g.translate(431, 326); g.rotate(-Math.PI / 2); text(g, 'PAD 7', 0, -5, 22, '#ffe7b0', { line: INK, lw: 4.4 }); text(g, 'KEEP CLEAR', 0, 13, 9.5, '#ffb52e', { line: INK, lw: 2.4 }); g.restore(); stripes(350, 374, 110, 14, 0); g.restore();
  // beside the ball lock
  g.save(); g.beginPath(); g.rect(56, 130, 70, 262); g.clip(); planet(g, 92, 352, 19, '#7fb4ff', '#22408c', '#dfe8ff'); flare(g, 98, 205, 24, '#ff9a3a'); planet(g, 104, 270, 8, '#ffcf8a', '#a8441c'); g.restore(); return c;
}
// what turns in the hole: a printed disc, lit from below
function hot() { const c = swirl((k, u, v) => [.07 + k * 1.75, Math.pow(k, 1.5) * 1.15, Math.pow(k, 3.2) * .95]), g = c.getContext('2d'); disc(g, 512, 512, 508); ink(g, 9, '#ffd884'); return c; }
function cap() {
  const [c, g] = canvas(512, 512); g.scale(2, 2); disc(g, 128, 128, 128, '#c21f26'); disc(g, 128, 128, 112, '#f6ead6'); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, p = (b, r) => [128 + Math.cos(b) * r, 128 + Math.sin(b) * r]; path(g, [p(a - .05, 50), p(a - .1, 110), p(a + .1, 110), p(a + .05, 50)]); g.fillStyle = '#c9252b'; g.fill(); }
  disc(g, 128, 128, 54, INK); disc(g, 128, 128, 51, '#ffb52e'); disc(g, 128, 128, 46, INK); star(g, 128, 128, 42, 4, .2); g.fillStyle = '#ffe7b0'; g.fill(); star(g, 128, 128, 26, 4, .3, Math.PI / 4); g.fillStyle = '#ff7a1c'; g.fill(); return c;
}
function face() { const [c, g] = canvas(256, 320); g.scale(2, 2); g.fillStyle = '#f3e4c2'; g.fillRect(0, 0, 128, 160); path(g, [[64, 18], [112, 80], [64, 142], [16, 80]]); g.fillStyle = '#b3161d'; g.fill(); ink(g, 3, INK); path(g, [[64, 46], [91, 80], [64, 114], [37, 80]]); g.fillStyle = '#fbe9cd'; g.fill(); path(g, [[64, 62], [78, 80], [64, 98], [50, 80]]); g.fillStyle = '#1d3f8a'; g.fill(); return c; }
function apron() {
  const [c, g] = canvas(1912, 520); g.scale(2, 2); space(g, 956, 260, 4, 500, [['#1b3a8c', .5], ['#3a2470', .4]]); path(g, [[0, 0], [316, 164], [640, 164], [956, 0], [956, 16], [644, 180], [312, 180], [0, 16]]); g.fillStyle = '#ffab2e'; g.fill(); path(g, [[0, 22], [311, 186], [645, 186], [956, 22], [956, 28], [646, 192], [310, 192], [0, 28]]); g.fillStyle = '#d8232a'; g.fill();
  text(g, 'ORBIT BREAKER', 478, 220, 42, C.gold, { line: INK, lw: 9 }); const o = { text, red: '#1d3f8a', paper: '#e9e6da', size: 18 };
  card(g, 40, 96, 226, 146, 'Flight orders', ['Lock 3 balls for multiball.', 'Shoot the dock for missions.', 'Two ramps open the black hole.', 'Finish 3 missions: liftoff.', 'All scores triple in liftoff.'], o); card(g, 690, 96, 226, 146, '3 balls per game', ['Extra ball at', '1,000,000 points', '', 'Tilt ends ball in play.', 'For amusement only.'], o); return c;
}
const sign = (t, w, h, size) => { const [c, g] = canvas(w * 8, h * 8); g.scale(8, 8); g.fillStyle = '#ffab2e'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.fillRect(1.6, 1.6, w - 3.2, h - 3.2); g.strokeStyle = '#ffab2e'; g.lineWidth = .5; g.strokeRect(3, 3, w - 6, h - 6); text(g, t, w / 2, h / 2 + .6, size, '#ffc65a'); return c; };
// the side of the cabinet: the hole, and everything that falls into it
function flank() { const [c, g] = canvas(2048, 1024); g.scale(2, 2); space(g, 1024, 512, 12, 420, [['#2450b4', .6], ['#5a2c90', .5], ['#1470a4', .45], ['#8a3078', .3]]); river(g, [[330, 400, 10], [600, 330, 46], [820, 240, 30], [1010, 120, 8]], 1600, 3, 1.1, ['#fff3dc', '#ffcf9a', '#c9b8ff', '#4a7be0']); lift(c, .8, 1.12); g.save(); hole(g, 270, 236, 84); g.restore(); logo(g, 'Orbit', 660, 230, 128); logo(g, 'Breaker', 720, 372, 128); g.fillStyle = '#ffab2e'; g.fillRect(0, 490, 1024, 8); g.fillStyle = '#d8232a'; g.fillRect(0, 501, 1024, 5); return c; }
function front() { const [c, g] = canvas(1024, 720); space(g, 1024, 720, 14, 420, [['#2450b4', .6], ['#5a2c90', .5], ['#1470a4', .45]]); lift(c, .8, 1.1); for (const s of [-1, 1]) { g.save(); g.translate(512, 360); g.scale(s, 1); for (const [o, q] of [[0, '#ffab2e'], [26, '#d8232a'], [52, '#ffab2e']]) { path(g, [[512, -210 + o], [512, -196 + o], [180, 136 + o], [180, 122 + o]]); g.fillStyle = q; g.fill(); } g.restore(); } return c; }

root.Print.sets.orbit = { all() {
  const f = field(3.75), b = backglass(2); return { field: f.field, lit: f.lit, plastics: plastics(3), apron: apron(), backglass: b, flank: flank(), front: front(), spinner: big(spinnerArt(), 2), cap: cap(), face: face(), swirl: hot(), lockSign: sign('BALL LOCK', 92, 24, 13.5), dockSign: sign('DOCK', 44, 15, 10) };
} };
})(self);
