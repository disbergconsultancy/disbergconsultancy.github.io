// Shapes: every object (the walker included) is an SVG holding one stroke per keyframe.
//
//   <svg data-ground="575" data-origin-x="320" data-unit="0.254">       ground shapes
//   <svg data-closed="1" data-origin-x="200" data-origin-y="200">      closed loops (flyers)
//     <g data-key="stand" data-hold="2">                                one layer per keyframe
//       <path class="line" d="..."/>                                    THE stroke: ground to ground
//       <circle class="pin" cx cy r/>                                   optional: matching points / sharp corners
//       <path class="accent" data-id="antenna" d="..."/>                optional: small extra strokes (head, teeth)
//     </g>
//   </svg>
//
// Units: data-unit world units per SVG px, or pass {height} to scale the tallest key to that height.
// World coordinates are y-up; ground shapes start and end at y = 0.
import { resample, lengths, lerp, ease, clamp } from './geom.js';

const host = () => {
  let h = document.getElementById('shape-sampler');
  if (!h) { h = document.createElement('div'); h.id = 'shape-sampler'; h.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px;overflow:hidden;visibility:hidden'; document.body.appendChild(h); }
  return h;
};
function matrixOf(el, svg) {
  let m = svg.createSVGMatrix();
  for (let n = el; n && n !== svg; n = n.parentNode) { const t = n.transform && n.transform.baseVal.consolidate(); if (t) m = t.matrix.multiply(m); }
  return m;
}
function sample(el, svg) {
  const len = el.getTotalLength(), n = Math.max(24, Math.ceil(len / 1.5)), m = matrixOf(el, svg), out = [];
  for (let i = 0; i <= n; i++) { const q = el.getPointAtLength(len * i / n).matrixTransform(m); out.push([q.x, q.y]); }
  return out;
}
const centre = (el, svg) => { const p = svg.createSVGPoint(); p.x = +el.getAttribute('cx'); p.y = +el.getAttribute('cy'); return p.matrixTransform(matrixOf(el, svg)); };

export async function loadShape(url, opts = {}) {
  const text = await (await fetch(url)).text();
  return parseShape(text, { name: url.split('/').pop().replace(/\.svg$/, ''), ...opts });
}

export function parseShape(text, opts = {}) {
  const h = host();
  h.innerHTML = text;
  const svg = h.querySelector('svg');
  if (!svg) throw new Error('Not an SVG');
  try {
    return build(svg, opts);
  } finally { h.innerHTML = ''; }
}

function build(svg, opts) {
  const closed = svg.dataset.closed === '1';
  let groups = [...svg.querySelectorAll('[data-key]')];
  if (!groups.length) groups = [svg];
  const raw = groups.map((g, gi) => {
    const lineEl = g.querySelector('.line, #line');
    if (!lineEl) throw new Error('Keyframe ' + (g.dataset.key || gi) + ' has no stroke (class="line")');
    const line = sample(lineEl, svg);
    const pins = [...g.querySelectorAll('.pin')].map(c => centre(c, svg)).map(p => {
      let bi = 0, bd = Infinity;
      line.forEach((q, i) => { const d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < bd) { bd = d; bi = i; } });
      return bi;
    }).sort((a, b) => a - b);
    const acc = {};
    g.querySelectorAll('.accent').forEach(a => {
      const id = a.dataset.id || a.id; if (!id) return;
      acc[id] = { pts: sample(a, svg), collapse: a.dataset.collapse || 'point' };
    });
    return { name: g.dataset.key || 'default', hold: +(g.dataset.hold || 1), morph: g.dataset.morph != null ? +g.dataset.morph : null, line, pins, acc };
  });
  const pinCount = raw[0].pins.length;
  raw.forEach(r => { if (r.pins.length !== pinCount) throw new Error('Every keyframe needs the same number of pins (' + r.name + ')'); });

  // origin and scale
  const gy = +(svg.dataset.ground ?? 0);
  const first = raw[0].line;
  const ox = svg.dataset.originX != null ? +svg.dataset.originX : (closed ? avg(first.map(p => p[0])) : (first[0][0] + first[first.length - 1][0]) / 2);
  const oy = svg.dataset.originY != null ? +svg.dataset.originY : (closed ? avg(first.map(p => p[1])) : gy);
  const allY = raw.flatMap(r => r.line.map(p => p[1]));
  const spanPx = closed ? Math.max(...allY) - Math.min(...allY) : gy - Math.min(...allY);
  const unit = opts.height ? opts.height / spanPx : +(svg.dataset.unit || 1);
  const U = p => [(p[0] - ox) * unit, (oy - p[1]) * unit];

  // matching: split every key's stroke at its pins and give each piece the same share of points
  const N = +(svg.dataset.points || opts.points || 160);
  const pieces = r => { const cut = [0, ...r.pins, r.line.length - 1], L = lengths(r.line); return cut.slice(1).map((c, i) => ({ a: cut[i], b: c, len: L[c] - L[cut[i]] })); };
  const P = raw.map(pieces), total = P.map(ps => ps.reduce((s, p) => s + p.len, 0));
  const share = P[0].map((_, i) => avg(P.map((ps, k) => ps[i].len / (total[k] || 1))));
  const counts = share.map(s => Math.max(4, Math.round(s * N)));
  const accLen = {};
  raw.forEach(r => Object.entries(r.acc).forEach(([id, a]) => { accLen[id] = Math.max(accLen[id] || 0, lengths(a.pts).pop() * unit); }));
  const accN = Object.fromEntries(Object.entries(accLen).map(([id, L]) => [id, clamp(Math.round(L / 2), 6, 64)]));

  const keys = raw.map((r, k) => {
    const line = [];
    P[k].forEach((pc, i) => {
      const seg = resample(r.line.slice(pc.a, pc.b + 1), counts[i] + 1);
      const part = i ? seg.slice(1) : seg;
      part.forEach((q, j) => { const w = U(q); w[2] = (j === part.length - 1 && i < P[k].length - 1) ? 1 : 0; line.push(w); });
    });
    line[0][2] = line[line.length - 1][2] = 1;
    if (!closed) { line[0][1] = 0; line[line.length - 1][1] = 0; }
    const acc = {};
    for (const [id, a] of Object.entries(r.acc)) acc[id] = resample(a.pts, accN[id]).map(U);
    // accents lying flat on the ground in this key (a folded leg that is not there): they pop up late instead of growing as a thin lens
    const flat = Object.fromEntries(Object.entries(acc).map(([id, a]) => [id, false]));
    return { name: r.name, hold: r.hold, morph: r.morph, line, acc, flat };
  });
  // an accent missing from a keyframe collapses: onto the ground, or to a point
  for (const id of Object.keys(accN)) {
    const src = keys.find(k => k.acc[id]), how = raw.find(r => r.acc[id]).acc[id].collapse;
    for (const k of keys) if (!k.acc[id]) {
      const c = [avg(src.acc[id].map(p => p[0])), avg(src.acc[id].map(p => p[1]))];
      k.acc[id] = src.acc[id].map(p => how === 'ground' ? [p[0], 0] : [c[0], c[1]]);
      if (how === 'ground') k.flat[id] = true;
    }
  }
  return makeShape({ name: svg.dataset.name || opts.name || 'shape', closed, keys });
}
const avg = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);

// an accent that is flat on the ground at one end of a morph snaps up or down over a short stretch instead of passing through a thin sliver
const popU = (A, B, id, u) => A.flat && B.flat && A.flat[id] !== B.flat[id] ? ease(clamp(A.flat[id] ? (u - 0.55) / 0.3 : (u - 0.15) / 0.3, 0, 1)) : u;

export function makeShape({ name, closed, keys }) {
  const xs = keys.flatMap(k => k.line.map(p => p[0])), ys = keys.flatMap(k => k.line.map(p => p[1]));
  const index = n => typeof n === 'number' ? n : Math.max(0, keys.findIndex(k => k.name === n));
  const shape = {
    name, closed, keys,
    extent: { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) },
    key: n => keys[index(n)],
    // blend two keyframes (by name or index)
    mix(a, b, u) {
      const A = keys[index(a)], B = keys[index(b)];
      return { line: A.line.map((p, i) => [lerp(p[0], B.line[i][0], u), lerp(p[1], B.line[i][1], u), p[2] || B.line[i][2]]),
        acc: Object.fromEntries(Object.keys(A.acc).map(id => { const v = popU(A, B, id, u); return [id, A.acc[id].map((p, i) => [lerp(p[0], B.acc[id][i][0], v), lerp(p[1], B.acc[id][i][1], v)])]; })) };
    },
    // a sequence: [["stand", 2], ["lean", 1], ...] (holds in frames); defaults to the keys' own holds
    sequence(seq) { return (seq || keys.map(k => [k.name, k.hold])).map(([n, h]) => [index(n), h]); },
    // play a sequence: each key holds, then morphs into the next over the last 60% of its hold
    play(seq, frames) {
      const S = shape.sequence(seq), tot = S.reduce((s, x) => s + x[1], 0), f = ((frames % tot) + tot) % tot;
      let i = 0, s0 = 0; while (s0 + S[i][1] <= f) { s0 += S[i][1]; i++; }
      // a key morphs into the next over the last 60% of its hold (at most one frame); a key with data-morph="1" is a pass-through drawing and morphs over its whole hold
      const [k, hold] = S[i], nk = S[(i + 1) % S.length][0], win = keys[k].morph != null ? hold * keys[k].morph : Math.min(1, hold * 0.6);
      return shape.mix(k, nk, ease(clamp((f - (s0 + hold - win)) / win, 0, 1)));
    }
  };
  return shape;
}

// pose helpers
export const blendPose = (P, Q, u) => ({
  line: P.line.map((p, i) => [lerp(p[0], Q.line[i][0], u), lerp(p[1], Q.line[i][1], u), p[2] || Q.line[i][2]]),
  acc: Object.fromEntries(Object.keys(P.acc).map(id => [id, P.acc[id].map((p, i) => [lerp(p[0], Q.acc[id][i][0], u), lerp(p[1], Q.acc[id][i][1], u)])]))
});
export const mapPose = (P, f) => ({ line: P.line.map(p => { const q = f(p); q[2] = p[2]; return q; }), acc: Object.fromEntries(Object.entries(P.acc).map(([id, a]) => [id, a.map(f)])) });
export const scalePose = (P, s) => mapPose(P, p => [p[0] * s, p[1] * s]);
// rise out of the line: the shape is pushed up through the ground; what is still below lies flat on it
export function risePose(P, g, height) {
  if (g >= 1) return P;
  const d = (1 - ease(clamp(g, 0, 1))) * height;
  return mapPose(P, p => [p[0], Math.max(0, p[1] - d)]);
}
