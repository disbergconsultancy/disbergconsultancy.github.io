// Small geometry kit for the line: polylines are arrays of [x, y, ...extra].
// World units, y up. Nothing here knows about the game.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = u => u * u * (3 - 2 * u);
export const mixPt = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];

export function lengths(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return L;
}

// n points evenly spaced along a polyline (n >= 2)
export function resample(pts, n) {
  if (pts.length < 2) return Array.from({ length: n }, () => [pts[0][0], pts[0][1]]);
  const L = lengths(pts), total = L[L.length - 1] || 1, out = [];
  let j = 0;
  for (let m = 0; m < n; m++) {
    const t = total * m / (n - 1);
    while (j < L.length - 2 && L[j + 1] < t) j++;
    const u = (t - L[j]) / ((L[j + 1] - L[j]) || 1);
    out.push([lerp(pts[j][0], pts[j + 1][0], u), lerp(pts[j][1], pts[j + 1][1], u)]);
  }
  return out;
}

export function bbox(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  return { x0, y0, x1, y1 };
}
export const boxesMeet = (a, b, pad = 0) => a.x0 - pad <= b.x1 && b.x0 - pad <= a.x1 && a.y0 - pad <= b.y1 && b.y0 - pad <= a.y1;

// proper crossing of segments p1p2 and p3p4 (touching at an end or lying along each other does not count)
export function cross(p1, p2, p3, p4) {
  const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
// do two lists of segments cross? segs: [[p, q], ...]
export function segsCross(A, B) {
  for (const [p, q] of A) {
    const ax0 = Math.min(p[0], q[0]), ax1 = Math.max(p[0], q[0]), ay0 = Math.min(p[1], q[1]), ay1 = Math.max(p[1], q[1]);
    for (const [r, s] of B) {
      if (Math.max(r[0], s[0]) < ax0 || Math.min(r[0], s[0]) > ax1 || Math.max(r[1], s[1]) < ay0 || Math.min(r[1], s[1]) > ay1) continue;
      if (cross(p, q, r, s)) return true;
    }
  }
  return false;
}
export const segsOf = pts => { const s = []; for (let i = 1; i < pts.length; i++) s.push([pts[i - 1], pts[i]]); return s; };

// cubic Bezier sampled to n points (inclusive of both ends)
export function cubic(p0, c1, c2, p3, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3;
    out.push([a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0], a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]]);
  }
  return out;
}

// smooth 2-D value noise in about [-0.6, 0.6]
const hash = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return (v - Math.floor(v) - 0.5) * 1.2; };
export function noise(x, s) {
  const i = Math.floor(x), f = ease(x - i), j = Math.floor(s), g = ease(s - j);
  return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g;
}

// Ramer-Douglas-Peucker and corner-keeping Chaikin, for drawn and traced strokes
export function rdp(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  let best = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = L > 1e-9 ? Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
    if (d > best) { best = d; idx = i; }
  }
  if (best <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}
export function chaikin(pts, n, { closed = false, cornerDeg = 55, minEdge = 6 } = {}) {
  const N = pts.length, cosMax = Math.cos(cornerDeg * Math.PI / 180);
  let P = pts.map((p, i) => {
    if (!closed && (i === 0 || i === N - 1)) return [p[0], p[1], 1];
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    const ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    return [p[0], p[1], lu > minEdge && lv > minEdge && (ux * vx + uy * vy) / (lu * lv) < cosMax ? 1 : 0];
  });
  for (let k = 0; k < n; k++) {
    const out = [], M = P.length;
    for (let i = 0; i < M; i++) {
      const p = P[i];
      if (p[2]) { out.push(p); continue; }
      const a = P[(i - 1 + M) % M], b = P[(i + 1) % M];
      out.push([p[0] * 0.75 + a[0] * 0.25, p[1] * 0.75 + a[1] * 0.25, 0], [p[0] * 0.75 + b[0] * 0.25, p[1] * 0.75 + b[1] * 0.25, 0]);
    }
    P = out;
  }
  return P;
}
