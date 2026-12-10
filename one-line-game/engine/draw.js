// Drawing the composed line: one path per stroke, smoothed through midpoints, sharp at corners.
// Objects drift a little, as if redrawn by hand; the ground does not, and anchors stay put.
import { noise } from './geom.js';

const seedOf = tag => { let h = 0; for (const ch of String(tag)) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h % 997) * 0.37; };

export function drift(S, t, amount, still) {
  // distance (in points) from the nearest change of owner, so joins stay exactly on the host
  const n = S.length, d = new Array(n).fill(1e9);
  for (let i = 1; i < n; i++) if (S[i][2] !== S[i - 1][2]) { d[i] = 0; d[i - 1] = 0; }
  d[0] = d[n - 1] = 0;
  for (let i = 1; i < n; i++) d[i] = Math.min(d[i], d[i - 1] + 1);
  for (let i = n - 2; i >= 0; i--) d[i] = Math.min(d[i], d[i + 1] + 1);
  const tt = t * 3;
  return S.map((p, i) => {
    if (still(p[2])) return p;
    const w = Math.min(1, d[i] / 3) * amount, s = seedOf(p[2]);
    return [p[0] + noise(i / 14 + s, tt) * w, p[1] + noise(i / 14 + s + 40, tt) * w, p[2], p[3]];
  });
}

export function path(ctx, P, closed = false) {
  if (P.length < 2) return;
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length - 1; i++) {
    const p = P[i], q = P[i + 1];
    if (p[3]) ctx.lineTo(p[0], p[1]);
    else ctx.quadraticCurveTo(p[0], p[1], q[3] ? q[0] : (p[0] + q[0]) / 2, q[3] ? q[1] : (p[1] + q[1]) / 2);
  }
  const e = P[P.length - 1]; ctx.lineTo(e[0], e[1]);
  if (closed) ctx.closePath();
}

// world: the result of compose(); view: { sx(x), sy(y) }; opts: { t, drift, hide: Set of accent names }
export function drawWorld(ctx, world, view, { t = 0, amount = 0.9, hide = new Set(), accentOffset = () => [0, 0] } = {}) {
  const still = tag => tag === 'ground' || tag === 'edge' || String(tag).endsWith(':t');
  const toScreen = P => P.map(p => [view.sx(p[0]), view.sy(p[1]), p[2], p[3]]);
  ctx.beginPath();
  for (const S of world.strokes) path(ctx, toScreen(drift(S, t, amount, still)), S === world.loops.find(l => l.pts === S)?.pts);
  for (const a of world.accents) {
    if (hide.has(a.id + '.' + a.name)) continue;
    const o = accentOffset(a);
    const P = a.pts.map((p, i) => [p[0] + o[0], p[1] + o[1], a.id + a.name, 0]);
    path(ctx, toScreen(drift(P, t, amount * 0.7, () => false)));
  }
  ctx.stroke();
}
