/* Comet Rodeo: the machine in 3D. Its shapes and the light on them come from build/; this moves what moves and runs the lamps. */
(function (root) {
'use strict';
const { Sim, Art, Room, Toys, Photo, data } = root.Comet, T = Sim.TABLE, { C } = Art, { Stage, V, OX, OZ } = root.Kit;
// where each moving part turns or slides from: x, y, height
const HUB = { flipper0: [T.flipper.xl, T.flipper.y, 0], flipper1: [T.flipper.xr, T.flipper.y, 0], spinner: [39, T.spinner.y, 24], plunger: [517, 1014, 14], spring: [517, 1080, 14], pin0: [Engine.PIN.x, Engine.PIN.y + Engine.R, 13], pin1: [Engine.mx(Engine.PIN.x), Engine.PIN.y + Engine.R, 13] };

class View extends Stage {
  get kit() { return { T, Art, Room, Toys, panel: [600, 105] }; }
  style() { return { ...super.style(), photo: true, trail: '#b8b4ae', trailHot: '#b8b4ae', expose: 1.9, bloom: .4, lacquer: .85, lit: [1, 1, 1], tilt: -data.meta.tilt, enter: 5.5, focus: [[230, 210], [500, 210], [230, 560], [500, 560]] }; }

  build() {
    const P = this.photo = new Photo(this), M = data.meta; this.moving = {}; this.sun = {}; this.metal = this.chrome = P.material({ ...M.mats.chrome }, null, false); this.surroundings(); const mats = {};
    for (const t of M.things) {
      const g = M.mats[t.mat], key = t.mat + t.part + t.far; if (t.mat === 'backglass') continue; const geo = P.geometry(t), hub = HUB[t.move]; let to = this.table;
      if (t.move) { to = this.moving[t.move]; if (!to) { to = this.moving[t.move] = new THREE.Group(); if (hub) to.position.copy(V(...hub)); to.userData.home = to.position.clone(); this.table.add(to); } if (hub) geo.translate(-to.userData.home.x, -to.userData.home.y, -to.userData.home.z); }
      if (g.kind === 'tint') { const s = P.tint(geo, g.color, to); (this.tints = this.tints || {})[t.move] = s; continue; }
      if (g.kind === 'glass') { this.bulbs = new THREE.Mesh(geo, Real.hot('#ffb870', 3, .22, 1.6)); this.table.add(this.bulbs); continue; }
      const m = mats[key] = mats[key] || P.material(g, t.part === 'none' ? null : t.part === 'shell' ? 'hall' : t.part, t.far || ['inox', 'leg'].includes(t.mat)), q = new THREE.Mesh(geo, m);
      // moulded caps and plastics let their own lamp shine through, each on its own
      if (/^cap/.test(t.move)) { q.material = P.material(g, 'table', false); q.material.emissive = new THREE.Color('#ff9a4a'); q.material.emissiveMap = q.material.map; (to.userData.shine = to.userData.shine || []).push(q.material); }
      to.add(q); if (t.mat === 'field') this.lacquer = q; if (t.mat === 'spot' || /^neon/.test(t.mat)) q.material.color.multiplyScalar(1.2);
    }
    const mv = this.moving; this.flippers = [mv.flipper0, mv.flipper1]; this.flippers.forEach((f, i) => { const r = T.flipper.rest, a = i ? -Math.PI - r : r, k = new THREE.Group(); while (f.children.length) k.add(f.children[0]); k.rotation.y = a; f.add(k); });
    this.spinner = mv.spinner; this.plunger = mv.plunger; this.spring = mv.spring; this.knob = new THREE.Object3D(); this.table.add(this.knob); this.knob.position.copy(V(517, 1162, 14));
    this.pins = [mv.pin0, mv.pin1].map(g => ({ g, z: g.position.z, out: 1, k: 0 })); this.slings = [T.slingL, T.slingR].map((t, i) => { const g = mv['sling' + i], a = t[0], b = t[2], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), s = i ? -1 : 1; g.userData = { nx: s * dy / l, ny: -s * dx / l, k: 0 }; return g; });
    this.bumpers = T.bumpers.map((b, i) => ({ ring: mv['ring' + i], cap: mv['cap' + i], k: 0 })); this.drops = T.dropFaces.map((d, i) => mv['drop' + i]); this.stands = [0, 1, 2, 3].map(i => { const g = mv['stand' + i], d = T.standFaces[i] || { nx: 1, ny: 0 }; g.userData.k = 0; g.userData.n = d; return g; });
    this.lampMesh(data.img.lit); this.backbox();
  }
  // the pins, the spring and so on are already part of the shapes
  common() {}
  // the hall as a mirror sees it, for everything on the outside
  surroundings() {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: this.photo.map('env', false) } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform sampler2D t; void main() { vec3 r = normalize(d); gl_FragColor = vec4(12. * pow(texture2D(t, vec2(atan(r.x, -r.z) / 6.28319 + .5, asin(r.y) / 3.14159 + .5)).rgb, vec3(2.6)), 1.); }' }), b = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), m); s.add(b);
    const p = new THREE.PMREMGenerator(this.r); this.hallTarget = p.fromScene(s, 0, .1, 100); this.hallEnv = this.hallTarget.texture; this.envTarget = this.hallTarget; this.scene.environment = this.hallEnv; b.geometry.dispose(); m.dispose(); p.dispose();
  }
  portrait() { this.envTarget = { dispose() {} }; const off = [this.pane], was = off.map(o => o.visible), hot = this.bulbs.material.color.clone(); this.pane.visible = false; this.bulbs.material.color.multiplyScalar(5); super.portrait(); this.bulbs.material.color.copy(hot); off.forEach((o, i) => { o.visible = was[i]; }); }
  dispose() { super.dispose(); this.photo.dispose(); this.hallTarget.dispose(); }

  backbox() {
    const g = this.back = new THREE.Group(), [x, y, z] = data.meta.back, a = data.meta.tilt, px = z * 100, up = new THREE.Vector3(0, Math.cos(a), -Math.sin(a)); void px; g.position.set(x * 100, z * 100, -y * 100).addScaledVector(up, -240); g.rotation.x = -a; this.table.add(g);
    const [w, h] = data.meta.glass, map = this.photo.map('backglassLit'), glass = this.glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, alphaTest: .5 })); glass.position.set(0, 240, .5); g.add(glass);
    // the score reels sit a little behind holes in the glass
    this.makePanel(); const at = 240 + h / 2 - (755 / 860) * h, p = new THREE.Mesh(new THREE.PlaneGeometry(w, 210 / 860 * h), new THREE.MeshBasicMaterial({ map: this.panelTex })); p.position.set(0, at, -13); g.add(p); this.score = p; const dark = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#050304' })); dark.position.set(0, 240, -15); g.add(dark);
    this.mirrorBack = new THREE.Group(); this.mirror = new THREE.Group(); this.shine = 0; g.updateMatrixWorld(true);
    const line = q => 50 + (50 - q) / 1200 * 118, end = (X, q) => [X, line(q), q]; this.pane = this.photo.glass([end(-283, 590), end(283, 590), end(283, -572), end(-283, -572)], g); this.table.add(this.pane);
  }
  // a lit insert: the bulb hangs under the lens, so its bright spot shifts as you move
  lampMesh(on) {
    const L = Art.lamps, geo = (r, y) => { const pos = [], uv = [], mid = [], ix = []; L.forEach((l, i) => { const k = r(l); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = l.x + a * k, Y = l.y + b * k; pos.push(X - OX, y, Y - OZ); uv.push(X / T.W, 1 - Y / T.H); mid.push(l.x - OX, l.y - OZ, l.pill ? 1.7 : 1, l.pill || l.r); } ix.push(...[0, 2, 1, 0, 3, 2].map(n => n + i * 4)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('mid', new THREE.Float32BufferAttribute(mid, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(L.length * 16), 4)); g.setIndex(ix); return g; };
    const vert = 'attribute vec4 mid, color; varying vec4 vM, vC; varying vec3 w; varying vec2 u; void main() { vM = mid; vC = color; u = uv; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';
    const map = this.photo.map('lit'); void on;
    this.lit = new THREE.Mesh(geo(l => l.arrow ? 28 : l.r + 5, .5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: map } }, vertexShader: vert, fragmentShader: 'varying vec4 vM, vC; varying vec3 w; varying vec2 u; uniform sampler2D t; void main() { vec4 q = texture2D(t, u); vec3 v = normalize(cameraPosition - w); vec2 d = (w.xz - vM.xy + v.xz / max(.25, v.y) * 9.) / vec2(vM.z, 1.) / vM.w; float r = dot(d, d), hot = exp(-r * 3.2), wide = exp(-r * .8); vec3 c = q.rgb * (.55 + 1.7 * wide) + mix(q.rgb, vec3(1., .86, .62), .55) * hot * 2.6; gl_FragColor = vec4(c * .5, q.a * vC.a); }' }));
    // what spills over the wood around it
    this.halo = new THREE.Mesh(geo(l => (l.pill ? 34 : l.r * 3.6), .3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: this.lacquer.material.map } }, vertexShader: vert, fragmentShader: 'varying vec4 vM, vC; varying vec3 w; varying vec2 u; uniform sampler2D t; void main() { vec2 d = (w.xz - vM.xy) / vec2(vM.z, 1.) / vM.w; float r = length(d), k = max(0., 1. - r / 3.6); gl_FragColor = vec4((texture2D(t, u).rgb * 1.4 + .05) * vC.rgb * vC.a * k * k * .55 / (.55 + r * r), 1.); }' })); this.lit.renderOrder = 1; this.halo.renderOrder = 2; this.table.add(this.lit, this.halo); this.lampColor = L.map(l => new THREE.Color(l.color).lerp(new THREE.Color('#ffb060'), .25));
  }
  effects() { super.effects(); this.sparks.visible = false; }
  // a real machine has no sparks and no numbers floating in the air
  burst() {} pop() {}

  resize(w, h, pad, wide) {
    super.resize(w, h, pad, wide); const rad = Math.PI / 180, P = (x, y, z) => new THREE.Vector3(x, y, z), tall = h > w, a = data.meta.tilt; this.camera.up.set(0, Math.cos(a), -Math.sin(a));
    // stand in the hall, never through its walls: with less room to step back, a wider lens. In a wide window the start card is on the right and the machine left of it
    const both = f => [f(-1), f(1)], onBack = (y, z = 6) => both(s => P(s * 330, y, z).applyMatrix4(this.back.matrixWorld)), side = w > h * 1.25, stand = (pts, el, az, fov, top, bottom) => { for (;; fov += 3) { const f = this.frame(pts, el, az, fov, top, bottom); if (f.pos.z < 3600 && f.pos.y < 1500 || fov > 74) return f; } };
    this.shots.room = side ? stand([...both(s => P(s * 340, -760, 420)), ...onBack(500), P(1150, 100, -200)], 17 * rad, -.3, 38, h * .05, h * .04) : stand([...both(s => P(s * 335, -330, 640)), ...onBack(500)], 21 * rad, -.3, 40, pad.top + h * .03, Math.min(h * .52, pad.sheet - 30));
    this.shots.glass = this.frame([...onBack(490), ...onBack(-10), ...both(s => P(s * 330, 30, -330))], 20 * rad, 0, 36, pad.top, pad.bottom + h * .06); this.shots.over = this.frame([...onBack(490), ...onBack(-10)], 18 * rad, 0, 36, pad.top, pad.over);
    this.shots.whole = stand([...both(s => P(s * 312, 48, OZ + 60)), ...onBack(500), ...onBack(480, -92)], 30 * rad, -.12, 36, pad.top, pad.bottom);
    this.shots.enter = { pos: P(tall ? -900 : -1500, 640, 3500), mid: P(180, 60, -700), fov: tall ? 62 : 52 };
  }
  on(e) {
    super.on(e); this.toys.on(e);
    if (e.type === 'bumper') { this.bumpers[e.i].k = 1; this.jolt += 1.4; } if (e.type === 'sling') { this.slings[e.i].userData.k = 1; this.jolt += 1; } if (e.type === 'stand') this.stands[e.i].userData.k = 1;
    if (e.type === 'stampede') { this.glance = 1.75; this.bang = .8; }
    if (['award', 'jackpot', 'stampede', 'knock', 'tamed', 'noon', 'combo'].includes(e.type)) this.party = { stampede: 2.6, noon: 3.6, combo: .5 }[e.type] || 1.4;
    if (e.type === 'noon') this.glance = 2.6; if (['ramp', 'eject', 'tamed', 'bullHit', 'spin'].includes(e.type)) this.zap = e.type === 'spin' ? .25 : 1;
  }
  celebrate() { this.party = 3; }
  heat() { return 0; }
  animate(game, dt, t) {
    const ease = Math.exp(-dt * 11), U = this.photo.u, dead = game.tilted ? 0 : 1; this.spinner.rotation.x = game.spin.a; let glow = 0, sl = 0;
    this.bumpers.forEach((b, i) => { b.k *= ease; glow += b.k; const lit = game.lit.stand[i] && game.state === 'play' && !game.tilted; b.ring.position.y = -13 * b.k; b.shine = (b.shine || 0) + ((lit ? 1 : .32) * dead - (b.shine || 0)) * Math.min(1, dt * 12); b.cap.userData.shine.forEach(m => { m.emissiveIntensity = .16 * b.shine + b.k * .75; }); });
    this.slings.forEach(s => { const u = s.userData; u.k *= ease; sl += u.k; s.position.set(u.nx * u.k * 7, 0, u.ny * u.k * 7); }); this.stands.forEach(s => { const u = s.userData; u.k *= ease; s.position.set(-4 * u.k * u.n.nx, 0, -4 * u.k * u.n.ny); });
    this.drops.forEach((d, i) => { const want = game.drops[i] ? -28.5 : 0; d.position.y += (want - d.position.y) * Math.min(1, dt * 28); d.visible = d.position.y > -28; });
    // the machine's own lamps flicker a hair, as lamps on mains do, and go out on a tilt; the hall stays
    this.power = (this.power ?? 1) + (dead - (this.power ?? 1)) * Math.min(1, dt * 9); const hum = this.calm ? 1 : 1 + .012 * Math.sin(t * 31) + .01 * Math.sin(t * 47.3), wild = !this.calm && this.party > 0; const p = this.power * hum * (wild ? (Math.sin(t * 21) > 0 ? .55 : 1.05) : 1); U.gi.value.setScalar(p); this.bulbs.material.color.set('#ffb870').multiplyScalar(.1 + 3.4 * p); this.glass.material.color.setScalar(1.5 * (game.tilted ? .5 : hum) * (wild ? (Math.sin(t * 21) > 0 ? .7 : 1.1) : 1)); this.score.material.color.setScalar(1.05); this.pane.material.uniforms.glow.value = game.tilted ? .5 : 1;
    // the camera sets its own exposure, a moment late, as they do
    const want = this.shot === 'play' ? 3.8 : this.shot === 'glass' || this.shot === 'over' ? 2 : 4; this.look.expose += (want - this.look.expose) * (this.calm ? 1 : 1 - Math.exp(-dt * 1.6));
    this.zap = (this.zap || 0) * Math.exp(-dt * 7); const f = this.calm ? 0 : wild ? (Math.sin(t * 21) > 0 ? 1 : .05) : Math.max(this.zap * .9, game.multiball ? .32 * Math.pow(Math.max(0, Math.sin(t * 7)), 3) : 0, this.bang * .8); this.flashK = f; U.f0.value.set(game.multiball && Math.sin(t * 3.5) > 0 ? '#ff5a30' : '#ff9040').multiplyScalar(f * 1.6 * dead); U.f1.value.set('#ffb060').multiplyScalar(Math.min(1.6, glow) * 1.5); U.f2.value.set('#ffa050').multiplyScalar(sl * 1.4); if (this.tints.dome) this.tints.dome.emissiveIntensity = .06 + f * 5;
    this.list = this.steel.list; for (const s of this.list) s.m.material.uniforms.gain.value = 1.7; for (let i = 0; i < 4; i++) { const s = this.list[i], o = U.orb.value[i]; if (s && s.m.visible) o.set(s.m.position.x + this.table.position.x, s.m.position.y, s.m.position.z + this.table.position.z, Engine.R); else o.w = 0; }
  }
}
root.Comet.View = View;
})(self);
