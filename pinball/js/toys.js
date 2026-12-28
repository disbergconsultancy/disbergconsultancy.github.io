/* Comet Rodeo: the canyon ramp, the bull, the lasso, meteor stones and the little bulbs. */
(function (root) {
'use strict';
const T = Sim.TABLE, { C } = Art, OX = 270, OZ = 540, V = (x, y, h = 0) => new THREE.Vector3(x - OX, h, y - OZ);
class Toys {
  constructor(view) { this.v = view; this.t = 0; this.build(); }
  hdr(color, k, o = {}) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), ...o }); }
  build() {
    const v = this.v, chrome = v.chrome, red = v.mat(C.red, { roughness: .3 }), cream = v.mat(C.cream, { roughness: .35 });
    const curve = (L, side, up, from, to) => new THREE.CatmullRomCurve3(L.pts.filter((p, i) => p[3] >= from && p[3] <= to && (i % 3 === 0 || i === L.pts.length - 1)).map(p => { const q = Sim.onRail(L, Math.max(.1, Math.min(L.len - .1, p[3]))); return V(q.x - q.dy * side, q.y + q.dx * side, q.h + up); }));
    const tube = (c, r, n = 90) => new THREE.TubeGeometry(c, n, r, 8), wire = [];
    this.troughs = {}; this.signs = [];
    for (const [L, tint, label] of [[T.rails.canyon, '#ff7a1c', 'Canyon run'], [T.rails.comet, '#19b8c4', 'Comet trail'], [T.rails.lasso, null, '']]) {
      const end = L.len; let from = 0;
      if (tint) {
        // the trough you shoot into: clear coloured plastic with steel edges
        const n = L.pts.findIndex(p => p[3] > L.crest - 60), pos = [], ix = [];
        for (let i = 0; i <= n; i++) { const q = Sim.onRail(L, Math.max(.1, L.pts[i][3])), nx = -q.dy, ny = q.dx; for (const [s, u] of [[-22, 19], [-20, 1], [20, 1], [22, 19]]) pos.push(q.x + nx * s - OX, q.h + u, q.y + ny * s - OZ); if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, b = i * 4 + k; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
        const t = v.add(g, v.mat(tint, { roughness: .12, transparent: true, opacity: .42, side: THREE.DoubleSide, envMapIntensity: .9, emissive: tint, emissiveIntensity: .22 })); t.renderOrder = 4; this.troughs[L.name] = { m: t.material, glow: 0 };
        from = L.pts[n][3] - 14; for (const s of [-22, 22]) wire.push(tube(curve(L, s, 19, 0, from + 16), 1.5, 50));
        wire.push(new THREE.BoxGeometry(44, 1.4, 12).translate(L.pts[0][0] - OX, 1.2, L.mouth + 3 - OZ));
        const [c, h] = Art.canvas(400, 112); h.fillStyle = C.plum; h.beginPath(); h.roundRect(4, 4, 392, 104, 26); h.fill(); h.lineWidth = 8; h.strokeStyle = tint; h.stroke(); Art.text(h, label, 200, 60, 54, C.yellow, { f: 'Shrikhand' });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(66, 18.5), new THREE.MeshBasicMaterial({ map: v.tex(c), transparent: true })), m = Sim.onRail(L, 34); sign.position.copy(V(m.x, m.y + 4, m.h + 30)); sign.rotation.x = -.6; v.table.add(sign); this.signs.push(sign);
      } else wire.push(new THREE.TorusGeometry(20, 1.6, 8, 32).rotateX(Math.PI / 2).translate(T.saucer.x - OX, 30, T.saucer.y - OZ));
      // two wires to roll on, two to keep the ball in, and hoops to hold them
      for (const [s, u] of [[-9, .6], [9, .6], [-15.5, 15], [15.5, 15]]) wire.push(tube(curve(L, s, u, from, end), 1.45, 110));
      for (let d = from + 20; d < end - 6; d += 58) { const q = Sim.onRail(L, d); wire.push(new THREE.TorusGeometry(17, 1.4, 6, 18, Math.PI).rotateZ(Math.PI).rotateY(Math.atan2(q.dx, q.dy)).translate(q.x - OX, q.h + 14, q.y - OZ)); }
      if (tint) for (const y of [380, 500, 620]) { const p = L.pts.filter(p => p[3] > L.crest).reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a)), x = p[0] > 253 ? 489 : 17; wire.push(new THREE.CylinderGeometry(2, 2, p[2] + 8, 8).translate(x - OX, (p[2] + 8) / 2, p[1] - OZ)); }
    }
    v.add(wire, chrome);

    // the bull, asleep under the moon
    const b = this.bull = new THREE.Group(); b.position.copy(V(T.bull.x, T.bull.y, -90)); v.table.add(b); const yellow = v.mat(C.yellow, { roughness: .28, emissive: '#ff8a10', emissiveIntensity: .12 }), dark = v.mat(C.plum, { roughness: .3 }), pink = v.mat('#f58a78', { roughness: .4 }), white = v.mat('#fffaf0', { roughness: .15, emissive: '#fff', emissiveIntensity: .25 }); this.hide = yellow;
    const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = v.add(new THREE.SphereGeometry(r, 28, 20), m, { to: b }); q.position.set(x, y, z); q.scale.set(sx, sy, sz); return q; };
    ball(30, yellow, 0, 24, 0); for (const [x, y, z, r] of [[-18, 42, 8, 7], [20, 36, 10, 5.5], [2, 52, -4, 6], [-25, 22, 8, 5]]) ball(r, v.mat(C.orange), x, y, z, 1, .7, 1);
    ball(17, pink, 0, 15, 22, 1.15, .78, .8); for (const s of [-1, 1]) { ball(3, dark, s * 7, 18, 34.5); ball(8, white, s * 11.5, 37, 21); ball(4, dark, s * 10.5, 38, 28.3); const br = v.add(new THREE.BoxGeometry(16, 4.5, 6), dark, { to: b }); br.position.set(s * 12, 47, 22); br.rotation.z = s * .42;
      const pts = [[24, 40, 0], [40, 44, 2], [50, 56, 4], [50, 74, 6]].map(p => new THREE.Vector3(p[0] * s, p[1], p[2])), cv = new THREE.CatmullRomCurve3(pts), hg = new THREE.TubeGeometry(cv, 18, 1, 12), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const k = Math.floor(i / 13) / 18, o = cv.getPointAt(k), w = 7.5 * (1 - k * .93); hp.setXYZ(i, o.x + (hp.getX(i) - o.x) * w, o.y + (hp.getY(i) - o.y) * w, o.z + (hp.getZ(i) - o.z) * w); } hg.computeVertexNormals(); v.add(hg, cream, { to: b }); }
    const ring = v.add(new THREE.TorusGeometry(6.5, 1.5, 8, 24), v.mat('#ffd166', { metalness: 1, roughness: .2 }), { to: b }); ring.position.set(0, 9, 36);
    this.hole = new THREE.Mesh(new THREE.CircleGeometry(35, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#120411', transparent: true, opacity: 0, depthWrite: false })); this.hole.position.copy(V(T.bull.x, T.bull.y, .9)); v.table.add(this.hole);

    // a rope of light over the lasso hole
    this.rope = new THREE.Mesh(new THREE.TorusGeometry(25, 1.5, 8, 48).rotateX(Math.PI / 2), this.hdr(C.yellow, 2.2)); this.rope.position.copy(V(T.saucer.x, T.saucer.y, 44)); v.table.add(this.rope);

    // small bulbs along the rubbers and rails
    const at = [...T.slingL, ...T.slingR].map(p => [p[0], p[1], 40]).concat([[58, 772, 30], [448, 772, 30], [92, 446, 34], [68, 334, 34], [286, 414, 34], [438, 337, 32], [492, 404, 32], [464, 446, 32], [150, 104, 28], [370, 104, 28], [20, 700, 30], [20, 480, 30], [486, 690, 30]]);
    this.bulbs = [0, 1].map(k => { const m = this.hdr('#ffd08a', 2), list = at.filter((_, i) => i % 2 === k).map(([x, y, z]) => new THREE.SphereGeometry(3.1, 12, 8).translate(x - OX, z, y - OZ)); const q = v.add(list, m, { cast: false }); return q; });

    // things that stand on the shelf outside the arch
    const cactus = v.mat('#2f9d74', { roughness: .55 }), cap = (r, l, x, y, z, m) => { const q = v.add(new THREE.CapsuleGeometry(r, l, 6, 14), m); q.position.set(x - OX, y, z - OZ); return q; };
    cap(10, 46, 34, 62, 34, cactus); cap(6, 14, 14, 66, 34, cactus); cap(6, 18, 55, 74, 34, cactus); for (const [x, y] of [[20, 58], [48, 64]]) { const q = cap(5.5, 14, x, y, 34, cactus); q.rotation.z = Math.PI / 2; }
    const rocket = new THREE.LatheGeometry([[0, 78], [5, 70], [11, 54], [14, 34], [12, 12], [8, 2], [0, 2]].map(p => new THREE.Vector2(...p)), 28); const rk = v.add(rocket, cream); rk.position.copy(V(508, 34, 40)); const nose = v.add(new THREE.LatheGeometry([[0, 80], [5.4, 70.5], [11.4, 54], [0, 54]].map(p => new THREE.Vector2(...p)), 28), red); nose.position.copy(rk.position); for (let i = 0; i < 3; i++) { const f = v.add(new THREE.BoxGeometry(14, 24, 2.5).translate(16, 8, 0).rotateY(i * 2.094 + .5), red); f.position.copy(rk.position); } const port = v.add(new THREE.SphereGeometry(5, 16, 12), this.hdr(C.sky, 1.4), { cast: false }); port.position.copy(V(508, 46, 78));

    // pools of effects: shock rings and meteor stones
    const [rc, rg] = Art.canvas(256, 256), q = rg.createRadialGradient(128, 128, 60, 128, 128, 126); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.75, 'rgba(255,255,255,.35)'); q.addColorStop(.92, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); rg.fillStyle = q; rg.fillRect(0, 0, 256, 256); const rt = v.tex(rc);
    const flat = (w, map) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.renderOrder = 2; v.table.add(m); return m; };
    this.rings = Array.from({ length: 12 }, () => ({ m: flat(2, rt), l: 0 })); this.nextRing = 0; const glow = v.tex(Art.glow());
    this.stones = Array.from({ length: 6 }, () => { const m = v.add(new THREE.IcosahedronGeometry(12, 1), v.mat('#5a2a1c', { roughness: .8, emissive: '#ff5a10', emissiveIntensity: 1.6, flatShading: true })), halo = flat(110, glow), tail = new THREE.Mesh(new THREE.CylinderGeometry(15, 1, 460, 12, 1, true).translate(0, 230, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, .3), transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = tail.visible = false; v.table.add(tail); return { m, halo, tail }; });
    this.fall = new THREE.Vector3(-.4, 1, -.5).normalize(); this.stones.forEach(s => s.tail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.fall));
  }
  ring(x, y, color, size, life = .5, h = 2) { if (this.v.calm) return; const r = this.rings[this.nextRing = (this.nextRing + 1) % this.rings.length]; Object.assign(r, { l: 1, k: 1 / life, size, c: new THREE.Color(color) }); r.m.position.copy(V(x, y, h)); r.m.visible = true; }
  on(e) {
    const fire = [C.yellow, C.orange, C.cream], v = this.v, hot = [C.red, C.yellow, C.sky];
    if (e.type === 'bumper') { const b = T.bumpers[e.i]; this.ring(b.x, b.y, hot[e.i], e.lit ? 120 : 86, .42); }
    if (e.type === 'drop' || e.type === 'stand') this.ring(e.x, e.y, C.yellow, 50, .35);
    if (e.type === 'ramp') { const L = T.rails[e.name], q = Sim.onRail(L, L.crest), hue = e.name === 'comet' ? C.sky : C.orange; this.troughs[e.name].glow = 1; this.ring(q.x, q.y, hue, 90, .6, q.h + 4); v.burst(q.x, q.y, q.h + 10, 16, [hue, C.cream], 240); }
    if (e.type === 'eject') v.burst(T.saucer.x, T.saucer.y, 40, 14, fire, 220);
    if (e.type === 'bullUp') { this.ring(T.bull.x, T.bull.y, C.red, 190, .9); v.burst(T.bull.x, T.bull.y, 8, 34, ['#8a4a38', C.orange, C.cream], 300); v.jolt += 6; }
    if (e.type === 'bullHit') { this.shudder = 1; this.ring(T.bull.x, T.bull.y, C.orange, 110, .45); v.burst(T.bull.x, T.bull.y + 20, 40, 16, fire, 330); v.jolt += 3.5; }
    if (e.type === 'tamed') { for (let i = 0; i < 4; i++) this.ring(T.bull.x, T.bull.y, hot[i % 3], 200 + i * 90, .7 + i * .22); v.burst(T.bull.x, T.bull.y, 40, 80, [...hot, C.cream], 640); }
    if (e.type === 'impact') { this.ring(e.x, e.y, C.orange, 130, .5); v.burst(e.x, e.y, 10, 22, fire, 330); v.jolt += 3; v.bang = 1; }
    if (e.type === 'grab') { this.ring(e.x, e.y, C.cream, 80, .4); v.burst(e.x, e.y, 16, 26, [C.orange, C.yellow, '#ff5a20'], 380); }
    if (e.type === 'jackpot') for (let i = 0; i < 3; i++) this.ring(T.saucer.x, T.saucer.y, hot[i], 140 + i * 120, .6 + i * .2);
    if (e.type === 'noon') for (let i = 0; i < 5; i++) this.ring(253, 592, i % 2 ? C.orange : C.yellow, 260 + i * 160, .9 + i * .25);
  }
  update(game, dt, party) {
    this.t += dt; const t = this.t, v = this.v, calm = v.calm;
    const lit = game.lamps(); for (const k in this.troughs) { const q = this.troughs[k]; q.glow *= Math.exp(-dt * 2.4); q.m.emissiveIntensity = .16 + (lit ? (lit.ramp || 0) * .16 : 0) + q.glow * 1.5 + (party ? .3 : 0); } this.shudder = (this.shudder || 0) * Math.exp(-dt * 6);
    const b = game.bull, h = b.h, k = calm ? 0 : this.shudder; this.bull.visible = h > .02; this.bull.position.y = -92 + 94 * h; this.bull.rotation.set(-.25 - k * .5, Math.sin(t * 2.3) * .28 + Math.sin(t * 48) * k * .3, Math.sin(t * 3.1) * .1); this.hole.material.opacity = Math.min(.92, h * 4); this.hide.emissiveIntensity = .12 + this.shudder * 1.4;
    const L = lit, lasso = L && Math.max(L.stampede || 0, L.jackpot || 0, L.extra || 0), held = game.balls.some(o => o.held); this.rope.visible = !!(lasso || held); const w = held ? 9 : 4; this.rope.rotation.set(Math.sin(t * w) * .32, 0, Math.cos(t * w) * .32); this.rope.scale.setScalar(1 + .1 * Math.sin(t * w * .7)); this.rope.position.y = held ? 26 : 38;
    const dead = game.tilted ? .05 : 1; this.bulbs.forEach((m, i) => m.material.color.set('#ffc070').multiplyScalar(dead * (party && !calm ? (Math.sin(t * 18 + i * Math.PI) > 0 ? 3.4 : .3) : 1.7)));
    for (const r of this.rings) { if (r.l <= 0) continue; r.l -= dt * r.k; const u = 1 - Math.max(0, r.l), s = r.size * (1 - Math.pow(1 - u, 2.4)); r.m.scale.set(Math.max(.1, s), 1, Math.max(.1, s)); r.m.material.color.copy(r.c).multiplyScalar(2.1 * Math.max(0, r.l) ** 1.3); r.m.visible = r.l > 0; }
    this.stones.forEach((s, i) => { const m = game.meteors[i], landed = m && m.t > .8; s.m.visible = s.halo.visible = !!m; s.tail.visible = !!m && !landed; if (!m) return;
      const d = landed ? 0 : (1 - m.t / .8) * 1500; s.m.position.copy(V(m.x, m.y, landed ? 15 + (calm ? 0 : Math.sin(t * 3 + i) * 3) : 12)).addScaledVector(this.fall, d); s.tail.position.copy(s.m.position); s.m.rotation.set(t * 1.3 + i, t * 1.7, 0); s.halo.position.copy(V(m.x, m.y, 1.6)); const blink = m.t > 11 ? (Math.sin(t * 16) > 0 ? 1 : .2) : 1; s.halo.material.color.setRGB(3, 1, .22).multiplyScalar(landed ? (.8 + .25 * Math.sin(t * 5 + i)) * blink : m.t * .5); s.m.material.emissiveIntensity = (.9 + .4 * Math.sin(t * 5 + i)) * blink; });
  }
}
root.Toys = Toys;
})(self);
