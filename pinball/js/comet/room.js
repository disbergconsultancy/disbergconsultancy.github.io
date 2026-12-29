/* Comet Rodeo: the saloon the machine stands in. Everything here is painted light, so it costs little to draw. */
(function (root) {
'use strict';
const { C, canvas, disc, star, rays, text, mesas, planet, path } = root.Comet.Art, Art = root.Comet.Art, FLOOR = -950, WALL = -1500;

function scenery() {
  const [c, g] = canvas(2048, 1024), q = g.createLinearGradient(0, 0, 0, 900);
  q.addColorStop(0, '#2a0f3a'); q.addColorStop(.35, '#7d2348'); q.addColorStop(.66, '#e0482f'); q.addColorStop(.9, '#ffb53a'); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024);
  let s = 77; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 120; i++) { star(g, rnd() * 2048, rnd() * 420, 2 + rnd() * 7, 4, .26); g.fillStyle = rnd() < .8 ? C.cream : C.sky; g.fill(); }
  g.globalAlpha = .16; disc(g, 1330, 420, 330, C.yellow); g.globalAlpha = .3; disc(g, 1330, 420, 280, C.yellow); g.globalAlpha = 1; disc(g, 1330, 420, 236, C.cream);
  for (const [x, y, r] of [[-120, -70, 34], [-150, 60, 20], [90, 100, 40], [110, -90, 22], [-20, 150, 18]]) disc(g, 1330 + x, 420 + y, r, '#f6dcae');
  planet(g, 480, 230, 46, C.sky, C.teal);
  g.save(); g.translate(0, 1024); mesas(g, 2048, 0, 420, '#a62642', '#4a1640'); g.restore();
  g.fillStyle = C.plum; for (const [x, k] of [[330, 1], [1720, .8], [980, .45]]) { g.save(); g.translate(x, 1000); g.scale(k, k); g.beginPath(); g.roundRect(-22, -300, 44, 320, 22); g.roundRect(-96, -220, 34, 110, 17); g.roundRect(-96, -140, 90, 32, 16); g.roundRect(60, -250, 34, 120, 17); g.roundRect(6, -162, 88, 32, 16); g.fill(); g.restore(); }
  return c;
}
function boards() {
  const [c, g] = canvas(1024, 1024); let s = 3; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 8; i++) { g.fillStyle = ['#3a1628', '#421a2b', '#351325', '#46202c'][i % 4]; g.fillRect(i * 128, 0, 128, 1024); g.strokeStyle = 'rgba(20,4,18,.35)'; g.lineWidth = 3; for (let j = 0; j < 7; j++) { const x = i * 128 + 14 + rnd() * 100; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rnd() * 24 - 12, 340, x + rnd() * 24 - 12, 680, x, 1024); g.stroke(); } g.fillStyle = '#1d0a18'; g.fillRect(i * 128, 0, 7, 1024); }
  return c;
}
function tiles() { const [c, g] = canvas(256, 256); g.fillStyle = '#2b0f27'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#7a3a35'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.fillStyle = 'rgba(255,220,170,.06)'; g.fillRect(6, 6, 116, 116); g.fillRect(134, 134, 116, 116); return c; }
function neon() {
  const [c, g] = canvas(1024, 420); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = '400 170px Shrikhand, Georgia, serif';
  for (const [t, y, col] of [['Crater', 120, '#ff6a4a'], ['Saloon', 285, '#5fe0d8']]) { g.shadowColor = col; g.strokeStyle = col; for (const [b, w] of [[60, 9], [26, 7], [8, 5]]) { g.shadowBlur = b; g.lineWidth = w; g.strokeText(t, 512, y); } g.shadowBlur = 0; g.strokeStyle = '#fff4e4'; g.lineWidth = 2.5; g.strokeText(t, 512, y); }
  return c;
}
// the machines next door: their glass and their playfields
function neighbour(title, a, b, c3, motif) {
  const [c, g] = canvas(600, 500); g.fillStyle = a; g.fillRect(0, 0, 600, 500); g.globalAlpha = .35; rays(g, 300, 250, 600, 18, b); g.globalAlpha = 1; motif(g, 300, 270, 1.25);
  text(g, title, 300, 76, 78, C.cream, { f: 'Shrikhand', line: C.plum, lw: 16 }); g.fillStyle = '#1d0a18'; g.fillRect(0, 408, 600, 92); for (let i = 0; i < 6; i++) { g.fillStyle = C.cream; g.fillRect(120 + i * 62, 424, 54, 60); text(g, (i * 7 + title.length) % 10, 147 + i * 62, 457, 42, C.plum); }
  const [d, f] = canvas(540, 1000); f.fillStyle = a; f.fillRect(0, 0, 540, 1000); f.globalAlpha = .3; rays(f, 270, 560, 1100, 20, b); f.globalAlpha = 1; motif(f, 270, 590, 1.1);
  for (const [x, y] of [[180, 220], [360, 220], [270, 340]]) { star(f, x, y, 64, 14, .75); f.fillStyle = c3; f.fill(); disc(f, x, y, 40, C.cream); disc(f, x, y, 27, b); }
  for (let i = 0; i < 9; i++) { const t = Math.PI * (1 + i / 8); disc(f, 270 + Math.cos(t) * 170, 600 + Math.sin(t) * 170, 16, i % 2 ? C.yellow : C.cream); }
  f.strokeStyle = C.cream; f.lineCap = 'round'; f.lineWidth = 24; f.beginPath(); f.moveTo(150, 860); f.lineTo(230, 900); f.moveTo(390, 860); f.lineTo(310, 900); f.stroke();
  f.fillStyle = 'rgba(20,4,18,.5)'; f.fillRect(0, 940, 540, 60); return [c, d];
}
const fish = (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 6; g.strokeStyle = C.plum; path(g, [[-60, 0], [-120, -48], [-104, 0], [-120, 48]]); g.fillStyle = C.orange; g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, 0, 80, 52, 0, 0, 7); g.fillStyle = C.yellow; g.fill(); g.stroke(); disc(g, 40, -12, 14, '#fff'); g.stroke(); disc(g, 44, -12, 6, C.plum); g.beginPath(); g.arc(58, 14, 16, 1.4, 3.1); g.stroke(); for (let i = 0; i < 3; i++) { disc(g, 105 + i * 14, -30 - i * 34, 8 + i * 4); g.strokeStyle = C.cream; g.stroke(); } g.restore(); };
const train = (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 6; g.strokeStyle = C.plum; for (const [px, py, w, h, c] of [[-110, -80, 90, 100, C.red], [-20, -44, 120, 64, C.orange], [54, -92, 26, 50, C.plum], [-120, -96, 110, 18, C.plum]]) { g.fillStyle = c; g.fillRect(px, py, w, h); g.strokeRect(px, py, w, h); } g.fillStyle = C.yellow; g.fillRect(-90, -62, 46, 34); g.strokeRect(-90, -62, 46, 34); for (const wx of [-86, -30, 26, 78]) { disc(g, wx, 32, 24, C.cream); g.stroke(); disc(g, wx, 32, 7, C.plum); } for (const [cx, cy, r] of [[60, -116, 16], [32, -138, 22], [-8, -150, 28]]) disc(g, cx, cy, r, C.cream); g.restore(); };
function flank(a, b, c3) { const [c, g] = canvas(1024, 384); g.fillStyle = a; g.fillRect(0, 0, 1024, 384); g.globalAlpha = .5; rays(g, 250, 210, 1200, 26, b); g.globalAlpha = 1; for (const [x, r] of [[250, 130], [560, 60], [740, 42], [880, 28]]) { star(g, x, 200, r, 5, .45); g.fillStyle = c3; g.fill(); star(g, x, 200, r * .6, 5, .45); g.fillStyle = b; g.fill(); } g.fillStyle = c3; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 352, 1024, 14); return c; }
function jukebox() {
  const [c, g] = canvas(512, 800), arch = (m, col) => { g.beginPath(); g.moveTo(m, 800); g.lineTo(m, 256); g.arc(256, 256, 256 - m, Math.PI, 0); g.lineTo(512 - m, 800); g.closePath(); g.fillStyle = col; g.fill(); };
  arch(0, '#5a2320'); arch(16, C.yellow); arch(40, C.red); arch(62, C.yellow); arch(74, '#2f8f94'); arch(98, '#2b0f27');
  disc(g, 256, 270, 122, '#12060f'); for (const r of [104, 86, 68]) { disc(g, 256, 270, r); g.strokeStyle = '#4b2a44'; g.lineWidth = 3; g.stroke(); } disc(g, 256, 270, 42, C.orange); disc(g, 256, 270, 7, C.plum);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 3 ? C.cream : C.yellow; g.fillRect(124 + j * 92, 430 + i * 26, 80, 18); }
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? C.orange : C.yellow; g.fillRect(120 + i * 40, 590, 26, 190); } return c;
}

class Room {
  constructor(view) {
    this.view = view; const g = this.g = new THREE.Group(); view.scene.add(g); view.scene.background = new THREE.Color('#160a18');
    const tex = (c, rx, ry) => { const t = view.tex(c); if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t; };
    const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
    const plane = (w, h, m, x, y, z, rx = 0, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; };
    const glowMap = tex(Art.glow()), glow = (col, op) => new THREE.MeshBasicMaterial({ map: glowMap, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });

    // outside, seen through the window, so it shifts as you move
    plane(8200, 4100, flat(tex(scenery())), 0, 620, -4200);
    this.comets = [0, 1, 2, 3, 4].map(() => { const m = plane(520, 26, glow('#ffe9b0', .9), 0, 0, -4100); m.visible = false; m.userData.wait = 2 + Math.random() * 12; return m; });

    const wood = boards(), W = 1500, lo = -330, hi = 1120, wall = (w, h, x, y) => plane(w, h, flat(tex(wood, w / 1000, h / 1000)), x, y, WALL);
    wall(6000, lo - FLOOR, 0, (lo + FLOOR) / 2); wall(6000, 1500, 0, hi + 750); wall(1500, hi - lo, -W - 750, (hi + lo) / 2); wall(1500, hi - lo, W + 750, (hi + lo) / 2);
    const side = flat(tex(wood, 5, 3), { color: '#9a8a94' }); plane(5000, 3600, side, -3000, 850, 800, 0, Math.PI / 2); plane(5000, 3600, side, 3000, 850, 800, 0, -Math.PI / 2);
    const trim = new THREE.MeshBasicMaterial({ color: '#7a3322' }), dark = new THREE.MeshBasicMaterial({ color: '#1d0a18' });
    const bar = (w, h, d, x, y, z, m = trim) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
    bar(2 * W + 90, 46, 60, 0, lo, WALL); bar(2 * W + 90, 46, 60, 0, hi, WALL); for (const x of [-W, -500, 500, W]) bar(x % W ? 26 : 46, hi - lo, 60, x, (hi + lo) / 2, WALL); bar(6000, 60, 30, 0, FLOOR + 30, WALL + 10);

    const fl = plane(7000, 6000, flat(tex(tiles(), 14, 12)), 0, FLOOR, 1400, -Math.PI / 2); fl.renderOrder = -2;
    const pool = (w, h, x, z, col, op) => { const p = plane(w, h, glow(col, op), x, FLOOR + 3, z, -Math.PI / 2); p.renderOrder = -1; return p; };
    pool(3000, 3400, 0, 500, '#ffb060', .34); pool(4200, 1500, 0, -1000, '#ff7a3a', .32); pool(1300, 1300, 1720, -500, '#ffcf50', .4);
    const shade = new THREE.MeshBasicMaterial({ map: glowMap, color: '#000', transparent: true, opacity: .85, depthWrite: false }); for (const x of [-1640, -820, 0, 820]) { const p = plane(1000, 1900, shade, x, FLOOR + 5, 0, -Math.PI / 2); p.renderOrder = -1; }

    // sign and a string of bulbs
    this.sign = plane(900, 370, new THREE.MeshBasicMaterial({ map: tex(neon()), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), -1010, 760, WALL + 60); this.signGlow = plane(1700, 1100, glow('#ff6a4a', .16), -1010, 760, WALL + 40);
    this.bulbs = []; for (let i = 0; i < 17; i++) { const x = -1700 + i * 212, u = (i % 4) / 4, y = hi + 70 - Math.sin(u * Math.PI) * 80; const b = plane(150, 150, glow(i % 2 ? '#ffcf50' : '#ff7a4a', .8), x, y, WALL + 90); this.bulbs.push(b); bar(16, 20, 16, x, y, WALL + 80, new THREE.MeshBasicMaterial({ color: '#fff0c0' })); }

    // the row of machines
    const flanks = [flank('#15405a', '#1f5f78', '#d98a3a'), flank('#5e1b33', '#7d2a3c', '#d9a53a')].map(c => tex(c)); this.others = []; const door = flat(tex(Art.door()), { color: '#8f7d84' });
    const pairs = [neighbour('Deep Dive', '#1a5f86', '#35b7b5', C.orange, fish), neighbour('Night Mail', '#8e2440', '#f47b20', C.yellow, train)].map(p => p.map(c => tex(c)));
    // the one on the right is Orbit Breaker, which you can walk over to
    { const A = root.Orbit.Art, small = (c, w, h) => { const d = document.createElement('canvas'); d.width = w; d.height = h; const g = d.getContext('2d'); g.drawImage(c, 0, 0, w, h); return [d, g]; }, [bg, g] = small(A.backglass(), 600, 430), p = new A.Panel(); p.update(1, 0, '', 1, 1286500, null, 9); p.update(1, 0, '', 1, 1286500, null, 9); g.drawImage(p.canvas, 139, 313, 322, 101); pairs.push([tex(bg), tex(small(A.playfield().off, 540, 1080)[0])]); flanks.push(tex(small(A.flank(), 512, 192)[0])); }
    [[-820, 0], [820, 2], [-1640, 1]].forEach(([x, k]) => {
      const m = new THREE.Group(); m.position.x = x; g.add(m); const [frontC, sideC] = k === 2 ? ['#10131c', '#a0a0a8'] : k ? ['#5e1b33', '#8a8088'] : ['#18485f', '#8a8088'], sideM = flat(flanks[k], { color: sideC }), body = [sideM, sideM, new THREE.MeshBasicMaterial({ color: frontC }), sideM, new THREE.MeshBasicMaterial({ color: frontC }), sideM], edge = new THREE.MeshBasicMaterial({ color: '#8b7a78' });
      const box = (w, h, d, px, y, z, mt, to = m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); b.position.set(px, y, z); to.add(b); };
      box(620, 400, 1160, 0, -170, 10, body); for (const s of [-1, 1]) { box(18, 12, 1170, s * 301, 36, 10, edge); for (const z of [-520, 560]) box(34, 600, 34, s * 285, -660, z, edge); } box(620, 12, 40, 0, 36, 590, edge);
      const dr = new THREE.Mesh(new THREE.PlaneGeometry(330, 242), k === 2 ? flat(tex(root.Orbit.Art.door())) : door); dr.position.set(0, -170, 592); m.add(dr);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(580, 1120).rotateX(-Math.PI / 2), flat(pairs[k][1])); top.position.set(0, 32, 0); m.add(top);
      const back = new THREE.Group(); back.position.set(0, 30, -574); back.rotation.x = -.16; m.add(back); box(632, 480, 90, 0, 240, -47, body, back);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(590, 440), flat(pairs[k][0])); glass.position.set(0, 240, 1); back.add(glass);
      const haze = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1000), glow(k ? '#ff7a3a' : '#4fc8e0', .2)); haze.position.set(0, 240, 20); back.add(haze); this.others.push({ glass, top, haze, p: Math.random() * 9 });
    });

    // jukebox
    const jb = new THREE.MeshBasicMaterial({ map: tex(jukebox()), transparent: true }); bar(500, 640, 300, 1720, FLOOR + 320, -1180, dark); this.juke = plane(620, 970, jb, 1720, FLOOR + 485, -1020); this.jukeGlow = plane(1500, 1700, glow('#ffb040', .3), 1720, FLOOR + 560, -1010);

    // fittings overhead that only the ball can see, in its reflection
    const lampOver = (w, d, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * .86, k * .62) })); m.position.set(x, y, z); m.layers.set(1); g.add(m); };
    lampOver(190, 190, -260, 1160, -120, 13); for (const [x, z] of [[430, -200], [430, 420], [-430, 560]]) lampOver(80, 420, x, 1120, z, 4.5);
    // and a pale vaulted ceiling, brighter towards the window: this is what makes steel look like steel
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1480, 32, 14, 0, 6.2832, 0, 1.2), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main() { float beam = smoothstep(.0, .12, abs(fract(p.x * 3.5 + .5) - .5) - .06); vec3 c = mix(vec3(.62, .60, .60), vec3(1.05, .82, .60), smoothstep(.2, -.9, p.z)); gl_FragColor = vec4(c * mix(.72, 1., beam) * mix(.3, 1., smoothstep(.34, .75, p.y)) * .8, 1.); }' })); dome.layers.set(1); g.add(dome);

    // fireworks over the desert
    const fw = this.fw = { n: 260, i: 0, p: [] }, fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fw.n * 3).fill(-9999), 3)); fg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fw.n * 3), 3)); fw.m = new THREE.Points(fg, new THREE.PointsMaterial({ map: glowMap, size: 90, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fw.m.frustumCulled = false; g.add(fw.m); for (let i = 0; i < fw.n; i++) fw.p.push({ l: 0 }); this.shells = 0; this.nextShell = 0;

    // dust in the lamplight
    const n = 90, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([(Math.random() - .5) * 1700, Math.random() * 1000 + 40, (Math.random() - .5) * 1900], i * 3);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowMap, size: 9, color: '#ffd9a0', transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(this.dust);
  }
  update(t, dt, wild, calm, light) {
    if (calm) return;
    this.light = (this.light || 1) + (light - (this.light || 1)) * Math.min(1, dt * 2);
    const buzz = Math.sin(t * 41) * Math.sin(t * 2.3) > .93 ? .55 : 1; this.sign.material.color.setScalar(buzz * 1.9); this.signGlow.material.opacity = .16 * buzz;
    this.bulbs.forEach((b, i) => { b.material.opacity = wild ? (Math.sin(t * 12 + i * 2.1) > 0 ? 1 : .15) : .72 + .1 * Math.sin(t * 1.4 + i * 1.7); });
    this.others.forEach(o => { const v = .8 + .14 * Math.sin(t * 1.1 + o.p) + (Math.sin(t * 7.3 + o.p * 3) * Math.sin(t * .63 + o.p) > .8 ? .2 : 0); o.glass.material.color.setScalar(Math.min(1, v)); o.top.material.color.setScalar(v * .72 * this.light); o.haze.material.opacity = .2 * v; });
    this.jukeGlow.material.opacity = .26 + .1 * Math.sin(t * 3.2); this.dust.position.set(Math.sin(t * .11) * 60, Math.sin(t * .17) * 40, Math.cos(t * .09) * 60);
    if (this.shells > 0 && t > this.nextShell) {
      this.shells--; this.nextShell = t + .28 + Math.random() * .3; const x = (Math.random() - .5) * 2600, y = 900 + Math.random() * 900, c = new THREE.Color([C.red, C.yellow, C.sky, C.orange, C.cream][Math.floor(Math.random() * 5)]).multiplyScalar(2.4);
      for (let i = 0; i < 52; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), v = 620 + Math.random() * 160; Object.assign(this.fw.p[this.fw.i = (this.fw.i + 1) % this.fw.n], { l: 1, x, y, z: -3700, vx: Math.cos(a) * q * v, vy: u * v, vz: Math.sin(a) * q * v * .3, c }); }
    }
    { const P = this.fw.m.geometry.attributes.position, K = this.fw.m.geometry.attributes.color; this.fw.p.forEach((s, i) => { if (s.l <= 0) return; s.l -= dt * .75; s.vx *= 1 - dt * 1.5; s.vy = s.vy * (1 - dt * 1.5) - 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const l = Math.max(0, s.l); P.setXYZ(i, s.x, l ? s.y : -9999, s.z); K.setXYZ(i, s.c.r * l, s.c.g * l, s.c.b * l); }); P.needsUpdate = K.needsUpdate = true; }
    for (const c of this.comets) {
      const u = c.userData; if (!c.visible) { u.wait -= dt * (wild ? 14 : 1); if (u.wait <= 0) { c.visible = true; u.x = -2600 + Math.random() * 3600; u.y = 1500 + Math.random() * 900; u.l = 0; c.rotation.z = -.42; } continue; }
      u.l += dt; c.position.set(u.x + u.l * 1900, u.y - u.l * 850, -4100); c.material.opacity = Math.sin(Math.min(1, u.l / 1.1) * Math.PI); if (u.l > 1.1) { c.visible = false; u.wait = 5 + Math.random() * 14; }
    }
  }
}
root.Comet.Room = Room;
})(self);
