/* Orbit Breaker: the black hole, the rocket and its tower, the ball lock, the dock, and the rails between them. */
(function (root) {
'use strict';
const { Sim, Art } = root.Orbit, T = Sim.TABLE, { C } = Art, { V, OX, OZ, along, trough, wires, rail } = root.Kit, H = T.hole;
const at = (x, y, h, g) => g.translate(x - OX, h, y - OZ), cyl = (x, y, r, h, y0 = 0, n = 14) => at(x, y, y0 + h / 2, new THREE.CylinderGeometry(r, r, h, n));

class Toys {
  constructor(view) { this.v = view; this.t = 0; this.gulp = 0; this.fire = 0; this.shake = 0; this.lift = 0; this.vy = 0; this.up = false; this.build(); }
  build() {
    const v = this.v, steel = v.steelMat, glow = v.tex(Paint.glow());

    // the funnel: hot gas on its way down, brighter the closer it gets, and then nothing
    const prof = []; for (let i = 0; i <= 26; i++) { const d = H.r * (1 - i / 27); prof.push(new THREE.Vector2(d, -52 * Math.pow(1 - d / H.r, 1.7) - .5)); } prof.push(new THREE.Vector2(2, -140));
    this.swirl = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `
      varying vec3 p; uniform float t, k;
      float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 q, float w) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(vec2(mod(i.x, w), i.y)), h(vec2(mod(i.x + 1., w), i.y)), f.x), mix(h(vec2(mod(i.x, w), i.y + 1.)), h(vec2(mod(i.x + 1., w), i.y + 1.)), f.x), f.y); }
      void main() {
        float r = length(p.xz) / ${H.r.toFixed(1)}, a = atan(p.z, p.x) / 6.28318;
        // each ring turns at its own pace; two layers take turns, so the spiral never winds up for ever
        float s = 0.; for (int j = 0; j < 2; j++) { float u = fract(t * .16 + float(j) * .5), w = 1. - abs(u * 2. - 1.); float b = a - u * 1.5 / (r + .22) - log(r + .05) * .55; s += w * (n(vec2(b * 5., r * 13.), 5.) * .4 + n(vec2(b * 11., r * 34. + 7.), 11.) * .38 + n(vec2(b * 23., r * 80.), 23.) * .3); }
        float heat = smoothstep(1.02, .36, r); vec3 c = mix(vec3(.22, .025, .01), vec3(1.15, .28, .03), smoothstep(.3, .75, s)); c = mix(c, vec3(2.5, 1.35, .45), smoothstep(.62, .98, s) * heat);
        c *= .35 + heat * 1.7; c += vec3(2.2, 1.1, .35) * smoothstep(.05, .0, abs(r - .36)) * .6; c *= smoothstep(.3, .36, r); c *= k; gl_FragColor = vec4(c, 1.);
      }` }); const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), this.swirl); bowl.position.copy(V(H.x, H.y)); v.table.add(bowl);
    const flat = (w, map, x, y, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.copy(V(x, y, h)); m.renderOrder = 2; v.table.add(m); return m; }; const [hc, hg] = Paint.canvas(256, 256), hq = hg.createRadialGradient(128, 128, 52, 128, 128, 126); hq.addColorStop(0, 'rgba(255,255,255,0)'); hq.addColorStop(.1, 'rgba(255,255,255,.8)'); hq.addColorStop(.4, 'rgba(255,255,255,.25)'); hq.addColorStop(1, 'rgba(255,255,255,0)'); hg.fillStyle = hq; hg.fillRect(0, 0, 256, 256); this.halo = flat(360, v.tex(hc), H.x, H.y, 3); this.halo.material.color.set('#ff7a20');

    // rails: a sea-green channel past the hole, bare wire everywhere else
    const wire = [], lock = T.rails.lock, assist = T.rails.assist, clear = (c, o, e) => v.mat(c, { roughness: .08, transparent: true, opacity: o, side: THREE.DoubleSide, envMapIntensity: .4, emissive: c, emissiveIntensity: e, depthWrite: false });
    this.green = clear('#35c4bc', .3, .2); const ch = trough(assist, assist.len - 40, 27, 20), cn = ch.attributes.position.count / 4, cc = []; for (let i = 0; i < cn; i++) { const x = ch.attributes.position.getX(i * 4) + OX, k = Math.max(.22, Math.min(1, Math.abs(x - 268) / 60 - .25)); for (let j = 0; j < 4; j++) cc.push(1, 1, 1, j % 3 ? k : Math.min(1, k + .2)); } ch.setAttribute('color', new THREE.Float32BufferAttribute(cc, 4)); this.green.vertexColors = true; const tr = v.add(ch, this.green, { cast: false }); tr.renderOrder = 4; this.edge = v.hdr('#7ff5ea', .9); v.add([-22, 22].map(s => along(assist, s, 20, 34, assist.len - 40, 1.1)), this.edge, { cast: false });
    const posts = []; for (const d of [60, 130, 200, 262, 320, 372, 415, 450]) { const q = Engine.onRail(assist, d); for (const s of d < 250 ? [24] : [-24]) { const x = q.x - q.dy * s, y = q.y + q.dx * s; if (Math.hypot(x - H.x, y - H.y) < H.r + 4 || Art.lamps.some(l => Math.hypot(x - l.x, y - l.y) < l.r + 6)) continue; posts.push(cyl(x, y, 3, q.h + 24), cyl(x, y, 5, 4, q.h + 22), cyl(x, y, 5, 4)); } } v.add(posts, steel);
    const deep = v.mat('#15171d', { roughness: .4, metalness: .6, envMapIntensity: .5, side: THREE.DoubleSide }); v.add(trough(lock, 322, 27, 10), deep); wire.push(...[-20, 20].map(s => along(lock, s, 17, 20, 330, 2)), ...wires(lock, 312, lock.len), ...wires(T.rails.dock, 26, T.rails.dock.len), ...wires(T.rails.spiral, 12, T.rails.spiral.len - 20));
    for (const y of [360, 500, 640]) { const L = y && lock.pts.filter(p => p[3] > 420).reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a)), D = T.rails.dock.pts.filter(p => p[3] > 420).reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a)); wire.push(cyl(17, L[1], 2.2, L[2] + 8), cyl(492, D[1], 2.2, D[2] + 8)); }
    for (const [x, y, h] of [[354, 262, 118], [366, 168, 122], [462, 176, 114]]) wire.push(cyl(x, y, 2.4, h)); wire.push(at(93, 446, 1.5, new THREE.BoxGeometry(52, 2, 10)), at(378, 446, 1.5, new THREE.BoxGeometry(52, 2, 10))); v.add(wire, v.steelMat);

    // signs
    const sign = (t, w, h, x, y, z, tilt, lit) => { const c = v.tex(Art.plate(t, Math.round(w * 5), Math.round(h * 5), h * 2.7, lit)), m = v.add(new THREE.BoxGeometry(w, h, 4), [v.brushed, v.brushed, v.brushed, v.brushed, v.mat('#fff', { map: c, roughness: .35, emissive: '#fff', emissiveMap: c, emissiveIntensity: lit ? 1.1 : .3 }), v.brushed]); m.position.copy(V(x, y, z)); m.rotation.x = tilt; return m; };
    this.lockSign = sign('BALL LOCK', 92, 26, 92, 128, 118, -.5, true); v.add([cyl(56, 126, 2.4, 108), cyl(128, 126, 2.4, 108)], steel);

    // the dock: a steel arch over a hole
    const D = T.dock, arch = new THREE.Shape([[-25, 0], [-25, 34], [-18, 46], [18, 46], [25, 34], [25, 0], [17, 0]].map(p => new THREE.Vector2(...p))); arch.lineTo(17, 16); arch.absarc(0, 16, 17, 0, Math.PI, false); arch.lineTo(-17, 0); arch.closePath();
    const ag = new THREE.ExtrudeGeometry(arch, { depth: 24, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 2, curveSegments: 18 }); v.add(ag, v.brushed).position.copy(V(D.x, 408)); this.dockSign = sign('DOCK', 42, 15, D.x, 434, 40, -.12, false); const pit = new THREE.Mesh(new THREE.CircleGeometry(17, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#030305' })); pit.position.copy(V(D.x, 418, .7)); v.table.add(pit); this.dockLamp = flat(96, glow, D.x, 446, 2);

    // the launch pad
    const P = T.pad, top = 22; v.add([cyl(P.x, P.y, 38, 10, top, 40), cyl(P.x, P.y, 31, 8, top + 10, 36), ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283; return cyl(P.x + Math.cos(a) * 34, P.y + Math.sin(a) * 34, 2.2, 3, top + 10, 8); })], v.brushed); this.padLight = v.hdr('#ff9a2e', 1.6); v.add(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283 + .2; return cyl(P.x + Math.cos(a) * 23, P.y + Math.sin(a) * 23, 4.2, 1.4, top + 17.6, 14); }), this.padLight, { cast: false });
    // the tower: four legs, cross-braces and an arm
    const tw = [], X = 438, Y = 206, W = 11, TOP = 150, bar = (a, b, r) => { const p = V(...a), q = V(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const m = p.add(q).multiplyScalar(.5); return g.translate(m.x, m.y, m.z); };
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tw.push(bar([X + a * W, Y + b * W, top], [X + a * W, Y + b * W, TOP], 1.7)); for (let h = top + 14, i = 0; h < TOP; h += 19, i++) for (const [a, b, c, d] of [[-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1], [-1, -1, 1, -1]]) { tw.push(bar([X + a * W, Y + b * W, h], [X + c * W, Y + d * W, h], 1.1)); if (h + 19 < TOP + 4) tw.push(i % 2 ? bar([X + a * W, Y + b * W, h], [X + c * W, Y + d * W, h + 19], .9) : bar([X + c * W, Y + d * W, h], [X + a * W, Y + b * W, h + 19], .9)); }
    tw.push(at(X, Y, TOP, new THREE.BoxGeometry(28, 3, 28))); v.add(tw, v.mat('#5d646c', { metalness: .9, roughness: .4 })); this.arm = v.add([bar([X, Y, 118], [P.x + 9, P.y - 6, 118], 1.8), bar([X, Y, 88], [P.x + 11, P.y - 6, 88], 1.8)], v.mat('#a83a24', { roughness: .5 })); this.beacon = Real.hot('#ff2a1a', 2); v.add(at(X, Y, TOP + 5, new THREE.SphereGeometry(3.4, 12, 8)), this.beacon, { cast: false });

    // the rocket
    const r = this.rocket = new THREE.Group(); r.position.copy(V(P.x, P.y, top + 22)); v.table.add(r); const lathe = (p, m) => v.add(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 32), m, { to: r }), hull = v.mat('#d5dade', { metalness: 1, roughness: .2, envMapIntensity: 1.1 }), red = v.mat('#c51d22', { roughness: .28, envMapIntensity: .4 });
    lathe([[0, 5], [8, 5], [12, 14], [14.5, 34], [14.2, 58], [12.4, 78]], hull); lathe([[12.6, 77], [12.2, 80], [10.6, 90]], red); lathe([[10.6, 90], [7.6, 103], [3.6, 115], [1, 122], [.9, 134], [0, 134]], hull); lathe([[14.9, 38], [15, 42]], v.mat('#2a2e34')); lathe([[5, 6], [8.5, -3], [7.6, -3], [4, 5]], v.mat('#5a5148', { metalness: 1, roughness: .35, side: THREE.DoubleSide }));
    const fin = new THREE.Shape([[12, 40], [27, 14], [27, -8], [22, -8], [11, 10]].map(p => new THREE.Vector2(...p))); for (let i = 0; i < 4; i++) v.add(new THREE.ExtrudeGeometry(fin, { depth: 2.4, bevelEnabled: false }).translate(0, 0, -1.2).rotateY(i * Math.PI / 2 + .6), hull, { to: r }); v.add(new THREE.SphereGeometry(4, 16, 10).scale(1, 1, .5).translate(0, 64, 13.4), v.hdr('#8fd0ff', 1.3), { to: r, cast: false });
    // its flame, in two layers, and the smoke that stays behind
    const flame = (w, h, c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 20, 1, true).rotateX(Math.PI).translate(0, -h / 2 - 2, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); r.add(m); return m; }; this.flames = [flame(9, 74, new THREE.Color(3, .9, .15)), flame(5, 44, new THREE.Color(4, 3, 1.6))]; this.flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(3, 1.3, .4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.flare.scale.set(150, 150, 1); this.flare.position.y = -12; r.add(this.flare);
    this.smoke = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#8a7466', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; v.table.add(s); return { s, l: 0 }; }); this.nextPuff = 0;

    // small bulbs, and rings of light for every blow
    const bulbs = [[122, 446], [345, 446], [408, 446], [455, 452], [64, 446], [122, 300], [348, 300], [122, 170], [58, 772], [448, 772], [27, 556]].map(([x, y]) => [x, y, 32]).concat([[354, 262, 126], [366, 168, 130], [462, 176, 122]]);
    this.bulbs = [0, 1].map(k => v.add(bulbs.filter((_, i) => i % 2 === k).map(([x, y, h]) => at(x, y, h, new THREE.SphereGeometry(3.2, 16, 12))), Real.hot('#ffc878', 2, .2, 1.8), { cast: false }));
    const [rc, rg] = Paint.canvas(256, 256), q = rg.createRadialGradient(128, 128, 60, 128, 128, 126); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.75, 'rgba(255,255,255,.3)'); q.addColorStop(.93, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); rg.fillStyle = q; rg.fillRect(0, 0, 256, 256); const rt = v.tex(rc); this.rings = Array.from({ length: 14 }, () => { const m = flat(2, rt, 0, 0, 2); m.visible = false; return { m, l: 0 }; }); this.nextRing = 0;
  }
  ring(x, y, color, size, life = .5, h = 2, inward = false) { if (this.v.calm) return; const r = this.rings[this.nextRing = (this.nextRing + 1) % this.rings.length]; Object.assign(r, { l: 1, k: 1 / life, size, inward, c: new THREE.Color(color) }); r.m.position.copy(V(x, y, h)); r.m.visible = true; }
  puff(n, big = 1) { if (this.v.calm) return; for (let i = 0; i < n; i++) { const p = this.smoke[this.nextPuff = (this.nextPuff + 1) % this.smoke.length], a = Math.random() * 6.283, s = 40 + Math.random() * 90; Object.assign(p, { l: 1, k: .5 + Math.random() * .4, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 8 + Math.random() * 30, size: (30 + Math.random() * 30) * big }); p.s.position.copy(V(T.pad.x, T.pad.y, 40)); p.s.visible = true; } }
  on(e) {
    const v = this.v, fire = [C.gold, C.orange, '#fff0d0'], P = T.pad;
    if (e.type === 'swirl') this.ring(H.x, H.y, C.orange, 190, .6, 3);
    if (e.type === 'swallow') { this.gulp = 1; for (let i = 0; i < 4; i++) this.ring(H.x, H.y, i % 2 ? '#ffd884' : C.orange, 420 + i * 120, .5 + i * .16, 3 + i, true); v.burst(H.x, H.y, 4, 34, fire, 420); }
    if (e.type === 'dock') this.ring(T.dock.x, 440, C.gold, 90, .4);
    if (e.type === 'launch') { this.fire = Math.max(this.fire, .9); this.shake = 1; this.puff(7); v.burst(e.x, e.y, 40, 16, fire, 260); }
    if (e.type === 'liftoff') { this.fire = 3.4; this.going = 1.7; this.shake = 2; }
    if (e.type === 'calm') this.up = false;
    if (e.type === 'ramp') { const L = T.rails[e.name], q = Engine.onRail(L, L.crest), hue = e.name === 'lock' ? C.gold : C.teal; if (e.name === 'assist') this.sweep = 1; this.ring(q.x, q.y, hue, 90, .6, q.h + 4); v.burst(q.x, q.y, q.h + 10, 16, [hue, '#fff0d0'], 240); }
    if (e.type === 'lock') { this.ring(e.x, e.y, C.gold, 120, .6, 60); v.burst(e.x, e.y, 60, 22, fire, 280); this.blink = 1.6; }
    if (e.type === 'eject') { v.burst(e.x, e.y, 60, 16, fire, 280); v.jolt += 2; }
    if (e.type === 'jackpot' || e.type === 'superjackpot') { const n = e.type === 'jackpot' ? 3 : 7; for (let i = 0; i < n; i++) this.ring(H.x, H.y, [C.orange, C.gold, C.red][i % 3], 200 + i * 130, .6 + i * .16, 4); v.burst(H.x, H.y, 20, n * 18, fire, 680); }
    if (e.type === 'multiball') for (let i = 0; i < 4; i++) this.ring(93, 220, i % 2 ? C.orange : C.gold, 260 + i * 160, .8 + i * .2, 30);
    if (e.type === 'missionDone') for (let i = 0; i < 5; i++) this.ring(253, 620, i % 2 ? C.teal : C.gold, 220 + i * 150, .7 + i * .2);
  }
  update(game, dt, party) {
    this.t += dt; const t = this.t, v = this.v, calm = v.calm, dead = game.tilted ? .08 : 1, L = game.lamps() || {}; this.gulp *= Math.exp(-dt * 2.2); this.sweep = (this.sweep || 0) * Math.exp(-dt * 2); this.shake *= Math.exp(-dt * 3); this.blink = Math.max(0, (this.blink || 0) - dt);
    this.swirl.uniforms.t.value += dt * (calm ? .3 : game.open ? 1.5 : .8) * (1 + this.gulp * 4); this.swirl.uniforms.k.value += (dead * (game.open || !game.ball ? 1.1 : .65) + this.gulp * 1.6 - this.swirl.uniforms.k.value) * Math.min(1, dt * 7); this.halo.material.color.set('#ff7a20').multiplyScalar(dead * (.09 + (game.open ? .16 + (calm ? 0 : .06 * Math.sin(t * 6)) : 0) + this.gulp));
    this.green.emissiveIntensity = dead * (.12 + (L.assist || 0) * .14 + this.sweep * 1.4 + (party ? .3 : 0)); this.edge.color.set('#7ff5ea').multiplyScalar(dead * (.35 + (L.assist || 0) * .5 + this.sweep * 2));
    this.lockSign.material[4].emissiveIntensity = dead * (this.blink > 0 || game.multiball ? (Math.sin(t * 20) > 0 || calm ? 1.8 : .3) : game.lockLit ? 1.2 : .35); this.dockSign.material[4].emissiveIntensity = dead * (.3 + (L.dock || 0) * 1); this.dockLamp.material.color.set('#ffab2e').multiplyScalar(dead * (L.dock || 0) * .8);
    this.bulbs.forEach((m, i) => m.material.color.set('#ffbe68').multiplyScalar(dead * (party && !calm ? (Math.sin(t * 18 + i * Math.PI) > 0 ? 4.6 : .4) : 2.4))); this.beacon.color.set('#ff2a1a').multiplyScalar(Math.sin(t * 3) > .2 ? 3 : .4); this.padLight.color.set('#ff9a2e').multiplyScalar(dead * (1.2 + this.fire * 1.5 + (game.liftoffLit && Math.sin(t * 9) > 0 ? 2 : 0)));

    // lift-off: it goes up and out of sight, and drops back on to its pad when the fun is over
    const r = this.rocket, wait = this.going > 0; if (wait) { this.going -= dt; if (this.going <= 0) { this.up = true; this.vy = 20; } this.puff(Math.random() < dt * 40 ? 2 : 0, 1.5); }
    if (this.up && !game.breaker && !wait) this.up = false; if (this.up) { this.vy += 620 * dt; this.lift = Math.min(2600, this.lift + this.vy * dt); if (this.lift < 500) this.puff(Math.random() < dt * 30 ? 2 : 0, 1.6); } else if (this.lift > 0) { this.lift *= Math.exp(-dt * 2.6); if (this.lift < .4) this.lift = 0; }
    r.visible = this.lift < 2500; if (!(this.up && this.lift > 1500)) this.fire = this.up || this.lift > 3 ? 1 : Math.max(0, this.fire - dt); const k = calm ? 0 : this.shake; r.position.copy(V(T.pad.x, T.pad.y, 44 + this.lift)); r.position.x += Math.sin(t * 90) * k * .9; r.rotation.z = Math.sin(t * 71) * k * .012; this.arm.rotation.y = 0; this.arm.visible = this.lift < 1;
    const f = Math.min(1, this.fire * 2) * (this.up ? 1.5 : .8), j = calm ? 1 : .85 + Math.random() * .3; this.flames.forEach((m, i) => { m.visible = f > .02; m.scale.set(1, Math.max(.01, f * j * (i ? 1.1 : 1)), 1); }); this.flare.visible = f > .02; this.flare.material.opacity = Math.min(1, f) * j * .9;
    for (const p of this.smoke) { if (p.l <= 0) continue; p.l -= dt * p.k; p.vx *= 1 - dt * 1.2; p.vz *= 1 - dt * 1.2; const s = p.s; s.position.x += p.vx * dt; s.position.z += p.vz * dt; s.position.y += p.vy * dt; const u = 1 - Math.max(0, p.l); s.scale.setScalar(p.size * (1 + u * 2.4)); s.material.opacity = Math.max(0, p.l) * .34; s.visible = p.l > 0; }
    for (const q of this.rings) { if (q.l <= 0) continue; q.l -= dt * q.k; const u = 1 - Math.max(0, q.l), z = Math.max(.1, q.size * (q.inward ? Math.pow(1 - u, 1.6) : 1 - Math.pow(1 - u, 2.4))); q.m.scale.set(z, 1, z); q.m.material.color.copy(q.c).multiplyScalar(q.inward ? 1.7 * u : 2.1 * Math.max(0, q.l) ** 1.3); q.m.visible = q.l > 0; }
  }
}
root.Orbit.Toys = Toys;
})(self);
