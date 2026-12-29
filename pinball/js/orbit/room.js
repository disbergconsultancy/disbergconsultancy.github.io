/* Orbit Breaker: a dark arcade, late at night. Everything here is painted light, so it costs little to draw. */
(function (root) {
'use strict';
const { canvas, disc, glow } = root.Paint, FLOOR = -950;
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647, HUES = ['#ffb04a', '#ff7a2a', '#ff4a8a', '#5a8aff', '#38c9e0', '#ffd884', '#b46aff'];

// lamps far away and out of focus are discs with a brighter edge
function bokeh() { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 60); q.addColorStop(0, 'rgba(255,255,255,.42)'); q.addColorStop(.8, 'rgba(255,255,255,.6)'); q.addColorStop(.92, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; }
// a polished floor: every light above it is a long soft streak below
function gloss() {
  const [c, g] = canvas(1024, 1024), r = dice(9); g.fillStyle = '#07070d'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 80; i++) { const x = r() * 1024, w = 10 + r() * 34, y = 120 + r() * 700, h = 130 + r() * 300; g.save(); g.translate(x, y); g.scale(w / h, 1); const q = g.createRadialGradient(0, 0, 0, 0, 0, h); g.globalAlpha = .14 + r() * .3; q.addColorStop(0, HUES[i % HUES.length]); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-h, -h, h * 2, h * 2); g.restore(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = .5; g.strokeStyle = '#020206'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.stroke(); } return c;
}
function carpetWall() { const [c, g] = canvas(1024, 512), q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#05050b'); q.addColorStop(.5, '#0d1024'); q.addColorStop(1, '#170d1c'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); return c; }

class Room {
  constructor(view) {
    const g = this.g = new THREE.Group(); view.scene.add(g); view.scene.background = new THREE.Color('#05050a'); const tex = c => view.tex(c), glowMap = tex(glow()), bokehMap = tex(bokeh());
    const plane = (w, h, m, x, y, z, rx = 0, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
    const light = (map, col, op) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
    plane(18000, 4200, new THREE.MeshBasicMaterial({ map: tex(carpetWall()) }), 0, 1000, -3000); const fl = plane(9000, 7000, new THREE.MeshBasicMaterial({ map: tex(gloss()) }), 0, FLOOR, 400, -Math.PI / 2); fl.renderOrder = -2;
    for (const [x, z, w, c, o] of [[0, 300, 2600, '#ff9a3a', .22], [-1700, -600, 2200, '#5a6aff', .2], [1800, -500, 2200, '#ff4a8a', .16]]) { const p = plane(w, w, light(glowMap, c, o), x, FLOOR + 3, z, -Math.PI / 2); p.renderOrder = -1; }

    // two walls of lamps, blurred by distance; the far ones are smaller and dimmer
    const r = dice(41); this.lamps = [];
    for (let i = 0; i < 170; i++) { const near = r() < .3, side = r() < .5 ? -1 : 1, x = side * (near ? 1500 + r() * 2500 : 300 + r() * 6500), y = -700 + Math.pow(r(), 1.4) * 2500, s = near ? 90 + r() * 120 : 36 + r() * 70; const m = plane(s, s, light(bokehMap, HUES[Math.floor(r() * HUES.length)], .1 + r() * .34), x, y, near ? -1500 : -2900); m.userData = { o: m.material.opacity, p: r() * 9, w: .3 + r() * 1.6 }; this.lamps.push(m); }
    // while you play, the lights of the hall are pools of colour on the floor beside you
    this.pools = []; for (let i = 0; i < 56; i++) { const s = i % 2 ? 1 : -1, w = 90 + r() * 190, p = plane(w, w, light(bokehMap, HUES[Math.floor(r() * HUES.length)], 0), s * (430 + Math.pow(r(), 1.3) * 1500), FLOOR + 240 + r() * 300, -1400 + r() * 2000, -Math.PI / 2); p.userData = { o: .16 + r() * .42, p: r() * 9, w: .3 + r() }; this.pools.push(p); }
    // strip lights along the ceiling, running away from you
    for (const [x, c] of [[-1500, '#5a8aff'], [1500, '#ff4a8a'], [-2400, '#ff4a8a'], [2400, '#38c9e0']]) { plane(26, 5200, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.7), side: THREE.DoubleSide }), x, 1900, -400, Math.PI / 2); plane(420, 5200, light(glowMap, c, .35), x, 1895, -400, Math.PI / 2); }

    // the machines on either side; the nearest one on the left is Comet Rodeo
    this.others = []; const shrink = (c, w, h) => { const [d, k] = canvas(w, h); k.drawImage(c, 0, 0, w, h); return tex(d); }, A = root.Comet.Art, dark = new THREE.MeshBasicMaterial({ color: '#0c0c14' }), edge = new THREE.MeshBasicMaterial({ color: '#4a4650' }), edge0 = edge.color.clone(), cream = (() => { const [c, k] = canvas(600, 430); const bg = A.backglass(); k.drawImage(bg, 0, 0, 600, 430); const p = new A.Panel(); p.update(9, 188420, '', 2, 0); p.update(9, 188420, '', 2, 0); k.drawImage(p.canvas, 0, 322, 600, 105); return tex(c); })(), field = shrink(A.playfield().off, 540, 1080);
    const blank = (a, b) => { const [c, k] = canvas(300, 220), q = k.createRadialGradient(150, 110, 10, 150, 110, 190); q.addColorStop(0, a); q.addColorStop(1, b); k.fillStyle = q; k.fillRect(0, 0, 300, 220); return tex(c); }, haze = [['#ffb4d0', '#5a1040'], ['#9fd0ff', '#102a6a']].map(q => blank(...q));
    this.edge = edge; this.edge0 = edge0;
    [[-1060, cream, field, '#c9402c', '#ff7a4a', '#a8442f'], [1060, haze[1], null, '#14204a', '#5a8aff', '#101a38'], [-1960, haze[0], null, '#3a1030', '#ff4a8a', '#26091e'], [1960, haze[0], null, '#3a1030', '#ff4a8a', '#26091e']].forEach(([x, glass, top, col, hz, front]) => {
      const m = new THREE.Group(); m.position.x = x; g.add(m); const body = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(.32) }), face = new THREE.MeshBasicMaterial({ color: new THREE.Color(front).multiplyScalar(.5) }), box = (w, h, d, px, y, z, mt, to = m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); b.position.set(px, y, z); to.add(b); };
      box(620, 400, 1160, 0, -170, 10, [body, body, body, body, face, body]); for (const s of [-1, 1]) { box(18, 12, 1170, s * 301, 36, 10, edge); for (const z of [-520, 560]) box(34, 600, 34, s * 285, -660, z, edge); }
      const t = new THREE.Mesh(new THREE.PlaneGeometry(580, 1120).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: top || glass })); t.position.set(0, 32, 0); m.add(t); const back = new THREE.Group(); back.position.set(0, 30, -574); back.rotation.x = -.16; m.add(back); box(632, 480, 90, 0, 240, -47, dark, back);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(590, 440), new THREE.MeshBasicMaterial({ map: glass })); f.position.set(0, 240, 1); back.add(f); const h = new THREE.Mesh(new THREE.PlaneGeometry(1300, 1100), light(glowMap, hz, .26)); h.position.set(0, 240, 20); back.add(h); this.others.push({ f, t, h, body, face, c: [body.color.clone(), face.color.clone()], p: Math.random() * 9 });
    });

    // seen only by the ball: a dark ceiling with a few warm fittings, which is what makes steel look like steel
    const over = (w, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.layers.set(1); g.add(m); };
    over(170, 170, -240, 1160, -160, '#ffe6bc', 15); over(60, 700, 420, 1100, 100, '#ffd9a0', 6); over(60, 700, -470, 1100, 300, '#a8c4ff', 4.5); over(420, 50, 0, 1100, 760, '#ffe6c0', 5);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1480, 32, 14, 0, 6.2832, 0, 1.2), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main() { vec3 c = mix(vec3(.34, .36, .46), vec3(.72, .44, .24), smoothstep(.3, -.8, p.z)); gl_FragColor = vec4(c * mix(.22, 1., smoothstep(.36, .9, p.y)), 1.); }' })); dome.layers.set(1); g.add(dome);
    const n = 70, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([(Math.random() - .5) * 1700, Math.random() * 1000 + 40, (Math.random() - .5) * 1900], i * 3); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowMap, size: 8, color: '#ffc890', transparent: true, opacity: .26, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(this.dust);
  }
  update(t, dt, wild, calm, light, game) {
    // once you play, the machines around you fade into the dark
    this.near = (this.near === undefined ? 1 : this.near) + ((game && game.state === 'play' ? .5 : 1) - (this.near === undefined ? 1 : this.near)) * Math.min(1, dt * 1.6); this.edge.color.copy(this.edge0).multiplyScalar(this.near); for (const o of this.others) { o.body.color.copy(o.c[0]).multiplyScalar(this.near); o.face.color.copy(o.c[1]).multiplyScalar(this.near); o.t.material.color.setScalar(.36 * this.near); }
    this.level = (this.level === undefined ? 1 : this.level) + (light - (this.level === undefined ? 1 : this.level)) * Math.min(1, dt * 2);
    { const v = Math.max(0, (1 - this.near) * 2); for (const p of this.pools) { const u = p.userData; p.visible = v > .02; p.material.opacity = v * u.o * (calm ? .85 : wild ? .6 + .7 * Math.abs(Math.sin(t * 4 * u.w + u.p)) : .8 + .2 * Math.sin(t * u.w + u.p)); } }
    if (calm) return;
    for (const m of this.lamps) { const u = m.userData; m.material.opacity = u.o * (wild ? .6 + .7 * Math.abs(Math.sin(t * 5 * u.w + u.p)) : .8 + .25 * Math.sin(t * u.w + u.p)); }
    for (const o of this.others) { const v = .82 + .12 * Math.sin(t * 1.3 + o.p) + (Math.sin(t * 7.3 + o.p * 3) * Math.sin(t * .63 + o.p) > .8 ? .15 : 0); o.f.material.color.setScalar(v * .8); o.t.material.color.setScalar(v * .36 * this.level * this.near); o.h.material.opacity = .24 * v; }
    this.dust.position.set(Math.sin(t * .11) * 60, Math.sin(t * .17) * 40, Math.cos(t * .09) * 60);
  }
}
root.Orbit.Room = Room;
})(self);
