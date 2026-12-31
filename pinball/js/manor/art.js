/* Midnight Manor: its lamps, its lettering, and the score in glowing tubes. What is printed on the machine is drawn by build/print-manor.js. */
(function (root) {
'use strict';
const T = root.Manor.Sim.TABLE, { canvas, disc } = root.Paint, TAU = Math.PI * 2;
const C = { ink: '#060d11', night: '#0c2229', teal: '#1b4a50', mist: '#7fb8a8', moon: '#f4e0a0', bone: '#efe3c6', pumpkin: '#f47c1a', candle: '#ffc45a', ghost: '#b6f7cf', blood: '#b3202a', plum: '#3b1734', brass: '#b98a3c' };
const GG = '"Grenze Gotisch", Georgia, serif';
const text = (g, s, x, y, size, fill, o = {}) => { g.save(); g.font = o.serif ? `700 ${size}px Georgia, "Times New Roman", serif` : `800 ${size}px ${GG}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw || size / 5; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); g.restore(); };
const fade = (g, y0, y1, ...cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };

function bat(g, x, y, k, col = C.ink, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.fillStyle = col; g.beginPath(); g.moveTo(0, -7); g.lineTo(3, -13); g.lineTo(5, -7); g.quadraticCurveTo(16, -20, 44, -17); g.quadraticCurveTo(36, -8, 37, 4); g.quadraticCurveTo(29, -3, 22, 6); g.quadraticCurveTo(14, 0, 7, 8); g.lineTo(0, 15); g.lineTo(-7, 8); g.quadraticCurveTo(-14, 0, -22, 6); g.quadraticCurveTo(-29, -3, -37, 4); g.quadraticCurveTo(-36, -8, -44, -17); g.quadraticCurveTo(-16, -20, -5, -7); g.lineTo(-3, -13); g.closePath(); g.fill(); g.restore();
}

/* ---------- lamps set in the playfield ---------- */
const lamps = [], lamp = (name, x, y, r, color, label, o = {}) => lamps.push({ name, x, y, r, color, label, size: r * 1.6 + 8, ...o }), M = T.crystal, ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
ROMAN.forEach((n, i) => { const a = (i + 1) / 12 * TAU - Math.PI / 2; lamp('hour' + (i + 1), M.x + Math.cos(a) * 78, M.y + Math.sin(a) * 78, 12.5, i === 11 ? '#ff3a1a' : '#ff8c1a', n, { halo: .16, deep: 1 }); });
[['Cellar', C.pumpkin], ['Attic', C.candle], ['Crypt', C.mist], ['Gallery', C.ghost]].forEach(([n, c], i) => lamp('room' + i, 172 + i * 54, 736, 13, c, '', { win: 1, tag: n, size: 30 }));
T.faces.forEach((d, i) => lamp('drop' + i, d.x + d.nx * 27, d.y + d.ny * 27, 10.5, C.ghost, 'RIP'[i]));
lamp('coffin', 366, 478, 14, C.ghost, '', { tri: 0 }); lamp('lock0', 350, 510, 10, C.ghost, '1'); lamp('lock1', 382, 510, 10, C.ghost, '2'); lamp('stairs', 425, 478, 15, C.pumpkin, '', { tri: 0 });
lamp('orbit', 39, 484, 13, C.candle, '', { tri: 0 }); lamp('spinner', 39, 448, 8, '#ff5a3a', ''); lamp('door', 268, 322, 14, C.candle, '', { tri: 0 }); lamp('clock', 312, 326, 11, '#ff5a3a', '', { tri: .25 }); lamp('pumpkins', 222, 372, 13, C.pumpkin, '', { tri: -.5 });
[['mult1', '2x', 199, 790], ['mult2', '3x', 253, 798], ['mult3', '5x', 307, 790]].forEach(([n, t, x, y]) => lamp(n, x, y, 14, C.candle, t));
lamp('pin0', 36, 768, 10, C.ghost, '', { diamond: true }); lamp('pin1', 470, 768, 10, C.ghost, '', { diamond: true }); lamp('again', 253, 864, 22, C.pumpkin, '', { again: true });

/* ---------- the score: eight tubes in which the numbers glow, and a line of writing below ---------- */
const PW = 1024, PH = 256, TW = 104, TH = 158;
class Panel {
  constructor() {
    this.wide = 380; [this.canvas, this.g] = canvas(PW, PH); this.wait = 0; this.level = Array.from({ length: 8 }, () => new Float32Array(10)); this.shown = 0; this.scene = null; this.last = '';
    const digit = (n, draw) => { const [c, g] = canvas(TW + 40, TH + 20); g.font = `500 126px Rubik, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; draw(g, String(n), TW / 2 + 20, TH / 2 + 18); return c; };
    // each number is a bent wire: a hot line with a haze round it. All ten sit in the tube, one behind the other
    this.on = Array.from({ length: 10 }, (_, n) => digit(n, (g, s, x, y) => { g.shadowColor = '#ff5a10'; g.strokeStyle = '#ff7a1e'; for (const [b, w] of [[34, 9], [16, 8]]) { g.shadowBlur = b; g.lineWidth = w; g.strokeText(s, x, y); } g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillText(s, x, y); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#ff6a18'; g.shadowBlur = 14; g.strokeStyle = 'rgba(255,214,140,.95)'; g.lineWidth = 3.4; g.strokeText(s, x, y); }));
    this.back = (() => { const [c, g] = canvas(PW, PH); g.fillStyle = '#0a0503'; g.fillRect(0, 0, PW, PH); for (let i = 0; i < 8; i++) { const x = this.x(i); g.beginPath(); g.roundRect(x - 50, 8, 100, 172, [48, 48, 12, 12]); g.fillStyle = fade(g, 8, 180, '#1a0f0a', '#120806', '#1c0e06'); g.fill(); g.strokeStyle = 'rgba(255,210,160,.28)'; g.lineWidth = 2.5; g.stroke(); g.save(); g.clip(); g.strokeStyle = 'rgba(255,190,130,.05)'; g.lineWidth = 1; for (let q = -200; q < 200; q += 9) { g.beginPath(); g.moveTo(x + q, 0); g.lineTo(x + q + 100, 180); g.moveTo(x - q, 0); g.lineTo(x - q - 100, 180); g.stroke(); } g.font = '500 126px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = 'rgba(190,150,120,.07)'; g.lineWidth = 2; for (const n of [8, 3, 5]) g.strokeText(String(n), x, TH / 2 + 18); g.restore(); g.fillStyle = C.brass; g.beginPath(); g.roundRect(x - 48, 172, 96, 12, 4); g.fill(); } return c; })();
    this.shine = (() => { const [c, g] = canvas(PW, PH); for (let i = 0; i < 8; i++) { const x = this.x(i), q = g.createLinearGradient(x - 50, 0, x + 50, 0); q.addColorStop(0, 'rgba(255,240,220,.2)'); q.addColorStop(.12, 'rgba(255,240,220,.03)'); q.addColorStop(.2, 'rgba(255,250,240,.2)'); q.addColorStop(.27, 'rgba(255,240,220,0)'); q.addColorStop(.9, 'rgba(255,240,220,.02)'); q.addColorStop(1, 'rgba(255,240,220,.16)'); g.beginPath(); g.roundRect(x - 48, 10, 96, 160, [46, 46, 10, 10]); g.fillStyle = q; g.fill(); } return c; })();
  }
  // a little space after every third number, counted from the right
  x(i) { return 74 + i * 116 + [0, 0, 22, 22, 22, 44, 44, 44][i]; }
  event(e) { const say = (s, len, col) => { this.scene = { s, len, t: 0, col }; }; if (e.type === 'midnight') say('Midnight', 2.8, C.candle); if (e.type === 'thirteen') say('Thirteen', 3.4, '#ff5a3a'); if (e.type === 'multiball') say('They rise', 2.6, C.ghost); if (e.type === 'jackpot') say('Jackpot', 1.4, C.candle); if (e.type === 'superjackpot') say('Super jackpot', 2.6, '#ff8a3a'); if (e.type === 'roomDone') say('Room cleared', 1.8, C.ghost); if (e.type === 'tilt') say('Tilt', 2, '#ff5a3a'); }
  update(dt, score, message, ball, best, game, t, loud) {
    this.wait -= dt; if (this.scene) { this.scene.t += dt; if (this.scene.t > this.scene.len) this.scene = null; } if (this.wait > 0) return false; this.wait = 1 / 30;
    const g = this.g, idle = !game || game.state === 'attract', n = idle && game && best && t % 12 > 6 ? best : score, s = String(Math.min(99999999, n)).padStart(8, ' ');
    let move = false; for (let i = 0; i < 8; i++) for (let d = 0; d < 10; d++) { const L = this.level[i], w = s[i] === String(d) || (n === 0 && i === 7 && d === 0) ? 1 : 0, v = L[d] + (w - L[d]) * (w ? .65 : .38); if (Math.abs(v - L[d]) > .004) move = true; L[d] = Math.abs(v - w) < .01 ? w : v; }
    const line = idle ? (best && t % 12 > 6 ? 'Best score' : t % 6 < 3 ? 'Midnight Manor' : 'Press start') : message || (best ? 'Best ' + best.toLocaleString('en') : ''), key = line + ball + (loud ? 1 : 0); if (!move && !this.scene && key === this.last) return false; this.last = this.scene ? '' : key;
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (this.scene) { const q = this.scene, u = q.t / q.len, flash = Math.sin(q.t * 40) > .2 && q.t < .7; g.fillStyle = flash ? '#5a6a58' : '#070d0c'; g.fillRect(0, 0, PW, PH); g.globalAlpha = .9; for (let i = 0; i < 9; i++) { const x = (i * 131 + q.t * (190 + i * 26)) % (PW + 160) - 80, y = 60 + (i * 67) % 150 + Math.sin(q.t * 6 + i) * 18; bat(g, x, y, .9 + (i % 3) * .3, flash ? '#050a0a' : '#27443c', Math.sin(q.t * 9 + i) * .3); } g.globalAlpha = Math.min(1, u * 9, (1 - u) * 7); g.shadowColor = q.col; g.shadowBlur = 34; text(g, q.s, PW / 2, PH / 2 + 6, q.s.length > 9 ? 158 : 196, q.col); g.shadowBlur = 0; text(g, q.s, PW / 2, PH / 2 + 6, q.s.length > 9 ? 158 : 196, '#fff6d8', { line: q.col, lw: 4 }); g.globalAlpha = 1; return true; }
    g.drawImage(this.back, 0, 0); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) for (let d = 0; d < 10; d++) { const v = this.level[i][d]; if (v > .02) { g.globalAlpha = v; g.drawImage(this.on[d], this.x(i) - TW / 2 - 20, 0); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(this.shine, 0, 0);
    const size = 56, put = (s, x, a, c) => { g.shadowColor = c; g.shadowBlur = 12; text(g, s, x, 222, size, c, { a }); g.shadowBlur = 0; }; g.font = `800 ${size}px ${GG}`; if (ball && !idle) put('Ball ' + ball, 26, 'left', '#8a5a26'); g.font = `800 ${size}px ${GG}`; put(line, ball && !idle ? 998 : PW / 2, ball && !idle ? 'right' : 'center', loud || idle ? '#ffd27a' : '#c98a3a'); return true;
  }
}

root.Manor.Art = { C, text, lamps, Panel, bat, fade };
})(self);
