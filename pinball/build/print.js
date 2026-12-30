/* Build step 1, runs in the browser (see export.cjs): everything that is printed on the real-looking Comet Rodeo.
   Bare wood stays transparent here; comet.py puts the maple under it. */
(function (root) {
'use strict';
const A = root.Comet.Art, T = root.Comet.Sim.TABLE, { C, canvas, disc, star, rays, text, planet, path, rider, lamps } = A, TAU = Math.PI * 2, INK = '#1c0a22';
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const ink = (g, w = 1.3, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
// dots that shade one colour into another, as a printer does it
function dots(g, x0, y0, x1, y1, size, color, k) { g.fillStyle = color; let r = 0; for (let y = y0; y < y1; y += size * .5, r++) for (let x = x0 + (r % 2) * size / 2; x < x1; x += size) { const v = k(x, y); if (v > .04) { g.beginPath(); g.arc(x, y, Math.min(.72, Math.sqrt(v) * .62) * size, 0, TAU); g.fill(); } } }

function shape(g, l, grow = 0) {
  if (l.pill) { g.beginPath(); g.roundRect(l.x - l.r - grow, l.y - l.pill - grow, (l.r + grow) * 2, (l.pill + grow) * 2, l.pill + grow); }
  else if (l.star) star(g, l.x, l.y, l.r + 3 + grow * 1.4, 5, .55);
  else if (l.arrow) path(g, [[l.x, l.y - 24 - grow * 1.6], [l.x + 17 + grow * 1.6, l.y + 2 + grow * .7], [l.x + 8 + grow, l.y + 2 + grow * .7], [l.x + 8 + grow, l.y + 24 + grow], [l.x - 8 - grow, l.y + 24 + grow], [l.x - 8 - grow, l.y + 2 + grow * .7], [l.x - 17 - grow * 1.6, l.y + 2 + grow * .7]]);
  else { g.beginPath(); g.arc(l.x, l.y, l.r + grow, 0, TAU); }
}
const label = (g, l, c) => { if (l.label) text(g, l.label, l.x, l.y + .8, l.pill ? 9.2 : l.r * (l.label.length > 1 ? .82 : 1.1), c); if (l.again) { text(g, 'Shoot', l.x, l.y - 5.5, 9, c); text(g, 'again', l.x, l.y + 5.5, 9, c); } };
// a moulded lens let into the wood: facets like a cut glass, a bulb somewhere below
function insert(g, l, on) {
  const big = Math.max(l.r, l.pill || 0) + 14, col = new THREE.Color(l.color), css = (k, a = 1) => { const c = col.clone(); c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k); const h = '#' + c.getHexString(); return a < 1 ? h + Math.round(a * 255).toString(16).padStart(2, '0') : h; };
  if (!on) { shape(g, l, 2.9); g.fillStyle = C.cream; g.fill(); ink(g, .8); }
  g.save(); shape(g, l); g.clip(); g.fillStyle = on ? css(1.15) : css(.5); g.fillRect(l.x - 60, l.y - 60, 120, 120);
  const n = l.pill ? 0 : 28;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + TAU / n / 2, s = .5 + .5 * Math.cos(a - 2.2); g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(l.x + Math.cos(a) * big, l.y + Math.sin(a) * big); g.lineTo(l.x + Math.cos(b) * big, l.y + Math.sin(b) * big); g.closePath(); g.fillStyle = on ? css(1.8, .4) : css(.75 + s * .5, .75); g.fill(); }
  if (l.pill) for (let x = -l.r; x < l.r; x += 3) { g.fillStyle = on ? css(1.8, .35) : css(.85, .7); g.fillRect(l.x + x, l.y - 20, 1.5, 40); }
  for (let r = 3.2; r < (l.pill ? 0 : big); r += 3.2) { g.beginPath(); g.arc(l.x, l.y, r, 0, TAU); g.strokeStyle = on ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.2)'; g.lineWidth = .7; g.stroke(); }
  if (!on) { g.save(); shape(g, l); g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.lineWidth = 2.4; g.strokeStyle = 'rgba(12,4,10,.85)'; g.stroke(); g.restore(); }
  g.restore(); shape(g, l); ink(g, on ? .9 : .7, on ? css(.6) : INK);
}

function field(k) {
  const [c, g] = canvas(T.W * k, T.H * k), r = rng(5); g.scale(k, k); g.lineJoin = g.lineCap = 'round'; const M = { x: 253, y: 626, r: 92 };
  // teal prairie
  g.beginPath(); g.rect(0, 0, 495, 1080); g.fillStyle = C.teal; g.fill(); g.save(); g.clip();
  rays(g, M.x, M.y, 1100, 22, '#1ba1a3', .07); dots(g, 0, 380, 495, 1000, 4.2, '#0b6670', (x, y) => { const d = Math.hypot(x - M.x, (y - M.y) * .8); return Math.max(0, Math.min(1, (d - 190) / 260)) * .75; });
  // drifting stars and rope over the prairie
  for (let i = 0; i < 34; i++) { const x = 20 + r() * 470, y = 470 + r() * 400; if (Math.hypot(x - M.x, y - M.y) < 160) continue; star(g, x, y, 1.6 + r() * 3.4, 4, .26, r()); g.fillStyle = i % 4 ? '#7fd6cf' : C.cream; g.fill(); }
  g.restore();
  // night over the bumpers
  g.beginPath(); g.moveTo(0, 0); g.lineTo(540, 0); g.lineTo(540, 372); g.bezierCurveTo(420, 470, 330, 410, 253, 440); g.bezierCurveTo(170, 476, 70, 420, 0, 470); g.closePath(); g.fillStyle = C.plum; g.fill(); g.save(); g.clip();
  dots(g, 0, 0, 540, 480, 4.2, '#7d2a5a', (x, y) => Math.max(0, (y - 210) / 260) * .8); dots(g, 0, 0, 540, 200, 4.2, '#160722', (x, y) => Math.max(0, 1 - y / 170) * .8);
  for (let i = 0; i < 70; i++) { const x = r() * 540, y = r() * 400, q = 1 + r() * 4.6; star(g, x, y, q, 4, .26); g.fillStyle = i % 3 ? C.cream : C.sky; g.fill(); } g.restore();
  g.beginPath(); g.moveTo(540, 372); g.bezierCurveTo(420, 470, 330, 410, 253, 440); g.bezierCurveTo(170, 476, 70, 420, 0, 470); ink(g, 9); ink(g, 5.4, C.yellow); g.save(); g.translate(0, 11); g.beginPath(); g.moveTo(540, 372); g.bezierCurveTo(420, 470, 330, 410, 253, 440); g.bezierCurveTo(170, 476, 70, 420, 0, 470); ink(g, 2, C.orange); g.restore();
  planet(g, 420, 235, 21, C.orange, C.red); planet(g, 118, 268, 15, C.sky, C.teal); planet(g, 402, 172, 7, C.yellow, C.orange);
  // a comet crossing behind the bumpers
  g.save(); g.globalAlpha = .9; for (const [w, col] of [[26, C.red], [16, C.orange], [7, C.yellow]]) { g.beginPath(); g.moveTo(96, 330); g.quadraticCurveTo(210, 200, 470, 190 - w * .3); g.quadraticCurveTo(210, 190 + w, 96, 330); g.fillStyle = col; g.fill(); } g.restore();
  T.bumpers.forEach((b, i) => { star(g, b.x, b.y, 60, 16, .72); g.fillStyle = [C.red, C.yellow, C.sky][i]; g.fill(); ink(g, 1.6); star(g, b.x, b.y, 51, 16, .8); ink(g, 1, C.cream); disc(g, b.x, b.y, 41, C.cream); ink(g, 1.2); });
  // desert round the flippers, in layers of rock
  const mesa = (p, col) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineTo(495, 1080); g.lineTo(0, 1080); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 1.6); };
  mesa([[0, 915], [27, 915], [43, 783], [108, 783], [124, 931], [194, 961], [324, 981], [388, 948], [405, 832], [442, 832], [453, 750], [495, 750]], C.orange);
  g.save(); g.clip(); for (let y = 760; y < 1080; y += 11) { g.beginPath(); for (let x = 0; x <= 500; x += 10) g.lineTo(x, y + Math.sin(x * .05 + y) * 1.6 + r()); g.strokeStyle = y % 3 ? '#c9551a' : '#ffa550'; g.lineWidth = .8 + r() * 1.2; g.globalAlpha = .75; g.stroke(); } g.globalAlpha = 1; dots(g, 0, 740, 495, 1080, 3.8, '#a8330f', (x, y) => Math.max(0, (y - 830) / 260)); g.restore();
  g.beginPath(); g.moveTo(0, 1014); g.quadraticCurveTo(135, 940, 270, 1024); g.quadraticCurveTo(400, 962, 495, 1020); g.lineTo(495, 1080); g.lineTo(0, 1080); g.closePath(); g.fillStyle = C.red; g.fill(); ink(g, 1.6);
  for (const [x, y, k] of [[30, 905, .2], [466, 740, .16]]) { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#0d5a52'; g.beginPath(); g.roundRect(-22, -150, 44, 170, 22); g.roundRect(-76, -110, 30, 70, 15); g.roundRect(-76, -64, 70, 28, 14); g.roundRect(46, -130, 30, 80, 15); g.roundRect(4, -74, 70, 28, 14); g.fill(); g.restore(); }
  // the moon and its rider, inside a rope
  star(g, M.x, M.y, 143, 40, .95); g.fillStyle = C.plum; g.fill(); ink(g, 2);
  for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; g.save(); g.translate(M.x + Math.cos(a) * 98, M.y + Math.sin(a) * 98); g.rotate(a + .9); g.beginPath(); g.ellipse(0, 0, 4.6, 2, 0, 0, TAU); g.fillStyle = C.yellow; g.fill(); ink(g, .7); g.restore(); }
  disc(g, M.x, M.y, M.r - 1, C.cream); ink(g, 1.4); g.save(); disc(g, M.x, M.y, M.r - 2); g.clip(); dots(g, 150, 520, 360, 730, 3.6, '#e9b86a', (x, y) => Math.max(0, Math.min(.9, ((x - M.x) * .6 + (y - M.y) + 10) / 130))); for (const [x, y, q] of [[-58, -34, 14], [-66, 22, 9], [60, 52, 13], [62, -58, 8], [-10, 76, 9]]) { disc(g, M.x + x, M.y + y, q, '#f0cf95'); g.beginPath(); g.arc(M.x + x, M.y + y, q, 2.4, 4.6); ink(g, 1, '#b98a4a'); } g.restore();
  rider(g, M.x, M.y + 12, .6);
  const tag = (t, x, y, sz = 11, col = C.cream) => text(g, t, x, y, sz, col, { line: INK, lw: 2.2 });
  lamps.filter(l => l.tag).forEach(l => tag(l.tag, l.x, l.y + 21, 8.5)); tag('Lasso', 418, 380, 12, C.yellow); tag('1,000', 39, 498, 10.5); tag('when lit', 39, 510, 8.5);
  g.save(); g.translate(40, 586); g.rotate(-Math.PI / 2); tag('Lights spinner', 0, 0, 10); g.restore();
  for (const x of [36, 470]) tag('Pin', x, 791, 8.5); tag('Bonus x 1,000', 253, 738, 10); tag('Lights', 444, 560, 9.5); tag('bumpers', 444, 571, 9.5);
  for (const x of [36, 82, 424, 470]) { star(g, x, 834, 6, 4, .3); g.fillStyle = C.yellow; g.fill(); ink(g, .8); }
  // the shooter lane stays bare wood, with printed arrows
  g.clearRect(495, 303, 45, 777); for (let y = 430; y < 960; y += 62) { path(g, [[517, y], [527, y + 20], [517, y + 14], [507, y + 20]]); g.fillStyle = C.red; g.fill(); }
  g.beginPath(); g.moveTo(496, 303); g.lineTo(496, 1080); ink(g, 2);
  // holes the parts drop through, and slots for the rollover wires
  for (const l of [...T.lanes.map(l => [l.x, l.y]), [36, 815], [82, 815], [424, 815], [470, 815]]) { g.beginPath(); g.roundRect(l[0] - 2.4, l[1] - 15, 4.8, 30, 2.4); g.fillStyle = '#060304'; g.fill(); ink(g, .8, '#8a6a44'); }
  for (const d of [...T.dropFaces, ...T.standFaces]) { g.save(); g.translate(d.x, d.y); g.rotate(Math.atan2(d.b[1] - d.a[1], d.b[0] - d.a[0])); g.fillStyle = '#080405'; g.fillRect(-d.w / 2 + .6, -7, d.w - 1.2, 13); g.restore(); }
  lamps.forEach(l => { insert(g, l, false); label(g, l, C.cream); });
  const [d, h] = canvas(T.W * k / 2, T.H * k / 2); h.scale(k / 2, k / 2); lamps.forEach(l => { insert(h, l, true); label(h, l, INK); });
  return { field: c, lit: d };
}

/* ---------- printed plastics, seen from above. Each is cut out of one picture in table coordinates ---------- */
function plastics(k) {
  const [c, g] = canvas(T.W * k, 900 * k); g.scale(k, k); g.lineJoin = 'round';
  // drop target bank: a stagecoach sky
  g.save(); g.beginPath(); g.rect(40, 310, 270, 150); g.clip(); g.fillStyle = C.yellow; g.fillRect(40, 310, 270, 150); rays(g, 70, 470, 420, 26, C.orange, .1); dots(g, 40, 310, 310, 460, 4, C.red, (x, y) => Math.max(0, 1 - (y - 318) / 90) * .7);
  star(g, 118, 392, 20, 5, .45); g.fillStyle = C.red; g.fill(); ink(g, 2); g.save(); g.translate(196, 399); g.rotate(.33); text(g, 'Rodeo', 0, 0, 25, C.cream, { f: 'Shrikhand', line: INK, lw: 6 }); g.restore(); g.restore();
  // lasso corner
  g.save(); g.beginPath(); g.rect(425, 290, 80, 260); g.clip(); g.fillStyle = C.red; g.fillRect(425, 290, 80, 260); rays(g, 495, 420, 260, 22, '#b52219'); star(g, 484, 470, 11, 5, .45); g.fillStyle = C.yellow; g.fill(); ink(g, 1.4); star(g, 484, 330, 7, 5, .45); g.fillStyle = C.yellow; g.fill(); ink(g, 1.2); g.restore();
  // slings
  for (const [t, s] of [[T.slingL, 1], [T.slingR, -1]]) { g.save(); path(g, t); g.lineWidth = 30; g.stroke(); g.beginPath(); g.rect(s > 0 ? 86 : 320, 725, 100, 165); g.clip(); g.fillStyle = C.yellow; g.fillRect(80, 720, 350, 170); const x = s > 0 ? 122 : 384; rays(g, x, 842, 260, 22, C.orange); dots(g, 80, 720, 430, 890, 3.4, C.red, (a, b) => Math.max(0, (b - 800) / 90) * .6); star(g, x, 838, 14, 5, .45, .2 * s); g.fillStyle = C.red; g.fill(); ink(g, 2); star(g, x - 6 * s, 790, 5, 4, .3); g.fillStyle = C.cream; g.fill(); g.restore(); }
  return c;
}
function cap(i) {
  const [c, g] = canvas(512, 512), bg = [C.red, C.yellow, '#35b7b5'][i]; g.scale(2, 2); disc(g, 128, 128, 128, bg); star(g, 128, 128, 112, 12, .62); g.fillStyle = C.cream; g.fill(); ink(g, 3); disc(g, 128, 128, 54, C.plum); star(g, 128, 128, 40, 5, .45); g.fillStyle = C.yellow; g.fill(); ink(g, 2);
  for (let j = 0; j < 12; j++) { const a = (j + .5) / 12 * TAU - Math.PI / 2; star(g, 128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104, 6, 5, .45); g.fillStyle = C.cream; g.fill(); } return c;
}
function card(g, x, y, w, h, title, lines) {
  g.save(); g.translate(x, y); g.fillStyle = '#f3e8cc'; g.fillRect(0, 0, w, h); g.strokeStyle = C.red; g.lineWidth = 2.5; g.strokeRect(7, 7, w - 14, h - 14); g.lineWidth = .8; g.strokeRect(11, 11, w - 22, h - 22);
  text(g, title, w / 2, 30, 17, C.red); g.fillStyle = '#2a1a22'; g.font = '500 11.5px Rubik'; g.textAlign = 'center'; lines.forEach((t, i) => g.fillText(t, w / 2, 50 + i * 15.5)); g.restore();
}
function apron() {
  const [c, g] = canvas(1912, 520); g.scale(2, 2); g.fillStyle = '#1a0d1e'; g.fillRect(0, 0, 956, 260); g.save(); g.globalAlpha = .9; rays(g, 478, 330, 900, 34, '#2a1430'); g.restore();
  g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(316, 164); g.lineTo(640, 164); g.lineTo(956, 0); g.lineTo(956, 18); g.lineTo(644, 180); g.lineTo(312, 180); g.lineTo(0, 18); g.closePath(); g.fillStyle = C.red; g.fill(); g.restore();
  text(g, 'Comet Rodeo', 478, 214, 44, C.cream, { f: 'Shrikhand', line: C.red, lw: 9 });
  card(g, 40, 96, 230, 146, 'Instructions', ['Drop R-O-D-E-O, then shoot', 'the lasso for Stampede.', 'Three canyon runs wake the bull.', 'C-O-M-E-T raises the bonus.', 'Special: high noon scores triple.']); card(g, 686, 96, 230, 146, '3 balls per play', ['1 extra ball at', '500,000 points', '', 'Tilt ends ball in play.', 'For amusement only.']); return c;
}
function backglass() {
  const src = A.backglass(), [c, g] = canvas(2400, 1720); g.imageSmoothingQuality = 'high'; g.scale(2, 2); const W = 1200, q = g.createLinearGradient(0, 0, 0, 640); q.addColorStop(0, '#b5201f'); q.addColorStop(.6, '#e8552a'); q.addColorStop(1, '#ffb040'); g.fillStyle = q; g.fillRect(0, 0, W, 860); void src;
  g.globalAlpha = .3; rays(g, 830, 330, 1300, 26, C.yellow); g.globalAlpha = 1; dots(g, 0, 0, W, 300, 7, '#6d1130', (x, y) => Math.max(0, 1 - y / 280) * .75); dots(g, 0, 330, W, 640, 7, '#ffd873', (x, y) => Math.max(0, (y - 420) / 240) * .5);
  for (const r of [290, 276]) { g.beginPath(); g.arc(830, 330, r, 0, TAU); ink(g, 3, C.yellow); } disc(g, 830, 330, 262, C.yellow); ink(g, 5); disc(g, 830, 330, 246, C.cream); ink(g, 3); g.save(); disc(g, 830, 330, 245); g.clip(); dots(g, 560, 80, 1090, 590, 6.4, '#eab55e', (x, y) => Math.max(0, Math.min(.9, ((x - 830) * .7 + (y - 330) + 40) / 380))); for (const [x, y, r] of [[-140, -80, 30], [-170, 40, 20], [150, 130, 34], [160, -120, 18], [-60, 190, 22]]) { disc(g, 830 + x, 330 + y, r, '#f0cf95'); g.beginPath(); g.arc(830 + x, 330 + y, r, 2.4, 4.6); ink(g, 2.4, '#b98a4a'); } g.restore();
  const r = rng(11); for (let i = 0; i < 40; i++) { star(g, r() * W, r() * 420, 4 + r() * 13, 4, .26); g.fillStyle = C.cream; g.fill(); } planet(g, 90, 470, 40, C.sky, C.teal); planet(g, 1130, 90, 26, C.yellow, C.orange);
  g.save(); g.translate(0, 640); A.mesas(g, W, 0, 190, '#a62642', C.plum); g.restore(); g.save(); g.beginPath(); g.rect(0, 440, W, 200); g.clip(); for (let y = 470; y < 640; y += 12) { g.beginPath(); for (const [a, b] of [[60, 280], [890, 1160]]) { g.moveTo(a, y); g.lineTo(b, y + 3 * r()); } g.globalAlpha = .3; ink(g, 2, '#5a1030'); } g.restore();
  for (const [x, k] of [[330, .42], [560, .3], [1120, .5]]) { g.save(); g.translate(x, 634); g.scale(k, k); g.fillStyle = INK; g.beginPath(); g.roundRect(-22, -260, 44, 280, 22); g.roundRect(-96, -190, 34, 100, 17); g.roundRect(-96, -120, 90, 32, 16); g.roundRect(60, -220, 34, 110, 17); g.roundRect(6, -140, 88, 32, 16); g.fill(); g.restore(); }
  rider(g, 838, 368, 1.75); g.save(); g.translate(322, 218); g.rotate(-.09); g.scale(.88, .88);
  const word = (t, x, y, z) => { text(g, t, x + 8, y + 11, z, INK, { f: 'Shrikhand', line: INK, lw: 30 }); text(g, t, x, y, z, C.cream, { f: 'Shrikhand', line: C.red, lw: 22 }); text(g, t, x, y, z, C.cream, { f: 'Shrikhand', line: INK, lw: 8 }); }; word('Comet', 0, -70, 190); word('Rodeo', 40, 100, 190); g.restore();
  g.fillStyle = C.plum; g.fillRect(0, 630, W, 230); g.fillStyle = C.yellow; g.fillRect(0, 630, W, 9); return c;
}
// the side of the cabinet: three stencilled colours, as they sprayed them
function flank() {
  const [c, g] = canvas(2048, 1024), r = rng(9); g.fillStyle = '#f2e4c4'; g.fillRect(0, 0, 2048, 1024);
  g.save(); g.translate(1500, 560); for (const [w, col] of [[300, C.red], [190, '#1d6f86'], [80, C.red]]) { g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(-700, -w * .7, -1700, w * .2 + 260); g.quadraticCurveTo(-700, w * 1.1, 0, w); g.closePath(); g.fillStyle = col; g.fill(); if (w === 300) { g.beginPath(); g.moveTo(0, -250); g.quadraticCurveTo(-700, -170, -1700, 300); g.quadraticCurveTo(-700, 270, 0, 250); g.fillStyle = '#f2e4c4'; g.fill(); } } star(g, 0, 0, 330, 5, .46, .3); g.fillStyle = '#1d6f86'; g.fill(); star(g, 0, 0, 250, 5, .46, .3); g.fillStyle = '#f2e4c4'; g.fill(); star(g, 0, 0, 180, 5, .46, .3); g.fillStyle = C.red; g.fill(); g.restore();
  for (let i = 0; i < 16; i++) { star(g, 60 + r() * 1950, 40 + r() * 940, 14 + r() * 34, 5, .46, r()); g.fillStyle = i % 2 ? C.red : '#1d6f86'; g.fill(); } return c;
}
const front = () => { const [c, g] = canvas(1024, 720); g.fillStyle = '#f2e4c4'; g.fillRect(0, 0, 1024, 720); for (const s of [-1, 1]) { g.save(); g.translate(512, 360); g.scale(s, 1); path(g, [[512, -360], [512, 40], [330, -360]]); g.fillStyle = C.red; g.fill(); path(g, [[512, 130], [512, 360], [330, 360]]); g.fillStyle = '#1d6f86'; g.fill(); star(g, 420, 10, 46, 5, .46); g.fillStyle = C.red; g.fill(); g.restore(); } return c; };
const big = (c, k) => { const [d, g] = canvas(c.width * k, c.height * k); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); return d; };

root.Print = {
  all() {
    const f = field(3.75), o = { field: f.field, lit: f.lit, plastics: plastics(3), apron: apron(), backglass: backglass(), flank: flank(), front: front(), spinner: A.spinnerArt() };
    for (let i = 0; i < 3; i++) o['cap' + i] = cap(i); [...'RODEO'].forEach((ch, i) => { o['drop' + i] = big(A.face(ch, C.cream, C.red), 2); }); [C.red, C.yellow, '#35b7b5'].forEach((q, i) => { o['bull' + i] = A.bull(q); });
    for (const [n, M] of [['orbit', root.Orbit.Art], ['manor', root.Manor.Art]]) { const m = root.Kit.mini({ orbit: 'Orbit', manor: 'Manor' }[n]); o[n + 'Glass'] = m.glass; o[n + 'Field'] = M.playfield().off; o[n + 'Flank'] = M.flank(); o[n + 'Door'] = m.door; }
    return o;
  },
  table() { const { solids, ...t } = T; void solids; return { T: JSON.parse(JSON.stringify(t)), lamps }; },
};
})(self);
