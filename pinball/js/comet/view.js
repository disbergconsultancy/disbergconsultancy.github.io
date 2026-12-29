/* Comet Rodeo: the table in 3D. Reads the game's state, never changes it.
   Table x,y become X,Z; height is Y. */
(function (root) {
'use strict';
const { Sim, Art, Room, Toys } = root.Comet, T = Sim.TABLE, { C } = Art, { Stage, V, OX, OZ, merge, rail, band, slab } = root.Kit;

class View extends Stage {
  get kit() { return { T, Art, Room, Toys, panel: [600, 105] }; }

  build() {
    const art = Art.playfield(), field = this.tex(art.off), S = this.scene;
    this.environment(field);
    // a dim room and one lamp over the table; the playfield also glows a little from its own bulbs
    this.sky = new THREE.HemisphereLight('#ffe2c4', '#5a2c52', .8); S.add(this.sky);
    const sun = new THREE.SpotLight('#ffe9c8', 1.75, 0, .62, .7, 0); sun.position.set(-260, 1250, -120); sun.target.position.set(0, 0, -20); sun.castShadow = true; this.sun = sun;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = 1.5; sun.shadow.camera.near = 500; sun.shadow.camera.far = 2300; S.add(sun, sun.target);
    this.flash = new THREE.PointLight('#ffb040', 0, 900, 1.2); this.flash.position.set(0, 230, 60); this.table.add(this.flash);

    const chrome = this.metal = this.chrome = this.mat('#cdd2d6', { metalness: 1, roughness: .22 }), plum = this.mat(C.plum, { roughness: .75, envMapIntensity: .08 }), cream = this.mat(C.cream),
      white = this.mat('#fff8ea', { roughness: .7 }), red = this.mat(C.red, { roughness: .35 }), yellow = this.mat(C.yellow, { roughness: .35 }), wood = this.mat('#c9402c', { roughness: .4, emissive: '#c9402c', emissiveIntensity: .42 });

    const pf = this.lacquer = this.add(new THREE.PlaneGeometry(T.W, T.H).rotateX(-Math.PI / 2), this.mat('#fff', { wear: { grime: .3, scratch: .08 }, map: field, roughness: .5, envMapIntensity: .1, emissive: '#fff', emissiveMap: field, emissiveIntensity: .1 }), { cast: false }); pf.position.y = 0;

    // outside: walls, arch, cabinet
    const inner = [[14, 1090], ...T.arch, [536, 1090]];
    this.add(slab([[-16, 1090], [-16, -14], [556, -14], [556, 1090], ...inner.reverse()], 32), plum);
    this.add([new THREE.BoxGeometry(14, 60, 1130).translate(-OX - 23, 12, 0), new THREE.BoxGeometry(14, 60, 1130).translate(OX + 23, 12, 0)], wood);
    this.add([new THREE.BoxGeometry(20, 7, 1130).translate(-OX - 23, 45, 0), new THREE.BoxGeometry(20, 7, 1130).translate(OX + 23, 45, 0)], this.mat('#b4babf', { wear: { grime: .3, scratch: .12, brush: .5 }, metalness: 1, roughness: .32 }));
    this.add(new THREE.BoxGeometry(626, 9, 40).translate(0, 44, OZ + 42), this.mat('#aab0b6', { wear: { grime: .3, scratch: .12, brush: .5, along: 'x' }, metalness: 1, roughness: .36 }));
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
    this.add(posts, white); this.add([T.slingL, T.slingR].flat().flatMap(p => [new THREE.CylinderGeometry(4.6, 4.6, 2.6, 6).translate(p[0] - OX, 39, p[1] - OZ), new THREE.CylinderGeometry(5.6, 5.6, 1, 16).translate(p[0] - OX, 37.6, p[1] - OZ)]), chrome);

    // slingshots: rubber ring, a kicking side, and the plastic above
    this.slings = [T.slingL, T.slingR].map((t, i) => {
      this.add(band([t[0], t[1], t[2]], 3.6, 14), white);
      const a = t[0], b = t[2], m = this.add(band([a, b], 3.6, 14), white), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), s = i ? -1 : 1;
      m.userData = { nx: s * dy / l, ny: -s * dx / l, k: 0 };
      const g = slab(t, 2, 34, 1.6), xs = g.attributes.position, uv = [];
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
    const up = (h, y) => new THREE.ExtrudeGeometry(fs, { depth: h - 2, bevelEnabled: true, bevelSize: .01, bevelThickness: 1, bevelSegments: 1, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, y, 0);
    this.flippers = [0, 1].map(i => {
      const g = new THREE.Group(); g.position.copy(V(i ? F.xr : F.xl, F.y)); this.table.add(g);
      this.add(up(13, 6), red, { to: g });
      const s2 = new THREE.Shape(), k = 1.8; s2.absarc(0, 0, F.r1 - k, Math.PI / 2 - off, Math.PI * 1.5 + off, false); s2.absarc(F.len, 0, F.r2 - k, -Math.PI / 2 + off, Math.PI / 2 - off, false); this.add(new THREE.ExtrudeGeometry(s2, { depth: 6, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 3, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, 19, 0), cream, { to: g }); this.add(new THREE.CylinderGeometry(5.4, 5.4, 3, 24).translate(0, 28, 0), yellow, { to: g }); this.add(new THREE.CylinderGeometry(3, 3, 1.8, 6).translate(0, 30.2, 0), chrome, { to: g }); return g;
    });

    // apron and plunger
    const at = this.tex(Art.apron()), ag = slab([[14, 952], [172, 1034], [334, 1034], [492, 952], [492, 1082], [14, 1082]], 3, 31), ap = ag.attributes.position, uv = [];
    for (let j = 0; j < ap.count; j++) uv.push((ap.getX(j) + OX - 14) / 478, 1 - (ap.getZ(j) + OZ - 952) / 130);
    ag.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.add(ag, this.mat('#fff', { map: at, roughness: .42 }));
    this.plunger = this.add([new THREE.CylinderGeometry(9, 9, 6, 20).rotateX(Math.PI / 2).translate(0, 14, 3), new THREE.CylinderGeometry(3, 3, 130, 12).rotateX(Math.PI / 2).translate(0, 14, 70)], chrome); this.plunger.position.copy(V(517, 1014));
    this.knob = this.add(new THREE.SphereGeometry(17, 24, 16), red); this.knob.position.copy(V(517, 1150, 14));

    this.lampMesh(art.on); this.backbox(chrome, wood);
  }

  backbox(chrome, wood) {
    const g = this.back = new THREE.Group(); g.position.set(0, 30, -OZ - 34); g.rotation.x = -.3; this.table.add(g);
    this.add(new THREE.BoxGeometry(632, 480, 90).translate(0, 240, -47), wood, { to: g });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(600, 430), new THREE.MeshBasicMaterial({ map: this.tex(Art.backglass()) })); glass.position.set(0, 240, .5); g.add(glass); this.glass = glass;
    this.makePanel();
    const p = new THREE.Mesh(new THREE.PlaneGeometry(600, 105), new THREE.MeshBasicMaterial({ map: this.panelTex })); p.position.set(0, 77.5, 1.5); g.add(p); this.score = p;
    this.reflect([[600, 430, 240, glass.material.map], [600, 105, 77.5, this.panelTex]]);
    this.add([new THREE.BoxGeometry(622, 11, 12).translate(0, 460, 2), new THREE.BoxGeometry(622, 11, 12).translate(0, 20, 2), new THREE.BoxGeometry(11, 450, 12).translate(-305, 240, 2), new THREE.BoxGeometry(11, 450, 12).translate(305, 240, 2)], chrome, { to: g });
  }

  on(e) {
    super.on(e); this.toys.on(e);
    const T3 = [C.red, C.yellow, C.sky], fire = [C.yellow, C.orange, C.cream];
    if (e.type === 'bumper') { this.bumpers[e.i].k = 1; this.jolt += 2.2; this.burst(e.x, e.y, 26, 7, [T3[e.i], C.cream], 260); }
    if (e.type === 'sling') { this.slings[e.i].userData.k = 1; this.jolt += 1.6; }
    if (e.type === 'stand') { this.stands[e.i].userData.k = 1; this.burst(e.x, e.y, 16, 6, fire, 200); }
    if (e.type === 'drop') this.burst(e.x, e.y, 14, 9, fire, 220);
    if (e.type === 'clack' && e.v > 300) this.burst(e.x, e.y, 14, 5, [C.cream], 180);
    if (e.type === 'jackpot') this.burst(T.saucer.x, T.saucer.y, 30, 70, [...T3, C.orange], 620);
    if (e.type === 'stampede') { this.glance = 1.75; this.bang = 1.4; this.burst(T.saucer.x, T.saucer.y, 20, 40, fire, 420); }
    if (['award', 'jackpot', 'stampede', 'knock', 'tamed', 'noon', 'combo'].includes(e.type)) this.party = { stampede: 2.6, noon: 3.6, combo: .5 }[e.type] || 1.4;
    if (e.type === 'noon') this.glance = 2.6;
    if (['jackpot', 'tamed', 'noon'].includes(e.type)) { this.slowmo = .55; this.bang = 1.6; }
    if (['tamed', 'noon', 'knock'].includes(e.type)) this.room.shells += 6;
  }

  celebrate() { this.room.shells += 14; }
  heat(game) { return game.noon ? .8 : game.multiball ? .3 : 0; }
  animate(game, dt, t) {
    this.spinner.rotation.x = game.spin.a;
    const ease = Math.exp(-dt * 11);
    this.bumpers.forEach((b, i) => { b.k *= ease; const lit = game.lit.stand[i] && game.state === 'play' && !game.tilted; b.ring.position.y = -15 * b.k; b.light.intensity = b.k * 26000; b.cap.material[1].emissiveIntensity = (lit ? .38 : .05) + b.k * .6; b.cap.material[0].emissiveIntensity = (lit ? .35 : 0) + b.k; });
    this.slings.forEach(s => { const u = s.userData; u.k *= ease; s.position.set(u.nx * u.k * 8, 0, u.ny * u.k * 8); u.plastic.material.emissiveIntensity = u.k * .7; });
    this.stands.forEach(s => { s.userData.k *= ease; s.position.z = -4 * s.userData.k; });
    this.drops.forEach((d, i) => { const want = game.drops[i] ? -29 : 0; d.position.y += (want - d.position.y) * Math.min(1, dt * 28); d.visible = d.position.y > -27.5; });

    this.flash.intensity = this.calm ? 0 : this.party > 0 ? (Math.sin(t * 24) > 0 ? 5500 : 1200) : game.multiball ? (2600 + 2200 * Math.sin(t * 9)) * (game.noon ? .5 : 1) : 0;
    this.flash.color.set(game.multiball && Math.sin(t * 4.5) > 0 ? '#ff5a3a' : '#ffb040');
    // mood: dark when tilted, gold at High noon
    this.mood(dt, [[this.sun, game.tilted ? .25 : game.noon ? 1.95 : 1.75], [this.sky, game.tilted ? .25 : .8]]); this.sun.color.lerp(new THREE.Color(game.noon ? '#ffc878' : '#ffe9c8'), Math.min(1, dt * 3));
  }
}
root.Comet.View = View;
})(self);
