/* Orbit Breaker: its lamps, its lettering, and the dot-matrix display. What is printed on the machine is drawn by build/print-orbit.js. */
(function (root) {
'use strict';
const T = root.Orbit.Sim.TABLE, { canvas, disc } = root.Paint, TAU = Math.PI * 2;
const C = { ink: '#050817', navy: '#0b1233', blue: '#24489c', amber: '#ffab2e', gold: '#ffd884', orange: '#ff7a1c', red: '#d8232a', cream: '#f3e7cf', teal: '#38c9c0', steel: '#b4bcc4', violet: '#7a4fb0' };
const EXO = 'italic 800', text = (g, s, x, y, size, fill, o = {}) => { g.save(); g.font = `${EXO} ${size}px "Exo 2", "Arial Black", sans-serif`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw || size / 5; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); g.restore(); };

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

root.Orbit.Art = { C, text, lamps, Panel };
})(self);
