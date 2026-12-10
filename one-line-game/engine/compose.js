// The line composer. Each frame the world is built as ONE line:
//   1. the ground, broken only where there is a gap;
//   2. terrain (hills) spliced into the ground; together they are the "host" line;
//   3. every object spliced into the host between its two anchors, sheared to sit on it;
//   4. elastic objects (a jumping walker, a bird being pulled out of the line) hang from the
//      host by two tethers that are routed round other objects so lines never cross;
//   5. objects that yield (flowers) lie down when anything else comes close.
// Closed loops (a bird in flight) are the only extra strokes, plus small accents (head, teeth).
// Every point carries its owner, so collisions are tested on exactly what is drawn.
import { lerp, clamp, bbox, segsOf, segsCross, cubic } from './geom.js';

const HOST = new Set(['ground', 'edge']);

export function compose({ x0, x1, gaps = [], items = [], wobble = () => 0, step = 4 }) {
  const isHost = tag => HOST.has(tag) || terrainIds.has(tag);
  const terrainIds = new Set(items.filter(i => i.role === 'terrain').map(i => i.id));
  const inGap = x => gaps.some(g => x > g.a && x < g.b);

  // --- terrain and the host height ---
  const terrain = items.filter(i => i.role === 'terrain').map(i => {
    const pts = i.pts.map(p => [i.x + p[0], p[1] + wobble(i.x + p[0])]);
    return { ...i, world: pts, a: pts[0][0], b: pts[pts.length - 1][0], ...bbox(pts) };
  });
  const hostY = x => {
    if (inGap(x)) return null;
    for (const T of terrain) if (x >= T.a && x <= T.b) {
      const P = T.world;
      for (let i = 1; i < P.length; i++) if (P[i][0] >= x) { const u = (x - P[i - 1][0]) / ((P[i][0] - P[i - 1][0]) || 1); return lerp(P[i - 1][1], P[i][1], clamp(u, 0, 1)); }
    }
    return wobble(x);
  };

  // --- rigid objects, sheared onto the host between their anchors ---
  const place = i => {
    const a = i.x + i.pts[0][0], b = i.x + i.pts[i.pts.length - 1][0];
    const ha = hostY(a) ?? 0, hb = hostY(b) ?? 0;
    const f = p => { const X = i.x + p[0], u = b > a ? clamp((X - a) / (b - a), 0, 1) : 0; return [X, p[1] + lerp(ha, hb, u)]; };
    const world = i.pts.map(p => { const q = f(p); q[3] = p[2]; return q; });
    const acc = Object.entries(i.acc || {}).map(([k, pts]) => ({ id: i.id, name: k, pts: pts.map(f) }));
    return { ...i, a, b, world, accWorld: acc, ...bbox([...world, ...acc.flatMap(x => x.pts)]) }; // accents count in the bounds (a cat's tail)
  };
  let rigid = items.filter(i => i.role === 'thing').map(place);
  const elastic = items.filter(i => i.role === 'elastic');

  // --- elastic objects: trim the feet, choose where the tethers meet the host, route them ---
  const blockers = () => [...rigid.filter(r => !r.yield), ...gaps.map(g => ({ x0: g.a, x1: g.b, y1: 0, gap: true, world: [] }))];
  const placedElastic = elastic.map(e => {
    let body = e.body;
    const accPts = Object.values(e.acc || {}).flat();
    if (e.grounded) return { ...e, a: body[0][0], b: body[body.length - 1][0], world: body.map(p => [p[0], p[1], e.id, p[2]]), ...bbox([...body, ...accPts]) };
    const above = p => p[1] - (hostY(p[0]) ?? -1e9);
    let i0 = 0, i1 = body.length - 1;
    while (i0 < i1 - 2 && above(body[i0 + 1]) < 3) i0++;
    while (i1 > i0 + 2 && above(body[i1 - 1]) < 3) i1--;
    body = body.slice(i0, i1 + 1);
    const s = body[0], t = body[body.length - 1], mid = e.cx ?? (s[0] + t[0]) / 2, c = 8;
    let g1 = s[0] - (e.spread || 0), g2 = t[0] + (e.spread || 0);
    const B = blockers();
    let p1 = false, p2 = false;
    for (let pass = 0; pass < 3; pass++) for (const b of B) {
      if (b.x1 + c <= g1 || b.x0 - c >= g2) continue;
      if ((b.x0 + b.x1) / 2 < mid) { g1 = Math.max(g1, b.x1 + c); p1 = true; } else { g2 = Math.min(g2, b.x0 - c); p2 = true; }
    }
    // pushed past each other: when only one side was pushed, the other follows it clear; when both were, meet halfway
    if (g1 > g2) { if (p1 && !p2) g2 = g1; else if (p2 && !p1) g1 = g2; else g1 = g2 = (g1 + g2) / 2; }
    const near = B.filter(b => !b.gap);
    const hurdle = near.flatMap(b => [...segsOf(b.world), ...b.accWorld.flatMap(a => segsOf(a.pts))]);
    const G1 = [g1, hostY(g1) ?? 0], G2 = [g2, hostY(g2) ?? 0];
    const up = route(G1, s, 1, near, hurdle), down = route(G2, t, -1, near, hurdle).reverse();
    const tag = e.id + ':t';
    const world = [[...G1, tag, 1], ...up.slice(1, -1).map(p => [p[0], p[1], tag, 0]), ...body.map(p => [p[0], p[1], e.id, p[2] || 0]),
      ...down.slice(1, -1).map(p => [p[0], p[1], tag, 0]), [...G2, tag, 1]];
    return { ...e, a: g1, b: g2, world, ...bbox([...world, ...accPts]) };
  });

  // --- objects that yield lie down when anything else comes close (by outline, not just anchors) ---
  rigid = rigid.flatMap(r => {
    if (!r.yield) return [r];
    let s = 1;
    for (const e of [...placedElastic, ...rigid.filter(q => !q.yield)]) { const d = Math.max(r.x0 - e.x1, e.x0 - r.x1); s = Math.min(s, clamp(d / 28, 0, 1)); }
    if (s >= 1) return [r];
    if (s <= 0.03) return [];
    return [place({ ...r, pts: r.pts.map(p => [p[0], p[1] * s, p[2]]), acc: Object.fromEntries(Object.entries(r.acc || {}).map(([k, a]) => [k, a.map(p => [p[0], p[1] * s])])) })];
  });

  // --- the ground, in runs between gaps ---
  const anchors = [...rigid, ...placedElastic, ...terrain].flatMap(o => [o.a, o.b]);
  const X0 = Math.min(x0, ...anchors) - step, X1 = Math.max(x1, ...anchors) + step;
  const cuts = gaps.filter(g => g.b > X0 && g.a < X1).sort((p, q) => p.a - q.a);
  const runs = [];
  let from = X0;
  for (const g of [...cuts, { a: X1, b: X1, end: true }]) {
    const to = g.a, run = [];
    if (from > X0) run.push([from, -6, 'edge', 1]);
    for (let x = from; x <= to; x += step) run.push([x, wobble(x), 'ground', 0]);
    if (run.length && run[run.length - 1][0] < to) run.push([to, wobble(to), 'ground', 0]);
    if (!g.end) run.push([to, -6, 'edge', 1]);
    if (run.length > 1) runs.push({ pts: run, cursor: 0, x0: from, x1: to });
    from = g.b;
  }

  // --- splicing ---
  const loose = [];
  let conflicts = 0;
  const splice = (o, pts) => {
    const run = runs.find(r => r.x0 <= o.a + 0.01 && r.x1 >= o.b - 0.01);
    if (!run) { loose.push({ id: o.id, pts }); conflicts++; return; }
    const R = run.pts;
    let i = run.cursor; while (i < R.length && R[i][0] < o.a) i++;
    if (i > 0 && !isHost(R[i - 1][2]) && R[i - 1][0] > o.a + 0.5) { loose.push({ id: o.id, pts }); conflicts++; return; }
    let j = i; while (j < R.length && R[j][0] <= o.b && isHost(R[j][2])) j++;
    if (j < R.length && !isHost(R[j][2]) && R[j][0] <= o.b) { loose.push({ id: o.id, pts }); conflicts++; return; }
    R.splice(i, j - i, ...pts);
    run.cursor = i + pts.length;
  };
  for (const T of terrain.sort((p, q) => p.a - q.a)) splice(T, T.world.map(p => [p[0], p[1], T.id, 0]));
  runs.forEach(r => { r.cursor = 0; });
  const objs = [...rigid.map(r => ({ o: r, pts: r.world.map(p => [p[0], p[1], r.id, p[3] || 0]) })), ...placedElastic.map(e => ({ o: e, pts: e.world }))].sort((p, q) => p.o.a - q.o.a);
  for (const { o, pts } of objs) splice(o, pts);

  // --- loops and accents ---
  const loops = items.filter(i => i.role === 'loop').map(i => ({ id: i.id, pts: i.pts.map(p => [p[0], p[1], i.id, p[2] || 0]) }));
  const accents = [...rigid.flatMap(r => r.accWorld), ...items.filter(i => i.role !== 'thing' && i.acc).flatMap(i => Object.entries(i.acc).map(([k, pts]) => ({ id: i.id, name: k, pts })))];

  // --- segments by owner, for collisions and checks ---
  const segs = new Map();
  const add = (id, s) => { if (!segs.has(id)) segs.set(id, []); segs.get(id).push(s); };
  const strokes = [...runs.map(r => r.pts), ...loose.map(l => l.pts), ...loops.map(l => l.pts)];
  for (const S of strokes) for (let i = 1; i < S.length; i++) if (S[i][2] === S[i - 1][2]) add(S[i][2], [S[i - 1], S[i]]);
  for (const a of accents) if (!a.ghost) for (const s of segsOf(a.pts)) add(a.id, s);
  const solid = id => !isHost(id) && !(items.find(i => i.id === id.split(':')[0])?.solid === false);

  return {
    strokes, runs: runs.map(r => r.pts), loose, loops, accents, conflicts, hostY, gaps,
    placed: [...rigid, ...placedElastic, ...terrain],
    // the first other solid owner whose drawn line crosses this owner's line. Its tethers count too:
    // they are routed round everything when they can be, so a tether drawn through something is a hit.
    hit(id, ignore = []) {
      const A = [...(segs.get(id) || []), ...(segs.get(id + ':t') || [])];
      for (const [o, B] of segs) if (o !== id && !o.startsWith(id + ':') && solid(o) && !ignore.includes(o.split(':')[0]) && segsCross(A, B)) return o.split(':')[0];
      return null;
    },
    // every pair of different owners whose lines cross (should be none)
    crossings() {
      const ids = [...segs.keys()].filter(o => !isHost(o)), out = [];
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i].split(':')[0], b = ids[j].split(':')[0];
        if (a === b) continue;
        if (segsCross(segs.get(ids[i]), segs.get(ids[j]))) out.push([ids[i], ids[j]]);
      }
      return out;
    }
  };
}

// A tether from the host point G up to the body point P, bending over anything in the way.
function route(G, P, dir, near, hurdle) {
  const top = Math.max(0, ...near.filter(b => b.x1 > Math.min(G[0], P[0]) - 30 && b.x0 < Math.max(G[0], P[0]) + 30).map(b => b.y1));
  const tries = [];
  const C = [G[0] + dir * 10, G[1]]; // the plain tether: flares out of the ground like a foot
  tries.push(cubic(G, [G[0] + (C[0] - G[0]) * 2 / 3, G[1]], [P[0] + (C[0] - P[0]) * 2 / 3, P[1] + (C[1] - P[1]) * 2 / 3], P, 14));
  for (let k = 1; k <= 6; k++) {
    const Y = Math.max(P[1], top + 6 * k);
    tries.push(cubic(G, [G[0] - dir * 2, lerp(G[1], Y, 0.75)], [lerp(G[0], P[0], 0.5), Y + 4], P, 20));
  }
  const clear = c => { for (const p of c.slice(2, -2)) for (const [q] of hurdle) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 4) return false; return true; };
  for (const c of tries) if (!segsCross(segsOf(c), hurdle) && clear(c)) return c;
  for (const c of tries) if (!segsCross(segsOf(c), hurdle)) return c;
  return tries[tries.length - 1];
}
