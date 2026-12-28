/* Comet Rodeo: every picture on the table, drawn with 2D canvas. */
(function (root) {
'use strict';
const T = Sim.TABLE;
const C = { plum: '#35123a', red: '#e23b2e', orange: '#f47b20', yellow: '#ffc933', cream: '#fff1d0', teal: '#128f94', deep: '#0b6670', sky: '#7fd6cf', pink: '#f7a08c' };
const TAU = Math.PI * 2;

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function path(g, pts, close = true) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); }
function disc(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } }
function star(g, x, y, r, n, inner, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
}
function rays(g, x, y, r, n, fill, rot = 0) {
  g.fillStyle = fill; g.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + i * TAU / n, b = a + TAU / n / 2; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); }
  g.fill();
}
function text(g, s, x, y, size, fill, o = {}) {
  g.font = `${o.w || 400} ${size}px "${o.f || 'Bowlby One'}", ${o.f === 'Shrikhand' ? 'Georgia, serif' : 'Arial Black, sans-serif'}`;
  g.textAlign = o.a || 'center'; g.textBaseline = 'middle';
  if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw || size / 5; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}

/* The spaceman riding a comet that would rather he did not. Fits about 300 x 280, centred on 0,0. */
function rider(g, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  const ink = (w = 5) => { g.strokeStyle = C.plum; g.lineWidth = w; g.stroke(); };
  const fill = c => { g.fillStyle = c; g.fill(); };
  // tail
  const flame = (a, c) => { g.beginPath(); g.moveTo(40, 8); g.bezierCurveTo(-30, -6 + a, -80, 30 + a, -150, 96 + a * .2); g.bezierCurveTo(-110, 84, -96, 92, -92, 104); g.bezierCurveTo(-74, 90, -52, 94, -50, 112); g.bezierCurveTo(-28, 92, 10, 104, 46, 94); g.closePath(); fill(c); };
  flame(0, C.red); ink();
  g.save(); g.translate(16, 14); g.scale(.76, .72); flame(6, C.orange); g.restore();
  g.save(); g.translate(28, 26); g.scale(.5, .46); flame(6, C.yellow); g.restore();
  // lasso behind the head
  g.beginPath(); g.ellipse(52, -122, 82, 17, -.12, 0, TAU); ink(9); g.strokeStyle = C.yellow; g.lineWidth = 4.5; g.stroke();
  // horns
  for (const s of [-1, 1]) { g.save(); g.translate(62, 14); g.scale(s, 1); g.beginPath(); g.moveTo(22, -2); g.bezierCurveTo(50, -4, 58, -22, 50, -46); g.bezierCurveTo(76, -20, 66, 20, 30, 22); g.closePath(); fill(C.cream); ink(); g.restore(); }
  // comet head
  disc(g, 62, 48, 49, C.yellow); ink();
  g.save(); disc(g, 62, 48, 46.5); g.clip(); disc(g, 48, 36, 52, '#ffdd73'); disc(g, 30, 74, 13, C.orange); disc(g, 96, 20, 9, C.orange); disc(g, 28, 28, 7, C.orange); g.restore();
  // angry face
  g.beginPath(); g.ellipse(48, 42, 10, 12, 0, 0, TAU); fill('#fff'); ink(4); g.beginPath(); g.ellipse(80, 42, 10, 12, 0, 0, TAU); fill('#fff'); ink(4);
  disc(g, 51, 45, 4.5, C.plum); disc(g, 77, 45, 4.5, C.plum);
  g.beginPath(); g.moveTo(34, 24); g.lineTo(58, 34); g.moveTo(94, 24); g.lineTo(70, 34); ink(7);
  g.beginPath(); g.ellipse(64, 74, 25, 15, 0, 0, TAU); fill(C.pink); ink(4);
  disc(g, 55, 71, 3.6, C.plum); disc(g, 73, 71, 3.6, C.plum);
  g.beginPath(); g.arc(64, 80, 10, .15, Math.PI - .15); ink(7); g.strokeStyle = C.cream; g.lineWidth = 3; g.stroke();
  // far arm holding the lasso
  g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(34, -46, 34, -98); ink(23); g.strokeStyle = C.cream; g.lineWidth = 14; g.stroke();
  disc(g, 34, -104, 10, C.red); ink(4);
  // body leaning back, leg gripping the comet
  g.beginPath(); g.moveTo(-28, -52); g.quadraticCurveTo(-42, -8, -26, 20); g.lineTo(20, 20); g.quadraticCurveTo(20, -20, 10, -56); g.closePath(); fill(C.cream); ink();
  g.beginPath(); g.moveTo(-27, 4); g.lineTo(19, 4); ink(9); star(g, -3, 5, 9, 5, .5); fill(C.yellow); ink(2.5);
  g.beginPath(); g.moveTo(-6, 20); g.quadraticCurveTo(30, 26, 22, 66); ink(28); g.strokeStyle = C.cream; g.lineWidth = 19; g.stroke();
  g.beginPath(); g.moveTo(10, 58); g.lineTo(36, 58); g.lineTo(36, 82); g.quadraticCurveTo(54, 86, 54, 97); g.lineTo(10, 97); g.closePath(); fill(C.red); ink();
  // near arm on the horn
  g.beginPath(); g.moveTo(-16, -36); g.quadraticCurveTo(-14, 0, 18, 2); ink(22); g.strokeStyle = C.cream; g.lineWidth = 13; g.stroke(); disc(g, 22, 2, 9, C.red); ink(4);
  // bandana
  g.beginPath(); g.moveTo(-34, -56); g.lineTo(18, -58); g.lineTo(-10, -30); g.closePath(); fill(C.red); ink();
  // helmet and face
  disc(g, -10, -84, 33, C.sky); ink();
  disc(g, -8, -80, 21, '#f3b98d'); g.save(); g.beginPath(); g.rect(-40, -120, 70, 28); g.clip(); disc(g, -8, -80, 21, C.orange); g.restore();
  disc(g, -14, -84, 3.4, C.plum); disc(g, 3, -84, 3.4, C.plum);
  g.beginPath(); g.arc(-5, -76, 9, .1, Math.PI - .1); g.closePath(); fill('#fff'); ink(3);
  g.beginPath(); g.arc(-10, -84, 26, 3.5, 4.3); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.stroke();
  // hat
  g.save(); g.translate(-13, -112); g.rotate(-.12);
  g.beginPath(); g.moveTo(-28, 2); g.bezierCurveTo(-28, -30, -20, -42, -9, -38); g.quadraticCurveTo(0, -31, 9, -38); g.bezierCurveTo(20, -42, 28, -30, 28, 2); g.closePath(); fill(C.red); ink();
  g.beginPath(); g.moveTo(-28, -4); g.lineTo(28, -4); ink(8); star(g, 0, -5, 8, 5, .5); fill(C.yellow);
  g.beginPath(); g.moveTo(-58, -10); g.quadraticCurveTo(-34, 12, 0, 10); g.quadraticCurveTo(34, 12, 58, -10); g.quadraticCurveTo(48, 22, 0, 21); g.quadraticCurveTo(-48, 22, -58, -10); g.closePath(); fill(C.red); ink();
  g.restore(); g.restore();
}

function mesas(g, w, y, h, far, near) {
  path(g, [[0, y], [0, y - h * .5], [w * .05, y - h * .5], [w * .08, y - h * .9], [w * .2, y - h * .9], [w * .23, y - h * .45], [w * .36, y - h * .36], [w * .6, y - h * .3], [w * .72, y - h * .4], [w * .75, y - h * .75], [w * .82, y - h * .75], [w * .84, y - h], [w * .93, y - h], [w * .96, y - h * .4], [w, y - h * .4], [w, y]]); g.fillStyle = far; g.fill();
  g.beginPath(); g.moveTo(0, y); g.lineTo(0, y - h * .2); g.quadraticCurveTo(w * .25, y - h * .42, w * .5, y - h * .17); g.quadraticCurveTo(w * .8, y - h * .36, w, y - h * .15); g.lineTo(w, y); g.closePath(); g.fillStyle = near; g.fill();
}
function planet(g, x, y, r, a, b) { disc(g, x, y, r, a); g.save(); disc(g, x, y, r); g.clip(); disc(g, x + r * .5, y + r * .4, r, b); g.restore(); g.strokeStyle = C.cream; g.lineWidth = r * .16; g.beginPath(); g.ellipse(x, y, r * 1.7, r * .42, -.35, -.35, Math.PI + .35); g.stroke(); }

/* ---------- lamps set in the playfield ---------- */
const MOON = { x: 253, y: 626, r: 92 };
const lamps = [];
const lamp = (name, x, y, r, color, label, o = {}) => lamps.push({ name, x, y, r, color, label, ...o });
T.lanes.forEach((l, i) => lamp('lane' + i, l.x, 162, 11, C.yellow, 'COMET'[i]));
T.dropFaces.forEach((d, i) => lamp('drop' + i, d.x + d.nx * 34, d.y + d.ny * 34, 11.5, C.orange, 'RODEO'[i]));
T.standFaces.forEach((d, i) => lamp('stand' + i, d.x + d.nx * 28, d.y + d.ny * 28, 9.5, [C.red, C.yellow, C.sky][i], ''));
for (let i = 1; i <= 10; i++) { const a = (168 + (i - 1) * 22.67) * Math.PI / 180; lamp('bonus' + i, MOON.x + Math.cos(a) * 112, MOON.y + Math.sin(a) * 112, 13.5, i === 10 ? C.red : C.yellow, String(i)); }
[['mult1', '2x', 197, 758], ['mult2', '3x', 253, 770], ['mult3', '5x', 309, 758]].forEach(([n, t, x, y]) => lamp(n, x, y, 19, C.orange, t));
lamp('extra', 426, 403, 29, C.sky, 'Extra ball', { pill: 9 });
lamp('stampede', 423, 426, 29, C.red, 'Stampede', { pill: 9 });
lamp('jackpot', 420, 449, 29, C.yellow, 'Jackpot', { pill: 9 });
lamp('ramp', 363, 487, 16, C.orange, '', { arrow: true }); lamp('trail', 253, 497, 7, C.orange, ''); lamp('orbit', 39, 530, 9, C.sky, '');
lamp('doneS', 203, 812, 11, C.red, '', { star: true, tag: 'Stampede' }); lamp('doneB', 253, 829, 11, C.yellow, '', { star: true, tag: 'Bull ride' }); lamp('doneM', 303, 812, 11, C.sky, '', { star: true, tag: 'Meteors' });
lamp('spinner', 39, 462, 16, C.red, '', { arrow: true });
lamp('rescue0', 36, 768, 12, C.sky, '', { star: true }); lamp('rescue1', 470, 768, 12, C.sky, '', { star: true });
lamp('again', 253, 882, 19, C.red, '', { again: true });

function drawLamp(g, l, on) {
  const shape = grow => {
    if (l.pill) { g.beginPath(); g.roundRect(l.x - l.r - grow, l.y - l.pill - grow, (l.r + grow) * 2, (l.pill + grow) * 2, l.pill + grow); }
    else if (l.star) star(g, l.x, l.y, l.r + 3 + grow, 5, .55);
    else if (l.arrow) path(g, [[l.x, l.y - 24 - grow], [l.x + 17 + grow, l.y + 2], [l.x + 8 + grow * .7, l.y + 2], [l.x + 8 + grow * .7, l.y + 24 + grow], [l.x - 8 - grow * .7, l.y + 24 + grow], [l.x - 8 - grow * .7, l.y + 2], [l.x - 17 - grow, l.y + 2]]);
    else { g.beginPath(); g.arc(l.x, l.y, l.r + grow, 0, TAU); }
  };
  if (!on) { shape(2.6); g.fillStyle = C.cream; g.fill(); }
  shape(0); g.fillStyle = l.color; g.fill();
  g.save(); shape(0); g.clip();
  if (on) { const q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 1.25); q.addColorStop(0, '#fffdf0'); q.addColorStop(.45, 'rgba(255,250,215,.75)'); q.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = q; }
  else g.fillStyle = 'rgba(48,14,52,.42)';
  g.fillRect(l.x - 60, l.y - 60, 120, 120); g.restore();
  const ink = on ? C.plum : C.cream;
  if (l.label) text(g, l.label, l.x, l.y + .8, l.pill ? 9.2 : l.r * (l.label.length > 1 ? .82 : 1.12), ink);
  if (l.again) { text(g, 'Shoot', l.x, l.y - 5.5, 9, ink); text(g, 'again', l.x, l.y + 5.5, 9, ink); }
}

function playfield() {
  const k = 2, [c, g] = canvas(T.W * k, T.H * k); g.scale(k, k);
  g.fillStyle = C.teal; g.fillRect(0, 0, T.W, T.H);
  rays(g, MOON.x, MOON.y, 1100, 22, '#1ba1a3', .07);
  // night sky over the bumpers
  g.beginPath(); g.moveTo(0, 0); g.lineTo(540, 0); g.lineTo(540, 372); g.bezierCurveTo(420, 470, 330, 410, 253, 440); g.bezierCurveTo(170, 476, 70, 420, 0, 470); g.closePath(); g.fillStyle = C.plum; g.fill(); g.strokeStyle = C.yellow; g.lineWidth = 6; g.stroke();
  let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const x = rnd() * 540, y = rnd() * 390, r = 1.5 + rnd() * 5; star(g, x, y, r, 4, .28); g.fillStyle = i % 3 ? C.cream : C.sky; g.fill(); }
  planet(g, 420, 235, 21, C.orange, C.red); planet(g, 118, 268, 15, C.sky, C.teal);
  // starbursts under the bumpers
  T.bumpers.forEach((b, i) => { star(g, b.x, b.y, 60, 16, .72); g.fillStyle = [C.red, C.yellow, C.sky][i]; g.fill(); disc(g, b.x, b.y, 41, C.cream); });
  // desert round the flippers
  g.save(); g.translate(0, 1080); mesas(g, 540, 0, 330, C.orange, C.red); g.restore();
  // moon and rider
  star(g, MOON.x, MOON.y, 142, 40, .95); g.fillStyle = C.plum; g.fill();
  disc(g, MOON.x, MOON.y, MOON.r + 2, C.yellow); disc(g, MOON.x, MOON.y, MOON.r - 5, C.cream);
  g.fillStyle = '#f6dcae'; for (const [x, y, r] of [[-58, -34, 14], [-66, 22, 9], [60, 52, 13], [62, -58, 8], [-10, 76, 9]]) disc(g, MOON.x + x, MOON.y + y, r, '#f6dcae');
  rider(g, MOON.x, MOON.y + 12, .6);
  // lettering
  const tag = (t, x, y, sz = 11, a = 'center', col = C.cream) => text(g, t, x, y, sz, col, { a });
  lamps.filter(l => l.tag).forEach(l => tag(l.tag, l.x, l.y + 21, 8.5));
  tag('Lasso', 418, 380, 12, 'center', C.yellow);
  tag('1,000', 39, 498, 10.5); tag('when lit', 39, 510, 8.5);
  g.save(); g.translate(40, 586); g.rotate(-Math.PI / 2); tag('Lights spinner', 0, 0, 10); g.restore();
  for (const x of [36, 470]) { tag('Rescue', x, 791, 8.5); star(g, x, 816, 6, 4, .3); g.fillStyle = C.yellow; g.fill(); }
  for (const x of [82, 424]) { star(g, x, 816, 6, 4, .3); g.fillStyle = C.yellow; g.fill(); }
  tag('Bonus x 1,000', 253, 738, 10);
  tag('Lights', 444, 560, 9.5); tag('bumpers', 444, 571, 9.5);
  // shooter lane
  g.fillStyle = C.deep; g.fillRect(495, 303, 45, 777); g.fillStyle = C.yellow;
  for (let y = 430; y < 960; y += 62) { path(g, [[517, y], [527, y + 20], [517, y + 14], [507, y + 20]]); g.fill(); }
  lamps.forEach(l => drawLamp(g, l, false));
  const [d, h] = canvas(T.W * k, T.H * k); h.scale(k, k); lamps.forEach(l => drawLamp(h, l, true));
  return { off: c, on: d };
}

function backglass() {
  const [c, g] = canvas(1200, 860), W = 1200, H = 860;
  const q = g.createLinearGradient(0, 0, 0, 640); q.addColorStop(0, '#d92f2b'); q.addColorStop(1, '#f58a2c'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.globalAlpha = .28; rays(g, 830, 330, 1300, 26, C.yellow); g.globalAlpha = 1;
  disc(g, 830, 330, 262, C.yellow); disc(g, 830, 330, 246, C.cream);
  for (const [x, y, r] of [[-140, -80, 30], [-170, 40, 20], [150, 130, 34], [160, -120, 18]]) disc(g, 830 + x, 330 + y, r, '#f6dcae');
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { star(g, rnd() * W, rnd() * 420, 5 + rnd() * 13, 4, .26); g.fillStyle = C.cream; g.fill(); }
  planet(g, 90, 470, 40, C.sky, C.teal);
  g.save(); g.translate(0, 640); mesas(g, W, 0, 190, '#a62642', C.plum); g.restore();
  rider(g, 838, 368, 1.75);
  g.save(); g.translate(322, 218); g.rotate(-.09); g.scale(.88, .88);
  const word = (t, x, y, z) => { text(g, t, x + 7, y + 9, z, C.plum, { f: 'Shrikhand', line: C.plum, lw: 26 }); text(g, t, x, y, z, C.cream, { f: 'Shrikhand', line: C.plum, lw: 18 }); };
  word('Comet', 0, -70, 190); word('Rodeo', 40, 100, 190); g.restore();
  g.fillStyle = C.plum; g.fillRect(0, 630, W, 230); g.fillStyle = C.yellow; g.fillRect(0, 630, W, 9);
  return c;
}

/* The score reels and the message window under the backglass. */
class Panel {
  constructor() { [this.canvas, this.g] = canvas(1200, 210); this.pos = Array(7).fill(0); this.key = ''; }
  update(dt, score, message, ball, best) {
    const digits = String(Math.min(score, 9999999)).padStart(7, '0').split('').map(Number);
    let moving = false;
    this.pos = this.pos.map((p, i) => {
      let d = ((digits[i] - p) % 10 + 10) % 10;
      if (d < .001) return digits[i];
      moving = true; return (p + Math.min(d, dt * 17)) % 10;
    });
    const key = this.pos.map(p => p.toFixed(2)) + message + ball + best;
    if (key === this.key) return false;
    this.key = key;
    const g = this.g; g.fillStyle = C.plum; g.fillRect(0, 0, 1200, 210);
    for (let i = 0; i < 7; i++) {
      const x = 28 + i * 92 + (i > 0 ? 12 : 0) + (i > 3 ? 12 : 0), w = 84, y = 14, h = 124;
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, 8); g.clip();
      const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#b79f77'); q.addColorStop(.25, C.cream); q.addColorStop(.75, C.cream); q.addColorStop(1, '#a88f68'); g.fillStyle = q; g.fillRect(x, y, w, h);
      const p = this.pos[i], a = Math.floor(p), f = p - a;
      text(g, a % 10, x + w / 2, y + h / 2 + 4 - f * h, 92, C.plum); if (f) text(g, (a + 1) % 10, x + w / 2, y + h / 2 + 4 + (1 - f) * h, 92, C.plum);
      g.restore();
    }
    for (let i = 1; i <= 3; i++) { const x = 770 + i * 96, on = ball === i; disc(g, x, 76, 37, on ? C.yellow : '#54274f'); text(g, i, x, 79, 40, on ? C.plum : '#98698c'); }
    text(g, 'Ball', 776, 79, 32, C.pink);
    text(g, message, 28, 178, 42, C.yellow, { a: 'left' });
    if (best) text(g, 'Best ' + best.toLocaleString('en'), 1172, 178, 30, C.pink, { a: 'right' });
    return true;
  }
}

function capArt(i) {
  const [c, g] = canvas(256, 256); disc(g, 128, 128, 128, [C.red, C.yellow, '#35b7b5'][i]);
  star(g, 128, 128, 104, 12, .62); g.fillStyle = C.cream; g.fill(); disc(g, 128, 128, 50, C.plum); star(g, 128, 128, 36, 5, .45); g.fillStyle = C.yellow; g.fill(); return c;
}
function face(ch, bg, fg) { const [c, g] = canvas(128, 128); g.fillStyle = bg; g.fillRect(0, 0, 128, 128); text(g, ch, 64, 70, 100, fg); return c; }
function bull(bg) { const [c, g] = canvas(128, 128); g.fillStyle = bg; g.fillRect(0, 0, 128, 128); disc(g, 64, 64, 50, C.cream); disc(g, 64, 64, 34, bg); disc(g, 64, 64, 16, C.cream); return c; }
function spinnerArt() { const [c, g] = canvas(256, 192); g.fillStyle = C.yellow; g.fillRect(0, 0, 256, 192); star(g, 128, 98, 84, 5, .45); g.fillStyle = C.red; g.fill(); g.strokeStyle = C.plum; g.lineWidth = 12; g.strokeRect(6, 6, 244, 180); return c; }
function slingArt() { const [c, g] = canvas(256, 512); g.fillStyle = C.yellow; g.fillRect(0, 0, 256, 512); rays(g, 60, 420, 700, 20, C.orange); star(g, 76, 372, 58, 5, .45); g.fillStyle = C.red; g.fill(); g.strokeStyle = C.plum; g.lineWidth = 7; g.stroke(); return c; }
function apron() {
  const [c, g] = canvas(1016, 260); g.fillStyle = C.red; g.fillRect(0, 0, 1016, 260); rays(g, 508, 330, 900, 34, '#cf2f28');
  text(g, 'Comet Rodeo', 508, 206, 66, C.cream, { f: 'Shrikhand', line: C.plum, lw: 14 }); return c;
}
function door() {
  const [c, g] = canvas(600, 440); g.fillStyle = C.plum; g.fillRect(0, 0, 600, 440); g.strokeStyle = C.yellow; g.lineWidth = 12; g.strokeRect(16, 16, 568, 408);
  star(g, 300, 120, 84, 5, .45); g.fillStyle = C.yellow; g.fill(); text(g, 'Free play', 300, 262, 64, C.cream, { f: 'Shrikhand' });
  for (const x of [215, 385]) { g.fillStyle = C.red; g.beginPath(); g.roundRect(x - 40, 318, 80, 74, 10); g.fill(); g.fillStyle = C.plum; g.fillRect(x - 5, 332, 10, 46); } return c;
}
function glow() { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.35, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; }

root.Art = { canvas, disc, star, rays, text, mesas, planet, path, C, lamps, playfield, backglass, Panel, capArt, face, bull, spinnerArt, slingArt, apron, door, glow, rider };
})(self);
