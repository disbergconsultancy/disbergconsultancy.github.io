// One Line: the rules of the game. Everything you see is built by engine/compose.js as one line;
// this file only decides where things are, which pose they hold, and who walks into what.
import { loadShape, parseShape, risePose, blendPose, scalePose } from '../engine/shape.js';
import { compose } from '../engine/compose.js';
import { drawWorld, drift, path } from '../engine/draw.js';
import { clamp, ease, lerp } from '../engine/geom.js';

export async function loadLibrary(base = 'shapes/', extra = []) {
  const man = await (await fetch(base + 'objects.json')).json();
  const hero = await loadShape(base + man.hero.file);
  const defs = [];
  for (const d of man.things) { if (d.file) d.shape = await loadShape(base + d.file, d.height ? { height: d.height } : {}); defs.push(d); }
  for (const x of extra) { try { defs.push({ ...x, shape: parseShape(x.svg, x.height ? { height: x.height } : {}) }); } catch (e) { console.warn('Skipped', x.name, e); } }
  return { man, hero, defs };
}

const rnd = (a, b) => a + Math.random() * (b - a);
const wobble = x => 0.35 * Math.sin(x * 0.037) + 0.25 * Math.sin(x * 0.113 + 2) + 0.15 * Math.sin(x * 0.29 + 1);

export function createGame({ canvas, lib, demo = false, only = null, on = {} }) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, k = 1, base = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    k = clamp(Math.min(H / 560, W / 680), 0.5, 1.4); base = H * 0.68;
  };
  new ResizeObserver(resize).observe(canvas); resize();

  const hero = lib.hero, HM = lib.man.hero;
  const defs = lib.defs.filter(d => !only || only.includes(d.name));
  const byName = n => lib.defs.find(d => d.name === n);
  const G = {
    state: demo ? 'play' : 'menu', dist: 0, speed: 260, t: 0, animT: 0, frozen: false,
    obs: [], nextAt: 0, ids: 0, world: null, hostY: x => wobble(x),
    py: 0, vy: 0, grounded: true, held: false, lag: 0, mix: 0, dead: null, deadT: 0, scribble: [],
    jumpAt: 55, // demo mode jumps by itself this far before a hazard
    cleared: 0, deaths: 0, crossings: 0, met: 0
  };
  const FX = () => W / k * 0.26, cx = () => G.dist + FX();

  function reset() {
    Object.assign(G, { dist: 0, speed: 260, t: 0, obs: [], nextAt: W / k + 160, py: 0, vy: 0, grounded: true, lag: 0, mix: 0, dead: null, deadT: 0 });
  }

  // ---- spawning, all from shapes/objects.json ----
  function make(def, x, extra = {}) {
    const id = def.name + (G.ids++);
    if (def.role === 'gap') { const w = rnd(...(def.width || [50, 80])); return { id, def, kind: 'gap', a: x, b: x + w, right: x + w }; }
    if (def.role === 'flyer') {
      const al = def.altitude || [300, 325];
      // right: room after a bird, so its pass overhead never coincides with something that needs a high jump
      return { id, def, kind: 'flyer', x: x + 30, alt: rnd(al[0], al[1]), fly: rnd(25, 55), ph: rnd(0, 6), stage: 'wait', st: 0, right: x + 70 + G.speed * 0.4, ...extra };
    }
    const sc = rnd(...(def.scale || [1, 1])), e = def.shape.extent;
    const o = { id, def, kind: 'thing', sc, x: x - e.x0 * sc, age: def.enter === 'rise' ? 0 : 99, ph: rnd(0, 12),
      swim: def.swim ? rnd(...def.swim) : 0, ...extra };
    o.right = o.x + e.x1 * sc;
    return o;
  }
  function spawn() {
    const pool = defs.filter(d => ['obstacle', 'terrain', 'decor', 'flyer', 'gap'].includes(d.role));
    if (!pool.length) return;
    while (G.nextAt < G.dist + W / k + 400) {
      const lvl = Math.min(1, G.dist / 40 / 1500);
      let r = Math.random() * pool.reduce((s, d) => s + (d.weight ?? 0.2), 0), def = pool[0];
      for (const d of pool) if ((r -= d.weight ?? 0.2) < 0) { def = d; break; }
      const o = make(def, G.nextAt);
      G.obs.push(o);
      if (def.carries && Math.random() < 0.45) { // something standing on the hill
        const c = byName(def.carries[Math.floor(Math.random() * def.carries.length)]);
        if (c && c.shape) { const ch = make(c, 0); ch.x = o.x; ch.right = o.right; G.obs.push(ch); }
      }
      const gapAfter = def.role === 'decor' ? rnd(80, 200) : G.speed * rnd(1.3, 2.1 - 0.45 * lvl) + 120;
      G.nextAt = o.right + gapAfter;
    }
    G.obs = G.obs.filter(o => (o.kind === 'gap' ? o.b : o.kind === 'flyer' ? o.x + 80 : o.right) > G.dist - 150 && !(o.kind === 'ripple' && o.age > 0.7));
  }

  // ---- input ----
  function jump() {
    if (G.state !== 'play' || G.dead || !G.grounded) return;
    G.vy = 770; G.grounded = false; on.sound?.('jump');
  }
  function die(kind) {
    if (G.dead) return;
    G.dead = kind; G.deadT = 0; on.sound?.('die');
    G.scribble = Array.from({ length: 7 }, () => [rnd(-1, 1), rnd(0.4, 1)]);
  }

  // ---- one step of the world ----
  function update(dt) {
    G.t += dt;
    if (!G.frozen) G.animT += dt * (G.state === 'menu' ? 1 : G.speed / 240);
    G.mix += ((!G.grounded || G.dead ? 1 : 0) - G.mix) * Math.min(1, dt * 16);
    if (G.state === 'menu') { G.dist += 70 * dt; return; }
    if (G.dead) {
      G.deadT += dt;
      if (G.dead === 'fall') { G.vy -= 1900 * dt; G.py += G.vy * dt; }
      if (G.deadT > 1.1 && G.state === 'play') {
        if (demo) { G.deaths++; const keep = G.dist; reset(); G.dist = keep; G.nextAt = keep + W / k + 160; }
        else { G.state = 'over'; on.over?.(Math.floor(G.dist / 40)); }
      }
      return;
    }
    G.speed = Math.min(540, 260 + G.dist / 40 * 0.15);
    G.dist += G.speed * dt; spawn();
    const edge = G.dist + W / k;
    for (const o of G.obs) {
      if (o.kind === 'thing') { o.x -= o.swim * dt; o.right -= o.swim * dt; if (o.x + o.def.shape.extent.x0 * o.sc < edge - 20) o.age += dt; }
      if (o.kind === 'ripple') o.age += dt;
      if (o.kind === 'flyer') flyer(o, dt, edge);
    }
    const X = cx(), g = G.hostY(X);
    for (const o of G.obs) if (!o.counted && o.kind !== 'ripple' && (o.kind === 'gap' ? o.b : o.kind === 'flyer' ? o.x + 40 : o.right) < X - 50) { o.counted = true; G.met++; if (o.def?.role !== 'decor' && o.def?.role !== 'terrain') G.cleared++; }
    if (!G.grounded) {
      G.vy -= (G.held && G.vy > 0 ? 1600 : 2700) * dt;
      G.py += G.vy * dt;
      if (g !== null && G.py <= g && G.py > g - 30 && G.vy <= 0) { G.py = g; G.vy = 0; G.grounded = true; on.sound?.('land'); }
    } else if (g === null) { G.grounded = false; G.vy = 0; }
    else G.py = g;
    G.lag += (clamp(G.vy * 0.008, -7, 5) - G.lag) * Math.min(1, dt * 12);
    if (G.py < (g ?? 0) - 6 && (g !== null || G.py < -14)) die('fall');
    if ((demo || G.auto) && G.grounded && !G.dead && !G.obs.some(o => o.kind === 'flyer' && o.stage === 'fly' && o.x > X - 90 && o.x < X + 260)) { const a = ahead(); if (a > 0 && a < G.jumpAt) { G.held = true; jump(); setTimeout(() => { G.held = false; }, 450); } }
  }
  // a bird is pulled out of the line, snaps free and flies at the walker
  function flyer(o, dt, edge) {
    o.st += dt;
    if (o.stage === 'wait' && o.x < edge - 70) { o.stage = 'rise'; o.st = 0; }
    else if (o.stage === 'rise' && o.st > 0.45) { o.stage = 'lift'; o.st = 0; }
    else if (o.stage === 'lift' && o.st > 0.55) { o.stage = 'fly'; o.st = 0; on.sound?.('snap'); G.obs.push({ id: 'ripple' + (G.ids++), kind: 'ripple', x: o.x, age: 0, right: o.x + 14 }); }
    if (o.stage === 'fly') o.x -= o.fly * dt;
  }
  function ahead() {
    const X = cx() + 20;
    let best = 1e9;
    for (const o of G.obs) {
      if (o.kind === 'gap' && o.b > X) best = Math.min(best, o.a - X);
      if (o.kind === 'thing' && o.def.role === 'obstacle' && o.right > X) best = Math.min(best, o.x + o.def.shape.extent.x0 * o.sc - X);
    }
    return best;
  }

  // ---- building the line for this frame ----
  function heroItem() {
    let P = hero.play(null, G.animT * HM.fps);
    if (G.mix > 0.001) P = blendPose(P, hero.mix(G.dead ? HM.fallen : HM.air, G.dead ? HM.fallen : HM.air, 0), G.mix);
    const X = cx(), hy = x => G.hostY(x) ?? G.py;
    const body = G.grounded && !G.dead || (G.dead && G.dead !== 'fall' && G.grounded)
      ? P.line.map(p => [X + p[0], lerp(hy(X + p[0]), G.py, clamp(p[1] / 12, 0, 1)) + p[1], p[2]])
      : P.line.map(p => [X + p[0], G.py + p[1], p[2]]);
    const headUp = -G.lag + (G.dead ? G.deadT * 90 : 0);
    const acc = {};
    for (const [id, a] of Object.entries(P.acc)) {
      const isHead = id !== 'dome';
      if (!isHead && (!G.grounded || Math.max(...a.map(p => p[1])) < 1.5)) continue; // a fold lying flat is just the ground
      let pts = isHead ? a.map(p => [X + p[0], G.py + p[1] + headUp])
        : a.map(p => [X + p[0], (G.grounded ? lerp(hy(X + p[0]), G.py, clamp(p[1] / 12, 0, 1)) : G.py) + p[1]]);
      if (id === 'head' && G.dead) { const c = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length], r = G.deadT * 1.2; pts = pts.map(p => [c[0] + (p[0] - c[0]) * Math.cos(r) - (p[1] - c[1]) * Math.sin(r), c[1] + (p[0] - c[0]) * Math.sin(r) + (p[1] - c[1]) * Math.cos(r)]); }
      if (G.dead && (id === 'antenna' || id === 'eye')) continue;
      acc[id] = pts;
    }
    const lift = Math.max(0, G.py - (G.hostY(X) ?? 0));
    return { id: 'hero', role: 'elastic', grounded: G.grounded && G.dead !== 'fall', body, acc, spread: lift * 0.35, cx: X };
  }
  function items() {
    const out = [], gaps = [];
    for (const o of G.obs) {
      if (o.kind === 'gap') { gaps.push({ a: o.a, b: o.b }); continue; }
      if (o.kind === 'ripple') {
        const amp = 5 * Math.exp(-o.age * 6) * Math.cos(o.age * 30), pts = [];
        for (let u = -16; u <= 16; u += 2) pts.push([u, amp * Math.cos(u * Math.PI / 32) ** 2, 0]);
        out.push({ id: o.id, role: 'thing', x: o.x, pts, yield: true, solid: false });
        continue;
      }
      const S = o.def.shape;
      if (o.kind === 'flyer') {
        if (o.stage === 'wait') continue;
        o.beat = (o.beat || 0) + (Math.abs(o.x - cx()) < 140 ? 2.2 : 1) * (o.def.fps || 9) / 60; // beats faster right overhead
        const P = S.play(null, o.beat + o.ph), b = P.line[0];
        if (o.stage === 'rise') {
          const rel = { line: P.line.map(p => [p[0] - b[0], p[1] - b[1], p[2]]), acc: {} };
          out.push({ id: o.id, role: 'thing', x: o.x, pts: risePose(rel, o.st / 0.45, S.extent.y1 - S.extent.y0).line });
        } else if (o.stage === 'lift') {
          const h = ease(clamp(o.st / 0.55, 0, 1)) * (o.alt + b[1]), g0 = G.hostY(o.x) ?? 0;
          out.push({ id: o.id, role: 'elastic', grounded: h < 2, body: P.line.map(p => [o.x + p[0] - b[0], g0 + h + p[1] - b[1], p[2]]), spread: 0, cx: o.x });
        } else {
          const y = o.alt + Math.sin(G.t * 2.3 + o.ph) * 4;
          out.push({ id: o.id, role: 'loop', pts: P.line.map(p => [o.x + p[0] - b[0], y + p[1], p[2]]) });
        }
        continue;
      }
      let P = o.def.sequence || S.keys.length > 1 ? S.play(o.def.sequence, G.t * (o.def.fps || 1) + o.ph) : S.mix(0, 0, 0);
      P = scalePose(P, o.sc);
      if (o.def.enter === 'rise') P = risePose(P, o.age / 0.8, (S.extent.y1) * o.sc);
      out.push({ id: o.id, role: o.def.role === 'terrain' ? 'terrain' : 'thing', x: o.x, pts: P.line, acc: P.acc,
        yield: o.def.role === 'decor', solid: o.def.role !== 'decor' });
    }
    out.push(heroItem());
    return { items: out, gaps };
  }
  function build() {
    const { items: its, gaps } = items();
    G.world = compose({ x0: G.dist - 20, x1: G.dist + W / k + 20, gaps, items: its, wobble });
    G.hostY = G.world.hostY;
    if (G.state === 'play' && !G.dead && demo && G.world.crossings().length) G.crossings++;
    if (G.state === 'play' && !G.dead) {
      const hit = G.world.hit('hero');
      if (hit) { const o = G.obs.find(q => q.id === hit); die(o?.def?.name === 'shark' ? 'bite' : o?.kind === 'flyer' ? 'bird' : 'bump'); }
    }
  }

  // ---- drawing ----
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c8c8c8'; ctx.lineWidth = 2.7 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const view = { sx: x => (x - G.dist) * k, sy: y => base - y * k };
    drawWorld(ctx, G.world, view, { t: G.t });
    if (G.dead) {
      const hd = G.world.accents.find(a => a.id === 'hero' && a.name === 'head');
      if (hd) { const c = hd.pts.reduce((s, p) => [s[0] + p[0] / hd.pts.length, s[1] + p[1] / hd.pts.length], [0, 0]); bubble(view.sx(c[0]) + 110 * k, view.sy(c[1]) + 10 * k); }
    }
  }
  // the speech balloon is one line too: from the tip of its tail, one way runs up the tail and round the
  // outline, the other runs up the other side of the tail and swoops inside into the scribble. On a fall the
  // pen draws it out of the tip, both ways at once.
  function balloon() {
    const E = th => [58 * Math.cos(th), 32 * Math.sin(th)], deg = Math.PI / 180;
    const tip = [-40, 54], aL = Math.acos(-22 / 58), aR = Math.acos(-8 / 58);
    const A = [[...tip, 1]];
    for (let i = 0, n = 64; i <= n; i++) { const p = E(aL + (2 * Math.PI - (aL - aR)) * i / n); A.push([p[0], p[1], i === 0 ? 1 : 0]); }
    const B = [[...tip, 1], [...E(aR), 1]];
    const sc = []; let x0 = -40, y0 = 0;
    G.scribble.forEach(([dy, h], i) => { const x = -40 + i * 10.5, c1 = [x + 2.6, -15 * h], c2 = [x + 7.9, 13 * h + dy * 5], e = [x + 10.5, dy * 3];
      for (let j = 1; j <= 6; j++) { const t = j / 6, u = 1 - t; sc.push([u*u*u*x0 + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t*t*t*e[0], u*u*u*y0 + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t*t*t*e[1], 0]); }
      x0 = e[0]; y0 = e[1]; });
    const end = sc[sc.length - 1], r = B[1];
    for (let j = 1; j < 10; j++) { const t = j / 10, u = 1 - t; B.push([u*u*r[0] + 2*u*t*14 + t*t*end[0], u*u*r[1] + 2*u*t*18 + t*t*end[1], 0]); }
    sc.reverse().forEach(p => B.push(p)); B.push([-40, 0, 0]);
    return [A, B];
  }
  function bubble(x, y) {
    const u = ease(clamp(G.deadT * 3, 0, 1));
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineWidth = 2.7;
    ctx.beginPath();
    for (const S of balloon()) {
      const n = Math.max(2, Math.round(S.length * u)), P = drift(S.slice(0, n).map(p => [p[0], p[1], 'balloon', p[2]]), G.t, 0.9, () => false);
      P[0] = [S[0][0], S[0][1], 'balloon', 1];
      path(ctx, P);
    }
    ctx.stroke(); ctx.restore();
  }

  let last = performance.now(), running = true;
  function frame(now) {
    if (!running) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    update(dt); build(); draw();
    on.score?.(G.state === 'menu' ? 0 : Math.floor(G.dist / 40));
    requestAnimationFrame(frame);
  }
  reset(); build(); requestAnimationFrame(frame);

  return {
    G, ahead,
    start() { reset(); G.state = 'play'; },
    press() { G.held = true; jump(); },
    release() { G.held = false; },
    stop() { running = false; },
    put(name, dx, extra = {}) { G.nextAt = 1e9; const d = byName(name) || { name: 'gap', role: 'gap', width: [60, 60] }; const o = make(d, cx() + dx); Object.assign(o, extra); if (o.kind === 'thing') o.right = o.x + d.shape.extent.x1 * o.sc; G.obs.push(o); return o.id; },
    clear() { G.obs = []; G.nextAt = 1e9; },
    world: () => G.world
  };
}
