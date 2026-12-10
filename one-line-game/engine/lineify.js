// lineify.js: turns a silhouette image into ONE continuous line for One Line.
//
// Pipeline: threshold -> marching squares (all outlines) -> simplify (RDP) ->
// smooth (Chaikin) -> open the main outline onto the ground (or keep it as a
// floating loop) -> bridge holes and extra pieces into the same stroke with an
// in-and-out "slit", the way continuous-line artists do.
//
// Lineify.fromImageData(imageData, opts) -> { path, ground, floating, bbox, loops }
// Lineify.toSVG(result, meta) -> SVG text in the format the game reads (entities/*.svg)
(function (root) {
  'use strict';

  function mask(img, threshold, invert) {
    const { width: w, height: h, data } = img, m = new Uint8Array((w + 2) * (h + 2));
    let hasAlpha = false;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 250) { hasAlpha = true; break; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, a = data[i + 3];
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      // transparent images: solid where opaque and dark enough; opaque images: solid where dark
      let on = hasAlpha ? a > 128 && lum < threshold + 40 : lum < threshold;
      if (invert) on = hasAlpha ? a > 128 && !on : !on;
      m[(y + 1) * (w + 2) + (x + 1)] = on ? 1 : 0;
    }
    return { m, w: w + 2, h: h + 2 };
  }

  // marching squares: every boundary between solid and empty, as closed loops
  const CASES = { 1: [['l', 'b']], 2: [['b', 'r']], 3: [['l', 'r']], 4: [['t', 'r']], 5: [['l', 't'], ['b', 'r']],
    6: [['t', 'b']], 7: [['l', 't']], 8: [['l', 't']], 9: [['t', 'b']], 10: [['t', 'r'], ['l', 'b']], 11: [['t', 'r']],
    12: [['l', 'r']], 13: [['b', 'r']], 14: [['l', 'b']] };
  function contours({ m, w, h }) {
    const adj = new Map(), key = (x, y) => x * 4096 + y; // doubled coordinates keep midpoints integral
    const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const c = m[y * w + x] * 8 + m[y * w + x + 1] * 4 + m[(y + 1) * w + x + 1] * 2 + m[(y + 1) * w + x];
      const segs = CASES[c]; if (!segs) continue;
      const P = { t: key(2 * x + 1, 2 * y), r: key(2 * x + 2, 2 * y + 1), b: key(2 * x + 1, 2 * y + 2), l: key(2 * x, 2 * y + 1) };
      for (const [a, b] of segs) link(P[a], P[b]);
    }
    const seen = new Set(), loops = [];
    for (const start of adj.keys()) {
      if (seen.has(start)) continue;
      const loop = []; let prev = -1, cur = start;
      while (cur !== undefined && !seen.has(cur)) {
        seen.add(cur); loop.push([(cur >> 12) / 2 - 1, (cur & 4095) / 2 - 1]); // back to image pixels
        const nb = adj.get(cur); const next = nb.find(n => n !== prev && !seen.has(n));
        prev = cur; cur = next;
      }
      if (loop.length > 8) loops.push(loop);
    }
    return loops;
  }

  const area = l => { let a = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  function inside(pt, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function rdp(pts, eps) {
    if (pts.length < 3) return pts;
    const [a, b] = [pts[0], pts[pts.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    let best = 0, idx = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L;
      if (d > best) { best = d; idx = i; }
    }
    if (best <= eps) return [a, b];
    return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
  }
  function simplifyClosed(loop, eps) { // split at the farthest pair so both halves keep their shape
    let far = 0, fd = 0;
    loop.forEach((p, i) => { const d = Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]); if (d > fd) { fd = d; far = i; } });
    const A = rdp(loop.slice(0, far + 1), eps), B = rdp([...loop.slice(far), loop[0]], eps);
    return [...A.slice(0, -1), ...B.slice(0, -1)];
  }
  // Chaikin corner cutting that keeps sharp corners (beaks, tail forks, jaws) sharp
  function chaikin(loop, n, cornerDeg = 55) {
    const cosMax = Math.cos(cornerDeg * Math.PI / 180), N = loop.length;
    loop = loop.map((p, i) => {
      const a = loop[(i - 1 + N) % N], b = loop[(i + 1) % N];
      const ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
      const sharp = lu > 8 && lv > 8 && (ux * vx + uy * vy) / (lu * lv) < cosMax;
      return sharp ? [p[0], p[1], 1] : [p[0], p[1]];
    });
    for (let k = 0; k < n; k++) {
      const out = [], M = loop.length;
      for (let i = 0; i < M; i++) {
        const a = loop[(i - 1 + M) % M], p = loop[i], b = loop[(i + 1) % M];
        if (p[2]) { out.push(p); continue; }
        out.push([p[0] * 0.75 + a[0] * 0.25, p[1] * 0.75 + a[1] * 0.25], [p[0] * 0.75 + b[0] * 0.25, p[1] * 0.75 + b[1] * 0.25]);
      }
      loop = out;
    }
    return loop.map(p => [p[0], p[1]]);
  }
  // splice a closed loop into a path at their closest points: in along a slit, around, back out
  function bridge(path, loop) {
    let bi = 0, bj = 0, bd = Infinity;
    for (let i = 1; i < path.length - 1; i++) for (let j = 0; j < loop.length; j++) {
      const d = Math.hypot(path[i][0] - loop[j][0], path[i][1] - loop[j][1]);
      if (d < bd) { bd = d; bi = i; bj = j; }
    }
    const around = [...loop.slice(bj), ...loop.slice(0, bj), loop[bj]];
    return [...path.slice(0, bi + 1), ...around, ...path.slice(bi)];
  }

  function fromImageData(img, o = {}) {
    const opts = Object.assign({ threshold: 128, invert: false, minArea: 0.0003, simplify: 1.2, smooth: 2, mode: 'auto', groundTol: 0.03, lift: 0.35 }, o);
    let loops = contours(mask(img, opts.threshold, opts.invert));
    if (!loops.length) throw new Error('No shape found: try another threshold or Invert.');
    const total = img.width * img.height;
    loops = loops.filter(l => Math.abs(area(l)) > opts.minArea * total).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    loops = loops.map(l => chaikin(simplifyClosed(l, opts.simplify), opts.smooth));
    let main = loops[0];
    if (area(main) < 0) main = main.slice().reverse(); // y-down: positive = clockwise on screen
    const xs = main.map(p => p[0]), ys = main.map(p => p[1]);
    const bbox = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    const hgt = bbox.y1 - bbox.y0, bottom = bbox.y1, tol = Math.max(2, opts.groundTol * hgt);
    // where does it stand? the longest run of outline points along the bottom
    const low = main.map(p => p[1] >= bottom - tol);
    let best = null;
    for (let s = 0; s < main.length; s++) {
      if (!low[s] || low[(s - 1 + main.length) % main.length]) continue;
      let e = s; while (low[(e + 1) % main.length] && e - s < main.length) e++;
      const width = Math.abs(main[e % main.length][0] - main[s][0]);
      if (!best || width > best.width) best = { s, e: e % main.length, width };
    }
    const wide = bbox.x1 - bbox.x0;
    const floating = opts.mode === 'float' || (opts.mode === 'auto' && (!best || best.width < 0.04 * wide));
    let path, ground;
    if (!floating) { // open the outline at its base: the ground line comes up one side and down the other
      ground = bottom;
      const n = main.length, open = [];
      for (let i = (best.e + 1) % n; i !== best.s; i = (i + 1) % n) open.push(main[i]);
      let a = [main[best.e][0], ground], b = [main[best.s][0], ground];
      path = [a, ...open, b];
      if (a[0] > b[0]) path.reverse();
    } else { // a floating shape stays one closed loop, starting and ending at its lowest point
      let li = 0; main.forEach((p, i) => { if (p[1] > main[li][1]) li = i; });
      path = [...main.slice(li), ...main.slice(0, li), main[li]];
      ground = bottom + hgt * opts.lift;
    }
    for (const extra of loops.slice(1)) path = bridge(path, extra); // holes and separate pieces
    return { path, ground, floating, bbox, loops };
  }

  function toSVG(res, meta = {}) {
    const f = n => Math.round(n * 10) / 10, pad = 24;
    const xs = res.path.map(p => p[0]), ys = res.path.map(p => p[1]);
    const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, x1 = Math.max(...xs) + pad, y1 = Math.max(res.ground, ...ys) + pad;
    const d = 'M' + res.path.map(p => f(p[0]) + ' ' + f(p[1])).join(' L');
    const name = String(meta.name || 'thing').replace(/[^a-z0-9-]/gi, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}" data-name="${name}" data-floating="${res.floating ? 1 : 0}" data-ground="${f(res.ground)}">
  <!-- One Line entity "${name}", made by Line Studio. The whole drawing is ONE path (id="line").
       Grounded: it starts and ends on the ground (dashed guide) and is spliced into the ground line.
       Floating: it is a closed loop drawn on its own. Edit the path freely; keep the id. -->
  <rect x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}" fill="#000"/>
  <line id="ground" x1="${f(x0)}" y1="${f(res.ground)}" x2="${f(x1)}" y2="${f(res.ground)}" stroke="#444" stroke-width="1.5" stroke-dasharray="6 6"/>
  <path id="line" d="${d}" fill="none" stroke="#c8c8c8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
  }

  root.Lineify = { fromImageData, toSVG };
})(typeof window !== 'undefined' ? window : globalThis);
