/* The part of the 3D view every table shares: camera, lamps, sparks, the ball, the glass and the glow.
   Reads the game's state, never changes it. Table x,y become X,Z; height is Y. */
(function (root) {
'use strict';
const OX = Engine.W / 2, OZ = Engine.H / 2, V = (x, y, h = 0) => new THREE.Vector3(x - OX, h, y - OZ);

function merge(list) {
  const pos = [], nor = [], uv = [], flat = list.every(g => g.attributes.uv);
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); if (flat) uv.push(...g.attributes.uv.array); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (flat) m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return m;
}
// upright strip along a line of points
function rail(pts, r, h, y0 = 0) {
  const out = [];
  pts.forEach((p, i) => {
    out.push(new THREE.CylinderGeometry(r, r, h, 10).translate(p[0] - OX, y0 + h / 2, p[1] - OZ));
    if (!i) return; const q = pts[i - 1], dx = p[0] - q[0], dz = p[1] - q[1];
    out.push(new THREE.BoxGeometry(Math.hypot(dx, dz), h, r * 2).rotateY(-Math.atan2(dz, dx)).translate((p[0] + q[0]) / 2 - OX, y0 + h / 2, (p[1] + q[1]) / 2 - OZ));
  });
  return out;
}
// round band along a line of points, like a rubber ring
function band(pts, r, h) {
  const out = [];
  pts.forEach((p, i) => {
    out.push(new THREE.SphereGeometry(r, 10, 8).translate(p[0] - OX, h, p[1] - OZ));
    if (!i) return; const q = pts[i - 1], dx = p[0] - q[0], dz = p[1] - q[1];
    out.push(new THREE.CylinderGeometry(r, r, Math.hypot(dx, dz), 10).rotateZ(Math.PI / 2).rotateY(-Math.atan2(dz, dx)).translate((p[0] + q[0]) / 2 - OX, h, (p[1] + q[1]) / 2 - OZ));
  });
  return out;
}
function slab(pts, h, y0 = 0, bevel = 0) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] - OX, OZ - p[1])));
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, y0, 0);
}

// a tube that follows a rail, to one side of it and a little higher
function along(L, side, up, from, to, r, n = 110) {
  const pts = L.pts.filter((p, i) => p[3] >= from && p[3] <= to && (i % 3 === 0 || i === L.pts.length - 1)).map(p => { const q = Engine.onRail(L, Math.max(.1, Math.min(L.len - .1, p[3]))); return V(q.x - q.dy * side, q.y + q.dx * side, q.h + up); });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 8);
}
// the plastic channel under a rail, from its mouth up to length `to`; w: half its width at the mouth
function trough(L, to, w = 22, wall = 19) {
  const n = L.pts.findIndex(p => p[3] >= to), pos = [], ix = [], last = n < 0 ? L.pts.length - 1 : n;
  for (let i = 0; i <= last; i++) { const q = Engine.onRail(L, Math.max(.1, L.pts[i][3])), nx = -q.dy, ny = q.dx, k = 22 + (w - 22) * Math.max(0, 1 - L.pts[i][3] / 60); for (const [s, u] of [[-k, wall], [2 - k, 1], [k - 2, 1], [k, wall]]) pos.push(q.x + nx * s - OX, q.h + u, q.y + ny * s - OZ); if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = i * 4 + j; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// two wires to roll on, two to keep the ball in, and hoops to hold them
function wires(L, from, end) {
  const out = [[-9, .6], [9, .6], [-15.5, 15], [15.5, 15]].map(([s, u]) => along(L, s, u, from, end, 1.45));
  for (let d = from + 20; d < end - 6; d += 58) { const q = Engine.onRail(L, d); out.push(new THREE.TorusGeometry(17, 1.4, 6, 18, Math.PI).rotateZ(Math.PI).rotateY(Math.atan2(q.dx, q.dy)).translate(q.x - OX, q.h + 14, q.y - OZ)); }
  return out;
}

class Stage {
  // each table brings: kit { T, Art, Room, Toys, panel size }, build(), animate(), and the look of its light
  style() { return { trail: '#fff', trailHot: '#ff7a2a', glass: .035, expose: 1.3, lacquer: 1.5, metal: 1, lit: [1.45, 1.4, 1.25], fog: 0, focus: [[240, 210], [540, 210], [240, 580], [540, 580]], focusFrom: -.3, bloom: .7,
    env: [['#cdb9a2', .75, 20, 12, 20, 0, 5, 0], ['#fff4dc', 9, 5, .1, 1.2, -2, 8, -2], ['#fff4dc', 7, 1, .1, 6, 4, 8, 1], ['#ff7a4a', 1.6, 8, 4, .1, 0, 4, -9]] }; }
  constructor(r, calm) {
    this.r = r; this.calm = calm; this.look = { ...Stage.prototype.style(), ...this.style() }; this.loud = false; this.shake = { x: 0, z: 0, vx: 0, vz: 0 }; this.ratio = r.getPixelRatio();
    this.scene = new THREE.Scene(); this.table = new THREE.Group(); this.scene.add(this.table);
    this.camera = new THREE.PerspectiveCamera(30, 1, 40, 12000);
    this.max = r.capabilities.getMaxAnisotropy(); const { Room, Toys } = this.kit;
    this.wear = Real.wearTile(); this.build(); this.common(); this.balls = []; this.level = {}; this.room = new Room(this); this.effects();
    this.shots = {}; this.shot = 'room'; this.lean = { x: 0, z: 0 }; this.jolt = 0; this.bang = 0; this.follow = { s: 0, w: 1, x: 0 };
    this.steel = new Steel(this); this.steel.hide.push(this.mirror, this.sparks, this.room.dust); this.toys = new Toys(this); this.post = new Post(r); this.post.strength = this.look.bloom; this.post.expose = this.look.expose; this.post.photo = !!this.look.photo;
    this.gloss = new Real.Gloss(this, this.lacquer.material); this.gloss.k = this.look.lacquer; this.gloss.hide.push(this.lacquer, this.lit, this.halo, this.mirror, this.sparks, this.room.dust); this.portrait();
  }
  tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, this.max); return t; }
  // wear: how used it looks, see real.js
  mat(color, { wear, ...o } = {}) { return Real.worn(new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: 0, envMapIntensity: o.metalness ? .85 : .22, ...o }), this.wear, { ...(o.metalness ? { grime: .3, scratch: .1 } : {}), ...wear }); }
  // what shiny things reflect is the finished table itself, photographed once from just above it
  portrait() {
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(12, 9000, rt); cam.position.set(20, 150, 60); cam.children.forEach(c => c.layers.enable(1)); this.scene.add(cam); const off = [this.mirror, this.sparks, this.lit, this.halo], was = off.map(o => o.visible); off.forEach(o => { o.visible = false; }); this.scene.updateMatrixWorld(true); cam.update(this.r, this.scene); off.forEach((o, i) => { o.visible = was[i]; });
    this.scene.remove(cam); const p = new THREE.PMREMGenerator(this.r), t = p.fromCubemap(rt.texture); p.dispose(); rt.dispose(); this.envTarget.dispose(); this.envTarget = t; this.scene.environment = t.texture;
  }
  // on every table: a safety pin at the end of each outlane, and a spring on the plunger
  common() {
    const steel = this.metal, red = this.mat('#b8161c', { roughness: .55 }), coil = (r, len, turns, w) => { const n = turns * 14; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => new THREE.Vector3(Math.cos(i / 14 * 6.2832) * r, Math.sin(i / 14 * 6.2832) * r, i / (n - 1) * len))), n * 3, w, 6); };
    this.pins = [0, 1].map(i => { const g = new THREE.Group(), top = Engine.PIN.y + Engine.R; g.position.copy(V(i ? Engine.mx(Engine.PIN.x) : Engine.PIN.x, top, 13)); this.table.add(g); this.add([new THREE.CylinderGeometry(3.4, 3.4, 128, 14).rotateX(Math.PI / 2).translate(0, 0, 68), new THREE.CylinderGeometry(8, 8, 3, 20).rotateX(Math.PI / 2).translate(0, 0, 11), coil(6.4, 74, 11, 1.05).translate(0, 0, 13)], steel, { to: g }); const tip = this.add([new THREE.CylinderGeometry(6.4, 6.4, 8, 20).rotateX(Math.PI / 2).translate(0, 0, 5.5), new THREE.SphereGeometry(6.4, 20, 10).scale(1, 1, .35).translate(0, 0, 1.8)], red, { to: g }); return { g, tip, z: top - OZ, out: 1, k: 0 }; });
    if (!this.spring) { this.spring = this.add(coil(7, 56, 9, 1.1).rotateY(Math.PI), steel); this.spring.position.copy(V(517, 1080, 14)); }
  }
  add(geo, mat, o = {}) {
    const m = new THREE.Mesh(Array.isArray(geo) ? merge(geo) : geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; (o.to || this.table).add(m); return m;
  }
  // when another table takes its place: give all the graphics memory back
  dispose() {
    const seen = new Set(), drop = o => { if (o && o.dispose && !seen.has(o)) { seen.add(o); o.dispose(); } };
    this.scene.traverse(o => {
      drop(o.geometry); if (o.isLight) drop(o);
      for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) drop(v); for (const u of Object.values(m.uniforms || {})) if (u.value && u.value.isTexture) drop(u.value); drop(m); }
    });
    Object.values(this.popTex).forEach(drop); drop(this.trailGeo); drop(this.trailMat); drop(this.envTarget); drop(this.wear); this.gloss.dispose(); this.steel.dispose(); this.post.dispose(); this.r.renderLists.dispose();
  }

  // what the steel reflects: a warm room, lamps overhead, the playfield below
  environment(field, look = this.look.env) {
    const s = new THREE.Scene(), box = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    look.forEach(b => box(...b));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(9, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: field })); f.position.y = -.9; s.add(f);
    const p = new THREE.PMREMGenerator(this.r); this.envTarget = p.fromScene(s, .01); this.scene.environment = this.envTarget.texture; s.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); p.dispose();
  }

  lampMesh(on) {
    const { T } = this.kit, L = this.kit.Art.lamps, pos = [], uv = [], guv = [], gpos = [], idx = [];
    L.forEach((l, i) => {
      const r = l.size || (l.arrow ? 28 : l.r + 5), k = l.pill ? 46 : l.r * 3.4;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = l.x + sx * r, y = l.y + sy * r; pos.push(x - OX, .6, y - OZ); uv.push(x / T.W, 1 - y / T.H);
        gpos.push(l.x + sx * k - OX, 1.2, l.y + sy * k - OZ); guv.push((sx + 1) / 2, (sy + 1) / 2);
      }
      idx.push(...[0, 2, 1, 0, 3, 2].map(n => n + i * 4));
    });
    const make = (p, u, map, blend) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(L.length * 16), 4)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.tex(map), vertexColors: true, transparent: true, depthWrite: false, blending: blend })); this.table.add(m); return m;
    };
    this.lit = make(pos, uv, on, THREE.NormalBlending); this.halo = make(gpos, guv, Paint.glow(), THREE.AdditiveBlending);
    this.lampColor = L.map(l => new THREE.Color(l.color));
  }

  makePanel() { this.panel = new this.kit.Art.Panel(); this.panelTex = this.tex(this.panel.canvas); this.panelTex.generateMipmaps = false; this.panelTex.minFilter = THREE.LinearFilter; }
  // the glass over the table shows the backglass upside down, just as a real one does
  reflect(list) {
    const m = this.mirror = new THREE.Group(); m.scale.y = -1; m.position.y = 100; this.table.add(m); const inner = this.mirrorBack = new THREE.Group(); m.add(inner); inner.position.copy(this.back.position); this.shine = 0;
    for (const [w, h, y, map] of list) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: this.look.glass, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); q.position.set(0, y, 0); q.renderOrder = 20; inner.add(q); }
  }

  effects() {
    const n = this.nSpark = 140, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-9999), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.sparks = new THREE.Points(g, new THREE.PointsMaterial({ map: this.tex(Paint.glow()), size: 17, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.sparks.frustumCulled = false; this.table.add(this.sparks);
    this.spark = Array.from({ length: n }, () => ({ l: 0 })); this.nextSpark = 0; this.pops = []; this.popTex = {};
    const t = new THREE.BufferGeometry(), N = 14; t.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); t.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 8), 4));
    const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); t.setIndex(ix);
    this.trailGeo = t; this.trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); this.trails = [];
  }
  burst(x, y, h, n, colors, speed) {
    if (this.calm) return;
    for (let i = 0; i < n; i++) { const s = this.spark[this.nextSpark = (this.nextSpark + 1) % this.nSpark], a = Math.random() * 6.283, v = speed * (.4 + Math.random() * .8); Object.assign(s, { l: 1, k: 1.6 + Math.random() * 1.8, x: x - OX, y: h, z: y - OZ, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 90 + Math.random() * 260, c: new THREE.Color(colors[i % colors.length]) }); }
  }
  pop(n, x, y) {
    const key = n.toLocaleString('en'); let map = this.popTex[key];
    if (!map) { const [c, g] = Paint.canvas(384, 128); this.popText(g, key, n >= 10000); map = this.popTex[key] = this.tex(c); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false })), k = n >= 10000 ? 66 : 36; s.scale.set(k * 3, k, 1); s.position.copy(V(Math.max(90, Math.min(430, x)), y, 60)); s.renderOrder = 30; s.userData.l = 1; this.table.add(s); this.pops.push(s);
    if (this.pops.length > 7) { const o = this.pops.shift(); this.table.remove(o); o.material.dispose(); }
  }
  moveEffects(game, dt) {
    const p = this.sparks.geometry.attributes.position, c = this.sparks.geometry.attributes.color;
    this.spark.forEach((s, i) => { if (s.l <= 0) return; s.l -= dt * s.k; s.vy -= 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < 3) { s.y = 3; s.vy *= -.4; } const l = Math.max(0, s.l); p.setXYZ(i, s.x, l ? s.y : -9999, s.z); c.setXYZ(i, s.c.r * l, s.c.g * l, s.c.b * l); }); p.needsUpdate = c.needsUpdate = true;
    this.pops = this.pops.filter(s => { s.userData.l -= dt / 1.1; s.position.y += dt * 70; s.material.opacity = Math.min(1, s.userData.l * 2.5); if (s.userData.l > 0) return true; this.table.remove(s); s.material.dispose(); return false; });
    // a streak of light behind each ball, longer the faster it goes
    game.balls.forEach((b, i) => {
      let t = this.trails[i]; if (!t) { t = this.trails[i] = { pts: [], m: new THREE.Mesh(this.trailGeo.clone(), this.trailMat) }; t.m.frustumCulled = false; t.m.renderOrder = 3; this.table.add(t.m); this.steel.hide.push(t.m); this.gloss.hide.push(t.m); }
      const q = t.pts; if (q.length && Math.hypot(q[0].x - b.x, q[0].y - b.y) > 260) q.length = 0; q.unshift({ x: b.x, y: b.y }); q.length = Math.min(14, q.length); t.m.visible = !b.held && !this.calm; this.trailMat.color.set(game.multiball ? this.look.trailHot : this.look.trail).multiplyScalar(game.multiball ? 3 : 1);
      const a = t.m.geometry.attributes.position, k = t.m.geometry.attributes.color;
      for (let j = 0; j < 14; j++) { const u = q[Math.min(j, q.length - 1)], v = q[Math.min(j + 1, q.length - 1)] || u, dx = u.x - v.x, dy = u.y - v.y, l = Math.hypot(dx, dy) || 1, w = 11 * (1 - j / 14), f = Math.min(.3, l / 90) * (1 - j / 13); a.setXYZ(j * 2, u.x - OX - dy / l * w, 9 + (b.h || 0), u.y - OZ + dx / l * w); a.setXYZ(j * 2 + 1, u.x - OX + dy / l * w, 9 + (b.h || 0), u.y - OZ - dx / l * w); k.setXYZW(j * 2, 1, .9, .7, f); k.setXYZW(j * 2 + 1, 1, .9, .7, f); }
      a.needsUpdate = k.needsUpdate = true;
    });
    for (let i = game.balls.length; i < this.trails.length; i++) { this.trails[i].m.visible = false; this.trails[i].pts.length = 0; }
  }

  /* ----- camera ----- */
  // the closest viewpoint at this angle that keeps every point between the margins
  frame(pts, el, az, fov, top, bottom, stick) {
    const cam = this.probe || (this.probe = new THREE.PerspectiveCamera()), W = this.w, H = this.h; cam.fov = fov; cam.aspect = W / H; cam.near = 10; cam.far = 20000; cam.updateProjectionMatrix();
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), mid = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length), t1 = 1 - 2 * top / H, b1 = -1 + 2 * bottom / H, tan = Math.tan(fov * Math.PI / 360), R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3();
    const look = d => { cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(R, U, F); const p = pts.map(v => v.clone().project(cam)), X = p.map(v => v.x), Y = p.map(v => v.y); return { l: Math.min(...X), r: Math.max(...X), t: Math.max(...Y), b: Math.min(...Y) }; };
    let lo = 500, hi = 9000, best = null;
    for (let i = 0; i < 24; i++) {
      const d = (lo + hi) / 2; let q = look(d);
      for (let j = 0; j < 6; j++) { mid.addScaledVector(U, (stick === 'b' ? q.b - b1 : stick === 't' ? q.t - t1 : (q.t + q.b) / 2 - (t1 + b1) / 2) * d * tan).addScaledVector(R, (q.l + q.r) / 2 * d * tan * cam.aspect); q = look(d); }
      if (q.r - q.l < 1.97 && q.t - q.b < t1 - b1) { hi = d; best = { pos: cam.position.clone(), mid: mid.clone(), fov, d }; } else lo = d;
    }
    return best || { pos: cam.position.clone(), mid: mid.clone(), fov, d: hi };
  }
  // pad: pixels to keep clear. hud: height of the score display used when the backglass is out of sight
  resize(w, h, pad, wide) {
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.post.size(); this.gloss.size(this.post.w, this.post.h); const tall = Math.max(0, Math.min(1, (h / w - .8) / 1.1)), rad = Math.PI / 180, P = (x, y, z) => new THREE.Vector3(x, y, z);
    this.back.rotation.x = this.look.tilt ?? -.3 - .24 * tall; this.mirrorBack.rotation.x = this.back.rotation.x; this.table.position.set(0, 0, 0); this.table.updateMatrixWorld(true);
    const both = f => [f(-1), f(1)], onBack = (y, z = 6) => both(s => P(s * 316, y, z).applyMatrix4(this.back.matrixWorld));
    const front = [...both(s => P(s * 312, 48, OZ + 60))], field = [...front, ...both(s => P(s * 290, 34, -OZ - 6))], el = (52 + 9 * tall) * rad, fov = 40 - 8 * tall;
    const all = this.frame([...front, ...onBack(480), ...onBack(480, -92)], (52 + 11 * tall) * rad, 0, 32, pad.top, pad.bottom), near = this.frame(field, el, 0, fov, wide ? 12 : pad.hud, pad.bottom), withBack = [480, 132].map(y => this.frame([...field, ...onBack(y)], el, 0, fov, pad.top, pad.bottom));
    // a tall window has room for the backglass, or at least its score reels, at little cost
    // the close-up: a window on the lower and one on the upper part of the table, and the camera slides between them
    const cw = 268 - 84 * tall, box = (y0, y1, wn, wf) => [...both(s => P(s * wn, 6, y1 - OZ)), ...both(s => P(s * wf, 6, y0 - OZ))], ptop = wide ? 6 : pad.hud, f2 = 44 - 6 * tall;
    this.low = this.frame(box(345 - 50 * tall, 1078, cw, cw), (45 + 11 * tall) * rad, 0, f2, ptop, Math.max(4, pad.bottom - 6), 'b'); this.high = this.frame(box(-4, 735 + 60 * tall, cw, cw), (51 + 9 * tall) * rad, 0, f2, ptop, pad.bottom, 't'); this.full = near; this.close = .16 + .32 * tall;
    // at the plunger: close by, over your right hand
    this.hand = this.frame([[372 - 40 * tall, 690], [552, 690], [372 - 40 * tall, 1192], [552, 1192]].map(([x, y]) => V(x, y, y > 1100 ? 14 : 6)), (40 + 10 * tall) * rad, -.16, 38, wide ? 14 : pad.hud, 10);
    this.shots = { whole: all, play: withBack.find((s, i) => s.d <= near.d * (i ? 1.22 : 1.1)) || near,
      room: this.frame([...both(s => P(s * 330, -940, 580)), ...onBack(480)], 25 * rad, -.34, 40, pad.top + h * .12, Math.min(h * .4, pad.sheet)),
      glass: this.frame([...onBack(490), ...onBack(-40), ...both(s => P(s * 330, 30, -330))], 24 * rad, 0, 36, pad.top, pad.bottom + h * .06),
      over: this.frame([...onBack(490), ...onBack(-10)], 22 * rad, 0, 36, pad.top, pad.over),
      focus: this.frame(this.look.focus.map(([x, y]) => V(x, y)), 38 * rad, this.look.focusFrom, 40, pad.top, pad.bottom) };
    this.cam = null; this.tween = null;
  }
  // where the close-up looks: after the ball, a little ahead of it, and wider when there is more than one
  chase(game, mode, dt) {
    const f = this.follow, B = game.balls.filter(b => !b.held), ease = k => 1 - Math.exp(-dt * k); let s = f.s, w = 0, x = 0;
    if (B.length) {
      const b = B.reduce((a, c) => (c.y > a.y ? c : a)), y = b.y + Math.max(-150, Math.min(240, b.vy * .16)), u = Math.max(0, Math.min(1, (y - 290) / 370)); s = 1 - u * u * (3 - 2 * u); x = Math.min(490, b.x) - OX;
      const ys = B.map(c => c.y); w = Math.max(0, Math.min(1, (Math.max(...ys) - Math.min(...ys) - 230) / 320)); if (b.x > 497 && b.y > 700) { w = .85; s = .3; x = 0; }
    }
    if (mode === 1 || this.calm) w = 1;
    f.s += (s - f.s) * ease(4.6); f.w += (w - f.w) * ease(2.6); f.x += (x - f.x) * ease(3.4);
    const lane = game.state === 'play' && game.laneBall(), at = lane && !lane.auto && B.length === 1 ? 1 : 0; f.hand = (f.hand || 0) + (at - (f.hand || 0)) * ease(at ? 3 : 6.5);
    const mix = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), mid: a.mid.clone().lerp(b.mid, k), fov: a.fov + (b.fov - a.fov) * k }), q = mix(mix(this.low, this.high, f.s), mode === 1 ? this.shots.play : this.full, f.w), k = f.x * this.close * (1 - f.w);
    q.pos.x += k * 1.25; q.mid.x += k; const e = f.hand; return e > .002 ? mix(q, this.hand, e * e * (3 - 2 * e)) : q;
  }
  // where the plunger's knob is on the screen, in pixels
  knobAt() { const p = this.knob.getWorldPosition(new THREE.Vector3()).project(this.camera); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, r: 26 * this.camera.projectionMatrix.elements[5] * this.h / 2 / Math.max(1, this.camera.position.distanceTo(this.knob.getWorldPosition(new THREE.Vector3()))) }; }
  // which view, given what is going on
  choose(game, mode, dt) {
    this.glance = Math.max(0, (this.glance || 0) - dt);
    if (game.state === 'attract') return 'room';
    if (game.state === 'over') return 'over';
    if (game.state === 'bonus' && !game.tilted) return 'glass';
    if (this.glance > 0 && !this.calm) return 'focus';
    return mode === 2 ? 'whole' : 'play';
  }
  moveCamera(game, mode, dt, t) {
    const name = this.choose(game, mode, dt), to = name === 'play' ? this.chase(game, mode, dt) : this.shots[name];
    if (!this.cam && this.look.enter && !this.entered && !this.calm && name === 'room') { const e = this.shots.enter; this.entered = true; this.cam = { pos: e.pos.clone(), mid: e.mid.clone(), fov: e.fov }; this.shot = 'enter'; }
    if (!this.cam) { this.cam = { pos: to.pos.clone(), mid: to.mid.clone(), fov: to.fov }; this.shot = name; }
    if (name !== this.shot) { this.tween = { pos: this.cam.pos.clone(), mid: this.cam.mid.clone(), fov: this.cam.fov, t: 0, d: this.calm ? .001 : this.shot === 'enter' ? this.look.enter : this.shot === 'room' ? 2 : name === 'glass' ? .9 : .7 }; this.shot = name; }
    const c = this.cam, w = this.tween;
    if (w) { w.t += dt / w.d; const u = Math.min(1, w.t), e = u * u * u * (u * (u * 6 - 15) + 10); c.pos.lerpVectors(w.pos, to.pos, e); c.mid.lerpVectors(w.mid, to.mid, e); c.fov = w.fov + (to.fov - w.fov) * e; if (u >= 1) this.tween = null; } else { c.pos.copy(to.pos); c.mid.copy(to.mid); c.fov = to.fov; }
    const cam = this.camera, k = 1 - Math.exp(-dt * 3.2), live = !this.calm && name === 'play' && game.balls.length; let bx = 0, bz = 0;
    if (live) { for (const b of game.balls) { bx += b.x - OX; bz += b.y - OZ; } bx /= game.balls.length; bz /= game.balls.length; }
    this.lean.x += (bx - this.lean.x) * k; this.lean.z += (bz - this.lean.z) * k;
    // lean with the ball, breathe a little, and feel the knocks
    this.jolt *= Math.exp(-dt * 14); const j = this.calm ? 0 : this.jolt, q = name === 'room' && !this.calm ? Math.sin(t * .16) * .16 : 0, off = c.pos.clone().sub(c.mid).applyAxisAngle(new THREE.Vector3(0, 1, 0), q);
    cam.position.copy(c.mid).add(off); cam.position.x += this.lean.x * .06 + Math.sin(t * 71) * j; cam.position.y += Math.sin(t * 89) * j - this.lean.z * .03; cam.position.z += this.lean.z * .05;
    // filmed from the hand: slow drift, a little tremor, a step now and then while walking
    let hx = 0, hy = 0; if (this.look.photo && !this.calm) { const s = (a, b, c) => Math.sin(t * a) + .6 * Math.sin(t * b + 1.7) + .35 * Math.sin(t * c + 4.1), walk = this.shot === 'room' && this.tween ? 1 : 0; cam.position.x += s(.53, 1.31, 3.7) * 3.4; cam.position.y += s(.47, 1.13, 4.3) * 2.8 + walk * Math.abs(Math.sin(t * 5.2)) * 16; hx = s(.61, 1.9, 5.3) * .0011; hy = s(.71, 2.3, 6.1) * .0011; }
    else if (!this.calm) { cam.position.x += Math.sin(t * .7) * 3; cam.position.y += Math.sin(t * .9) * 3; }
    cam.fov = c.fov; cam.aspect = this.w / this.h; cam.updateProjectionMatrix(); cam.lookAt(c.mid.x + this.lean.x * .035, c.mid.y, c.mid.z + this.lean.z * .02); if (hx) { cam.rotateX(hx); cam.rotateY(hy); cam.rotateZ(hy * .6); }
    if (this.post.photo) this.post.focus = cam.position.distanceTo(c.mid);
    cam.updateMatrixWorld(); const [pw, ph] = this.kit.panel, v = [-1, 1].map(s => new THREE.Vector3(s * (pw / 2 - 10), ph / 2, 0).applyMatrix4(this.score.matrixWorld).project(cam)); this.scoreInView = !(name === 'play' && mode === 0 && !this.calm) && v.every(p => Math.abs(p.x) < 1.02 && p.y < .97 && p.y > -1);
  }

  popText(g, s, big) { const { C } = this.kit.Art; Paint.text(g, s, 192, 68, s.length > 6 ? 72 : 80, big ? C.yellow : C.cream, { line: C.plum, lw: 18 }); }
  on(e) {
    if (e.type === 'score') this.pop(e.n, e.x, e.y);
    if (e.type === 'pin') { const p = this.pins[e.i]; p.k = 1; this.jolt += 3; this.burst(e.x, Engine.PIN.y + 6, 14, 14, ['#fff2d0', '#ffb040', '#ff5a2a'], 260); }
    if (e.type === 'plunge') this.snap = { a: -.22 * e.c, v: 0 };
    if (e.type === 'nudge') { this.shake.vx += e.dx * 260; this.shake.vz += e.dy * 260; }
  }
  heat() { return 0; }
  mood(dt, list) { for (const [l, v] of list) l.intensity += (v - l.intensity) * Math.min(1, dt * 4); }

  render(game, dt, message, best, mode) {
    const t = performance.now() / 1000;
    this.steel.update(game.balls, dt, this.heat(game));
    if (game.multiball && !this.calm) for (const b of game.balls) if (!b.held && Math.random() < dt * 34) this.burst(b.x, b.y, 14 + (b.h || 0), 1, this.kit.Art.embers, 60);
    game.flippers.forEach((f, i) => { this.flippers[i].rotation.y = f.sign < 0 ? Math.PI + f.th : -f.th; });
    // the plunger follows your hand, and shivers on its spring when you let go
    const sn = this.snap; if (sn) { sn.v += (-sn.a * 2600 - sn.v * 16) * dt; sn.a += sn.v * dt; if (Math.abs(sn.a) + Math.abs(sn.v) < .004) this.snap = null; }
    const pull = (game.pull + (sn && !game.pulling ? sn.a : 0)) * 46; this.plunger.position.z = 1014 - OZ + pull; this.knob.position.z = 1150 - OZ + pull; this.spring.scale.z = Math.min(1.1, 1 - pull / 58);
    this.pins.forEach((p, i) => { p.k *= Math.exp(-dt * 12); p.out += ((game.pins[i] ? 1 : 0) - p.out) * Math.min(1, dt * (game.pins[i] ? 5 : p.k > .3 ? 0 : 7)); p.g.position.z = p.z + (1 - p.out) * 98 - p.k * 16; });

    // lamps
    const state = game.lamps(); this.party = Math.max(0, (this.party || 0) - dt);
    const fast = 1 - Math.exp(-dt * 26), a = this.lit.geometry.attributes.color, h = this.halo.geometry.attributes.color;
    this.kit.Art.lamps.forEach((l, i) => {
      let v = state ? state[l.name] || 0 : this.calm ? .8 : Math.pow(Math.max(0, Math.sin(t * 2.4 - l.y * .012 + l.x * .004)), 2);
      if (this.party > 0 && !this.calm) v = Math.sin(t * 16 + i * 1.9) > 0 ? 1 : 0;
      const k = this.level[i] = (this.level[i] || 0) + (v - (this.level[i] || 0)) * fast, c = this.lampColor[i];
      for (let j = 0; j < 4; j++) { a.setXYZW(i * 4 + j, ...this.look.lit, k); h.setXYZW(i * 4 + j, c.r, c.g, c.b, k * (l.halo || .5)); }
    });
    a.needsUpdate = h.needsUpdate = true;
    // while the score is shown on screen, the backglass behind it dims
    const dim = this.scoreInView || this.shot !== 'play' ? 1 : .22; this.dim = (this.dim || 1) + (dim - (this.dim || 1)) * Math.min(1, dt * 5); this.glass.material.color.setScalar(game.tilted ? .35 : Math.max(.45, this.dim)); this.score.material.color.setScalar(this.dim);
    if (this.panel.update(dt, game.score, message, game.ball && game.state !== 'over' ? game.ball : 0, best, game, t)) this.panelTex.needsUpdate = true;

    this.animate(game, dt, t); this.room.update(t, dt, this.party > 0 || game.multiball, this.calm, this.shot === 'room' ? 1 : .6, game);
    this.shine += ((this.shot === 'room' || this.shot === 'focus' ? 0 : this.look.glass) - this.shine) * Math.min(1, dt * 2.5); this.mirrorBack.children.forEach(m => { m.material.opacity = this.shine; }); this.moveEffects(game, dt);

    // the cabinet rocks when nudged
    const s = this.shake; if (this.calm) s.vx = s.vz = 0;
    s.vx += (-s.x * 900 - s.vx * 22) * dt; s.vz += (-s.z * 900 - s.vz * 22) * dt; s.x += s.vx * dt; s.z += s.vz * dt; this.table.position.set(s.x, 0, s.z);

    this.bang *= Math.exp(-dt * 5); this.post.flash = this.calm ? 0 : this.bang * .07; this.toys.update(game, dt, this.party > 0);

    // slow device: give up sharpness first, then the finer light, before smoothness
    this.slow = (this.slow || 0) * .98 + (dt > .024 ? .02 : 0);
    if (this.slow > .6 && !this.fixed) {
      this.slow = 0;
      if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .5); this.r.setPixelRatio(this.ratio); this.r.setSize(this.w, this.h, false); this.post.size(); this.gloss.size(this.post.w, this.post.h); }
      else if (this.gloss.on) this.gloss.on = false; else if (this.post.fine) this.post.fine = false; else if (this.steel.live) this.steel.live = false; else if (this.sun.castShadow) this.sun.castShadow = false; else this.post.on = false;
    }
    this.moveCamera(game, mode, dt, t);
    this.post.lens += ((this.shot === 'room' ? 5200 : 30) - this.post.lens) * Math.min(1, dt * (this.shot === 'room' ? 9 : 2.4)); this.scene.updateMatrixWorld();
    this.steel.look(); this.gloss.render(this.scene, this.camera); this.post.render(this.scene, this.camera);
  }
}

// the machines next to the one you play, drawn small. Made once, because you may walk past them more often
const plain = () => { const [c, g] = Paint.canvas(512, 192); g.fillStyle = '#b8321f'; g.fillRect(0, 0, 512, 192); g.fillStyle = '#fbe9cd'; g.fillRect(0, 150, 512, 10); for (let i = 0; i < 5; i++) { Paint.star(g, 60 + i * 98, 78, 34 - i * 4, 5, .45); g.fill(); } return c; };
const minis = {}, MINI = { Comet: [[0, 322, 600, 105], p => p.update(9, 188420, '', 2, 0)], Orbit: [[139, 313, 322, 101], p => p.update(1, 0, '', 1, 1286500, null, 9)], Manor: [[139, 323, 322, 81], p => p.update(1, 412650, '', 0, 0, null, 1)] };
function mini(name) {
  if (minis[name]) return minis[name]; const A = root[name].Art, [at, show] = MINI[name], small = (c, w, h) => { const [d, g] = Paint.canvas(w, h); g.drawImage(c, 0, 0, w, h); return [d, g]; }, [glass, g] = small(A.backglass(), 600, 430), p = new A.Panel(); for (let i = 0; i < 16; i++) show(p);
  g.drawImage(p.canvas, ...at); return minis[name] = { glass, field: small(A.playfield().off, 540, 1080)[0], flank: A.flank ? small(A.flank(), 512, 192)[0] : plain(), door: small(A.door(), 330, 242)[0] };
}

root.Kit = { mini, Stage, V, OX, OZ, merge, rail, band, slab, along, trough, wires };
})(self);
