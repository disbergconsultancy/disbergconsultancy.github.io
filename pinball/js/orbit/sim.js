/* Orbit Breaker: where everything stands on the table, and the rules. The physics is in engine.js. */
(function (root) {
'use strict';
const E = typeof module !== 'undefined' ? require('../engine.js') : root.Engine, { R, DT, MULTS, arc, split, onRail } = E;

const HOLE = { x: 275, y: 158, r: 72 };                        // the black hole: a funnel in the table
const round = (deg, r) => [HOLE.x + r * Math.cos(deg * Math.PI / 180), HOLE.y + r * Math.sin(deg * Math.PI / 180)];

const T = {
  ...E.LOWER, hole: HOLE,
  orbitL: [...arc(275, 275, 211, 233.7, 180, 16), [64, 444]],
  orbitR: [...arc(275, 275, 211, 295, 326, 9), [458, 200], [458, 300], [455, 330], [455, 450]],
  rim: arc(HOLE.x, HOLE.y, 78, -4, 176, 24),
  bumpers: [{ x: 250, y: 293 }, { x: 201, y: 350 }, { x: 299, y: 350 }].map(b => ({ ...b, r: 27 })),
  blockL: [[122, 384], [198, 424], [202, 432], [130, 469], [122, 444]],
  blockR: [[348, 386], [292, 421], [288, 431], [344, 461], [348, 444]],
  bankL: { a: [130, 474], b: [202, 437], n: 3 }, bankR: { a: [286, 437], b: [345, 467], n: 3 },
  dock: { x: 431, y: 410, x0: 409, x1: 453, mouth: 438 },
  spinner: { x0: 14, x1: 64, y: 398 },
  pad: { x: 409, y: 232, r: 32 },                              // the rocket stands here
  wedge: [[14, 528], [27, 556], [14, 616]],
  // rails over the table; way-points are x, y, height
  rails: {
    lock: { mouth: 444, x0: 66, x1: 121, parks: [262, 226, 190], via: [[93, 448, 0], [93, 404, 15], [94, 340, 32], [95, 270, 44], [93, 205, 52], [80, 162, 56], [57, 158, 57.5], [38, 192, 57], [33, 270, 54], [32, 400, 48], [33, 520, 41], [37, 640, 34], [50, 716, 29], [68, 762, 25], [82, 790, 20]] },
    assist: { mouth: 444, x0: 350, x1: 406, joins: 'lock', via: [[378, 448, 0], [378, 404, 20], [375, 350, 40], [358, 296, 53], [322, 266, 58], [275, 257, 60], [226, 245, 61], [180, 212, 60.5], [140, 168, 60], [100, 140, 59.5], [64, 144, 59], [42, 176, 57.5]] },
    spiral: { loose: true, via: [[226, 245, 60], [193, 212, 55], [178, 160, 43], [188, 112, 24], [210, 92, 6], [236, 99, 0]] },
    dock: { kicker: 950, via: [[431, 410, 0], [429, 385, 46], [408, 340, 90], [374, 290, 112], [356, 228, 120], [372, 170, 122], [414, 148, 120], [456, 172, 114], [476, 230, 104], [479, 320, 92], [478, 440, 76], [474, 560, 60], [468, 650, 47], [456, 716, 37], [438, 762, 29], [424, 790, 20]] },
  },
};
// a third flipper, high on the right, fed by the orbit
T.flippers = [...T.flippers, { side: 1, sign: -1, x: 480, y: 524, len: 62, r1: 10, r2: 6.5, rest: .5, up: -.42 }];
T.faces = [...split(T.bankL, 3, -1), ...split(T.bankR, 3, -1)];
E.layRails(T.rails);
T.ramps = [T.rails.lock, T.rails.assist];
T.rails.assist.fork = E.near(T.rails.assist, [226, 245]);

function buildSolids() {
  const s = new E.Solids();
  s.frame(T); s.lower(T);
  s.poly(T.orbitL, { r: 3, e: .25, mu: .02 }); s.poly(T.orbitR, { r: 3, e: .25, mu: .02 });
  s.poly(T.rim, { r: 3, e: .4 });
  s.poly([[122, 446], [122, 131]], { r: 1, e: .35 });              // the side of the ball lock
  s.poly([[348, 444], [348, 386], [352, 340], [352, 104], [364, 84]], { r: 2, e: .35 });   // the edge of the launch pad
  s.poly(T.blockL, { r: 2, e: .35 }, true); s.poly(T.blockR, { r: 2, e: .35 }, true);
  s.poly([[407, 398], [407, 446]], { r: 1, e: .2 });
  s.line([407, 398], [455, 398], { r: 1, e: .1 });                 // back of the dock
  s.poly(T.wedge, { r: 2, e: .4 });
  T.bumpers.forEach((b, i) => s.post(b.x, b.y, b.r, { on: 'bumper', i, e: .5 }));
  const drops = T.faces.map((d, i) => s.line(d.a, d.b, { r: 8, e: .3, on: 'drop', i }));
  s.gate(T.gateRight, 1, 2); s.gate(T.gateLeft, 1, 1, .06);
  return { solids: s.list, drops };
}

/* ---------- the game ---------- */

const MISSIONS = [
  { id: 'storm', name: 'Asteroid storm', hint: 'Hit the bumpers', need: 15, time: 40, each: 2000, prize: 40000 },
  { id: 'assist', name: 'Gravity assist', hint: 'Shoot orbit and ramp', need: 3, time: 50, each: 10000, prize: 50000 },
  { id: 'repair', name: 'Hull repair', hint: 'Hit all six targets', need: 6, time: 45, each: 4000, prize: 45000 },
];

class Game extends E.Game {
  constructor(rand = Math.random) {
    const g = buildSolids(); super(T, g.solids, rand);
    this.dropSolids = g.drops; this.replayAt = 1000000;
    this.words = { ...this.words, warn: 'Hull warning', save: 'Ball saved', rescue: 'Rescue beam', replay: 'Extra ball at 1,000,000' };
    this.resetPlayer();
  }
  resetPlayer() {
    super.resetPlayer();
    this.locked = 0; this.lockLit = true; this.launches = 0; this.done = [false, false, false]; this.dockLit = true; this.liftoffLit = false;
    this.warps = 0; this.pops = 0; this.lit = { rescue: false }; this.extraLit = false; this.extraGiven = false;
    this.resetBall();
  }
  resetBall() {
    super.resetBall();
    this.drops = Array(6).fill(false); this.dropSolids.forEach(d => { d.live = true; });
    this.mission = null; this.breaker = false; this.superLit = false; this.assists = 0; this.open = 0; this.skill = false; this.spinLit = 0;
    this.combo = 0; this.comboT = 0; this.rocket = 0;
  }
  ready() { this.skill = true; this.open = 1; }                    // the black hole starts out hungry: the soft plunge falls in
  factor() { return this.breaker ? 3 : this.multiball ? 2 : 1; }
  played() { this.skill = false; }
  parked() { return this.balls.filter(b => b.locked); }

  /* ----- every step: missions, combos, balls on their way under the table ----- */
  tick() {
    if (this.state !== 'play') return;
    if (this.comboT > 0) this.comboT = Math.max(0, this.comboT - DT);
    if (this.spinLit > 0) this.spinLit = Math.max(0, this.spinLit - DT);
    const m = this.mission;
    if (m && !this.balls.some(b => b.held && !b.locked)) { m.t -= DT; if (m.t <= 0) { this.mission = null; this.say(`${m.name} failed`, 2.2); this.emit('missionFail'); this.dockLit = this.done.some(d => !d); } }
    for (const b of this.balls) if (b.wants && this.t > b.wants && !this.balls.some(o => o.inDock)) { b.wants = 0; b.gone = false; this.dock(b, true); }
  }

  /* ----- the big shots; chain them within six seconds for combos ----- */
  shot() {
    this.played(); this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 6;
    if (this.combo > 1) { this.add(5000 * this.combo); this.say(`${this.combo}-way combo`, 1.8); this.emit('combo', { n: this.combo }); }
    return this.combo > 1;
  }
  progress(id, extra) {
    const m = this.mission; if (!m || m.id !== id) return false;
    m.n++; this.add(m.each); this.emit('step', { n: m.n });
    if (m.n >= m.need) {
      this.mission = null; this.add(m.prize); this.done[MISSIONS.findIndex(q => q.id === id)] = true; this.emit('missionDone', { id });
      this.say(`${m.name} complete`, 3); this.dockLit = this.done.some(d => !d);
      if (!this.dockLit) { this.liftoffLit = true; this.after(2, () => this.say('Liftoff is lit at the dock', 4)); }
    } else if (!extra) this.say(m.id === 'storm' ? `${m.need - m.n} more rocks` : `${m.need - m.n} to go`, 1.2);
    return true;
  }

  hit(s, b, speed) {
    if (s.on === 'bumper') {
      this.played(); this.add(this.multiball ? 500 : 250); this.emit('bumper', { i: s.i, lit: !!(this.mission && this.mission.id === 'storm') }); this.progress('storm');
      if (++this.pops % 25 === 0) { this.lit.rescue = true; this.say('Outlane rescue is lit', 2.5); this.emit('award'); }
    } else if (s.on === 'sling') { this.add(10); this.emit('sling', { i: s.i }); }
    else if (s.on === 'drop') {
      if (speed < 45) return;
      s.live = false; this.drops[s.i] = true; this.played(); this.add(750); this.addBonus(); this.emit('drop', { i: s.i }); this.progress('repair');
      const side = s.i < 3 ? 0 : 1, mine = [0, 1, 2].map(i => i + side * 3); if (mine.every(i => this.drops[i])) this.bankDone(side, mine);
    }
  }
  bankDone(side, mine) {
    this.add(5000); this.emit('award');
    if (side === 0) { if (!this.multiball && !this.lockLit) { this.lockLit = true; this.say('Ball lock is lit', 2.5); } else this.say('Left bank 5,000', 1.5); }
    else if (!this.mission && !this.dockLit && !this.liftoffLit && !this.multiball) { this.dockLit = true; this.say('Dock is lit', 2.5); }
    else { this.spinLit = 20; this.say('Pulsar spinner: 1,000 a spin', 2); }
    this.after(1.2, () => { mine.forEach(i => { this.drops[i] = false; this.dropSolids[i].live = true; }); this.emit('bankUp', { x: side ? 317 : 165, y: 455 }); });
  }

  /* ----- the ball lock: three balls really wait there, also from one turn to the next ----- */
  railTick(b, w, L, was) {
    if (L === T.rails.lock && !w.made && w.v > 0) {
      const n = this.parked().length, at = L.parks[n];
      if (!this.multiball && this.lockLit && !this.tilted && w.s >= at && was < at) { this.lock(b, n); return true; }
      if (n && w.s > L.parks[n - 1] - 2 * R - 1) { w.v = -Math.abs(w.v) * .35; w.s = L.parks[n - 1] - 2 * R - 1; this.emit('clack', { v: 400 }); }
    }
    // an open black hole takes the ball at the fork; the shot that opens it still rolls on
    if (L === T.rails.assist && w.s >= L.fork && was < L.fork && !w.made) { const lead = this.open; w.made = true; this.rampMade(L.name); if (lead && !this.tilted) b.rail = { on: T.rails.spiral, s: 1, v: Math.max(330, Math.min(520, w.v)), made: true }; if (lead && !this.tilted) this.emit('fork'); }
    return false;
  }
  lock(b, n) {
    const p = onRail(T.rails.lock, T.rails.lock.parks[n]); Object.assign(b, { x: p.x, y: p.y, h: p.h, vx: 0, vy: 0, held: true, locked: true }); b.rail.s = T.rails.lock.parks[n]; b.rail.v = 0;
    this.add(10000); this.addBonus(2); this.shot(); this.locked = n + 1; this.emit('lock', { n: n + 1 });
    if (n < 2) { this.say(`Ball ${n + 1} locked`, 3); if (this.launches) this.lockLit = false; this.serve(); return; }
    this.lockLit = false; this.launches++; this.multiball = true; this.saveT = 14; this.superLit = false; this.say('Escape velocity! Multiball', 4); this.emit('multiball'); this.mission = null; this.open = 0;
    this.release(1.6);
  }
  release(wait) {
    this.locked = 0;
    this.parked().sort((a, c) => c.rail.s - a.rail.s).forEach((q, i) => this.after(wait + i * .7, () => { if (!q.locked) return; q.held = q.locked = false; q.rail.made = true; q.rail.v = 520; q.free = 0; this.emit('eject', { x: q.x, y: q.y }); }));
  }
  serve() { this.after(1, () => { if (this.state === 'play' && !this.live()) { this.launched = false; this.ready(); this.addBall(false); } }); }

  /* ----- the ramp: twice opens the black hole, then it feeds it ----- */
  rampMade(name) {
    if (this.tilted) return; this.emit('ramp', { name });
    if (name === 'lock') { this.add(3000); this.shot(); return; }
    if (this.multiball) { this.shot(); this.add(this.breaker ? 20000 : 25000); this.superLit = true; this.open = 1; this.say(this.breaker ? 'Orbit jackpot 60,000' : 'Jackpot 50,000', 2); this.emit('jackpot'); return; }
    this.addBonus(2); const chained = this.shot(); this.add(5000); if (this.progress('assist') || this.open) return;
    if (++this.assists >= 2) { this.assists = 0; this.open = 1; this.say('The black hole is open', 2.5); this.emit('open'); } else if (!chained) this.say('One more opens the black hole', 2);
  }
  gatePassed(b, id) {
    if (id !== 1 || this.tilted) return;
    this.add(3000); const chained = this.shot(); this.emit('orbit'); if (this.progress('assist')) return;
    if (!this.multiball && this.mult < 3) { this.mult++; this.say(`Bonus times ${MULTS[this.mult]}`, 1.8); } else if (!chained) this.say('Orbit 3,000', 1.3);
  }

  // inside the funnel a ball is pulled round and round, and always in
  field(b) {
    const dx = b.x - HOLE.x, dy = b.y - HOLE.y, d = Math.hypot(dx, dy); if (d > HOLE.r) { b.sink = 0; return false; }
    const nx = dx / (d || 1), ny = dy / (d || 1), k = 1 - Math.pow(1 - DT, 9); if (!b.sink) { b.sink = this.t; this.emit('swirl'); }
    let vr = b.vx * nx + b.vy * ny, vt = -b.vx * ny + b.vy * nx; vt += (482 - vt) * k * .8; vr += (-(22 + 1500 / (d + 6)) - vr) * k;
    const c = vt / Math.max(9, d) * DT, tx = -ny, ty = nx; b.vx = nx * vr + tx * vt; b.vy = ny * vr + ty * vt; b.vx -= nx * vt * c; b.vy -= ny * vt * c;
    b.h = -52 * Math.pow(1 - d / HOLE.r, 1.7); if (d < 10) this.swallow(b); return true;
  }
  swallow(b) {
    Object.assign(b, { held: true, gone: true, vx: 0, vy: 0, h: 0, sink: 0, wants: this.t + 1.5 }); this.emit('swallow', { x: HOLE.x, y: HOLE.y }); if (this.tilted) return;
    const first = this.skill, was = this.open; this.shot(); this.addBonus();
    if (this.multiball && this.superLit) { this.superLit = false; this.open = 0; this.add(this.breaker ? 50000 : 75000); this.say('Super jackpot 150,000', 3.4); this.emit('superjackpot'); return; }
    // the skill shot only counts straight off the plunger, not when the gate knocks the ball in
    if (first && !b.gated) { this.add(25000); this.say('Skill shot 25,000', 2.5); this.emit('award'); this.open = 0; return; }
    this.open = this.multiball ? this.open : 0; if (this.multiball || first || !was) { this.add(5000); this.say('Swallowed 5,000', 1.6); return; }
    this.warps++;
    // where does a black hole lead? somewhere different each time
    if (this.extraLit) { this.extraLit = false; this.extraBalls++; this.say('Extra ball', 3); this.emit('knock'); return; }
    const gifts = [() => { this.add(30000); return 'Time warp 30,000'; }, () => { this.addBonus(8); return 'Bonus plus 8,000'; }, () => { this.spinLit = 30; return 'Pulsar spinner lit'; }, () => { this.lit.rescue = true; return 'Outlane rescue lit'; }, () => { this.lockLit = true; this.add(10000); return 'Ball lock lit'; }, () => { this.add(50000); return 'Big bang 50,000'; }];
    this.say(gifts[Math.floor(this.rand() * gifts.length)](), 3); this.emit('award');
    if (this.warps === 3 && !this.extraGiven) { this.extraGiven = this.extraLit = true; this.after(3, () => this.say('Black hole lit for extra ball', 3)); }
  }

  /* ----- the dock: missions start here, and every ball leaves by the rail round the rocket ----- */
  dock(b, below) {
    Object.assign(b, { held: true, inDock: true, x: T.dock.x, y: T.dock.y, vx: 0, vy: 0, h: 0 }); this.emit('dock'); let wait = below ? .7 : .9;
    if (!this.tilted && !below) {
      this.shot();
      if (this.liftoffLit && !this.multiball) {
        this.liftoffLit = false; this.breaker = this.multiball = true; this.saveT = 25; this.done.fill(false); this.superLit = false; this.open = 1; this.lockLit = false; this.add(25000); this.say('Orbit Breaker! Everything tripled', 5); this.emit('liftoff'); wait = 4;
        this.after(wait - .4, () => { this.queue += Math.max(0, 2 - this.parked().length); this.release(.2); });
      } else if (this.dockLit && !this.mission && !this.multiball) {
        const i = this.done.indexOf(false), m = MISSIONS[i]; this.dockLit = false; this.mission = { ...m, i, n: 0, t: m.time }; this.add(5000); this.say(`${m.name}: ${m.hint.toLowerCase()}`, 3.5); this.emit('mission', { id: m.id }); wait = 2;
        if (m.id === 'repair') { this.drops.fill(false); this.dropSolids.forEach(d => { d.live = true; }); }
      } else { this.add(3000); if (this.comboT < 5.9 || this.combo < 2) this.say('Docked 3,000', 1.4); }
    }
    this.after(wait, () => { if (!b.inDock) return; b.held = b.inDock = false; b.rail = { on: T.rails.dock, s: 1, v: T.rails.dock.kicker, made: true }; b.pass = 0; this.emit('launch', { x: T.dock.x, y: T.dock.y }); });
  }

  spun() { this.add(this.spinLit > 0 ? 1000 : 100); this.emit('spin', { lit: this.spinLit > 0 }); }
  rolled(kind, i, b) {
    this.add(kind === 'out' ? 3000 : 500); this.emit('roll', { kind, i });
    if (kind === 'out' && this.lit.rescue && this.saveT <= 0) { this.lit.rescue = false; b.rescued = true; }
  }
  multiballOver() {
    const was = this.breaker; this.multiball = this.breaker = this.superLit = false; this.open = 0; this.say(was ? 'Back in orbit' : 'Multiball over', 2); this.emit('calm'); this.dockLit = this.done.some(d => !d);
  }
  sensors(b, ox, oy) {
    super.sensors(b, ox, oy); if (b.rail) return;
    const D = T.dock; if (oy >= D.mouth && b.y < D.mouth && b.x > D.x0 && b.x < D.x1) { if (this.balls.some(o => o.inDock)) { b.y = D.mouth + 1; b.vy = Math.abs(b.vy) * .3 + 60; } else this.dock(b); }
  }

  lamps() {
    const L = {}, blink = hz => (Math.sin(this.t * hz * 2 * Math.PI) > 0 ? 1 : .08), on = v => (v ? 1 : 0), m = this.mission;
    if (this.state === 'attract' || this.state === 'over') return null;
    if (this.tilted) return L;
    for (let i = 0; i < 3; i++) { L['lock' + i] = i < this.locked ? 1 : i === this.locked && this.lockLit && !this.multiball ? blink(2.5) : this.multiball ? blink(6 + i) : 0; L['star' + i] = this.breaker || this.liftoffLit ? blink(5 - i) : m && m.i === i ? blink(3) : on(this.done[i]); L['mult' + (i + 1)] = on(this.mult === i + 1); }
    for (let i = 0; i < 6; i++) L['drop' + i] = this.drops[i] ? 1 : m && m.id === 'repair' ? blink(4) : 0;
    const go = m && m.id === 'assist' ? blink(4) : 0, combo = this.comboT > 0 ? blink(5) : 0;
    L.lockArrow = this.lockLit && !this.multiball ? blink(2) : combo; L.orbit = go || combo || on(this.mult < 3) * .5 * blink(1); L.assist = this.multiball ? blink(6) : go || combo || blink(1.2) * .7; L.dock = this.liftoffLit ? blink(6) : this.dockLit && !m && !this.multiball ? blink(2.5) : combo;
    L.pops = m && m.id === 'storm' ? blink(5) : 0; L.warp = this.open ? blink(3) : 0; L.super = this.superLit ? blink(6) : 0;
    L.spinner = this.spinLit > 0 ? blink(5) : 0; L.rescue0 = L.rescue1 = on(this.lit.rescue);
    L.again = this.saveT > 0 ? (this.saveT < 3 ? blink(6) : blink(2)) : on(this.extraBalls);
    for (let i = 0; i < 6; i++) L['flow' + i] = (this.t * (this.multiball ? 9 : 4) + i) % 6 < 1.2 ? 1 : 0;
    return L;
  }
}

const api = { Game, TABLE: T, MISSIONS };
if (typeof module !== 'undefined') module.exports = api; else (root.Orbit = root.Orbit || {}).Sim = api;
})(typeof self !== 'undefined' ? self : this);
