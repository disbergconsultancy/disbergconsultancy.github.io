/* Midnight Manor: the table in 3D, everything that stands still or only moves a little. The house and the dead are in toys.js. */
(function (root) {
'use strict';
const { Sim, Art, Room, Toys } = root.Manor, T = Sim.TABLE, { C } = Art, { Stage, V, OX, OZ, rail, band, slab } = root.Kit;
const at = (x, y, h, g) => g.translate(x - OX, h, y - OZ), cyl = (x, y, r, h, y0 = 0, n = 14) => at(x, y, y0 + h / 2, new THREE.CylinderGeometry(r, r, h, n));

class View extends Stage {
  get kit() { return { T, Art, Room, Toys, panel: [322, 80.5] }; }
  style() { return { trail: '#d8ffe6', trailHot: '#8affb4', lit: [1.55, 1.5, 1.25], bloom: .62, glass: .022, focus: [[190, 40], [450, 40], [150, 460], [480, 460]], focusFrom: .2,
    env: [['#33443f', .8, 20, 12, 20, 0, 5, 0], ['#ffe0a8', 8, 2, .1, 2, -2, 8, -2], ['#ffc078', 6, .8, .1, 1, 4, 8, -3], ['#ffc078', 6, .8, .1, 1, 3, 8, 4], ['#b9e6d8', 3.4, 3, 7, .1, 0, 4, -9], ['#ff8a2a', 2, .1, 2, 3, -9, 1, 0]] }; }
  popText(g, s, big) { Art.text(g, s, 192, 66, s.length > 6 ? 98 : 112, big ? C.candle : '#fff6de', { line: '#140a08', lw: 20 }); }
  hdr(c, k, o = {}) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), ...o }); }

  build() {
    const art = Art.playfield(), field = this.tex(art.off), S = this.scene; this.environment(field);
    this.sky = new THREE.HemisphereLight('#9fd0c8', '#2a1610', .5); S.add(this.sky);
    const sun = this.sun = new THREE.SpotLight('#ffeccb', 1.55, 0, .62, .75, 0); sun.position.set(-280, 1230, -40); sun.target.position.set(0, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = 1.5; sun.shadow.camera.near = 500; sun.shadow.camera.far = 2300; S.add(sun, sun.target);
    const point = (c, k, d, x, y, h) => { const p = new THREE.PointLight(c, k, d, 1.3); p.position.copy(V(x, y, h)); this.table.add(p); return p; };
    this.glowPop = point('#ff8a26', 1700, 260, 160, 235, 74); this.glowHouse = point('#ffb050', 1500, 240, 276, 300, 50); this.flash = point('#c8ffe0', 0, 900, 270, 520, 240); this.glowSide = [point('#ffa648', 900, 260, 56, 790, 60), point('#ffa648', 900, 260, 450, 790, 60)];

    const steel = this.metal = this.steelMat = this.mat('#c6c8c6', { metalness: 1, roughness: .24, envMapIntensity: 1 }), brass = this.brushed = this.mat('#a38a6e', { wear: { grime: .4, scratch: .12, brush: .4 }, metalness: 1, roughness: .36, envMapIntensity: .95 }), across = this.mat('#a38a6e', { wear: { grime: .4, scratch: .12, brush: .4, along: 'x' }, metalness: 1, roughness: .36, envMapIntensity: .95 }), wood = this.black = this.mat('#3c1d10', { emissive: '#3a1a0c', emissiveIntensity: .32, roughness: .42, envMapIntensity: .3, wear: { grime: .5, scratch: .1, brush: .3 } }), rubber = this.mat('#17191a', { roughness: .6 }), bone = this.cream = this.mat('#efe0b8', { roughness: .32 }), soft = this.soft = this.mat('#5c1018', { roughness: .6, envMapIntensity: .15 });

    const pg = new THREE.PlaneGeometry(T.W, T.H).rotateX(-Math.PI / 2); this.lacquer = this.add(pg, this.mat('#fff', { wear: { grime: .35, scratch: .1 }, map: field, roughness: .4, envMapIntensity: .1, emissive: '#fff', emissiveMap: field, emissiveIntensity: .42 }), { cast: false });

    // walls, arch and a walnut cabinet with brass on its edges
    const inner = [[14, 1090], ...T.arch, [536, 1090]]; this.add(slab([[-16, 1090], [-16, -14], [556, -14], [556, 1090], ...inner.reverse()], 30), wood);
    this.add([new THREE.BoxGeometry(14, 60, 1130).translate(-OX - 23, 12, 0), new THREE.BoxGeometry(14, 60, 1130).translate(OX + 23, 12, 0), new THREE.BoxGeometry(612, 430, 1150).translate(0, -230, 10)], wood);
    this.add([-1, 1].map(s => new THREE.BoxGeometry(24, 9, 1134).translate(s * (OX + 23), 45, 0)), brass); this.add(new THREE.BoxGeometry(630, 11, 44).translate(0, 44, OZ + 42), across);
    // turned legs
    const leg = new THREE.LatheGeometry([[16, -390], [22, -410], [14, -430], [20, -470], [24, -560], [16, -700], [12, -760], [20, -790], [12, -820], [9, -930], [16, -952], [0, -952]].map(p => new THREE.Vector2(...p)), 20); this.add([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => leg.clone().translate(x * 276, 0, z * 535 + 10)), wood); this.add([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => new THREE.BoxGeometry(44, 60, 44).translate(x * 284, -420, z * 545 + 10)), brass);
    const flank = this.tex(Art.flank()), door = this.tex(Art.door()); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1150, 430).rotateY(s * Math.PI / 2).translate(s * 306.6, -230, 10), new THREE.MeshBasicMaterial({ map: flank, color: '#b8b8b0' })); this.table.add(m); }
    this.add(new THREE.PlaneGeometry(330, 242).translate(0, -190, OZ + 46), this.mat('#fff', { map: door, emissive: '#fff', emissiveMap: door, emissiveIntensity: .6 }), { cast: false });

    // candles on the walls, burnt down to different lengths
    const wax = [], holder = [], fire = [[], [], []], wick = []; let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647, candle = (x, y, i) => { const h = 7 + rnd() * 13, r = 4.2 + rnd() * 1.2; wax.push(cyl(x, y, r, h, 32, 12), at(x + r * .7, y + r * .5, 32 + h * .5, new THREE.SphereGeometry(1.7, 8, 6).scale(1, 2.4, 1))); holder.push(cyl(x, y, 8, 2, 30.5, 18)); wick.push(cyl(x, y, .5, 4, 32 + h, 5)); fire[i % 3].push(at(x, y, 40 + h, new THREE.SphereGeometry(2.7, 12, 10).scale(1, 2.1, 1))); };
    for (let i = 0; i < 12; i++) for (const s of [0, 1]) candle(s ? 547 : -7, 330 + i * 62, i + s); for (let i = 1; i < 14; i++) { const a = Math.PI + i / 14 * Math.PI, x = 275 + 271 * Math.cos(a), y = 275 + 271 * Math.sin(a); candle(x, Math.max(-5, y), i); }
    this.add(wax, this.mat('#f0e2bd', { roughness: .4, emissive: '#ff9a3a', emissiveIntensity: .35 })); this.add(holder, brass); this.add(wick, rubber, { cast: false }); this.flames = fire.map(l => this.add(l, Real.hot('#ff9a30', 2.6, .3, 1.2), { cast: false }));

    // steel guides
    this.add([...rail(T.orbitL, 2.5, 26), ...rail(T.orbitR.slice(1), 2.5, 26), ...rail(T.guideL, 2.5, 22), ...rail(T.guideR, 2.5, 22), ...rail([[T.laneWall.x, T.laneWall.y0], [T.laneWall.x, 1080]], 3, 26), ...rail(T.wedgeL, 2.5, 20), ...rail(T.wedgeR, 2.5, 20)], steel);
    this.add([T.gateLeft, T.gateRight].flatMap(g => [...band([g.a, g.b], 1.4, 24), ...band([g.a, g.b], 1.2, 13)]), steel); this.add(T.rolls.flatMap(([x]) => band([[x, 806], [x, 824]], 1.3, 2)), steel);

    // tombstones that drop when they are hit
    const grey = this.mat('#8b9c96', { roughness: .75, wear: { grime: .9, scratch: .1 } }); this.drops = T.faces.map((d, i) => {
      const w = d.w - 4, h = 33, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); const g = new THREE.Group(); g.position.copy(V(d.x + d.nx * 3, d.y + d.ny * 3)); g.rotation.y = Math.atan2(d.nx, d.ny); this.table.add(g);
      const q = new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: true, bevelSize: .8, bevelThickness: .8, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -4), p = q.attributes.position, u = []; for (let j = 0; j < p.count; j++) u.push(p.getX(j) / (w + 2) + .5, p.getY(j) / (h + 2)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const t = this.tex(Art.face('RIP'[i])); return this.add(q, [this.mat('#fff', { map: t, roughness: .7, emissive: '#fff', emissiveMap: t, emissiveIntensity: .3 }), grey], { to: g });
    });

    // slingshots: black rubber on brass posts
    const slingT = this.tex(Art.slingArt()), posts = [], dark = [], tops = []; this.slings = [T.slingL, T.slingR].map((t, i) => {
      dark.push(...band([t[0], t[1], t[2]], 4, 15), ...band([...t, t[0]], 3, 31)); for (const p of t) { posts.push(cyl(p[0], p[1], 5, 34)); dark.push(at(p[0], p[1], 10, new THREE.TorusGeometry(6, 2.6, 8, 20).rotateX(Math.PI / 2))); tops.push(cyl(p[0], p[1], 4.2, 3, 37), at(p[0], p[1], 40.5, new THREE.SphereGeometry(3.6, 12, 8).scale(1, .5, 1))); }
      const a = t[0], b = t[2], m = this.add(band([a, b], 4, 15), rubber), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), s = i ? -1 : 1; m.userData = { nx: s * dy / l, ny: -s * dx / l, k: 0 }; const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, my = (t[0][1] + t[1][1] + t[2][1]) / 3;
      const lamp = this.add(slab([t[0], t[1], t[2]].map(p => [mx + (p[0] - mx) * .55, my + (p[1] - my) * .55]), 24, 2), this.hdr('#ff8a2a', 1.2), { cast: false });
      const wide = t.map(p => { const l = Math.hypot(p[0] - mx, p[1] - my); return [p[0] + (p[0] - mx) / l * 7, p[1] + (p[1] - my) / l * 7]; }), g = slab(wide, 2.4, 34, 2.4), xs = g.attributes.position, u = []; for (let j = 0; j < xs.count; j++) { const x = xs.getX(j) + OX, y = xs.getZ(j) + OZ; u.push((i ? 2 * T.CX - x : x) / 50 - 106 / 50, 1 - (y - 745) / 125); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      const p = this.add(g, this.mat('#fff', { map: slingT, roughness: .22, envMapIntensity: .3, emissive: '#fff', emissiveMap: slingT, emissiveIntensity: .45 })); tops.push(...band([...wide, wide[0]], 1.2, 37.5)); Object.assign(m.userData, { plastic: p, lamp }); return m;
    });
    for (const g of [T.guideL, T.guideR]) { posts.push(cyl(g[0][0], g[0][1], 5, 28)); dark.push(at(g[0][0], g[0][1], 12, new THREE.TorusGeometry(6, 2.6, 8, 20).rotateX(Math.PI / 2))); }
    this.add(posts, brass); this.add(dark, rubber); this.add(tops, brass);

    // pop bumpers: a steel ring under a carved pumpkin with a candle in it
    const rind = this.tex(Art.rind()); this.bumpers = T.bumpers.map((b, i) => {
      const g = new THREE.Group(); g.position.copy(V(b.x, b.y)); this.table.add(g); const lit = Real.hot('#ff8a22', 1.7, .35); this.add(new THREE.CylinderGeometry(26, 30, 5, 36).translate(0, 4, 0), steel, { to: g }); this.add(new THREE.CylinderGeometry(17, 19, 24, 28).translate(0, 18, 0), lit, { to: g, cast: false }); const ring = this.add(new THREE.TorusGeometry(26, 2.4, 10, 40).rotateX(Math.PI / 2).translate(0, 26, 0), steel, { to: g });
      const cap = new THREE.Group(); cap.position.y = 49; cap.rotation.y = [.12, .3, -.12][i]; g.add(cap); const lump = (r, seg, args = []) => { const q = new THREE.SphereGeometry(r, ...seg, ...args), p = q.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), a = Math.atan2(z, x), e = Math.hypot(x, z) / r, k = 1 - .11 * Math.pow(Math.abs(Math.cos(a * 6)), 5) * Math.min(1, e * 1.6), dip = Math.max(0, 1 - e * 2.6) * r * .26; p.setXYZ(j, x * k, y * .76 - Math.sign(y) * dip, z * k); } q.computeVertexNormals(); return q; };
      const skin = this.mat('#fff', { map: rind, roughness: .42, envMapIntensity: .3, emissive: '#ff5a08', emissiveMap: rind, emissiveIntensity: .3 }); this.add(lump(30.5, [72, 30]), skin, { to: cap }); this.add([new THREE.CylinderGeometry(2.6, 4.6, 13, 7).rotateZ(-.3).translate(2, 20, 0), new THREE.TorusGeometry(4, 1.8, 6, 10, 1.7).translate(5, 22, 0)], this.mat('#4f5c22', { roughness: .8 }), { to: cap });
      // the face looks up at you
      const face = new THREE.MeshBasicMaterial({ map: this.tex(Art.grin(i)), transparent: true, depthWrite: false, side: THREE.DoubleSide }), fm = new THREE.Mesh(lump(31, [40, 24], [Math.PI * .5 - .92, 1.84, .5, 1.22]), face); fm.renderOrder = 1; cap.add(fm); return { ring, cap, lit, skin, face, k: 0, h: 49 };
    });

    const sp = this.tex(Art.spinnerArt()); this.spinner = this.add(new THREE.BoxGeometry(42, 28, 1.6), [brass, brass, brass, brass, ...[0, 1].map(() => this.mat('#fff', { map: sp, roughness: .25, emissive: '#fff', emissiveMap: sp, emissiveIntensity: .35 }))]); this.spinner.position.copy(V(39, T.spinner.y, 24)); this.add(new THREE.CylinderGeometry(1.3, 1.3, 52, 8).rotateZ(Math.PI / 2).translate(39 - OX, 24, T.spinner.y - OZ), steel);

    // flippers: bone over dark red rubber
    this.flippers = T.flippers.map(F => {
      const fs = (r1, r2, len) => { const s = new THREE.Shape(), off = Math.asin((r1 - r2) / len); s.absarc(0, 0, r1, Math.PI / 2 - off, Math.PI * 1.5 + off, false); s.absarc(len, 0, r2, -Math.PI / 2 + off, Math.PI / 2 - off, false); return s; }, up = (s, h, y, bevel = 0) => new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, y, 0);
      const g = new THREE.Group(); g.position.copy(V(F.x, F.y)); this.table.add(g); this.add(up(fs(F.r1, F.r2, F.len), 13, 5), soft, { to: g }); this.add(up(fs(F.r1 - 1.6, F.r2 - 1.6, F.len), 7, 19, 1.4), bone, { to: g }); this.add([new THREE.CylinderGeometry(4.6, 4.6, 4, 20).translate(0, 29, 0), new THREE.CylinderGeometry(3, 3, 1.4, 6).translate(0, 31.6, 0)], brass, { to: g }); return g;
    });

    // corner plastics, the brass plate round the outhole, and the bar with the name on it
    const lay = (pts, y, h, x0, y0, w, d, map, k, flip) => { const g = slab(pts, h, y, 1), p = g.attributes.position, u = []; for (let j = 0; j < p.count; j++) { const x = (p.getX(j) + OX - x0) / w; u.push(flip ? 1 - x : x, 1 - (p.getZ(j) + OZ - y0) / d); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return this.add(g, this.mat('#fff', { map, roughness: .5, envMapIntensity: .25, emissive: '#fff', emissiveMap: map, emissiveIntensity: k })); };
    const corner = this.tex(Art.corner()), tri = [[16, 962], [158, 1032], [16, 1040]]; for (const s of [0, 1]) { const p = s ? tri.map(([x, y]) => [506 - x, y]).reverse() : tri; lay(p, 28, 3, s ? 344 : 14, 955, 148, 90, corner, .6, !!s); this.add([...band([...p, p[0]], 1.8, 32), ...p.map(q => cyl(q[0], q[1], 4.4, 34))], brass); }
    const plate = new THREE.Shape([[186, 1046], [192, 1006], [206, 990], [300, 990], [314, 1006], [320, 1046]].map(([x, y]) => new THREE.Vector2(x - OX, OZ - y))), mouth = new THREE.Path(); mouth.moveTo(227 - OX, OZ - 1044); mouth.lineTo(227 - OX, OZ - 1026); mouth.absarc(253 - OX, OZ - 1026, 26, Math.PI, 0, true); mouth.lineTo(279 - OX, OZ - 1044); mouth.closePath(); plate.holes.push(mouth);
    this.add(new THREE.ExtrudeGeometry(plate, { depth: 4, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, 2, 0), across); this.add(new THREE.PlaneGeometry(56, 48).rotateX(-Math.PI / 2).translate(253 - OX, 1.2, 1022 - OZ), this.hdr('#040405', 1), { cast: false });
    lay([[-14, 1042], [500, 1042], [500, 1100], [-14, 1100]], 31, 4, -14, 1042, 514, 58, this.tex(Art.apron()), .55); this.add([...band([[-14, 1042], [500, 1042]], 2, 35)], brass);
    this.plunger = this.add([new THREE.CylinderGeometry(9, 9, 6, 20).rotateX(Math.PI / 2).translate(0, 14, 3), new THREE.CylinderGeometry(3, 3, 130, 12).rotateX(Math.PI / 2).translate(0, 14, 70)], steel); this.plunger.position.copy(V(517, 1014));
    // the plunger's knob is a skull
    const k = this.knob = new THREE.Group(); this.table.add(k); k.position.copy(V(517, 1150, 14)); this.add([new THREE.SphereGeometry(16, 26, 18).scale(1, .95, 1.05), new THREE.BoxGeometry(17, 9, 14).translate(0, -10, 7)], bone, { to: k }); this.add([[-5.6, 1], [5.6, 1]].map(([x, y]) => new THREE.SphereGeometry(4.4, 14, 10).scale(1, 1.05, .5).translate(x, y, 14.6)).concat(new THREE.ConeGeometry(2, 4, 3).translate(0, -5, 16), ...[-5, -1.7, 1.7, 5].map(x => new THREE.BoxGeometry(.8, 7, .6).translate(x, -12, 14.2))), this.mat('#140a08', { roughness: .8 }), { to: k }); this.add(new THREE.CylinderGeometry(9, 9, 5, 20).rotateX(Math.PI / 2).translate(0, 0, -15), brass, { to: k });

    this.lampMesh(art.on); this.backbox();
  }

  backbox() {
    const g = this.back = new THREE.Group(); g.position.set(0, 30, -OZ - 34); g.rotation.x = -.3; this.table.add(g); this.add(new THREE.BoxGeometry(632, 480, 90).translate(0, 240, -47), this.black, { to: g });
    // a gable with a carved ridge, as on a real house
    this.add([new THREE.ExtrudeGeometry(new THREE.Shape([[-324, 480], [324, 480], [40, 536], [0, 566], [-40, 536]].map(p => new THREE.Vector2(...p))), { depth: 60, bevelEnabled: false }).translate(0, 0, -70)], this.black, { to: g });
    const map = this.tex(Art.backglass()), glass = this.glass = new THREE.Mesh(new THREE.PlaneGeometry(600, 430), new THREE.MeshBasicMaterial({ map })); glass.position.set(0, 240, .5); g.add(glass);
    this.makePanel(); const p = this.score = new THREE.Mesh(new THREE.PlaneGeometry(...this.kit.panel), new THREE.MeshBasicMaterial({ map: this.panelTex })); p.position.set(0, 91.5, 1.5); g.add(p); this.reflect([[600, 430, 240, map], [...this.kit.panel, 91.5, this.panelTex]]);
    const bar = (a, b, r) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return new THREE.CylinderGeometry(r, r, d, 10).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -8); };
    this.add([new THREE.BoxGeometry(626, 13, 16).translate(0, 460, 3), new THREE.BoxGeometry(626, 13, 16).translate(0, 20, 3), new THREE.BoxGeometry(13, 450, 16).translate(-306, 240, 3), new THREE.BoxGeometry(13, 450, 16).translate(306, 240, 3), bar([-324, 480], [-40, 536], 5), bar([-40, 536], [0, 566], 5), bar([0, 566], [40, 536], 5), bar([40, 536], [324, 480], 5), new THREE.SphereGeometry(13, 20, 14).translate(0, 580, -30), ...[-1, 1].map(s => new THREE.SphereGeometry(11, 18, 12).translate(s * 312, 494, -30))], this.brushed, { to: g });
  }

  celebrate() { this.party = 4; for (let i = 0; i < 5; i++) this.toys.ring(270, 300 + i * 90, i % 2 ? C.ghost : C.candle, 300 + i * 80, .8 + i * .3); }
  lightning(k = 1) { if (!this.calm) this.storm = Math.max(this.storm || 0, k); }
  on(e) {
    super.on(e); this.toys.on(e); this.panel.event(e); const fire = [C.candle, C.pumpkin, '#fff0d0'];
    if (e.type === 'bumper') { const b = T.bumpers[e.i]; this.bumpers[e.i].k = 1; this.jolt += 2.2; this.burst(e.x, e.y, 30, 8, fire, 270); this.glowPop.position.copy(V(b.x, b.y, 60)); this.toys.ring(b.x, b.y, e.lit ? '#ffe08a' : C.pumpkin, e.lit ? 130 : 84, .42); }
    if (e.type === 'sling') { this.slings[e.i].userData.k = 1; this.jolt += 1.6; }
    if (e.type === 'drop') { this.burst(e.x, e.y, 16, 12, ['#c8dccf', '#8fb8a4', '#5a7468'], 230); this.toys.ring(e.x, e.y, C.ghost, 60, .4); this.jolt += 1.5; }
    if (e.type === 'clack' && e.v > 300) this.burst(e.x, e.y, 14 + (e.h || 0), 5, ['#dfffe8'], 180);
    if (['award', 'jackpot', 'superjackpot', 'multiball', 'knock', 'roomDone', 'midnight', 'thirteen', 'combo'].includes(e.type)) this.party = { multiball: 2.6, thirteen: 4.2, midnight: 2.6, superjackpot: 2.6, roomDone: 2, combo: .5 }[e.type] || 1.3;
    if (['multiball', 'midnight', 'thirteen', 'tilt', 'superjackpot', 'start'].includes(e.type)) this.lightning(1); if (e.type === 'multiball') this.glance = 2.6; if (e.type === 'thirteen') this.glance = 3.6; if (e.type === 'room') this.glance = 1.6;
    if (['superjackpot', 'roomDone'].includes(e.type)) { this.slowmo = .55; this.bang = 1.5; } if (e.type === 'jackpot') this.bang = 1.1; if (e.type === 'knockDoor') this.jolt += 2.4; if (e.type === 'enter') this.jolt += 3;
  }
  heat(game) { return game.thirteen ? .7 : game.multiball ? .25 : 0; }
  animate(game, dt, t) {
    this.spinner.rotation.x = game.spin.a; const ease = Math.exp(-dt * 10), dead = game.tilted ? .06 : 1, wild = this.party > 0 && !this.calm, flick = i => (this.calm ? 1 : .86 + .1 * Math.sin(t * 11 + i * 2.1) * Math.sin(t * 7.3 + i) + .08 * Math.sin(t * 23 + i * 5)), night = game.witching > 0 || game.thirteen;
    // now and then there is lightning outside
    this.next = (this.next === undefined ? 9 : this.next) - dt; if (this.next < 0) { this.next = night ? 3 + Math.random() * 5 : 14 + Math.random() * 26; this.lightning(night ? .9 : .5); } this.storm = Math.max(0, (this.storm || 0) - dt * 1.5); const bolt = this.bolt = this.storm > 0 && Math.sin(t * 47) * Math.sin(t * 19.7) > -.12 ? this.storm : 0;
    let pop = 0; this.bumpers.forEach((b, i) => { b.k *= ease; pop = Math.max(pop, b.k); const lit = game.skill === i || (game.room && game.room.id === 'cellar'), glow = dead * (.95 * flick(i) + b.k * 2.6 + (lit ? .9 + .6 * Math.sin(t * 9) : 0)); b.ring.position.y = -13 * b.k; b.lit.color.set('#ff8820').multiplyScalar(dead * (1.1 + b.k * 3.4)); b.skin.emissiveIntensity = .12 * dead + glow * .16; b.face.color.set(b.k > .4 ? '#ffe08a' : '#ffb63a').multiplyScalar(glow * 1.9); b.cap.position.y = b.h - b.k * 4; b.cap.scale.set(1 + b.k * .07, 1 - b.k * .08, 1 + b.k * .07); });
    this.glowPop.intensity = dead * 1500 * flick(3) + pop * 11000;
    for (const s of this.slings) { const u = s.userData; u.k *= ease; s.position.set(u.nx * u.k * 8, 0, u.ny * u.k * 8); u.plastic.material.emissiveIntensity = .42 * dead + u.k; u.lamp.material.color.set('#ff8a1e').multiplyScalar(dead * (.75 + u.k * 3)); }
    this.drops.forEach((d, i) => { const want = game.drops[i] ? -36 : 0; d.position.y += (want - d.position.y) * Math.min(1, dt * 24); d.visible = d.position.y > -34; });
    this.flames.forEach((m, i) => { m.material.color.set(night ? '#5affa0' : '#ff9a30').multiplyScalar(dead * (wild ? (Math.sin(t * 17 + i * 2.1) > 0 ? 5 : 1) : 2.7 * flick(i * 3))); });
    this.flash.intensity = this.calm ? 0 : bolt * 9000 + (wild ? (Math.sin(t * 24) > 0 ? 4200 : 700) : game.multiball ? 1700 + 1500 * Math.sin(t * 9) : 0); this.flash.color.set(bolt ? '#dff2ff' : night || game.multiball ? '#7affb0' : '#ffb850');
    this.glowHouse.intensity = dead * (900 * flick(5) + (game.open ? 1500 : 0) + this.toys.gulp * 9000); for (const [i, l] of this.glowSide.entries()) l.intensity = dead * 950 * flick(i * 4); for (const l of this.glowSide) l.color.set(night ? '#6affa8' : '#ffa648');
    this.mood(dt, [[this.sun, game.tilted ? .2 : night ? 1.15 : 1.55], [this.sky, game.tilted ? .16 : night ? .7 : .5]]); this.sun.color.lerp(new THREE.Color(night ? '#b4ffd8' : '#ffeccb'), Math.min(1, dt * 3)); if (bolt) this.sky.intensity += bolt * .5;
  }
}
root.Manor.View = View;
})(self);
