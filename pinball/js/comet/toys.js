/* Comet Rodeo: the bull under the moon, and the star buttons the meteors light. */
(function (root) {
'use strict';
const { Sim, Art } = root.Comet, T = Sim.TABLE, { C } = Art, { V, OX, OZ } = root.Kit;
class Toys {
  constructor(view) { this.v = view; this.build(); }
  build() {
    const v = this.v, P = v.photo, vinyl = (color, roughness = .34, o = {}) => P.light(P.std({ color, roughness, envMapIntensity: 1, ...o }, { grime: .35, scratch: .04 }), null, { lend: true });
    // the bull: soft moulded vinyl, sprayed by hand, on a rod that lifts it through the moon
    const b = this.bull = new THREE.Group(); b.position.copy(V(T.bull.x, T.bull.y, -90)); v.table.add(b); const yellow = vinyl('#d99a1c'), dark = vinyl('#1b0d1c', .2), pink = vinyl('#c86a58', .42), white = vinyl('#e8e0d0', .12), cream = vinyl('#d8c8a4', .3), rust = vinyl('#b8581c'), put = (g, m) => { const q = new THREE.Mesh(g, m); b.add(q); return q; };
    const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = put(new THREE.SphereGeometry(r, 36, 26), m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); return q; };
    ball(30, yellow, 0, 24, 0); for (const [x, y, z, r] of [[-18, 42, 8, 7], [20, 36, 10, 5.5], [2, 52, -4, 6], [-25, 22, 8, 5]]) ball(r, rust, x, y, z, 1, .6, 1);
    ball(17, pink, 0, 15, 22, 1.15, .78, .8); for (const s of [-1, 1]) { ball(3, dark, s * 7, 18, 34.5); ball(8, white, s * 11.5, 37, 21); ball(4, dark, s * 10.5, 38, 28.3); const br = put(new THREE.CapsuleGeometry(2.6, 12, 6, 12).rotateZ(Math.PI / 2), dark); br.position.set(s * 12, 47, 22); br.rotation.z = s * .42;
      const pts = [[24, 40, 0], [40, 44, 2], [50, 56, 4], [50, 74, 6]].map(p => new THREE.Vector3(p[0] * s, p[1], p[2])), cv = new THREE.CatmullRomCurve3(pts), hg = new THREE.TubeGeometry(cv, 24, 1, 16), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const k = Math.floor(i / 17) / 24, o = cv.getPointAt(k), w = 7.5 * (1 - k * .93); hp.setXYZ(i, o.x + (hp.getX(i) - o.x) * w, o.y + (hp.getY(i) - o.y) * w, o.z + (hp.getZ(i) - o.z) * w); } hg.computeVertexNormals(); put(hg, cream); }
    const ring = put(new THREE.TorusGeometry(6.5, 1.5, 10, 28), v.metal); ring.position.set(0, 9, 36); put(new THREE.CylinderGeometry(7, 7, 80, 20).translate(0, -40, 0), v.metal);
    this.hole = new THREE.Group(); const pit = new THREE.Mesh(new THREE.CircleGeometry(35, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#050203' })), rim = new THREE.Mesh(new THREE.TorusGeometry(35.5, 1.5, 8, 60).rotateX(Math.PI / 2), v.metal); this.hole.add(pit, rim); this.hole.position.copy(V(T.bull.x, T.bull.y, .7)); v.table.add(this.hole);
    // star buttons in the wood: amber when a meteor waits there
    this.stars = T.craters.map(([x, y]) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5.2 : 9.5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const g = new THREE.Group(), m = P.light(P.std({ color: '#c8691c', roughness: .16, emissive: '#ff8a28', emissiveIntensity: 0, envMapIntensity: 1 }, {}), null, { lend: true }), q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: true, bevelSize: .7, bevelThickness: .7, bevelSegments: 3 }).rotateX(-Math.PI / 2), m), base = new THREE.Mesh(new THREE.CylinderGeometry(12.4, 12.8, .9, 36), vinyl('#e2d6bc', .3)), w = new THREE.Mesh(new THREE.TorusGeometry(11, .8, 8, 36).rotateX(Math.PI / 2), v.metal); base.position.y = .3; w.position.y = .8; q.position.y = .6; const halo = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.glow = this.glow || v.tex(Paint.glow()), color: '#000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.y = 1.4; halo.renderOrder = 2; g.add(base, w, q, halo); g.position.copy(V(x, y)); v.table.add(g); return { x, y, m, q, halo, k: 0, c: new THREE.Color('#ff7a20') }; });
  }
  on(e) { if (e.type === 'bullHit') this.shudder = 1; if (e.type === 'bullUp') this.v.jolt += 4; }
  update(game, dt) {
    const t = performance.now() / 1000, v = this.v, calm = v.calm, b = game.bull, h = b.h; this.shudder = (this.shudder || 0) * Math.exp(-dt * 6); const k = calm ? 0 : this.shudder;
    this.bull.visible = this.hole.visible = h > .02; this.bull.position.y = -92 + 94 * h; this.bull.rotation.set(-.2 - k * .5, Math.sin(t * 2.3) * .24 + Math.sin(t * 48) * k * .3, Math.sin(t * 3.1) * .06);
    for (const s of this.stars) { const m = game.meteors.find(m => m.x === s.x && m.y === s.y), on = m ? (m.t > 11 ? (Math.sin(t * 16) > 0 ? 1 : .1) : m.t < .8 ? (Math.sin(t * 40) > 0 ? 1 : .2) : .85 + .15 * Math.sin(t * 6)) : 0; s.k += (on - s.k) * Math.min(1, dt * 22); s.m.emissiveIntensity = s.k * 3.4; s.halo.material.color.copy(s.c).multiplyScalar(s.k * .55); }
  }
}
root.Comet.Toys = Toys;
})(self);
