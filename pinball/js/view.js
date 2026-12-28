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
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.ratio = Math.min(root.devicePixelRatio || 1, 2); r.setPixelRatio(this.ratio);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.table = new THREE.Group(); this.scene.add(this.table);
    this.camera = new THREE.PerspectiveCamera(30, 1, 100, 9000);
    this.max = r.capabilities.getMaxAnisotropy();
    this.build(); this.balls = []; this.level = {};
  }
  tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, this.max); return t; }
  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: 0, envMapIntensity: o.metalness ? .85 : .22, ...o }); }
  add(geo, mat, o = {}) {
    const m = new THREE.Mesh(Array.isArray(geo) ? merge(geo) : geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; (o.to || this.table).add(m); return m;
  }

  build() {
    const art = Art.playfield(), field = this.tex(art.off), S = this.scene;
    this.environment(field);
    S.add(new THREE.HemisphereLight('#fff6e6', '#7a4a60', 1.35));
    const sun = new THREE.DirectionalLight('#fff3dc', 2); sun.position.set(-330, 900, -260); sun.target.position.set(0, 0, 20); sun.castShadow = true;
    const q = sun.shadow; q.mapSize.set(2048, 2048); q.bias = -.0006; q.normalBias = 1.5; Object.assign(q.camera, { left: -420, right: 420, top: 640, bottom: -640, near: 200, far: 1900 }); S.add(sun, sun.target);

    const chrome = this.mat('#cdd2d6', { metalness: 1, roughness: .22 }), plum = this.mat(C.plum, { roughness: .75, envMapIntensity: .08 }), cream = this.mat(C.cream),
      white = this.mat('#fff8ea', { roughness: .7 }), red = this.mat(C.red, { roughness: .35 }), yellow = this.mat(C.yellow, { roughness: .35 }), wood = this.mat('#b8432f', { roughness: .4 });

    const pf = this.add(new THREE.PlaneGeometry(T.W, T.H).rotateX(-Math.PI / 2), this.mat('#fff', { map: field, roughness: .62, envMapIntensity: .08 }), { cast: false }); pf.position.y = 0;

    // outside: walls, arch, cabinet
    const inner = [[14, 1090], ...T.arch, [536, 1090]];
    this.add(slab([[-16, 1090], [-16, -14], [556, -14], [556, 1090], ...inner.reverse()], 32), plum);
    this.add([new THREE.BoxGeometry(14, 60, 1130).translate(-OX - 23, 12, 0), new THREE.BoxGeometry(14, 60, 1130).translate(OX + 23, 12, 0)], wood);
    this.add([new THREE.BoxGeometry(20, 7, 1130).translate(-OX - 23, 45, 0), new THREE.BoxGeometry(20, 7, 1130).translate(OX + 23, 45, 0), ], chrome);
    this.add(new THREE.BoxGeometry(626, 9, 40).translate(0, 44, OZ + 42), this.mat('#8d959b', { metalness: 1, roughness: .3 }));
    this.add(new THREE.BoxGeometry(600, 900, 40).translate(0, -410, OZ + 40), wood);
    const badge = this.add(new THREE.PlaneGeometry(330, 242).translate(0, -125, OZ + 61), this.mat('#fff', { map: this.tex(Art.door()) })); badge.castShadow = false;

    // metalwork and rubber
    this.add([...rail(T.orbit, 2.5, 26), ...rail(T.guideL, 2.5, 22), ...rail(T.guideR, 2.5, 22), ...rail(T.saucerCup, 2.5, 26), ...rail(T.saucerSide, 2.5, 26), ...rail([[T.laneWall.x, T.laneWall.y0], [T.laneWall.x, 1080]], 3, 26)], chrome);
    this.add(T.dividers.flatMap(x => rail([[x, 108], [x, 150]], 3.4, 22)), cream);
    this.add(slab(T.bankBlock, 28), red); this.add(slab([[64, 334], [214, 394], [212, 398], [92, 440], [66, 418]], 1.5, 28.2), yellow);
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
      const p = this.add(g, this.mat('#fff', { map: this.tex(Art.slingArt()), roughness: .2, emissive: '#ffd27a', emissiveIntensity: 0 })); m.userData.plastic = p; return m;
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
    this.ballMat = new THREE.MeshStandardMaterial({ color: '#f4f6f8', metalness: 1, roughness: .07, envMapIntensity: 1.7 }); this.ballGeo = new THREE.SphereGeometry(T.R, 32, 24);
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
      const r = l.arrow ? 28 : l.r + 5, k = l.r * 3.4;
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
    const p = new THREE.Mesh(new THREE.PlaneGeometry(600, 105), new THREE.MeshBasicMaterial({ map: this.panelTex })); p.position.set(0, 77.5, 1.5); g.add(p);
    this.add([new THREE.BoxGeometry(622, 11, 12).translate(0, 460, 2), new THREE.BoxGeometry(622, 11, 12).translate(0, 20, 2), new THREE.BoxGeometry(11, 450, 12).translate(-305, 240, 2), new THREE.BoxGeometry(11, 450, 12).translate(305, 240, 2)], chrome, { to: g });
  }

  /* Fit the whole machine in the window, whatever its shape. pad: pixels kept clear at top and bottom. */
  resize(w, h, pad) {
    this.r.setSize(w, h, false); const cam = this.camera, tall = Math.max(0, Math.min(1, (h / w - .8) / 1.1)); cam.aspect = w / h; cam.updateProjectionMatrix();
    const el = (57 + 8 * tall) * Math.PI / 180, dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el)), mid = new THREE.Vector3(0, 60, -40), pts = [];
    this.back.rotation.x = -.38 - .17 * tall; this.table.updateMatrixWorld(true);
    for (const x of [-316, 316]) { pts.push(new THREE.Vector3(x * .97, 48, OZ + 62), new THREE.Vector3(x * .97, 14, OZ + 90), new THREE.Vector3(x, 480, 6).applyMatrix4(this.back.matrixWorld), new THREE.Vector3(x, 480, -92).applyMatrix4(this.back.matrixWorld)); }
    const top = 1 - 2 * pad.top / h, bottom = -1 + 2 * pad.bottom / h; let lo = 600, hi = 8000;
    const box = d => { cam.position.copy(mid).addScaledVector(dir, d); cam.lookAt(mid); cam.updateMatrixWorld(); const p = pts.map(v => v.clone().project(cam)); return { x: Math.max(...p.map(v => Math.abs(v.x))), t: Math.max(...p.map(v => v.y)), b: Math.min(...p.map(v => v.y)) }; };
    for (let i = 0; i < 26; i++) {
      const d = (lo + hi) / 2; let b = box(d);
      for (let j = 0; j < 5; j++) { mid.z -= ((b.t + b.b) / 2 - (top + bottom) / 2) * d * Math.tan(cam.fov * Math.PI / 360) / Math.sin(el); b = box(d); }
      if (b.x < .985 && b.t - b.b < top - bottom) hi = d; else lo = d;
    }
    box(hi); this.home = cam.position.clone(); this.dirty = true;
  }

  on(e) {
    if (e.type === 'bumper') this.bumpers[e.i].k = 1;
    if (e.type === 'sling') this.slings[e.i].userData.k = 1;
    if (e.type === 'stand') this.stands[e.i].userData.k = 1;
    if (e.type === 'nudge') { this.shake.vx += e.dx * 260; this.shake.vz += e.dy * 260; }
    if (['award', 'jackpot', 'stampede', 'knock'].includes(e.type)) this.party = 1.4;
  }

  render(game, dt, message, best) {
    // balls
    while (this.balls.length < game.balls.length) { const m = new THREE.Mesh(this.ballGeo, this.ballMat); m.castShadow = true; this.table.add(m); this.balls.push(m); }
    this.balls.forEach((m, i) => { const b = game.balls[i]; m.visible = !!b; if (b) m.position.copy(V(b.x, b.y, b.held ? T.R - 7 : T.R)); });
    game.flippers.forEach((f, i) => { this.flippers[i].rotation.y = i ? Math.PI + f.th : -f.th; });
    this.spinner.rotation.x = game.spin.a;
    const ease = Math.exp(-dt * 11);
    this.bumpers.forEach((b, i) => { b.k *= ease; const lit = game.lit.stand[i] && game.state === 'play' && !game.tilted; b.ring.position.y = -15 * b.k; b.light.intensity = b.k * 26000; b.cap.material[1].emissiveIntensity = (lit ? .38 : .05) + b.k * .6; b.cap.material[0].emissiveIntensity = (lit ? .35 : 0) + b.k; });
    this.slings.forEach(s => { const u = s.userData; u.k *= ease; s.position.set(u.nx * u.k * 8, 0, u.ny * u.k * 8); u.plastic.material.emissiveIntensity = u.k * .7; });
    this.stands.forEach(s => { s.userData.k *= ease; s.position.z = -4 * s.userData.k; });
    this.drops.forEach((d, i) => { const want = game.drops[i] ? -29 : 0; d.position.y += (want - d.position.y) * Math.min(1, dt * 28); d.visible = d.position.y > -27.5; });
    const pull = game.pull * 46; this.plunger.position.z = 1014 - OZ + pull; this.knob.position.z = 1150 - OZ + pull;

    // lamps
    const state = game.lamps(), t = performance.now() / 1000; this.party = Math.max(0, (this.party || 0) - dt);
    const fast = 1 - Math.exp(-dt * 26), a = this.lit.geometry.attributes.color, h = this.halo.geometry.attributes.color;
    Art.lamps.forEach((l, i) => {
      let v = state ? state[l.name] || 0 : this.calm ? .8 : Math.pow(Math.max(0, Math.sin(t * 2.4 - l.y * .012 + l.x * .004)), 2);
      if (this.party > 0 && !this.calm) v = Math.sin(t * 16 + i * 1.9) > 0 ? 1 : 0;
      const k = this.level[i] = (this.level[i] || 0) + (v - (this.level[i] || 0)) * fast, c = this.lampColor[i];
      for (let j = 0; j < 4; j++) { a.setXYZW(i * 4 + j, 1, 1, 1, k); h.setXYZW(i * 4 + j, c.r, c.g, c.b, k * .38); }
    });
    a.needsUpdate = h.needsUpdate = true;
    this.glass.material.color.setScalar(game.tilted ? .35 : 1);
    if (this.panel.update(dt, game.score, message, game.ball && game.state !== 'over' ? game.ball : 0, best)) this.panelTex.needsUpdate = true;

    // the cabinet rocks when nudged
    const s = this.shake; if (this.calm) s.vx = s.vz = 0;
    s.vx += (-s.x * 900 - s.vx * 22) * dt; s.vz += (-s.z * 900 - s.vz * 22) * dt; s.x += s.vx * dt; s.z += s.vz * dt; this.table.position.set(s.x, 0, s.z);

    // slow device: give up sharpness before smoothness
    this.slow = (this.slow || 0) * .98 + (dt > .024 ? .02 : 0);
    if (this.slow > .6 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .5); this.slow = 0; const c = this.r.domElement; this.r.setPixelRatio(this.ratio); this.r.setSize(c.clientWidth, c.clientHeight, false); }
    this.r.render(this.scene, this.camera);
  }
}
root.View = View;
})(self);
