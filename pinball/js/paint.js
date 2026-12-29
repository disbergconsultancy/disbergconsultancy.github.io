/* Small drawing helpers for 2D canvas, used for every picture on every table. */
(function (root) {
'use strict';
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
function glow() { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.35, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; }

root.Paint = { canvas, path, disc, star, rays, text, glow };
})(self);
