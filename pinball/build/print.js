/* Build step 1, runs in the browser (see export.cjs): what all printed things share. Each machine's own print is in print-<machine>.js. */
(function (root) {
'use strict';
const { canvas, disc, star, path } = root.Paint, TAU = Math.PI * 2, INK = '#1c0a22';
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const ink = (g, w = 1.3, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); };
// dots that shade one colour into another, as a printer does it
function dots(g, x0, y0, x1, y1, size, color, k) { g.fillStyle = color; let r = 0; for (let y = y0; y < y1; y += size * .5, r++) for (let x = x0 + (r % 2) * size / 2; x < x1; x += size) { const v = k(x, y); if (v > .04) { g.beginPath(); g.arc(x, y, Math.min(.72, Math.sqrt(v) * .62) * size, 0, TAU); g.fill(); } } }

function shape(g, l, grow = 0) {
  if (l.pill) { g.beginPath(); g.roundRect(l.x - l.r - grow, l.y - l.pill - grow, (l.r + grow) * 2, (l.pill + grow) * 2, l.pill + grow); }
  else if (l.diamond) path(g, [[l.x, l.y - (l.r + grow) * 1.5], [l.x + l.r + grow, l.y], [l.x, l.y + (l.r + grow) * 1.5], [l.x - l.r - grow, l.y]]);
  else if (l.flare) star(g, l.x, l.y, l.r * .8 + grow * 2, 4, .34);
  else if (l.win) { const w = l.r + grow, h = 21 + grow; g.beginPath(); g.moveTo(l.x - w, l.y + h * .8); g.lineTo(l.x - w, l.y - h * .2); g.quadraticCurveTo(l.x - w, l.y - h * .75, l.x, l.y - h); g.quadraticCurveTo(l.x + w, l.y - h * .75, l.x + w, l.y - h * .2); g.lineTo(l.x + w, l.y + h * .8); g.closePath(); }
  else if (l.tri !== undefined) { g.save(); g.translate(l.x, l.y); g.rotate(l.tri); const r = l.r + grow * 1.5; g.beginPath(); g.moveTo(0, -r * 1.4); g.lineTo(r * .92, r * .7); g.lineTo(-r * .92, r * .7); g.closePath(); g.restore(); }
  else if (l.star) star(g, l.x, l.y, l.r + 3 + grow * 1.4, 5, .55);
  else if (l.arrow) path(g, [[l.x, l.y - 24 - grow * 1.6], [l.x + 17 + grow * 1.6, l.y + 2 + grow * .7], [l.x + 8 + grow, l.y + 2 + grow * .7], [l.x + 8 + grow, l.y + 24 + grow], [l.x - 8 - grow, l.y + 24 + grow], [l.x - 8 - grow, l.y + 2 + grow * .7], [l.x - 17 - grow * 1.6, l.y + 2 + grow * .7]]);
  else { g.beginPath(); g.arc(l.x, l.y, l.r + grow, 0, TAU); }
}
// a moulded lens let into the wood: facets like a cut glass, a bulb somewhere below
function insert(g, l, on, rim = '#fbe9cd', edge = INK) {
  const big = Math.max(l.r, l.pill || 0) + 14, col = new THREE.Color(l.color), css = (k, a = 1) => { const c = col.clone(); c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k); const h = '#' + c.getHexString(); return a < 1 ? h + Math.round(a * 255).toString(16).padStart(2, '0') : h; };
  if (!on) { shape(g, l, 2.9); g.fillStyle = rim; g.fill(); ink(g, .8, edge); }
  g.save(); shape(g, l); g.clip(); g.fillStyle = on ? css(1.15) : css(.5); g.fillRect(l.x - 60, l.y - 60, 120, 120);
  const n = l.pill ? 0 : 28;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + TAU / n / 2, s = .5 + .5 * Math.cos(a - 2.2); g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(l.x + Math.cos(a) * big, l.y + Math.sin(a) * big); g.lineTo(l.x + Math.cos(b) * big, l.y + Math.sin(b) * big); g.closePath(); g.fillStyle = on ? css(1.8, .4) : css(.75 + s * .5, .75); g.fill(); }
  if (l.pill) for (let x = -l.r; x < l.r; x += 3) { g.fillStyle = on ? css(1.8, .35) : css(.85, .7); g.fillRect(l.x + x, l.y - 20, 1.5, 40); }
  for (let r = 3.2; r < (l.pill ? 0 : big); r += 3.2) { g.beginPath(); g.arc(l.x, l.y, r, 0, TAU); g.strokeStyle = on ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.2)'; g.lineWidth = .7; g.stroke(); }
  if (!on) { g.save(); shape(g, l); g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.lineWidth = 2.4; g.strokeStyle = 'rgba(12,4,10,.85)'; g.stroke(); g.restore(); }
  g.restore(); shape(g, l); ink(g, on ? .9 : .7, on ? css(.6) : edge);
}

// an instruction card under the apron's plastic
function card(g, x, y, w, h, title, lines, { red = '#e23b2e', paper = '#f3e8cc', text, size = 17 }) {
  g.save(); g.translate(x, y); g.fillStyle = paper; g.fillRect(0, 0, w, h); g.strokeStyle = red; g.lineWidth = 2.5; g.strokeRect(7, 7, w - 14, h - 14); g.lineWidth = .8; g.strokeRect(11, 11, w - 22, h - 22);
  text(g, title, w / 2, 30, size, red); g.fillStyle = '#2a1a22'; g.font = '500 11.5px Rubik'; g.textAlign = 'center'; lines.forEach((t, i) => g.fillText(t, w / 2, 50 + i * 15.5)); g.restore();
}
const big = (c, k) => { const [d, g] = canvas(c.width * k, c.height * k); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); return d; };
// lift dark colours, as opaque inks do; a printed board is never as dark as a screen
function lift(c, p, sat = 1.1) { const g = c.getContext('2d'), m = g.getImageData(0, 0, c.width, c.height), d = m.data, t = Array.from({ length: 256 }, (_, i) => 255 * Math.pow(i / 255, p)); for (let i = 0; i < d.length; i += 4) { const r = t[d[i]], b = t[d[i + 1]], q = t[d[i + 2]], y = r * .3 + b * .59 + q * .11; d[i] = y + (r - y) * sat; d[i + 1] = y + (b - y) * sat; d[i + 2] = y + (q - y) * sat; } g.putImageData(m, 0, 0); return c; }
// a spiral that has no beginning, for the discs that turn. ink: brightness -> colour
function swirl(tone, arms = 3, twist = .62) {
  const N = 1024, [c, g] = canvas(N, N), m = g.createImageData(N, N), d = m.data, r = rng(5), n = []; for (let i = 0; i < 64 * 256; i++) n.push(r()); const at = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = q => q * q * (3 - 2 * q), f = (a, b) => n[(((a % w) + w) % w) + (((b % 256) + 256) % 256) * 64]; return (f(i, j) * (1 - s(u)) + f(i + 1, j) * s(u)) * (1 - s(v)) + (f(i, j + 1) * (1 - s(u)) + f(i + 1, j + 1) * s(u)) * s(v); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x + .5) / N * 2 - 1, Y = (y + .5) / N * 2 - 1, q = Math.hypot(X, Y), a = Math.atan2(Y, X) / TAU + .5, b = a + Math.log(q + .06) * twist, arm = .5 + .5 * Math.sin(b * TAU * arms), s = at(b * 6, q * 14, 6) * .4 + at(b * 18, q * 38 + 9, 18) * .35 + at(b * 48, q * 90, 48) * .25, v = Math.max(0, Math.min(1, arm * .75 + s * .75 - .32)), heat = Math.max(0, 1 - q), k = v * (.5 + heat * .9), i = (y * N + x) * 4, t = tone(k, s, q);
    for (let j = 0; j < 3; j++) d[i + j] = 255 * Math.min(1, t[j]); d[i + 3] = 255;
  }
  g.putImageData(m, 0, 0); return c;
}
const small = (c, w, h) => { const [d, g] = canvas(w, h); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); return d; };

root.Print = { rng, ink, dots, shape, insert, card, big, lift, small, swirl, TAU, sets: {},
  // one machine's print, and what you see of it when it stands next to another
  all(id) {
    const o = this.sets[id].all(), p = new { comet: root.Comet, orbit: root.Orbit, manor: root.Manor }[id].Art.Panel(); for (let i = 0; i < 16; i++) ({ comet: () => p.update(9, 188420, '', 2, 0), orbit: () => p.update(1, 0, '', 1, 1286500, null, 9), manor: () => p.update(1, 412650, '', 0, 0, null, 1) })[id](); o.score = p.canvas; return o;
  },
  table(id) { const M = { comet: root.Comet, orbit: root.Orbit, manor: root.Manor }[id], { solids, ...t } = M.Sim.TABLE; void solids; return { T: JSON.parse(JSON.stringify(t)), lamps: M.Art.lamps }; },
};
})(self);
