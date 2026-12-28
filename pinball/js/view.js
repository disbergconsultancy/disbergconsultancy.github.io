/* Comet Rodeo: the table in 3D. Reads the game's state, never changes it.
   Table x,y become X,Z; height is Y. */
(function (root) {
'use strict';
const T = Sim.TABLE, { C } = Art, OX = T.W / 2, OZ = T.H / 2;
const V = (x, y, h = 0) => new THREE.Vector3(x - OX, h, y - OZ);

function merge(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return m;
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

class View {
  constructor(canvas, calm) {
    this.calm = calm; this.shake = { x: 0, z: 0, vx: 0, vz: 0 };
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.ratio = Math.min(root.devicePixelRatio || 1, 2); r.setPixelRatio(this.ratio);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.table = new THREE.Group(); this.scene.add(this.table);
    this.camera = new THREE.PerspectiveCamera(30, 1, 40, 12000);
    this.max = r.capabilities.getMaxAnisotropy();
    this.build(); this.balls = []; this.level = {}; this.room = new Room(this); this.effects();
    this.shots = {}; this.shot = 'room'; this.lean = { x: 0, z: 0 }; this.jolt = 0; this.bang = 0; this.follow = { s: 0, w: 1, x: 0 };
    this.steel = new Steel(this); this.steel.hide.push(this.mirror, this.sparks, this.room.dust); this.toys = new Toys(this); this.post = new Post(r);
  }
  tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, this.max); return t; }
  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: 0, envMapIntensity: o.metalness ? .85 : .22, ...o }); }
  add(geo, mat, o = {}) {
    const m = new THREE.Mesh(Array.isArray(geo) ? merge(geo) : geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; (o.to || this.table).add(m); return m;
  }

  build() {
    const art = Art.playfield(), field = this.tex(art.off), S = this.scene;
    this.environment(field);
    // a dim room and one lamp over the table; the playfield also glows a little from its own bulbs
    this.sky = new THREE.HemisphereLight('#ffe2c4', '#5a2c52', .8); S.add(this.sky);
    const sun = new THREE.SpotLight('#ffe9c8', 1.75, 0, .62, .7, 0); sun.position.set(-260, 1250, -120); sun.target.position.set(0, 0, -20); sun.castShadow = true; this.sun = sun;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = 1.5; sun.shadow.camera.near = 500; sun.shadow.camera.far = 2300; S.add(sun, sun.target);
    this.flash = new THREE.PointLight('#ffb040', 0, 900, 1.2); this.flash.position.set(0, 230, 60); this.table.add(this.flash);

    const chrome = this.chrome = this.mat('#cdd2d6', { metalness: 1, roughness: .22 }), plum = this.mat(C.plum, { roughness: .75, envMapIntensity: .08 }), cream = this.mat(C.cream),
      white = this.mat('#fff8ea', { roughness: .7 }), red = this.mat(C.red, { roughness: .35 }), yellow = this.mat(C.yellow, { roughness: .35 }), wood = this.mat('#c9402c', { roughness: .4, emissive: '#c9402c', emissiveIntensity: .42 });

    const pf = this.add(new THREE.PlaneGeometry(T.W, T.H).rotateX(-Math.PI / 2), this.mat('#fff', { map: field, roughness: .55, envMapIntensity: .1, emissive: '#fff', emissiveMap: field, emissiveIntensity: .1 }), { cast: false }); pf.position.y = 0;

    // outside: walls, arch, cabinet
    const inner = [[14, 1090], ...T.arch, [536, 1090]];
    this.add(slab([[-16, 1090], [-16, -14], [556, -14], [556, 1090], ...inner.reverse()], 32), plum);
    this.add([new THREE.BoxGeometry(14, 60, 1130).translate(-OX - 23, 12, 0), new THREE.BoxGeometry(14, 60, 1130).translate(OX + 23, 12, 0)], wood);
    this.add([new THREE.BoxGeometry(20, 7, 1130).translate(-OX - 23, 45, 0), new THREE.BoxGeometry(20, 7, 1130).translate(OX + 23, 45, 0), ], chrome);
    this.add(new THREE.BoxGeometry(626, 9, 40).translate(0, 44, OZ + 42), this.mat('#8d959b', { metalness: 1, roughness: .48 }));
    this.add([new THREE.BoxGeometry(612, 430, 1150).translate(0, -230, 10)], wood);
    this.add([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => new THREE.BoxGeometry(36, 560, 36).translate(x * 282, -672, z * 545 + 10)), chrome);
    const badge = this.add(new THREE.PlaneGeometry(330, 242).translate(0, -190, OZ + 47), this.mat('#fff', { map: this.doorTex = this.tex(Art.door()), emissive: '#fff', emissiveMap: this.doorTex, emissiveIntensity: .5 })); badge.castShadow = false;

    // metalwork and rubber
    this.add([...rail(T.orbit, 2.5, 26), ...rail(T.guideL, 2.5, 22), ...rail(T.guideR, 2.5, 22), ...rail(T.saucerCup, 2.5, 26), ...rail(T.saucerSide, 2.5, 26), ...rail([[T.laneWall.x, T.laneWall.y0], [T.laneWall.x, 1080]], 3, 26)], chrome);
    this.add(T.dividers.flatMap(x => rail([[x, 108], [x, 150]], 3.4, 22)), cream);
    this.add(slab(T.bankBlock, 28), red); this.add(slab([[67, 336], [218, 389], [280, 414], [236, 420], [222, 394], [93, 440], [67, 417]], 1.5, 28.2), yellow);
    this.add(slab([...T.saucerCup.slice(0, 2), [438, 340], [476, 340], [495, 372]], 26), red);
    this.add(slab([[492, 406], [464, 446], [492, 540]], 26), red);
    const posts = [];
    for (const t of [T.slingL, T.slingR]) for (const p of t) posts.push(new THREE.CylinderGeometry(4, 4, 34, 12).translate(p[0] - OX, 17, p[1] - OZ));
    for (const g of [T.guideL, T.guideR]) posts.push(new THREE.CylinderGeometry(6, 6, 24, 14).translate(g[0][0] - OX, 12, g[0][1] - OZ));
    this.add(posts, white);

    // slingshots: rubber ring, a kicking side, and the plastic above
    this.slings = [T.slingL, T.slingR].map((t, i) => {
      this.add(band([t[0], t[1], t[2]], 3.6, 14), white);
      const a = t[0], b = t[2], m = this.add(band([a, b], 3.6, 14), white), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), s = i ? -1 : 1;
      m.userData = { nx: s * dy / l, ny: -s * dx / l, k: 0 };
      const g = slab(t, 2, 34, 0), xs = g.attributes.position, uv = [];
      for (let j = 0; j < xs.count; j++) { const x = xs.getX(j) + OX, y = xs.getZ(j) + OZ; uv.push((i ? 2 * T.CX - x : x) / 50 - 106 / 50, 1 - (y - 745) / 125); }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const p = this.add(g, this.mat('#fff', { map: this.tex(Art.slingArt()), roughness: .5, emissive: '#ffd27a', emissiveIntensity: 0 })); m.userData.plastic = p; return m;
    });

    // bumpers
    this.bumpers = T.bumpers.map((b, i) => {
      const g = new THREE.Group(); g.position.copy(V(b.x, b.y)); this.table.add(g);
      this.add(new THREE.CylinderGeometry(30, 32, 6, 32).translate(0, 5, 0), white, { to: g });
      this.add(new THREE.CylinderGeometry(20, 22, 34, 28).translate(0, 18, 0), cream, { to: g });
      const ring = this.add(new THREE.TorusGeometry(30, 2.6, 10, 40).rotateX(Math.PI / 2).translate(0, 27, 0), chrome, { to: g });
      const tx = this.tex(Art.capArt(i)), cap = this.add(new THREE.CylinderGeometry(30, 35, 9, 40).translate(0, 41, 0), [this.mat([C.red, C.yellow, '#35b7b5'][i], { emissive: '#ff9a3c', emissiveIntensity: 0, roughness: .25 }), this.mat('#fff', { map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0, roughness: .25 }), plum], { to: g });
      const light = new THREE.PointLight(['#ff6a4a', '#ffd35a', '#7ff0ea'][i], 0, 260, 1.4); light.position.set(0, 60, 0); g.add(light);
      return { ring, cap, light, k: 0 };
    });

    // targets
    const target = (d, w, map, side) => { const g = new THREE.Group(); g.position.copy(V(d.x + d.nx * 5, d.y + d.ny * 5)); g.rotation.y = Math.atan2(d.nx, d.ny); this.table.add(g); const s = this.mat(side); const m = this.add(new THREE.BoxGeometry(w, 27, 6).translate(0, 14, 0), [s, s, s, s, this.mat('#fff', { map: map = this.tex(map), roughness: .3, emissive: '#fff', emissiveMap: map, emissiveIntensity: .4 }), s], { to: g }); m.userData.k = 0; return m; };
    this.drops = T.dropFaces.map((d, i) => target(d, d.w - 2, Art.face('RODEO'[i], C.cream, C.red), C.cream));
    this.stands = T.standFaces.map((d, i) => target(d, 25, Art.bull([C.red, C.yellow, '#35b7b5'][i]), C.cream));
    this.stands.push(target({ x: 14, y: 586, nx: 1, ny: 0 }, 56, Art.bull(C.red), C.cream));

    // spinner, gates, lasso, rollovers
    this.spinner = this.add(new THREE.BoxGeometry(42, 30, 1.6), [chrome, chrome, chrome, chrome, ...[0, 1].map(() => this.mat('#fff', { map: this.tex(Art.spinnerArt()), roughness: .3 }))]); this.spinner.position.copy(V(39, T.spinner.y, 24));
    this.add([new THREE.CylinderGeometry(1.3, 1.3, 52, 8).rotateZ(Math.PI / 2).translate(39 - OX, 24, T.spinner.y - OZ)], chrome);
    this.add([T.gateLeft, T.gateRight].flatMap(g => [...band([g.a, g.b], 1.4, 24), ...band([g.a, g.b], 1.2, 13)]), chrome);
    this.add(new THREE.CircleGeometry(19, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#180619' }), { cast: false }).position.copy(V(T.saucer.x, T.saucer.y, .5));
    this.add(new THREE.TorusGeometry(19, 2, 8, 36).rotateX(Math.PI / 2), yellow).position.copy(V(T.saucer.x, T.saucer.y, 1.5));
    this.add([...T.lanes.map(l => [l.x, l.y]), [36, 815], [82, 815], [424, 815], [470, 815]].flatMap(([x, y]) => band([[x, y - 9], [x, y + 9]], 1.3, 2)), chrome);

    // flippers
    const F = T.flipper, fs = new THREE.Shape(), off = Math.asin((F.r1 - F.r2) / F.len);
    fs.absarc(0, 0, F.r1, Math.PI / 2 - off, Math.PI * 1.5 + off, false); fs.absarc(F.len, 0, F.r2, -Math.PI / 2 + off, Math.PI / 2 - off, false);
    const up = (h, y) => new THREE.ExtrudeGeometry(fs, { depth: h, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, y, 0);
    this.flippers = [0, 1].map(i => {
      const g = new THREE.Group(); g.position.copy(V(i ? F.xr : F.xl, F.y)); this.table.add(g);
      this.add(up(13, 6), red, { to: g }); const top = this.add(up(9, 17), cream, { to: g }); top.scale.set(.93, 1, .74); this.add(new THREE.CylinderGeometry(5, 5, 4, 20).translate(0, 28, 0), yellow, { to: g }); return g;
    });

    // apron and plunger
    const at = this.tex(Art.apron()), ag = slab([[14, 952], [172, 1034], [334, 1034], [492, 952], [492, 1082], [14, 1082]], 3, 31), ap = ag.attributes.position, uv = [];
    for (let j = 0; j < ap.count; j++) uv.push((ap.getX(j) + OX - 14) / 478, 1 - (ap.getZ(j) + OZ - 952) / 130);
    ag.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.add(ag, this.mat('#fff', { map: at, roughness: .3 }));
    this.plunger = this.add([new THREE.CylinderGeometry(9, 9, 6, 20).rotateX(Math.PI / 2).translate(0, 14, 3), new THREE.CylinderGeometry(3, 3, 130, 12).rotateX(Math.PI / 2).translate(0, 14, 70)], chrome); this.plunger.position.copy(V(517, 1014));
    this.knob = this.add(new THREE.SphereGeometry(17, 24, 16), red); this.knob.position.copy(V(517, 1150, 14));

    this.lampMesh(art.on); this.backbox(chrome, wood);
  }

  // what the steel reflects: a warm room, lamps overhead, the playfield below
  environment(field) {
    const s = new THREE.Scene(), box = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    box('#cdb9a2', .75, 20, 12, 20, 0, 5, 0); box('#fff4dc', 9, 5, .1, 1.2, -2, 8, -2); box('#fff4dc', 7, 1, .1, 6, 4, 8, 1); box('#ff7a4a', 1.6, 8, 4, .1, 0, 4, -9);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(9, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: field })); f.position.y = -.9; s.add(f);
    const p = new THREE.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s, .01).texture; p.dispose();
  }

  lampMesh(on) {
    const L = Art.lamps, pos = [], uv = [], guv = [], gpos = [], idx = [];
    L.forEach((l, i) => {
      const r = l.arrow ? 28 : l.r + 5, k = l.pill ? 46 : l.r * 3.4;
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
    this.lit = make(pos, uv, on, THREE.NormalBlending); this.halo = make(gpos, guv, Art.glow(), THREE.AdditiveBlending);
    this.lampColor = L.map(l => new THREE.Color(l.color));
  }

  backbox(chrome, wood) {
    const g = this.back = new THREE.Group(); g.position.set(0, 30, -OZ - 34); g.rotation.x = -.3; this.table.add(g);
    this.add(new THREE.BoxGeometry(632, 480, 90).translate(0, 240, -47), wood, { to: g });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(600, 430), new THREE.MeshBasicMaterial({ map: this.tex(Art.backglass()) })); glass.position.set(0, 240, .5); g.add(glass); this.glass = glass;
    this.panel = new Art.Panel(); this.panelTex = this.tex(this.panel.canvas); this.panelTex.generateMipmaps = false; this.panelTex.minFilter = THREE.LinearFilter;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(600, 105), new THREE.MeshBasicMaterial({ map: this.panelTex })); p.position.set(0, 77.5, 1.5); g.add(p); this.score = p;
    // the glass over the table shows the backglass upside down, just as a real one does
    const m = this.mirror = new THREE.Group(); m.scale.y = -1; m.position.y = 100; this.table.add(m); const inner = this.mirrorBack = new THREE.Group(); m.add(inner); inner.position.copy(g.position);
    for (const [w, h, y, map] of [[600, 430, 240, glass.material.map], [600, 105, 77.5, this.panelTex]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: .085, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); q.position.set(0, y, 0); q.renderOrder = 20; inner.add(q); }
    this.shine = 0;
    this.add([new THREE.BoxGeometry(622, 11, 12).translate(0, 460, 2), new THREE.BoxGeometry(622, 11, 12).translate(0, 20, 2), new THREE.BoxGeometry(11, 450, 12).translate(-305, 240, 2), new THREE.BoxGeometry(11, 450, 12).translate(305, 240, 2)], chrome, { to: g });
  }

  effects() {
    const n = this.nSpark = 140, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-9999), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.sparks = new THREE.Points(g, new THREE.PointsMaterial({ map: this.tex(Art.glow()), size: 17, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.sparks.frustumCulled = false; this.table.add(this.sparks);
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
    if (!map) { const [c, g] = Art.canvas(384, 128); Art.text(g, key, 192, 68, key.length > 6 ? 72 : 80, n >= 10000 ? C.yellow : C.cream, { line: C.plum, lw: 18 }); map = this.popTex[key] = this.tex(c); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false })), k = n >= 10000 ? 66 : 36; s.scale.set(k * 3, k, 1); s.position.copy(V(Math.max(90, Math.min(430, x)), y, 60)); s.renderOrder = 30; s.userData.l = 1; this.table.add(s); this.pops.push(s);
    if (this.pops.length > 7) { const o = this.pops.shift(); this.table.remove(o); o.material.dispose(); }
  }
  moveEffects(game, dt) {
    const p = this.sparks.geometry.attributes.position, c = this.sparks.geometry.attributes.color;
    this.spark.forEach((s, i) => { if (s.l <= 0) return; s.l -= dt * s.k; s.vy -= 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < 3) { s.y = 3; s.vy *= -.4; } const l = Math.max(0, s.l); p.setXYZ(i, s.x, l ? s.y : -9999, s.z); c.setXYZ(i, s.c.r * l, s.c.g * l, s.c.b * l); }); p.needsUpdate = c.needsUpdate = true;
    this.pops = this.pops.filter(s => { s.userData.l -= dt / 1.1; s.position.y += dt * 70; s.material.opacity = Math.min(1, s.userData.l * 2.5); if (s.userData.l > 0) return true; this.table.remove(s); s.material.dispose(); return false; });
    // a streak of light behind each ball, longer the faster it goes
    game.balls.forEach((b, i) => {
      let t = this.trails[i]; if (!t) { t = this.trails[i] = { pts: [], m: new THREE.Mesh(this.trailGeo.clone(), this.trailMat) }; t.m.frustumCulled = false; t.m.renderOrder = 3; this.table.add(t.m); this.steel.hide.push(t.m); }
      const q = t.pts; if (q.length && Math.hypot(q[0].x - b.x, q[0].y - b.y) > 260) q.length = 0; q.unshift({ x: b.x, y: b.y }); q.length = Math.min(14, q.length); t.m.visible = !b.held && !this.calm; this.trailMat.color.set(game.multiball ? '#ff7a2a' : '#fff').multiplyScalar(game.multiball ? 3 : 1);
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
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.post.size(); const tall = Math.max(0, Math.min(1, (h / w - .8) / 1.1)), rad = Math.PI / 180, P = (x, y, z) => new THREE.Vector3(x, y, z);
    this.back.rotation.x = -.3 - .24 * tall; this.mirrorBack.rotation.x = this.back.rotation.x; this.table.position.set(0, 0, 0); this.table.updateMatrixWorld(true);
    const both = f => [f(-1), f(1)], onBack = (y, z = 6) => both(s => P(s * 316, y, z).applyMatrix4(this.back.matrixWorld));
    const front = [...both(s => P(s * 312, 48, OZ + 60))], field = [...front, ...both(s => P(s * 290, 34, -OZ - 6))], el = (52 + 9 * tall) * rad, fov = 40 - 8 * tall;
    const all = this.frame([...front, ...onBack(480), ...onBack(480, -92)], (52 + 11 * tall) * rad, 0, 32, pad.top, pad.bottom), near = this.frame(field, el, 0, fov, wide ? 12 : pad.hud, pad.bottom), withBack = [480, 132].map(y => this.frame([...field, ...onBack(y)], el, 0, fov, pad.top, pad.bottom));
    // a tall window has room for the backglass, or at least its score reels, at little cost
    // the close-up: a window on the lower and one on the upper part of the table, and the camera slides between them
    const cw = 268 - 84 * tall, box = (y0, y1, wn, wf) => [...both(s => P(s * wn, 6, y1 - OZ)), ...both(s => P(s * wf, 6, y0 - OZ))], ptop = wide ? 6 : pad.hud, f2 = 44 - 6 * tall;
    this.low = this.frame(box(345 - 50 * tall, 1078, cw, cw), (45 + 11 * tall) * rad, 0, f2, ptop, Math.max(4, pad.bottom - 6), 'b'); this.high = this.frame(box(-4, 735 + 60 * tall, cw, cw), (51 + 9 * tall) * rad, 0, f2, ptop, pad.bottom, 't'); this.full = near; this.close = .16 + .32 * tall;
    this.shots = { whole: all, play: withBack.find((s, i) => s.d <= near.d * (i ? 1.22 : 1.1)) || near,
      room: this.frame([...both(s => P(s * 330, -940, 580)), ...onBack(480)], 25 * rad, -.34, 40, pad.top + h * .12, Math.min(h * .4, pad.sheet)),
      glass: this.frame([...onBack(490), ...onBack(-40), ...both(s => P(s * 330, 30, -330))], 24 * rad, 0, 36, pad.top, pad.bottom + h * .06),
      over: this.frame([...onBack(490), ...onBack(-10)], 22 * rad, 0, 36, pad.top, pad.over),
      lasso: this.frame([P(-30, 0, -330), P(270, 0, -330), P(-30, 0, 40), P(270, 0, 40)], 38 * rad, -.3, 40, pad.top, pad.bottom) };
    this.cam = null; this.tween = null;
  }
  // which view, given what is going on
  // where the close-up looks: after the ball, a little ahead of it, and wider when there is more than one
  chase(game, mode, dt) {
    const f = this.follow, B = game.balls.filter(b => !b.held), ease = k => 1 - Math.exp(-dt * k); let s = f.s, w = 0, x = 0;
    if (B.length) {
      const b = B.reduce((a, c) => (c.y > a.y ? c : a)), y = b.y + Math.max(-150, Math.min(240, b.vy * .16)), u = Math.max(0, Math.min(1, (y - 290) / 370)); s = 1 - u * u * (3 - 2 * u); x = Math.min(490, b.x) - OX;
      const ys = B.map(c => c.y); w = Math.max(0, Math.min(1, (Math.max(...ys) - Math.min(...ys) - 230) / 320)); if (b.x > 497 && b.y > 700) { w = .85; s = .3; x = 0; }
    }
    if (mode === 1 || this.calm) w = 1;
    f.s += (s - f.s) * ease(4.6); f.w += (w - f.w) * ease(2.6); f.x += (x - f.x) * ease(3.4);
    const mix = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), mid: a.mid.clone().lerp(b.mid, k), fov: a.fov + (b.fov - a.fov) * k }), q = mix(mix(this.low, this.high, f.s), mode === 1 ? this.shots.play : this.full, f.w), k = f.x * this.close * (1 - f.w);
    q.pos.x += k * 1.25; q.mid.x += k; return q;
  }
  choose(game, mode, dt) {
    this.glance = Math.max(0, (this.glance || 0) - dt);
    if (game.state === 'attract') return 'room';
    if (game.state === 'over') return 'over';
    if (game.state === 'bonus' && !game.tilted) return 'glass';
    if (this.glance > 0 && !this.calm) return 'lasso';
    return mode === 2 ? 'whole' : 'play';
  }
  moveCamera(game, mode, dt, t) {
    const name = this.choose(game, mode, dt), to = name === 'play' ? this.chase(game, mode, dt) : this.shots[name];
    if (!this.cam) { this.cam = { pos: to.pos.clone(), mid: to.mid.clone(), fov: to.fov }; this.shot = name; }
    if (name !== this.shot) { this.tween = { pos: this.cam.pos.clone(), mid: this.cam.mid.clone(), fov: this.cam.fov, t: 0, d: this.calm ? .001 : this.shot === 'room' ? 2 : name === 'glass' ? .9 : .7 }; this.shot = name; }
    const c = this.cam, w = this.tween;
    if (w) { w.t += dt / w.d; const u = Math.min(1, w.t), e = u * u * u * (u * (u * 6 - 15) + 10); c.pos.lerpVectors(w.pos, to.pos, e); c.mid.lerpVectors(w.mid, to.mid, e); c.fov = w.fov + (to.fov - w.fov) * e; if (u >= 1) this.tween = null; } else { c.pos.copy(to.pos); c.mid.copy(to.mid); c.fov = to.fov; }
    const cam = this.camera, k = 1 - Math.exp(-dt * 3.2), live = !this.calm && name === 'play' && game.balls.length; let bx = 0, bz = 0;
    if (live) { for (const b of game.balls) { bx += b.x - OX; bz += b.y - OZ; } bx /= game.balls.length; bz /= game.balls.length; }
    this.lean.x += (bx - this.lean.x) * k; this.lean.z += (bz - this.lean.z) * k;
    // lean with the ball, breathe a little, and feel the knocks
    this.jolt *= Math.exp(-dt * 14); const j = this.calm ? 0 : this.jolt, q = name === 'room' && !this.calm ? Math.sin(t * .16) * .16 : 0, off = c.pos.clone().sub(c.mid).applyAxisAngle(new THREE.Vector3(0, 1, 0), q);
    cam.position.copy(c.mid).add(off); cam.position.x += this.lean.x * .06 + Math.sin(t * 71) * j; cam.position.y += Math.sin(t * 89) * j - this.lean.z * .03; cam.position.z += this.lean.z * .05;
    if (!this.calm) { cam.position.x += Math.sin(t * .7) * 3; cam.position.y += Math.sin(t * .9) * 3; }
    cam.fov = c.fov; cam.aspect = this.w / this.h; cam.updateProjectionMatrix(); cam.lookAt(c.mid.x + this.lean.x * .035, c.mid.y, c.mid.z + this.lean.z * .02);
    cam.updateMatrixWorld(); const v = [-1, 1].map(s => new THREE.Vector3(s * 290, 52, 0).applyMatrix4(this.score.matrixWorld).project(cam)); this.scoreInView = !(name === 'play' && mode === 0 && !this.calm) && v.every(p => Math.abs(p.x) < 1.02 && p.y < .97 && p.y > -1);
  }

  on(e) {
    this.toys.on(e);
    const T3 = [C.red, C.yellow, C.sky], fire = [C.yellow, C.orange, C.cream];
    if (e.type === 'bumper') { this.bumpers[e.i].k = 1; this.jolt += 2.2; this.burst(e.x, e.y, 26, 7, [T3[e.i], C.cream], 260); }
    if (e.type === 'sling') { this.slings[e.i].userData.k = 1; this.jolt += 1.6; }
    if (e.type === 'stand') { this.stands[e.i].userData.k = 1; this.burst(e.x, e.y, 16, 6, fire, 200); }
    if (e.type === 'drop') this.burst(e.x, e.y, 14, 9, fire, 220);
    if (e.type === 'clack' && e.v > 300) this.burst(e.x, e.y, 14, 5, [C.cream], 180);
    if (e.type === 'score') this.pop(e.n, e.x, e.y);
    if (e.type === 'nudge') { this.shake.vx += e.dx * 260; this.shake.vz += e.dy * 260; }
    if (e.type === 'jackpot') this.burst(T.saucer.x, T.saucer.y, 30, 70, [...T3, C.orange], 620);
    if (e.type === 'stampede') { this.glance = 1.75; this.bang = 1.4; this.burst(T.saucer.x, T.saucer.y, 20, 40, fire, 420); }
    if (['award', 'jackpot', 'stampede', 'knock', 'tamed', 'noon', 'combo'].includes(e.type)) this.party = { stampede: 2.6, noon: 3.6, combo: .5 }[e.type] || 1.4;
    if (e.type === 'noon') this.glance = 2.6;
    if (['jackpot', 'tamed', 'noon'].includes(e.type)) { this.slowmo = .55; this.bang = 1.6; }
    if (['tamed', 'noon', 'knock'].includes(e.type)) this.room.shells += 6;
  }

  render(game, dt, message, best, mode) {
    // balls
    this.steel.update(game.balls, dt, game.noon ? .8 : game.multiball ? .3 : 0);
    if (game.multiball && !this.calm) for (const b of game.balls) if (!b.held && Math.random() < dt * 34) this.burst(b.x, b.y, 14 + (b.h || 0), 1, [C.orange, C.yellow, '#ff4a20'], 60);
    game.flippers.forEach((f, i) => { this.flippers[i].rotation.y = i ? Math.PI + f.th : -f.th; });
    this.spinner.rotation.x = game.spin.a;
    const ease = Math.exp(-dt * 11);
    this.bumpers.forEach((b, i) => { b.k *= ease; const lit = game.lit.stand[i] && game.state === 'play' && !game.tilted; b.ring.position.y = -15 * b.k; b.light.intensity = b.k * 26000; b.cap.material[1].emissiveIntensity = (lit ? .38 : .05) + b.k * .6; b.cap.material[0].emissiveIntensity = (lit ? .35 : 0) + b.k; });
    this.slings.forEach(s => { const u = s.userData; u.k *= ease; s.position.set(u.nx * u.k * 8, 0, u.ny * u.k * 8); u.plastic.material.emissiveIntensity = u.k * .7; });
    this.stands.forEach(s => { s.userData.k *= ease; s.position.z = -4 * s.userData.k; });
    this.drops.forEach((d, i) => { const want = game.drops[i] ? -29 : 0; d.position.y += (want - d.position.y) * Math.min(1, dt * 28); d.visible = d.position.y > -27.5; });
    const pull = game.pull * 46; this.plunger.position.z = 1014 - OZ + pull; this.knob.position.z = 1150 - OZ + pull;

    // lamps
    const state = game.lamps(), t = performance.now() / 1000, wild = this.party > 0 || game.multiball; this.party = Math.max(0, (this.party || 0) - dt);
    const fast = 1 - Math.exp(-dt * 26), a = this.lit.geometry.attributes.color, h = this.halo.geometry.attributes.color;
    Art.lamps.forEach((l, i) => {
      let v = state ? state[l.name] || 0 : this.calm ? .8 : Math.pow(Math.max(0, Math.sin(t * 2.4 - l.y * .012 + l.x * .004)), 2);
      if (this.party > 0 && !this.calm) v = Math.sin(t * 16 + i * 1.9) > 0 ? 1 : 0;
      const k = this.level[i] = (this.level[i] || 0) + (v - (this.level[i] || 0)) * fast, c = this.lampColor[i];
      for (let j = 0; j < 4; j++) { a.setXYZW(i * 4 + j, 1.45, 1.4, 1.25, k); h.setXYZW(i * 4 + j, c.r, c.g, c.b, k * .5); }
    });
    a.needsUpdate = h.needsUpdate = true;
    // while the score is shown on screen, the backglass behind it dims
    const dim = this.scoreInView || this.shot !== 'play' ? 1 : .22; this.dim = (this.dim || 1) + (dim - (this.dim || 1)) * Math.min(1, dt * 5); this.glass.material.color.setScalar(game.tilted ? .35 : Math.max(.45, this.dim)); this.score.material.color.setScalar(this.dim);
    if (this.panel.update(dt, game.score, message, game.ball && game.state !== 'over' ? game.ball : 0, best)) this.panelTex.needsUpdate = true;

    this.flash.intensity = this.calm ? 0 : this.party > 0 ? (Math.sin(t * 24) > 0 ? 5500 : 1200) : game.multiball ? (2600 + 2200 * Math.sin(t * 9)) * (game.noon ? .5 : 1) : 0;
    this.flash.color.set(game.multiball && Math.sin(t * 4.5) > 0 ? '#ff5a3a' : '#ffb040');
    this.room.update(t, dt, wild, this.calm, this.shot === 'room' ? 1 : .6);
    this.shine += ((this.shot === 'room' || this.shot === 'lasso' ? 0 : .085) - this.shine) * Math.min(1, dt * 2.5); this.mirrorBack.children.forEach(m => { m.material.opacity = this.shine; }); this.moveEffects(game, dt);

    // the cabinet rocks when nudged
    const s = this.shake; if (this.calm) s.vx = s.vz = 0;
    s.vx += (-s.x * 900 - s.vx * 22) * dt; s.vz += (-s.z * 900 - s.vz * 22) * dt; s.x += s.vx * dt; s.z += s.vz * dt; this.table.position.set(s.x, 0, s.z);

    // mood: dark when tilted, gold at High noon
    const mood = (l, v) => { l.intensity += (v - l.intensity) * Math.min(1, dt * 4); }; mood(this.sun, game.tilted ? .25 : game.noon ? 1.95 : 1.75); mood(this.sky, game.tilted ? .25 : .8); this.sun.color.lerp(new THREE.Color(game.noon ? '#ffc878' : '#ffe9c8'), Math.min(1, dt * 3));
    this.bang *= Math.exp(-dt * 5); this.post.flash = this.calm ? 0 : this.bang * .07; this.toys.update(game, dt, this.party > 0);

    // slow device: give up sharpness first, then the finer light, before smoothness
    this.slow = (this.slow || 0) * .98 + (dt > .024 ? .02 : 0);
    if (this.slow > .6 && !this.fixed) {
      this.slow = 0;
      if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .5); this.r.setPixelRatio(this.ratio); this.r.setSize(this.w, this.h, false); this.post.size(); }
      else if (this.steel.live) this.steel.live = false; else if (this.sun.castShadow) this.sun.castShadow = false; else this.post.on = false;
    }
    this.moveCamera(game, mode, dt, t);
    this.steel.look(); this.post.render(this.scene, this.camera);
  }
}
root.View = View;
})(self);
