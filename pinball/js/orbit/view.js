/* Orbit Breaker: the table in 3D, everything that stands still or only moves a little. The toys are in toys.js. */
(function (root) {
'use strict';
const { Sim, Art, Room, Toys } = root.Orbit, T = Sim.TABLE, { C } = Art, { Stage, V, OX, OZ, merge, rail, band, slab, along, trough, wires } = root.Kit, H = T.hole;
const at = (x, y, h, g) => g.translate(x - OX, h, y - OZ), cyl = (x, y, r, h, y0 = 0, n = 14) => at(x, y, y0 + h / 2, new THREE.CylinderGeometry(r, r, h, n));

class View extends Stage {
  get kit() { return { T, Art, Room, Toys, panel: [322, 81] }; }
  style() { return { trail: '#ffd9a0', trailHot: '#ff7a1c', lit: [1.7, 1.5, 1.15], bloom: .6, glass: .022, focus: [[120, 60], [500, 60], [120, 430], [500, 430]], focusFrom: .22,
    env: [['#3a3f4c', .8, 20, 12, 20, 0, 5, 0], ['#ffe9c8', 8, 4, .1, 1, -2, 8, -2], ['#ffd29a', 6, .6, .1, 7, 4, 8, 1], ['#9fc0ff', 3.4, .6, .1, 7, -5, 8, 1], ['#ff8a2a', 1.8, 9, 3, .1, 0, 3, -9]] }; }
  popText(g, s, big) { Art.text(g, s, 192, 68, s.length > 6 ? 82 : 92, big ? '#ffd884' : '#fff4e0', { line: '#1a0b04', lw: 18 }); }
  hdr(c, k, o = {}) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), ...o }); }

  build() {
    const art = Art.playfield(), field = this.tex(art.off), S = this.scene; this.environment(field);
    this.sky = new THREE.HemisphereLight('#a8b8f0', '#2a1810', .55); S.add(this.sky);
    const sun = this.sun = new THREE.SpotLight('#fff0dc', 1.6, 0, .62, .75, 0); sun.position.set(-240, 1250, -60); sun.target.position.set(0, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = 1.5; sun.shadow.camera.near = 500; sun.shadow.camera.far = 2300; S.add(sun, sun.target);
    // the table's own lamps: the hole, the bumpers, and one that flashes with whatever is going on
    const point = (c, k, d, x, y, h) => { const p = new THREE.PointLight(c, k, d, 1.3); p.position.copy(V(x, y, h)); this.table.add(p); return p; };
    this.glowHole = point('#ff8a2a', 3000, 330, H.x, H.y + 10, 60); this.glowPop = point('#ffa040', 900, 240, 250, 312, 60); this.flash = point('#ffb040', 0, 900, 270, 560, 230); this.glowSide = [point('#ffa23a', 900, 260, 60, 800, 60), point('#ffa23a', 900, 260, 446, 800, 60)];

    const steel = this.metal = this.steelMat = this.mat('#c3c8cd', { metalness: 1, roughness: .24, envMapIntensity: 1 }), brushed = this.mat('#a6b0ba', { wear: { grime: .3, scratch: .12, brush: .5 }, metalness: 1, roughness: .34, envMapIntensity: 1.15 }), across = this.mat('#a6b0ba', { wear: { grime: .3, scratch: .12, brush: .5, along: 'x' }, metalness: 1, roughness: .34, envMapIntensity: 1.15 }), black = this.mat('#0c0d12', { roughness: .55, envMapIntensity: .12 }), rubber = this.mat('#b3141b', { roughness: .5 }), soft = this.mat('#0b0b0d', { roughness: .7, envMapIntensity: .1 }), cream = this.mat('#f0dcae', { roughness: .32 }), navy = this.mat('#111832', { roughness: .3, envMapIntensity: .3 });
    Object.assign(this, { black, brushed, cream, soft });

    // the playfield has a real hole in it
    const shape = new THREE.Shape([[-OX, -OZ], [OX, -OZ], [OX, OZ], [-OX, OZ]].map(p => new THREE.Vector2(...p))), gap = new THREE.Path(); gap.absarc(H.x - OX, OZ - H.y, H.r, 0, Math.PI * 2, true); shape.holes.push(gap);
    const pg = new THREE.ShapeGeometry(shape, 48).rotateX(-Math.PI / 2), pp = pg.attributes.position, uv = []; for (let i = 0; i < pp.count; i++) uv.push((pp.getX(i) + OX) / T.W, 1 - (pp.getZ(i) + OZ) / T.H); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.lacquer = this.add(pg, this.mat('#fff', { wear: { grime: .35, scratch: .1 }, map: field, roughness: .4, envMapIntensity: .1, emissive: '#fff', emissiveMap: field, emissiveIntensity: .42 }), { cast: false });

    // walls, arch and a steel-trimmed black cabinet
    const inner = [[14, 1090], ...T.arch, [536, 1090]]; this.add(slab([[-16, 1090], [-16, -14], [556, -14], [556, 1090], ...inner.reverse()], 32), black);
    this.add([new THREE.BoxGeometry(14, 60, 1130).translate(-OX - 23, 12, 0), new THREE.BoxGeometry(14, 60, 1130).translate(OX + 23, 12, 0), new THREE.BoxGeometry(612, 430, 1150).translate(0, -230, 10)], black);
    this.add([-1, 1].map(s => new THREE.BoxGeometry(24, 9, 1134).translate(s * (OX + 23), 45, 0)), brushed); this.add(new THREE.BoxGeometry(630, 11, 44).translate(0, 44, OZ + 42), across);
    this.add([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => new THREE.BoxGeometry(36, 560, 36).translate(x * 282, -672, z * 545 + 10)), brushed);
    const flank = this.tex(Art.flank()), door = this.tex(Art.door()); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1150, 430).rotateY(s * Math.PI / 2).translate(s * 306.6, -230, 10), new THREE.MeshBasicMaterial({ map: flank, color: '#b0b0b8' })); this.table.add(m); }
    this.add(new THREE.PlaneGeometry(330, 242).translate(0, -190, OZ + 46), this.mat('#fff', { map: door, emissive: '#fff', emissiveMap: door, emissiveIntensity: .6 }), { cast: false });
    // amber lamps let into the walls
    const dia = (x, z) => new THREE.CylinderGeometry(9, 11, 5, 4).scale(.62, 1, 1.25).translate(x, 33, z), lensT = this.tex(Real.lens()), lampM = this.wallLamps = [0, 1].map(() => this.hdr('#ff9a2a', 2.2, { map: lensT })), spots = [[], []], rims = [];
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const x = s < 0 ? -OX - 1 : OX + 5, z = 320 - OZ + i * 60; spots[(i + (s > 0)) % 2].push(dia(x, z)); rims.push(new THREE.CylinderGeometry(13, 14, 3, 4).scale(.66, 1, 1.25).translate(x, 32.5, z)); }
    for (let i = 1; i < 14; i++) { const a = Math.PI + i / 14 * Math.PI, x = 275 + 271 * Math.cos(a), y = 275 + 271 * Math.sin(a); if (y < 0 && Math.abs(x - 275) > 262) continue; spots[i % 2].push(at(x, Math.max(-4, y), 34, new THREE.BoxGeometry(24, 6, 12).rotateY(-a - Math.PI / 2))); rims.push(at(x, Math.max(-4, y), 33, new THREE.BoxGeometry(32, 4, 18).rotateY(-a - Math.PI / 2))); }
    spots.forEach((l, i) => this.add(l, lampM[i], { cast: false })); this.add(rims, brushed);

    // steel guides and the ring round the hole
    this.add([...rail(T.orbitL, 2.5, 26), ...rail(T.orbitR, 2.5, 26), ...rail(T.rim, 2.6, 22), ...rail(T.guideL, 2.5, 22), ...rail(T.guideR, 2.5, 22), ...rail([[T.laneWall.x, T.laneWall.y0], [T.laneWall.x, 1080]], 3, 26), ...rail(T.wedge, 2.5, 20)], steel);
    this.add([at(H.x, H.y, 1.5, new THREE.TorusGeometry(H.r + 1, 3, 10, 80).rotateX(Math.PI / 2)), at(H.x, H.y, 23, new THREE.TorusGeometry(80, 2.4, 8, 60, Math.PI).rotateX(Math.PI / 2))], steel);
    this.add([T.gateLeft, T.gateRight].flatMap(g => [...band([g.a, g.b], 1.4, 24), ...band([g.a, g.b], 1.2, 13)]), steel);
    this.add([...T.rolls.map(([x]) => [x, 815])].flatMap(([x, y]) => band([[x, y - 9], [x, y + 9]], 1.3, 2)), steel);

    // the blocks behind the targets, and the launch pad
    this.add([slab(T.blockL, 24), slab(T.blockR, 24)], navy); this.add([...band([...T.blockL, T.blockL[0]], 1.7, 25), ...band([...T.blockR, T.blockR[0]], 1.7, 25)], steel);
    this.add(slab([[352, 104], [364, 86], [400, 104], [432, 134], [456, 176], [456, 396], [407, 396], [406, 384], [350, 384]], 22), navy);
    this.add(slab([[66, 330], [70, 250], [84, 194], [106, 158], [121, 142], [121, 384], [66, 384]], 14), black);
    // drop targets in their brackets
    const faceT = this.tex(Art.face()); this.drops = T.faces.map(d => { const g = new THREE.Group(); g.position.copy(V(d.x + d.nx * 4, d.y + d.ny * 4)); g.rotation.y = Math.atan2(d.nx, d.ny); this.table.add(g); return this.add(new THREE.BoxGeometry(d.w - 3, 27, 6).translate(0, 14, 0), [cream, cream, cream, cream, this.mat('#fff', { map: faceT, roughness: .3, emissive: '#fff', emissiveMap: faceT, emissiveIntensity: .35 }), cream], { to: g }); });
    this.add([T.bankL, T.bankR].flatMap(b => { const dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, p = [b.a, b.b].map(q => [q[0] - nx * 7, q[1] - ny * 7]); return [...band(p, 2.6, 33), ...band(p.map(q => [q[0] - nx * 7, q[1] - ny * 7]), 2.6, 33), ...p.flatMap(q => [cyl(q[0], q[1], 4.6, 36), cyl(q[0], q[1], 6, 4, 34)])]; }), steel);

    // slingshots: red rubber on steel posts, lit from below
    const slingT = this.tex(Art.slingArt()), posts = [], red = [], tops = []; this.slings = [T.slingL, T.slingR].map((t, i) => {
      red.push(...band([t[0], t[1], t[2]], 4, 15), ...band([...t, t[0]], 3, 31)); for (const p of t) { posts.push(cyl(p[0], p[1], 5, 34)); red.push(at(p[0], p[1], 10, new THREE.TorusGeometry(6, 2.6, 8, 20).rotateX(Math.PI / 2))); tops.push(cyl(p[0], p[1], 4.2, 3, 37), at(p[0], p[1], 40.5, new THREE.SphereGeometry(3.6, 12, 8).scale(1, .5, 1))); }
      const a = t[0], b = t[2], m = this.add(band([a, b], 4, 15), rubber), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), s = i ? -1 : 1; m.userData = { nx: s * dy / l, ny: -s * dx / l, k: 0 };
      const c = [t[0], t[1], t[2]].map(p => { const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, my = (t[0][1] + t[1][1] + t[2][1]) / 3; return [mx + (p[0] - mx) * .55, my + (p[1] - my) * .55]; }); const lamp = this.add(slab(c, 24, 2), this.hdr('#ff9a2a', 1.2), { cast: false });
      const wide = t.map(p => { const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, my = (t[0][1] + t[1][1] + t[2][1]) / 3, l = Math.hypot(p[0] - mx, p[1] - my); return [p[0] + (p[0] - mx) / l * 7, p[1] + (p[1] - my) / l * 7]; }), g = slab(wide, 2.4, 34, 2.4), xs = g.attributes.position, u = []; for (let j = 0; j < xs.count; j++) { const x = xs.getX(j) + OX, y = xs.getZ(j) + OZ; u.push((i ? 2 * T.CX - x : x) / 50 - 106 / 50, 1 - (y - 745) / 125); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      const p = this.add(g, this.mat('#fff', { map: slingT, roughness: .22, envMapIntensity: .3, emissive: '#fff', emissiveMap: slingT, emissiveIntensity: .45 })); tops.push(...band([...wide, wide[0]], 1.2, 37.5)); Object.assign(m.userData, { plastic: p, lamp }); return m;
    });
    for (const g of [T.guideL, T.guideR]) { posts.push(cyl(g[0][0], g[0][1], 5, 28)); red.push(at(g[0][0], g[0][1], 12, new THREE.TorusGeometry(6, 2.6, 8, 20).rotateX(Math.PI / 2))); }
    this.add(posts, steel); this.add(red, rubber); this.add(tops, steel);

    // pop bumpers: a lit skirt, a glowing stem and a red and white cap
    const capT = this.tex(Art.capArt()); this.bumpers = T.bumpers.map(b => {
      const g = new THREE.Group(); g.position.copy(V(b.x, b.y)); this.table.add(g); const lit = Real.hot('#ff9a2e', 1.7, .35);
      this.add(new THREE.CylinderGeometry(26, 30, 5, 36).translate(0, 4, 0), steel, { to: g }); this.add(new THREE.CylinderGeometry(17, 19, 26, 28).translate(0, 18, 0), lit, { to: g, cast: false }); const ring = this.add(new THREE.TorusGeometry(26, 2.4, 10, 40).rotateX(Math.PI / 2).translate(0, 27, 0), steel, { to: g });
      // the art lies over the whole dome, seen from above
      const dome = new THREE.LatheGeometry([[29.5, 36], [29, 38], [25, 42], [17, 45.4], [8, 46.8], [.01, 47]].map(p => new THREE.Vector2(...p)), 48), dp = dome.attributes.position, du = []; for (let i = 0; i < dp.count; i++) du.push(.5 + dp.getX(i) / 60, .5 - dp.getZ(i) / 60); dome.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2));
      const cap = this.add(dome, this.mat('#fff', { map: capT, roughness: .2, envMapIntensity: .5, emissive: '#fff', emissiveMap: capT, emissiveIntensity: .2 }), { to: g }); this.add([new THREE.CylinderGeometry(30, 28, 4, 40).translate(0, 34.5, 0)], this.mat(C.red, { roughness: .25, emissive: '#ff2a1a', emissiveIntensity: .12 }), { to: g }); this.add(new THREE.SphereGeometry(6, 18, 10).scale(1, .6, 1).translate(0, 45, 0), this.mat(C.red, { roughness: .15, emissive: '#ff2a1a', emissiveIntensity: .5 }), { to: g }); return { ring, cap, lit, k: 0 };
    });

    // spinner
    const sp = this.tex(Art.spinnerArt()); this.spinner = this.add(new THREE.BoxGeometry(42, 28, 1.6), [steel, steel, steel, steel, ...[0, 1].map(() => this.mat('#fff', { map: sp, roughness: .25, emissive: '#fff', emissiveMap: sp, emissiveIntensity: .35 }))]); this.spinner.position.copy(V(39, T.spinner.y, 24)); this.add(new THREE.CylinderGeometry(1.3, 1.3, 52, 8).rotateZ(Math.PI / 2).translate(39 - OX, 24, T.spinner.y - OZ), steel);

    // flippers: cream over black rubber, and a third one high on the right
    this.flippers = T.flippers.map(F => {
      const fs = (r1, r2, len) => { const s = new THREE.Shape(), off = Math.asin((r1 - r2) / len); s.absarc(0, 0, r1, Math.PI / 2 - off, Math.PI * 1.5 + off, false); s.absarc(len, 0, r2, -Math.PI / 2 + off, Math.PI / 2 - off, false); return s; }, up = (s, h, y, bevel = 0) => new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, y, 0);
      const g = new THREE.Group(); g.position.copy(V(F.x, F.y)); this.table.add(g); this.add(up(fs(F.r1, F.r2, F.len), 13, 5), soft, { to: g }); this.add(up(fs(F.r1 - 1.6, F.r2 - 1.6, F.len), 7, 19, 1.4), cream, { to: g }); this.add([new THREE.CylinderGeometry(4.6, 4.6, 4, 20).translate(0, 29, 0), new THREE.CylinderGeometry(3, 3, 1.4, 6).translate(0, 31.6, 0)], brushed, { to: g }); return g;
    });

    // corner plastics, the steel plate round the outhole, and the bar with the name on it
    const lay = (pts, y, h, x0, y0, w, d, map, k, flip) => { const g = slab(pts, h, y, 1), p = g.attributes.position, u = []; for (let j = 0; j < p.count; j++) { const x = (p.getX(j) + OX - x0) / w; u.push(flip ? 1 - x : x, 1 - (p.getZ(j) + OZ - y0) / d); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return this.add(g, this.mat('#fff', { map, roughness: .5, envMapIntensity: .25, emissive: '#fff', emissiveMap: map, emissiveIntensity: k })); };
    const comet = this.tex(Art.corner()), tri = [[16, 962], [158, 1032], [16, 1040]]; for (const s of [0, 1]) { const p = s ? tri.map(([x, y]) => [506 - x, y]).reverse() : tri; lay(p, 28, 3, s ? 344 : 14, 955, 148, 90, comet, .6, !!s); this.add([...band([...p, p[0]], 1.8, 32), ...p.map(q => cyl(q[0], q[1], 4.4, 34))], steel); }
    const plate = new THREE.Shape([[186, 1046], [192, 1006], [206, 990], [300, 990], [314, 1006], [320, 1046]].map(([x, y]) => new THREE.Vector2(x - OX, OZ - y))), mouth = new THREE.Path(); mouth.moveTo(227 - OX, OZ - 1044); mouth.lineTo(227 - OX, OZ - 1026); mouth.absarc(253 - OX, OZ - 1026, 26, Math.PI, 0, true); mouth.lineTo(279 - OX, OZ - 1044); mouth.closePath(); plate.holes.push(mouth);
    this.add(new THREE.ExtrudeGeometry(plate, { depth: 4, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, 2, 0), across); this.add(new THREE.PlaneGeometry(56, 48).rotateX(-Math.PI / 2).translate(253 - OX, 1.2, 1022 - OZ), this.hdr('#040405', 1), { cast: false }); this.add([[206, 1016], [300, 1016]].map(([x, y]) => cyl(x, y, 4, 3, 7)), steel);
    lay([[-14, 1042], [500, 1042], [500, 1100], [-14, 1100]], 31, 4, -14, 1042, 514, 58, this.tex(Art.apron()), .55); this.add([...band([[-14, 1042], [500, 1042]], 2, 35)], steel);
    this.plunger = this.add([new THREE.CylinderGeometry(9, 9, 6, 20).rotateX(Math.PI / 2).translate(0, 14, 3), new THREE.CylinderGeometry(3, 3, 130, 12).rotateX(Math.PI / 2).translate(0, 14, 70)], steel); this.plunger.position.copy(V(517, 1014));
    const coil = new THREE.CatmullRomCurve3(Array.from({ length: 150 }, (_, i) => new THREE.Vector3(Math.cos(i * .62) * 7, Math.sin(i * .62) * 7, -i / 149 * 58))); this.spring = this.add(new THREE.TubeGeometry(coil, 420, 1.1, 6), steel); this.spring.position.copy(V(517, 1080, 14)); this.knob = this.add([new THREE.CylinderGeometry(16, 18, 12, 28).rotateX(Math.PI / 2), new THREE.SphereGeometry(15, 24, 12).scale(1, 1, .4).translate(0, 0, 7)], brushed); this.knob.position.copy(V(517, 1150, 14));

    this.lampMesh(art.on); this.backbox();
  }

  backbox() {
    const g = this.back = new THREE.Group(); g.position.set(0, 30, -OZ - 34); g.rotation.x = -.3; this.table.add(g); this.add(new THREE.BoxGeometry(632, 480, 90).translate(0, 240, -47), this.black, { to: g });
    const map = this.tex(Art.backglass()), glass = this.glass = new THREE.Mesh(new THREE.PlaneGeometry(600, 430), new THREE.MeshBasicMaterial({ map })); glass.position.set(0, 240, .5); g.add(glass);
    this.makePanel(); const p = this.score = new THREE.Mesh(new THREE.PlaneGeometry(...this.kit.panel), new THREE.MeshBasicMaterial({ map: this.panelTex })); p.position.set(0, 91.5, 1.5); g.add(p); this.reflect([[600, 430, 240, map], [...this.kit.panel, 91.5, this.panelTex]]);
    this.add([new THREE.BoxGeometry(626, 13, 16).translate(0, 460, 3), new THREE.BoxGeometry(626, 13, 16).translate(0, 20, 3), new THREE.BoxGeometry(13, 450, 16).translate(-306, 240, 3), new THREE.BoxGeometry(13, 450, 16).translate(306, 240, 3)], this.brushed, { to: g });
  }

  celebrate() { this.party = 4; for (let i = 0; i < 5; i++) this.toys.ring(270, 300 + i * 90, i % 2 ? C.orange : C.gold, 300 + i * 80, .8 + i * .3); }
  on(e) {
    super.on(e); this.toys.on(e); this.panel.on(e); const fire = [C.gold, C.orange, '#fff0d0'];
    if (e.type === 'bumper') { const b = T.bumpers[e.i]; this.bumpers[e.i].k = 1; this.jolt += 2.2; this.burst(e.x, e.y, 26, 8, fire, 270); this.glowPop.position.copy(V(b.x, b.y, 56)); this.toys.ring(b.x, b.y, e.lit ? '#ff5a2a' : C.orange, e.lit ? 130 : 84, .42); }
    if (e.type === 'sling') { this.slings[e.i].userData.k = 1; this.jolt += 1.6; }
    if (e.type === 'drop') { this.burst(e.x, e.y, 14, 10, fire, 230); this.toys.ring(e.x, e.y, C.gold, 56, .35); }
    if (e.type === 'clack' && e.v > 300) this.burst(e.x, e.y, 14 + (e.h || 0), 5, ['#dfe8ff'], 180);
    if (['award', 'jackpot', 'superjackpot', 'multiball', 'knock', 'missionDone', 'liftoff', 'combo'].includes(e.type)) this.party = { multiball: 2.6, liftoff: 4.2, superjackpot: 2.6, missionDone: 2, combo: .5 }[e.type] || 1.3;
    if (e.type === 'multiball') this.glance = 2.4; if (e.type === 'liftoff') this.glance = 4; if (['superjackpot', 'missionDone'].includes(e.type)) { this.slowmo = .55; this.bang = 1.5; } if (e.type === 'jackpot') this.bang = 1.1; if (e.type === 'swallow') { this.slowmo = .3; this.jolt += 4; }
  }
  heat(game) { return game.breaker ? .7 : game.multiball ? .25 : 0; }
  animate(game, dt, t) {
    this.spinner.rotation.x = game.spin.a; const ease = Math.exp(-dt * 10), dead = game.tilted ? .06 : 1, wild = this.party > 0 && !this.calm;
    let pop = 0; for (const b of this.bumpers) { b.k *= ease; pop = Math.max(pop, b.k); b.ring.position.y = -14 * b.k; b.lit.color.set('#ff9226').multiplyScalar(dead * (1.15 + b.k * 3.4)); b.cap.material.emissiveIntensity = .2 * dead + b.k * .9; }
    this.glowPop.intensity = dead * 900 + pop * 11000;
    for (const s of this.slings) { const u = s.userData; u.k *= ease; s.position.set(u.nx * u.k * 8, 0, u.ny * u.k * 8); u.plastic.material.emissiveIntensity = .42 * dead + u.k; u.lamp.material.color.set('#ff8a1e').multiplyScalar(dead * (.75 + u.k * 3)); }
    this.drops.forEach((d, i) => { const want = game.drops[i] ? -29 : 0; d.position.y += (want - d.position.y) * Math.min(1, dt * 28); d.visible = d.position.y > -27.5; });
    this.wallLamps.forEach((m, i) => m.color.set(game.breaker && wild ? '#ff5a2a' : '#ff9a2a').multiplyScalar(dead * (wild ? (Math.sin(t * 17 + i * Math.PI) > 0 ? 5.6 : .4) : game.multiball && !this.calm ? 2.6 + 2 * Math.sin(t * 7 + i * Math.PI) : 2.3)));
    this.flash.intensity = this.calm ? 0 : wild ? (Math.sin(t * 24) > 0 ? 5200 : 1000) : game.multiball ? 2000 + 1700 * Math.sin(t * 9) : 0; this.flash.color.set(game.multiball && Math.sin(t * 4.5) > 0 ? '#ff5a2a' : '#ffb040');
    const open = game.open ? 1 : 0; this.glowHole.intensity = dead * (2600 + open * 1700 + (this.calm ? 0 : 450 * Math.sin(t * 5)) + this.toys.gulp * 22000); for (const l of this.glowSide) l.intensity = dead * 900;
    this.mood(dt, [[this.sun, game.tilted ? .2 : game.breaker ? 1.9 : 1.6], [this.sky, game.tilted ? .16 : .5]]); this.sun.color.lerp(new THREE.Color(game.breaker ? '#ffb890' : '#fff0dc'), Math.min(1, dt * 3));
  }
}
root.Orbit.View = View;
})(self);
