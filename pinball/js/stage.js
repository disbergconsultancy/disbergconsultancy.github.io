/* The view every table shares: a machine in an arcade hall, as if filmed. Shapes and stored light come from build/ by way of photo.js;
   this puts the machine together, moves what every machine has, runs its lamps, and holds the camera. It reads the game's state, never changes it.
   Table x,y become X,Z; height is Y. */
(function (root) {
'use strict';
const OX = Engine.W / 2, OZ = Engine.H / 2, V = (x, y, h = 0) => new THREE.Vector3(x - OX, h, y - OZ), P = (x, y, z) => new THREE.Vector3(x, y, z), TILE = [1200, 860];

class Stage {
  // each table brings: kit { T, Art, data, window: where the score shows in the backglass }, hubs, animate(), and what its light looks like
  style() { return { expose: 1.9, bloom: .4, lacquer: .85, enter: 5.5, tilt: -this.kit.data.meta.tilt, focus: [[230, 210], [500, 210], [230, 560], [500, 560]], focusFrom: -.3, drop: 28.5, warm: '#ffb870', shine: '#ff9a4a', bumper: .16, dome: 5, flash: ['#ff9040', '#ff5a30'] }; }
  constructor(r, calm) {
    this.r = r; this.calm = calm; this.look = this.style(); this.loud = false; this.shake = { x: 0, z: 0, vx: 0, vz: 0 }; this.ratio = r.getPixelRatio();
    this.scene = new THREE.Scene(); this.table = new THREE.Group(); this.scene.add(this.table);
    this.camera = new THREE.PerspectiveCamera(30, 1, 40, 12000); this.max = r.capabilities.getMaxAnisotropy();
    this.wear = Real.wearTile(); this.build(); this.balls = []; this.level = {}; this.trail();
    this.shots = {}; this.shot = 'room'; this.lean = { x: 0, z: 0 }; this.jolt = 0; this.bang = 0; this.zap = 0; this.power = 1; this.party = 0; this.follow = { s: 0, w: 1, x: 0, hand: 0 }; this.nextSick = 6;
    this.steel = new Steel(this); this.extra(); this.post = new Post(r); this.post.strength = this.look.bloom;
    this.gloss = new Real.Gloss(this, this.lacquer.material); this.gloss.k = this.look.lacquer; this.gloss.hide.push(this.lacquer, this.lit, this.halo); this.portrait();
  }
  tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, this.max); return t; }

  /* ----- putting the machine together ----- */
  build() {
    const { T, data } = this.kit, F = this.photo = new Photo(this, data), M = data.meta, PIN = Engine.PIN; this.moving = {}; this.tints = {}; this.glows = {}; this.tubes = []; this.metal = F.material({ ...M.mats.chrome }, null, false); this.surroundings(); const mats = {};
    // where each moving part turns or slides from: x, y, height
    const HUB = { spinner: [39, T.spinner.y, 24], plunger: [517, 1014, 14], spring: [517, 1080, 14], pin0: [PIN.x, PIN.y + Engine.R, 13], pin1: [Engine.mx(PIN.x), PIN.y + Engine.R, 13], ...this.hubs() }; T.flippers.forEach((f, i) => { HUB['flipper' + i] = [f.x, f.y, 0]; });
    for (const t of M.things) {
      const g = M.mats[t.mat], own = g.kind === 'glow' && t.move, key = t.mat + t.part + t.far + (own || ''); if (t.mat === 'backglass') continue; const geo = F.geometry(t), hub = HUB[t.move]; let to = this.table;
      if (t.move) { to = this.moving[t.move]; if (!to) { to = this.moving[t.move] = new THREE.Group(); if (hub) to.position.copy(V(...hub)); to.userData.home = to.position.clone(); this.table.add(to); } if (hub) geo.translate(-to.userData.home.x, -to.userData.home.y, -to.userData.home.z); }
      if (g.kind === 'tint') { const s = F.tint(geo, g.color, to, t.move === 'lens' ? 2.5 : 4); (this.tints[t.move] = this.tints[t.move] || []).push(s); continue; }
      if (g.kind === 'glass') { this.bulbs = new THREE.Mesh(geo, Real.hot(this.look.warm, 3, .22, 1.6)); this.table.add(this.bulbs); continue; }
      const m = mats[key] = mats[key] || F.material(g, t.part === 'none' ? null : t.part === 'shell' ? 'hall' : t.part, t.far || ['inox', 'leg'].includes(t.mat)), q = new THREE.Mesh(geo, m);
      // moulded caps let their own lamp shine through, each on its own
      if (/^cap/.test(t.move) && g.kind !== 'metal' && t.mat !== 'black') { q.material = F.material(g, 'table', false); q.material.emissive = new THREE.Color(g.image ? this.look.shine : g.color); q.material.emissiveMap = q.material.map; (to.userData.shine = to.userData.shine || []).push(q.material); }
      to.add(q); if (t.mat === 'field') this.lacquer = q; if (own) (this.glows[own] = this.glows[own] || []).push({ m, c: m.color.clone() });
      if (t.mat === 'spot' || /^neon/.test(t.mat)) { if (m.userData.up === undefined) { m.userData.up = 1; m.color.multiplyScalar(1.2); if (t.mat !== 'spot') this.tubes.push({ m, c: m.color.clone() }); } }
    }
    const mv = this.moving; this.flippers = T.flippers.map((f, i) => { const g = mv['flipper' + i], k = new THREE.Group(); while (g.children.length) k.add(g.children[0]); k.rotation.y = f.sign < 0 ? -Math.PI - f.rest : f.rest; g.add(k); return g; });
    this.spinner = mv.spinner; this.plunger = mv.plunger; this.spring = mv.spring; this.knob = new THREE.Object3D(); this.table.add(this.knob); this.knob.position.copy(V(517, 1162, 14));
    this.pins = [mv.pin0, mv.pin1].map(g => ({ g, z: g.position.z, out: 1, k: 0 })); this.slings = [T.slingL, T.slingR].map((t, i) => { const g = mv['sling' + i], a = t[0], b = t[2], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), s = i ? -1 : 1; g.userData = { nx: s * dy / l, ny: -s * dx / l, k: 0 }; return g; });
    this.bumpers = T.bumpers.map((b, i) => ({ ring: mv['ring' + i], cap: mv['cap' + i], k: 0, glow: 0 })); this.drops = []; while (mv['drop' + this.drops.length]) this.drops.push(mv['drop' + this.drops.length]);
    this.lampMesh(); this.backbox();
  }
  hubs() { return {}; }
  extra() {}
  // set the brightness of a part that glows by itself; hue: another colour than its own
  glow(name, k, hue) { for (const q of this.glows[name] || []) { q.m.color.copy(q.c); if (hue) q.m.color.multiply(hue); q.m.color.multiplyScalar(k); } }
  // the hall as a mirror sees it, for everything on the outside
  surroundings() {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: this.photo.map('env', false) } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform sampler2D t; void main() { vec3 r = normalize(d); gl_FragColor = vec4(12. * pow(texture2D(t, vec2(atan(r.x, -r.z) / 6.28319 + .5, asin(r.y) / 3.14159 + .5)).rgb, vec3(2.6)), 1.); }' }), b = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), m); s.add(b);
    const p = new THREE.PMREMGenerator(this.r); this.hallTarget = p.fromScene(s, 0, .1, 100); this.hallEnv = this.hallTarget.texture; this.scene.environment = this.hallEnv; b.geometry.dispose(); m.dispose(); p.dispose();
  }
  // what shiny things on the table reflect is the finished table itself, photographed once from just above it
  portrait() {
    const off = [this.lit, this.halo, this.pane], hot = this.bulbs.material.color.clone(); off.forEach(o => { o.visible = false; }); this.bulbs.material.color.multiplyScalar(5);
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(12, 9000, rt); cam.position.set(20, 150, 60); this.scene.add(cam); this.scene.updateMatrixWorld(true); cam.update(this.r, this.scene); this.scene.remove(cam);
    const p = new THREE.PMREMGenerator(this.r), t = p.fromCubemap(rt.texture); p.dispose(); rt.dispose(); this.envTarget = t; this.scene.environment = t.texture; this.bulbs.material.color.copy(hot); off.forEach(o => { o.visible = true; });
  }
  // when another table takes its place: give all the graphics memory back
  dispose() {
    const seen = new Set(), drop = o => { if (o && o.dispose && !seen.has(o)) { seen.add(o); o.dispose(); } };
    this.scene.traverse(o => {
      drop(o.geometry);
      for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) drop(v); for (const u of Object.values(m.uniforms || {})) if (u.value && u.value.isTexture) drop(u.value); drop(m); }
    });
    [this.trailGeo, this.trailMat, this.envTarget, this.hallTarget, this.wear, this.photo, this.gloss, this.steel, this.post].forEach(o => o.dispose()); this.r.renderLists.dispose();
  }
  backbox() {
    const g = this.back = new THREE.Group(), D = this.kit.data.meta, [x, y, z] = D.back, a = D.tilt, up = P(0, Math.cos(a), -Math.sin(a)); g.position.set(x * 100, z * 100, -y * 100).addScaledVector(up, -240); g.rotation.x = -a; this.table.add(g);
    const [w, h] = D.glass, flat = (w, h, o) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(o)), glass = this.glass = flat(w, h, { map: this.photo.map('backglassLit'), alphaTest: .5 }); glass.position.set(0, 240, .5); g.add(glass);
    // the score sits a little behind a window in the glass
    this.panel = new this.kit.Art.Panel(); this.panelTex = this.tex(this.panel.canvas); this.panelTex.generateMipmaps = false; this.panelTex.minFilter = THREE.LinearFilter;
    const [x0, y0, x1, y1] = this.kit.window, p = this.score = flat((x1 - x0) / TILE[0] * w, (y1 - y0) / TILE[1] * h, { map: this.panelTex }); p.position.set(((x0 + x1) / 2 / TILE[0] - .5) * w, 240 + (.5 - (y0 + y1) / 2 / TILE[1]) * h, -13); const dark = flat(w, h, { color: '#050304' }); dark.position.set(0, 240, -15); g.add(p, dark); g.updateMatrixWorld(true);
    const end = (X, Z) => [X, 50 + (590 - Z) / 1200 * D.pane, Z]; this.pane = this.photo.glass([end(-283, 590), end(283, 590), end(283, -572), end(-283, -572)], g); this.table.add(this.pane);
  }
  // a lit insert: the bulb hangs under the lens, so its bright spot shifts as you move
  lampMesh() {
    const { T, Art } = this.kit, L = Art.lamps, geo = (r, y) => { const pos = [], uv = [], mid = [], cut = [], ix = []; L.forEach((l, i) => { const k = r(l); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = l.x + a * k, Y = l.y + b * k; pos.push(X - OX, y, Y - OZ); uv.push(X / T.W, 1 - Y / T.H); mid.push(l.x - OX, l.y - OZ, l.pill ? 1.7 : 1, l.pill || Math.min(l.r, 20)); cut.push(l.pill || l.arrow || l.tri !== undefined || l.flare || l.win || l.diamond ? 999 : l.r + 5); } ix.push(...[0, 2, 1, 0, 3, 2].map(n => n + i * 4)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('mid', new THREE.Float32BufferAttribute(mid, 4)); g.setAttribute('cut', new THREE.Float32BufferAttribute(cut, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(L.length * 16), 4)); g.setIndex(ix); return g; };
    const vert = 'attribute vec4 mid, color; attribute float cut; varying float vR; varying vec4 vM, vC; varying vec3 w; varying vec2 u; void main() { vM = mid; vR = cut; vC = color; u = uv; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';
    this.lit = new THREE.Mesh(geo(l => l.size || (l.arrow ? 28 : l.r + 5), .5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: this.photo.map('lit') } }, vertexShader: vert, fragmentShader: 'varying float vR; varying vec4 vM, vC; varying vec3 w; varying vec2 u; uniform sampler2D t; void main() { if (distance(w.xz, vM.xy) > vR) discard; vec4 q = texture2D(t, u); vec3 v = normalize(cameraPosition - w); vec2 d = (w.xz - vM.xy + v.xz / max(.25, v.y) * 9.) / vec2(vM.z, 1.) / vM.w; float r = dot(d, d), hot = exp(-r * 3.2), wide = exp(-r * .8); vec3 c = q.rgb * (.55 + 1.7 * wide) + mix(q.rgb, vec3(1., .86, .62), .55) * hot * 2.6; gl_FragColor = vec4(c * .5, q.a * vC.a); }' }));
    // what spills over the wood around it
    this.halo = new THREE.Mesh(geo(l => (l.pill ? 34 : Math.min(l.r, 20) * 3.6), .3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: this.lacquer.material.map } }, vertexShader: vert, fragmentShader: 'varying vec4 vM, vC; varying vec3 w; varying vec2 u; uniform sampler2D t; void main() { vec2 d = (w.xz - vM.xy) / vec2(vM.z, 1.) / vM.w; float r = length(d), k = max(0., 1. - r / 3.6); gl_FragColor = vec4((texture2D(t, u).rgb * 1.4 + .05) * vC.rgb * vC.a * k * k * .55 / (.55 + r * r), 1.); }' })); this.lit.renderOrder = 1; this.halo.renderOrder = 2; this.table.add(this.lit, this.halo); this.lampColor = L.map(l => new THREE.Color(l.color).lerp(new THREE.Color('#ffb060'), .25));
  }

  /* ----- the streak a fast ball leaves on film ----- */
  trail() {
    const t = new THREE.BufferGeometry(), N = 14; t.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); t.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 8), 4));
    const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); t.setIndex(ix);
    this.trailGeo = t; this.trailMat = new THREE.MeshBasicMaterial({ color: '#b8b4ae', vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); this.trails = [];
  }
  streaks(balls) {
    balls.forEach((b, i) => {
      let t = this.trails[i]; if (!t) { t = this.trails[i] = { pts: [], m: new THREE.Mesh(this.trailGeo.clone(), this.trailMat) }; t.m.frustumCulled = false; t.m.renderOrder = 3; this.table.add(t.m); this.steel.hide.push(t.m); this.gloss.hide.push(t.m); }
      const q = t.pts; if (q.length && Math.hypot(q[0].x - b.x, q[0].y - b.y) > 260) q.length = 0; q.unshift({ x: b.x, y: b.y }); q.length = Math.min(14, q.length); t.m.visible = !b.held && !this.calm;
      const a = t.m.geometry.attributes.position, k = t.m.geometry.attributes.color;
      for (let j = 0; j < 14; j++) { const u = q[Math.min(j, q.length - 1)], v = q[Math.min(j + 1, q.length - 1)] || u, dx = u.x - v.x, dy = u.y - v.y, l = Math.hypot(dx, dy) || 1, w = 11 * (1 - j / 14), f = Math.min(.3, l / 90) * (1 - j / 13); a.setXYZ(j * 2, u.x - OX - dy / l * w, 9 + (b.h || 0), u.y - OZ + dx / l * w); a.setXYZ(j * 2 + 1, u.x - OX + dy / l * w, 9 + (b.h || 0), u.y - OZ - dx / l * w); k.setXYZW(j * 2, 1, .9, .7, f); k.setXYZW(j * 2 + 1, 1, .9, .7, f); }
      a.needsUpdate = k.needsUpdate = true;
    });
    for (let i = balls.length; i < this.trails.length; i++) { this.trails[i].m.visible = false; this.trails[i].pts.length = 0; }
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
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.post.size(); this.gloss.size(this.post.w, this.post.h); const tall = Math.max(0, Math.min(1, (h / w - .8) / 1.1)), rad = Math.PI / 180, lean = this.kit.data.meta.tilt;
    this.table.position.set(0, 0, 0); this.table.updateMatrixWorld(true); this.camera.up.set(0, Math.cos(lean), -Math.sin(lean));
    const both = f => [f(-1), f(1)], onBack = (y, x = 330, z = 6) => both(s => P(s * x, y, z).applyMatrix4(this.back.matrixWorld)), front = [...both(s => P(s * 312, 48, OZ + 60))], field = [...front, ...both(s => P(s * 290, 34, -OZ - 6))], el = (52 + 9 * tall) * rad, fov = 40 - 8 * tall;
    const near = this.frame(field, el, 0, fov, wide ? 12 : pad.hud, pad.bottom), withBack = [480, 132].map(y => this.frame([...field, ...onBack(y, 316)], el, 0, fov, pad.top, pad.bottom));
    // a tall window has room for the backglass, or at least its score, at little cost
    // the close-up: a window on the lower and one on the upper part of the table, and the camera slides between them
    const cw = 268 - 84 * tall, box = (y0, y1, wn, wf) => [...both(s => P(s * wn, 6, y1 - OZ)), ...both(s => P(s * wf, 6, y0 - OZ))], ptop = wide ? 6 : pad.hud, f2 = 44 - 6 * tall;
    this.low = this.frame(box(345 - 50 * tall, 1078, cw, cw), (45 + 11 * tall) * rad, 0, f2, ptop, Math.max(4, pad.bottom - 6), 'b'); this.high = this.frame(box(-4, 735 + 60 * tall, cw, cw), (51 + 9 * tall) * rad, 0, f2, ptop, pad.bottom, 't'); this.full = near; this.close = .16 + .32 * tall;
    // at the plunger: close by, over your right hand
    this.hand = this.frame([[372 - 40 * tall, 690], [552, 690], [372 - 40 * tall, 1192], [552, 1192]].map(([x, y]) => V(x, y, y > 1100 ? 14 : 6)), (40 + 10 * tall) * rad, -.16, 38, wide ? 14 : pad.hud, 10);
    // stand in the hall, never through its walls: with less room to step back, a wider lens. In a wide window the start card is on the right and the machine left of it
    const side = w > h * 1.25, stand = (pts, el, az, fov, top, bottom) => { for (;; fov += 3) { const f = this.frame(pts, el, az, fov, top, bottom); if (f.pos.z < 3600 && f.pos.y < 1500 || fov > 74) return f; } };
    this.shots = { play: withBack.find((s, i) => s.d <= near.d * (i ? 1.22 : 1.1)) || near,
      room: side ? stand([...both(s => P(s * 340, -760, 420)), ...onBack(500), P(1150, 100, -200)], 17 * rad, -.3, 38, h * .05, h * .04) : stand([...both(s => P(s * 335, -330, 640)), ...onBack(500)], 21 * rad, -.3, 40, pad.top + h * .03, Math.min(h * .52, pad.sheet - 30)),
      glass: this.frame([...onBack(490), ...onBack(-10), ...both(s => P(s * 330, 30, -330))], 20 * rad, 0, 36, pad.top, pad.bottom + h * .06), over: this.frame([...onBack(490), ...onBack(-10)], 18 * rad, 0, 36, pad.top, pad.over),
      whole: stand([...front, ...onBack(500), ...onBack(480, 330, -92)], 30 * rad, -.12, 36, pad.top, pad.bottom),
      enter: { pos: P(h > w ? -900 : -1500, 640, 3500), mid: P(180, 60, -700), fov: h > w ? 62 : 52 },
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
    const lane = game.state === 'play' && game.laneBall(), at = lane && !lane.auto && B.length === 1 ? 1 : 0; f.hand += (at - f.hand) * ease(at ? 3 : 6.5);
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
    if (!this.cam && !this.entered && !this.calm && name === 'room') { const e = this.shots.enter; this.entered = true; this.cam = { pos: e.pos.clone(), mid: e.mid.clone(), fov: e.fov }; this.shot = 'enter'; }
    if (!this.cam) { this.cam = { pos: to.pos.clone(), mid: to.mid.clone(), fov: to.fov }; this.shot = name; }
    if (name !== this.shot) { this.tween = { pos: this.cam.pos.clone(), mid: this.cam.mid.clone(), fov: this.cam.fov, t: 0, d: this.calm ? .001 : this.shot === 'enter' ? this.look.enter : this.shot === 'room' ? 2 : name === 'glass' ? .9 : .7 }; this.shot = name; }
    const c = this.cam, w = this.tween;
    if (w) { w.t += dt / w.d; const u = Math.min(1, w.t), e = u * u * u * (u * (u * 6 - 15) + 10); c.pos.lerpVectors(w.pos, to.pos, e); c.mid.lerpVectors(w.mid, to.mid, e); c.fov = w.fov + (to.fov - w.fov) * e; if (u >= 1) this.tween = null; } else { c.pos.copy(to.pos); c.mid.copy(to.mid); c.fov = to.fov; }
    const cam = this.camera, k = 1 - Math.exp(-dt * 3.2), live = !this.calm && name === 'play' && game.balls.length; let bx = 0, bz = 0;
    if (live) { for (const b of game.balls) { bx += b.x - OX; bz += b.y - OZ; } bx /= game.balls.length; bz /= game.balls.length; }
    this.lean.x += (bx - this.lean.x) * k; this.lean.z += (bz - this.lean.z) * k;
    // lean with the ball, breathe a little, and feel the knocks
    this.jolt *= Math.exp(-dt * 14); const j = this.calm ? 0 : this.jolt, q = name === 'room' && !this.calm ? Math.sin(t * .16) * .16 : 0, off = c.pos.clone().sub(c.mid).applyAxisAngle(P(0, 1, 0), q);
    cam.position.copy(c.mid).add(off); cam.position.x += this.lean.x * .06 + Math.sin(t * 71) * j; cam.position.y += Math.sin(t * 89) * j - this.lean.z * .03; cam.position.z += this.lean.z * .05;
    // filmed from the hand: slow drift, a little tremor, a step now and then while walking
    let hx = 0, hy = 0; if (!this.calm) { const s = (a, b, c) => Math.sin(t * a) + .6 * Math.sin(t * b + 1.7) + .35 * Math.sin(t * c + 4.1), walk = this.shot === 'room' && this.tween ? 1 : 0; cam.position.x += s(.53, 1.31, 3.7) * 3.4; cam.position.y += s(.47, 1.13, 4.3) * 2.8 + walk * Math.abs(Math.sin(t * 5.2)) * 16; hx = s(.61, 1.9, 5.3) * .0011; hy = s(.71, 2.3, 6.1) * .0011; }
    cam.fov = c.fov; cam.aspect = this.w / this.h; cam.updateProjectionMatrix(); cam.lookAt(c.mid.x + this.lean.x * .035, c.mid.y, c.mid.z + this.lean.z * .02); if (hx) { cam.rotateX(hx); cam.rotateY(hy); cam.rotateZ(hy * .6); }
    this.post.focus = cam.position.distanceTo(c.mid);
    cam.updateMatrixWorld(); const { width: pw, height: ph } = this.score.geometry.parameters, v = [-1, 1].map(s => P(s * (pw / 2 - 10), ph / 2, 0).applyMatrix4(this.score.matrixWorld).project(cam)); this.scoreInView = !(name === 'play' && mode === 0 && !this.calm) && v.every(p => Math.abs(p.x) < 1.02 && p.y < .97 && p.y > -1);
  }

  /* ----- what happens ----- */
  // parties: which events make the lamps go wild, and for how long
  on(e) {
    if (e.type === 'pin') { this.pins[e.i].k = 1; this.jolt += 3; }
    if (e.type === 'plunge') this.snap = { a: -.22 * e.c, v: 0 };
    if (e.type === 'nudge') { this.shake.vx += e.dx * 260; this.shake.vz += e.dy * 260; }
    if (e.type === 'bumper') { this.bumpers[e.i].k = 1; this.jolt += 1.4; } if (e.type === 'sling') { this.slings[e.i].userData.k = 1; this.jolt += 1; }
    const p = this.look.party[e.type]; if (p) this.party = p; if (this.look.zaps.includes(e.type)) this.zap = 1; if (e.type === 'spin') this.zap = Math.max(this.zap, .25);
  }
  celebrate() { this.party = 3; }

  render(game, dt, message, best, mode) {
    const t = performance.now() / 1000, L = this.look, ease = Math.exp(-dt * 11), dead = game.tilted ? 0 : 1; this.steel.update(game.balls, dt, 0);
    game.flippers.forEach((f, i) => { this.flippers[i].rotation.y = f.sign < 0 ? Math.PI + f.th : -f.th; }); this.spinner.rotation.x = game.spin.a;
    // the plunger follows your hand, and shivers on its spring when you let go
    const sn = this.snap; if (sn) { sn.v += (-sn.a * 2600 - sn.v * 16) * dt; sn.a += sn.v * dt; if (Math.abs(sn.a) + Math.abs(sn.v) < .004) this.snap = null; }
    const pull = (game.pull + (sn && !game.pulling ? sn.a : 0)) * 46; this.plunger.position.z = 1014 - OZ + pull; this.knob.position.z = 1150 - OZ + pull; this.spring.scale.z = Math.min(1.1, 1 - pull / 58);
    this.pins.forEach((p, i) => { p.k *= Math.exp(-dt * 12); p.out += ((game.pins[i] ? 1 : 0) - p.out) * Math.min(1, dt * (game.pins[i] ? 5 : p.k > .3 ? 0 : 7)); p.g.position.z = p.z + (1 - p.out) * 98 - p.k * 16; });
    this.drops.forEach((d, i) => { const want = game.drops[i] ? -L.drop : 0; d.position.y += (want - d.position.y) * Math.min(1, dt * 28); d.visible = d.position.y > .5 - L.drop; });

    // lamps in the wood
    const state = game.lamps(), wild = !this.calm && this.party > 0; this.party = Math.max(0, this.party - dt);
    const fast = 1 - Math.exp(-dt * 26), a = this.lit.geometry.attributes.color, h = this.halo.geometry.attributes.color;
    this.kit.Art.lamps.forEach((l, i) => {
      let v = state ? state[l.name] || 0 : this.calm ? .8 : Math.pow(Math.max(0, Math.sin(t * 2.4 - l.y * .012 + l.x * .004)), 2);
      if (wild) v = Math.sin(t * 16 + i * 1.9) > 0 ? 1 : 0;
      const k = this.level[i] = (this.level[i] || 0) + (v - (this.level[i] || 0)) * fast, c = this.lampColor[i];
      for (let j = 0; j < 4; j++) { a.setXYZW(i * 4 + j, 1, 1, 1, k); h.setXYZW(i * 4 + j, c.r, c.g, c.b, k * (l.halo || .5)); }
    });
    a.needsUpdate = h.needsUpdate = true;
    // the machine's own lamps flicker a hair, as lamps on mains do, and go out on a tilt; the hall stays
    const U = this.photo.u, hum = this.calm ? 1 : 1 + .012 * Math.sin(t * 31) + .01 * Math.sin(t * 47.3), beat = Math.sin(t * 21) > 0, blink = wild ? (beat ? .55 : 1.05) : 1; let pop = 0, kick = 0; this.power += (dead - this.power) * Math.min(1, dt * 9); const p = this.power * hum * blink, hue = this.hue || (this.hue = new THREE.Color(1, 1, 1)); if (this.mood) hue.lerp(this.mood, Math.min(1, dt * 3));
    this.bumpers.forEach((b, i) => { b.k *= ease; pop += b.k; b.ring.position.y = -13 * b.k; b.glow += ((this.bumperLit(game, i) ? 1 : .32) * dead - b.glow) * Math.min(1, dt * 12); b.cap.userData.shine.forEach(m => { m.emissiveIntensity = L.bumper * b.glow + b.k * .75; }); });
    this.slings.forEach(s => { const u = s.userData; u.k *= ease; kick += u.k; s.position.set(u.nx * u.k * 7, 0, u.ny * u.k * 7); });
    U.gi.value.copy(hue).multiplyScalar(p); this.bulbs.material.color.set(L.warm).multiply(hue).multiplyScalar(.1 + 3.4 * p); this.glass.material.color.setScalar(1.5 * (dead ? hum : .5) * (wild ? (beat ? .7 : 1.1) : 1)); this.score.material.color.setScalar(1.05); this.pane.material.uniforms.glow.value = dead ? 1 : .5;
    // flashers: one set for the table, one under the bumpers, one behind the slings
    this.zap *= Math.exp(-dt * 7); const f = this.flashK = this.calm ? 0 : Math.max(wild ? (beat ? 1 : .05) : 0, this.zap * .9, game.multiball ? .32 * Math.pow(Math.max(0, Math.sin(t * 7)), 3) : 0, this.bang * .8); U.f0.value.set(L.flash[game.multiball && Math.sin(t * 3.5) > 0 ? 1 : 0]).multiplyScalar(f * 1.6 * dead); U.f1.value.set('#ffb060').multiplyScalar(Math.min(1.6, pop) * 1.5); U.f2.value.set('#ffa050').multiplyScalar(kick * 1.4); for (const n in this.tints) if (/^dome/.test(n)) for (const m of this.tints[n]) m.emissiveIntensity = .06 + f * L.dome;
    if (this.panel.update(dt, game.score, message, game.ball && game.state !== 'over' ? game.ball : 0, best, game, t, this.loud)) this.panelTex.needsUpdate = true;
    this.animate(game, dt, t, { state, wild, dead, beat, p, U });
    // a neon tube in the hall that will not quite burn steady
    if (!this.calm && this.tubes[2]) { if (t > this.nextSick) { this.sick = t + .5; this.nextSick = t + 9 + Math.random() * 14; } const q = this.tubes[2]; q.m.color.copy(q.c).multiplyScalar(t < this.sick && Math.sin(t * 61) + Math.sin(t * 37) > .3 ? .35 : 1); }
    // the camera sets its own exposure, a moment late, as they do
    const want = this.shot === 'play' ? 3.8 : this.shot === 'glass' || this.shot === 'over' ? 2 : 4; L.expose += (want - L.expose) * (this.calm ? 1 : 1 - Math.exp(-dt * 1.6)); this.post.expose = L.expose;

    // the cabinet rocks when nudged
    const s = this.shake; if (this.calm) s.vx = s.vz = 0;
    s.vx += (-s.x * 900 - s.vx * 22) * dt; s.vz += (-s.z * 900 - s.vz * 22) * dt; s.x += s.vx * dt; s.z += s.vz * dt; this.table.position.set(s.x, 0, s.z); this.streaks(game.balls);
    // the balls keep the light from what lies under them
    const O = this.steel.list; for (const q of O) q.m.material.uniforms.gain.value = 1.7; for (let i = 0; i < 4; i++) { const q = O[i], o = U.orb.value[i]; if (q && q.m.visible) o.set(q.m.position.x + s.x, q.m.position.y, q.m.position.z + s.z, Engine.R); else o.w = 0; }
    this.bang *= Math.exp(-dt * 5); this.post.flash = this.calm ? 0 : this.bang * .07;

    // slow device: give up sharpness first, then the finer light, before smoothness
    this.slow = (this.slow || 0) * .98 + (dt > .024 ? .02 : 0);
    if (this.slow > .6 && !this.fixed) {
      this.slow = 0;
      if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .5); this.r.setPixelRatio(this.ratio); this.r.setSize(this.w, this.h, false); this.post.size(); this.gloss.size(this.post.w, this.post.h); }
      else if (this.gloss.on) this.gloss.on = false; else if (this.post.fine) this.post.fine = false; else if (this.steel.live) this.steel.live = false; else this.post.on = false;
    }
    this.moveCamera(game, mode, dt, t);
    this.post.lens += ((this.shot === 'room' ? 5200 : 30) - this.post.lens) * Math.min(1, dt * (this.shot === 'room' ? 9 : 2.4)); this.scene.updateMatrixWorld();
    this.steel.look(); this.gloss.render(this.scene, this.camera); this.post.render(this.scene, this.camera);
  }
  bumperLit() { return false; }
  animate() {}
}
root.Kit = { Stage, V, OX, OZ };
})(self);
