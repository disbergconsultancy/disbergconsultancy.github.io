/* Midnight Manor: the machine in 3D. What every machine has is in ../stage.js; here are the house and its clock, the coffin and who lies in it, the ghosts, the bats, the pumpkins and the crystal ball. */
(function (root) {
'use strict';
const { Sim, Art } = root.Manor, data = root.Manor.data = new Data('manor'), T = Sim.TABLE, D = T.door, M = T.crystal, { Stage, V } = root.Kit, TAU = Math.PI * 2, DEAD = [366, 318], OPEN = 1.815;
const BATS = [[212, 112, 124], [488, 356, 100], [112, 372, 82], [292, 184, 126]], GREEN = new THREE.Color('#8affb8'), NIGHT = new THREE.Color(.42, 1, .62), PALE = new THREE.Color('#fff');
const to = (a, b, k, dt) => a + (b - a) * Math.min(1, dt * k);
class View extends Stage {
  get kit() { return { T, Art, data, window: [270, 620, 930, 834] }; }
  style() { return { ...super.style(), focus: [[190, 40], [450, 40], [150, 460], [480, 460]], focusFrom: .2, warm: '#ffb060', shine: '#ff7a20', bumper: .1, drop: 34, flash: ['#d8ecff', '#6affa0'],
    party: { multiball: 2.6, thirteen: 4.2, midnight: 2.6, superjackpot: 2.6, roomDone: 2, combo: .5, award: 1.3, jackpot: 1.3, knock: 1.3 }, zaps: ['ramp', 'eject', 'lock', 'enter', 'thrown', 'ghost', 'seance', 'start', 'tilt', 'midnight'] }; }
  hubs() {
    const at = [322, 259, 102], [x, y] = DEAD, H = { foil: [M.x, M.y, 0], hand0: at, hand1: at, door0: [D.x0 + .4, 259, 0], door1: [D.x1 - .4, 259, 0], lid: [337, 372, 37], bones: [x, y, 0], arm0: [x - 18, y - 2, 57], arm1: [x + 18, y - 2, 57], skull: [x, y - 2, 64], jaw: [x, y, 63], target: [(T.clock.a[0] + T.clock.b[0]) / 2, (T.clock.a[1] + T.clock.b[1]) / 2, 0] };
    BATS.forEach((b, i) => { H['bat' + i] = b; }); [0, 1, 2].forEach(i => { H['ghost' + i] = [...T.haunts[i], 0]; H['hatch' + i] = [...T.haunts[i], 0]; }); return H;
  }
  extra() {
    const mv = this.moving; Object.assign(this, { gulp: 0, knocked: 0, tap: 0, toll: 0, trance: 0, swing: 0, lidK: 1, up: 0, flutter: 0, next: 9 });
    // whoever lies in the coffin hangs together
    const b = this.dead = new THREE.Group(); b.position.copy(V(...DEAD)); this.table.add(b); for (const n of ['bones', 'arm0', 'arm1', 'skull']) { mv[n].position.sub(b.position); b.add(mv[n]); } mv.jaw.position.sub(b.position).sub(mv.skull.position); mv.skull.add(mv.jaw);
    // there is no light inside the coffin: they, and its lid, get that of the floor in front
    for (const n of ['bones', 'arm0', 'arm1', 'skull', 'jaw', 'lid']) mv[n].traverse(o => { if (o.isMesh && o.material.userData.photo) (o.material.userData.lamp = o.material.userData.lamp || { value: new THREE.Vector3() }).value.set(n === 'lid' ? 40 : 30, -70, 1); });
    for (const m of this.tints.lens) { m.envMapIntensity = .3; m.emissiveIntensity = 0; }
    // the ghosts are moulded in plastic that glows a little when a green lamp is on them
    this.ghosts = [0, 1, 2].map(i => { const g = mv['ghost' + i], skin = []; g.traverse(o => { if (o.isMesh && o.material.color.getHex() === new THREE.Color(data.meta.mats.ghost.color).getHex()) { o.material.emissive = new THREE.Color('#4affa0'); skin.push(o.material); } }); return { g, skin, hatch: mv['hatch' + i], x: 0, y: 0 }; });
  }
  on(e) {
    super.on(e); this.panel.event(e); const n = e.type;
    if (n === 'knockDoor') { this.knocked = 1; this.jolt += 2; } if (n === 'enter') { this.gulp = 1; this.jolt += 2.4; } if (n === 'thrown') { this.gulp = .7; this.jolt += 2; } if (n === 'clock') this.tap = 1; if (n === 'hour') this.toll = 1; if (n === 'seance') this.trance = 1.7;
    if (n === 'midnight' || n === 'thirteen') { this.toll = 3; this.flutter = 3; } if (n === 'lock' || n === 'eject') this.jolt += 2; if (n === 'drop') this.jolt += 1; if (n === 'bumper') this.flutter = Math.max(this.flutter, .5);
    if (n === 'multiball') { this.glance = 2.6; this.flutter = 3; } if (n === 'thirteen') this.glance = 3.6; if (n === 'room') this.glance = 1.6; if (n === 'superjackpot' || n === 'roomDone') { this.slowmo = .55; this.bang = 1.5; } if (n === 'jackpot') this.bang = 1.1;
  }
  bumperLit(g, i) { return g.skill === i || (g.room && g.room.id === 'cellar'); }
  animate(game, dt, t, { state, wild, dead, beat, p }) {
    const mv = this.moving, L = state || {}, calm = this.calm, idle = game.state === 'attract', night = game.witching > 0 || game.thirteen, die = k => Math.exp(-dt * k), flick = i => (calm ? 1 : .9 + .1 * Math.sin(t * 11 + i * 2.1) * Math.sin(t * 7.3 + i) + .06 * Math.sin(t * 23 + i * 5));
    this.gulp *= die(2.2); this.knocked *= die(9); this.tap *= die(10); this.toll *= die(1.1); this.flutter *= die(1.2); this.trance = Math.max(0, this.trance - dt); this.mood = night ? NIGHT : PALE; const hue = night ? GREEN : null;
    // now and then there is lightning, from the flashers under the plastics
    this.next -= dt; if (this.next < 0) { this.next = night ? 3 + Math.random() * 5 : 14 + Math.random() * 26; this.storm = night ? 1 : .6; } this.storm = Math.max(0, (this.storm || 0) - dt * 1.6); if (!calm && this.storm > 0 && Math.sin(t * 47) * Math.sin(t * 19.7) > .1) this.zap = Math.max(this.zap, this.storm);
    // the doors open slowly and shut quickly; light falls out of the house
    this.swing = to(this.swing, game.open ? 1 : 0, game.open ? 2.2 : 7, dt); [mv.door0, mv.door1].forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * (this.swing * 1.7 + this.knocked * .06 * Math.sin(t * 60)); }); this.glow('inside', p * (.35 + this.swing * .7 + this.gulp * 1.6) * flick(5), hue);
    // windows: the room you are in flickers, a cleared one stays lit
    for (let i = 0; i < 4; i++) { const on = idle ? .5 + .5 * Math.sin(t * .7 + i * 1.7) : L['room' + i] || 0; this.glow('win' + i, p * (.3 + on * 1.25 + this.gulp + (wild && beat ? .8 : 0)), hue); } this.glow('old', p * (.5 + this.storm * 2) * flick(2), hue); this.glow('sign', p * (.8 + (L.coffin || 0) * .5));
    // the clock in the tower shows the same hour as the floor; when it strikes thirteen its hands lose their way
    const h = idle ? (t * .3) % 12 : game.hour || 6, a = mv.hand0.rotation, b = mv.hand1.rotation; if (game.thirteen && !calm) { a.z -= dt * 5; b.z += dt * 13; } else { const d = ((-h / 12 * TAU - a.z) % TAU + TAU * 1.5) % TAU - Math.PI, m = b.z % TAU; a.z += d * Math.min(1, dt * 4); b.z = Math.abs(d) > .02 && !calm ? m - dt * 9 : m * die(6); }
    this.glow('dial', p * (.7 + this.toll * .5 + (night ? .4 : 0)), hue); mv.target.rotation.x = -this.tap * .12;
    // the coffin is open when it will take a ball, and when they get up
    const rise = game.multiball ? 1 : 0; this.lidK = to(this.lidK, idle || rise || game.lockLit || game.locked ? 1 : 0, 3, dt); mv.lid.rotation.z = -OPEN * (1 - this.lidK) - (game.locked === 2 && !calm ? Math.max(0, Math.sin(t * 13)) * .05 : 0);
    this.up = to(this.up, rise, rise ? 3.2 : 2, dt); const q = this.dead; q.visible = this.up > .02; q.position.y = -90 + this.up * 92; q.rotation.set(0, calm ? 0 : Math.sin(t * 1.9) * .22 * this.up, calm ? 0 : Math.sin(t * 3.8) * .05); mv.skull.rotation.set(.1 + Math.sin(t * 3.1) * .08, Math.sin(t * 2.3) * .35, 0); mv.jaw.rotation.x = Math.max(0, Math.sin(t * 15)) * .26 * (wild ? 1 : .4); [mv.arm0, mv.arm1].forEach((g, i) => { g.rotation.x = -.25 - Math.sin(t * 4.4 + i * Math.PI) * .4; });
    // the crystal: a printed foil turns under the glass, and lights up when it has something to tell
    const tr = this.trance > 0 || game.seance ? 1 : 0; mv.foil.rotation.y += dt * (calm ? .15 : .35 + tr * 3); this.shineK = to(this.shineK || 0, .5 + (game.crystal || idle ? .45 : 0) + tr * .9, 5, dt); this.glow('foil', p * this.shineK * (tr && !calm ? .85 + .3 * Math.sin(t * 13) : 1));
    // ghosts come up through the floor, and are gone when you hit them
    game.ghosts.forEach((s, i) => { const o = this.ghosts[i], on = s.k > .01; o.g.visible = o.hatch.visible = on; if (!on) return; const e = s.k * s.k * (3 - 2 * s.k); if (s.x !== undefined) { o.g.position.copy(V(s.x, s.y, -66 + e * 67)); const [hx, hy] = T.haunts[s.at]; o.hatch.position.copy(V(hx, hy, 0)); } o.g.rotation.set(Math.sin(t * 2.1 + i) * .05, Math.sin(t * .9 + i) * .5, Math.sin(t * 1.7 + i * 2) * .06); for (const m of o.skin) m.emissiveIntensity = dead * (.05 + .05 * e * flick(i) + (s.up ? 0 : .6)); });
    // bats shiver on their springs, candles and pumpkins flicker
    BATS.forEach((s, i) => { const k = calm ? 0 : .02 + Math.min(1, this.flutter) * .22; mv['bat' + i].rotation.set(Math.sin(t * 17 + i * 2) * k * .6, 0, Math.sin(t * 21 + i) * k); mv['bat' + i].position.y = s[2] + Math.sin(t * 19 + i * 3) * k * 8; });
    for (let i = 0; i < 3; i++) { const s = this.bumpers[i]; this.glow('flame' + i, p * (wild ? (Math.sin(t * 17 + i * 2.1) > 0 ? 1.5 : .5) : flick(i * 3)), hue); this.glow('grin' + i, p * ((.55 + .5 * s.glow) * flick(i) + s.k * 1.5)); } this.glow('grinB', p * .8 * flick(7));
  }
}
root.Manor.View = View;
})(self);
