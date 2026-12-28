/* Comet Rodeo: the table's geometry, ball physics and rules.
   No DOM and no drawing in here, so tests/check.cjs can play it in Node.
   Units: 540 wide, 1080 long, y grows towards the player. 27 units is about one inch. */
(function (root) {
'use strict';

const W = 540, H = 1080, R = 13.5;
const GRAVITY = 960, DT = 1 / 1000, MAX_SPEED = 3000;
const CX = 253;                       // centre line between the flippers
const mx = x => 2 * CX - x;           // mirror across it
const HOME = { x: 517, y: 1000 };     // ball resting on the plunger

/* ---------- geometry ---------- */

const ARCH = { x: 275, y: 275, r: 261 };
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});

const T = {
  W, H, R, CX, HOME, ARCH,
  arch: arc(ARCH.x, ARCH.y, ARCH.r, 180, 360, 60),
  orbit: [...arc(ARCH.x, ARCH.y, 211, 233.7, 180, 16), [64, 330]],
  dividers: [150, 194, 238, 282, 326, 370],
  lanes: [0, 1, 2, 3, 4].map(i => ({ x: 172 + 44 * i, y: 131 })),
  bumpers: [{ x: 225, y: 240 }, { x: 345, y: 240 }, { x: 285, y: 335 }].map(b => ({ ...b, r: 32 })),
  bankBlock: [[64, 330], [218, 384], [288, 412], [285, 424], [235, 424], [222, 398], [92, 445], [64, 420]],
  bank: { a: [92, 447], b: [220, 401], n: 5 },
  saucer: { x: 455, y: 358 },
  saucerCup: [[495, 303], [438, 337], ...arc(455, 358, 23, 200, 180, 2)],
  saucerSide: [...arc(455, 358, 23, 330, 400, 5), [492, 406], [464, 446]],
  standups: { a: [464, 446], b: [492, 540], n: 3 },
  leftTarget: { a: [14, 556], b: [14, 616] },
  spinner: { x0: 14, x1: 64, y: 316 },
  guideL: [[58, 772], [58, 867], [147, 914.3]],
  slingL: [[106, 745], [106, 842], [154, 870]],
  flipper: { y: 930, xl: 159, xr: mx(159), len: 75, r1: 11, r2: 7, rest: 0.489, up: -0.53 },
  laneWall: { x: 495, y0: 303, y1: 1080 },
  // wire rails over the table; way-points are x, y, height. Two start as ramps you shoot, one at the kicker under the lasso
  rails: {
    canyon: { mouth: 442, x0: 338, x1: 388, via: [[363, 446, 0], [364, 404, 22], [367, 350, 48], [376, 288, 68], [396, 236, 80], [430, 212, 84], [460, 236, 81], [471, 290, 75], [472, 400, 65], [471, 520, 55], [467, 640, 45], [456, 716, 37], [438, 762, 29], [424, 790, 20]] },
    comet: { mouth: 482, x0: 235, x1: 285, via: [[260, 486, 0], [260, 444, 22], [259, 392, 48], [252, 330, 72], [228, 268, 88], [180, 222, 96], [124, 214, 95], [74, 246, 89], [46, 310, 81], [36, 400, 71], [35, 520, 59], [39, 640, 47], [50, 716, 38], [68, 762, 29], [82, 790, 20]] },
    lasso: { joins: 'comet', via: [[455, 358, 0], [453, 350, 60], [440, 330, 104], [404, 296, 122], [340, 262, 124], [270, 232, 117], [205, 216, 106], [160, 215, 99], [124, 214, 95]] },
  },
  bull: { x: 253, y: 616, r: 31 },
  craters: [[140, 520], [112, 650], [178, 668], [328, 672], [392, 640], [430, 590], [313, 470], [180, 480], [150, 590]],
  gateRight: { a: [497, 300], b: [533.6, 240] },
  gateLeft: { a: [95, 86], b: [150, 105] },
};
const mirror = pts => pts.map(([x, y]) => [mx(x), y]);
T.guideR = mirror(T.guideL);
T.slingR = mirror(T.slingL);

// split a line into n equal targets, each with its centre and outward normal
function split(line, n, side) {
  const [ax, ay] = line.a, [bx, by] = line.b, dx = (bx - ax) / n, dy = (by - ay) / n;
  const l = Math.hypot(dx, dy), nx = side * dy / l, ny = -side * dx / l;
  return Array.from({ length: n }, (_, i) => ({
    a: [ax + dx * i, ay + dy * i], b: [ax + dx * (i + 1), ay + dy * (i + 1)],
    x: ax + dx * (i + .5), y: ay + dy * (i + .5), nx, ny, w: l,
  }));
}
T.dropFaces = split(T.bank, 5, -1);
T.standFaces = split(T.standups, 3, -1);

// smooth each rail's way-points into one line, measured along its length
for (const [name, rail] of Object.entries(T.rails)) {
  const v = rail.via, out = []; let len = 0;
  for (let i = 0; i < v.length - 1; i++) for (let j = 0; j < 12; j++) {
    const a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(v.length - 1, i + 2)], t = j / 12;
    out.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  out.push(v[v.length - 1]);
  rail.name = name; rail.pts = out.map((p, i) => { if (i) len += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); return [...p, len]; });
  rail.len = len; rail.crest = rail.pts.reduce((m, p) => (p[2] > m[2] ? p : m))[3];
}
T.ramps = [T.rails.canyon, T.rails.comet];
T.rails.lasso.at = T.rails.comet.pts.reduce((m, p) => (Math.hypot(p[0] - 124, p[1] - 214) < Math.hypot(m[0] - 124, m[1] - 214) ? p : m))[3];
function onRail(rail, s) {
  const P = rail.pts; let i = 1; while (i < P.length - 1 && P[i][3] < s) i++;
  const a = P[i - 1], b = P[i], l = b[3] - a[3], k = (s - a[3]) / l;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, h: a[2] + (b[2] - a[2]) * k, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, dh: (b[2] - a[2]) / l };
}

/* Every solid thing is a line with a thickness, or a circle.
   e: bounce, mu: grip, on: what to do on contact. */
function buildSolids() {
  const s = [];
  const line = (a, b, o) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    s.push({ ax: a[0], ay: a[1], dx, dy, l2: dx * dx + dy * dy, r: 0, e: .35, mu: .08, live: true, ...o,
      x0: Math.min(a[0], b[0]) - 40, x1: Math.max(a[0], b[0]) + 40, y0: Math.min(a[1], b[1]) - 40, y1: Math.max(a[1], b[1]) + 40 });
    return s[s.length - 1];
  };
  const poly = (pts, o, close) => {
    for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i], o);
    if (close) line(pts[pts.length - 1], pts[0], o);
  };
  const post = (x, y, r, o) => s.push({ circle: true, ax: x, ay: y, r, e: .7, mu: .1, live: true, ...o,
    x0: x - r - 40, x1: x + r + 40, y0: y - r - 40, y1: y + r + 40 });

  poly([[14, 1120], [14, 275]], { e: .4 });
  poly(T.arch, { e: .25, mu: .01 });
  poly([[536, 275], [536, 1120]], { e: .3 });
  line([T.laneWall.x, T.laneWall.y0], [T.laneWall.x, T.laneWall.y1], { r: 3, e: .35 });
  line([498, 1013.5], [536, 1013.5], { e: .12, mu: 0 });              // plunger tip
  poly(T.orbit, { r: 3, e: .25, mu: .02 });
  for (const x of T.dividers) line([x, 108], [x, 150], { r: 4, e: .45 });
  poly(T.bankBlock, { r: 2, e: .35 }, true);
  poly(T.saucerCup, { r: 2, e: .25 });
  poly(T.saucerSide, { r: 2, e: .25 });
  line(T.standups.a, T.standups.b, { r: 2, e: .4 });
  for (const g of [T.guideL, T.guideR]) { poly(g, { r: 3, e: .25 }); post(g[0][0], g[0][1], 6); }

  // the two sides of each slingshot that do not kick, then the one that does
  for (const [i, t] of [T.slingL, T.slingR].entries()) {
    line(t[0], t[1], { r: 5, e: .45 }); line(t[1], t[2], { r: 5, e: .45 });
    line(t[0], t[2], { r: 5, e: .6, on: 'sling', i });
  }
  T.bumpers.forEach((b, i) => post(b.x, b.y, b.r, { on: 'bumper', i, e: .5 }));
  const drops = T.dropFaces.map((d, i) => line(d.a, d.b, { r: 8, e: .3, on: 'drop', i }));
  T.standFaces.forEach((d, i) => line(d.a, d.b, { r: 6, e: .55, on: 'stand', i }));
  line(T.leftTarget.a, T.leftTarget.b, { r: 6, e: .55, on: 'spinTarget' });

  // the ramp's side walls at floor level; balls from above roll off its back
  poly([[338, 446], [341, 380], [363, 361], [385, 380], [388, 446]], { r: 2, e: .3 });
  poly([[235, 486], [235, 420]], { r: 2, e: .3 }); poly([[285, 486], [286, 412]], { r: 2, e: .3 });
  post(T.bull.x, T.bull.y, T.bull.r, { on: 'bull', e: .6, live: false });
  const bull = s[s.length - 1];

  // one-way gates: n points at the side that is blocked
  const gate = (g, sx) => {
    const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], l = Math.hypot(dx, dy);
    line(g.a, g.b, { r: 1, e: .4, gate: true, nx: sx * dy / l, ny: -sx * dx / l, id: g === T.gateLeft ? 1 : 2 });
  };
  gate(T.gateRight, 1); gate(T.gateLeft, 1);
  return { solids: s, drops, bull };
}

/* ---------- the game ---------- */

const BALLS = 3, REPLAY = 500000;
const COMET = 'COMET', RODEO = 'RODEO', MULTS = [1, 2, 3, 5];

class Game {
  constructor(rand = Math.random) {
    this.rand = rand;
    const g = buildSolids();
    this.solids = g.solids; this.dropSolids = g.drops; this.bullSolid = g.bull;
    this.flippers = ['l', 'r'].map((side, i) => ({
      side, sign: i ? -1 : 1, x: i ? T.flipper.xr : T.flipper.xl, y: T.flipper.y,
      th: T.flipper.rest, om: 0, on: false,
    }));
    this.balls = []; this.events = []; this.jobs = [];
    this.t = 0; this.state = 'attract'; this.score = 0; this.ball = 0;
    this.pulling = false; this.pull = 0; this.spin = { a: 0, w: 0, acc: 0 };
    this.resetPlayer();
  }

  // x, y: where the ball was when it happened, for stereo sound and sparks
  emit(type, d) { const c = this.cur; this.events.push({ type, x: c ? c.x : CX, y: c ? c.y : 600, ...d }); }
  say(text, hold = 2) { this.emit('say', { text, hold }); }
  after(s, fn) { this.jobs.push({ t: this.t + s, fn }); }
  take() { const e = this.events; this.events = []; return e; }

  resetPlayer() {
    this.score = 0; this.replayed = false; this.extraBalls = 0;
    this.stampedes = 0; this.done = { stampede: false, bull: false, meteor: false }; this.noonLit = false; this.ramps = 0; this.spins = 0; this.stampedeLit = false; this.extraLit = false; this.extraGiven = false;
    this.lit = { stand: [false, false, false], rescue: false };
    this.resetBall();
  }
  resetBall() {
    this.lanes = [false, false, false, false, false];
    this.drops = [false, false, false, false, false];
    this.dropSolids.forEach(d => d.live = true);
    this.bonus = 1; this.mult = 0; this.spinLit = 0;
    this.multiball = false; this.noon = false; this.saveT = 0; this.queue = 0; this.combo = 0; this.comboT = 0;
    this.bull = { up: false, h: 0, hits: 0, t: 0 }; this.bullSolid.live = false; this.meteorT = 0; this.nextMeteor = 0; this.meteors = [];
    this.tilted = false; this.tiltMeter = 0; this.warnings = 0; this.resetting = false;
    this.skill = -1; this.launched = false; this.held = null;
  }

  start() {
    this.jobs = []; this.balls = []; this.resetPlayer();
    this.state = 'play'; this.ball = 1;
    this.emit('start'); this.newBall();
  }
  newBall() {
    this.resetBall();
    this.skill = Math.floor(this.rand() * 5);
    this.addBall(false);
    this.emit('ball', { n: this.ball });
    this.say(`Ball ${this.ball}`, 3);
  }
  addBall(auto) {
    this.balls.push({ x: HOME.x, y: HOME.y - 6, vx: 0, vy: 0, auto, wait: .7, idle: 0, pass: 0, inside: {} });
    this.emit('feed');
  }

  /* ----- player input ----- */
  flip(i, on) {
    const f = this.flippers[i];
    if (f.on === on) return;
    f.on = on;
    if (this.state !== 'play' || this.tilted) return;
    this.emit(on ? 'flip' : 'unflip', { i, x: this.flippers[i].x, y: T.flipper.y });
    // flippers also shift the lit C-O-M-E-T letters, so you can steer a gap under the ball
    if (on) this.lanes = i ? [this.lanes[4], ...this.lanes.slice(0, 4)] : [...this.lanes.slice(1), this.lanes[0]];
  }
  setPull(on) {
    if (on) { this.pulling = this.state === 'play'; return; }
    if (!this.pulling) return;
    this.pulling = false;
    const b = this.laneBall(), c = this.pull;
    this.emit('plunge', { c });
    if (b && c > .03) b.vy = -(700 + 1500 * c);
    this.pull = 0;
  }
  laneBall() { return this.balls.find(b => b.x > 498 && b.y > HOME.y - 30 && Math.abs(b.vy) < 120); }
  nudge(dx, dy) {
    if (this.state !== 'play' || this.tilted) return;
    for (const b of this.balls) if (!b.held && b.x < 498) { b.vx += dx * 130; b.vy += dy * 130; }
    this.emit('nudge', { dx, dy });
    this.tiltMeter += 1;
    if (this.tiltMeter > 2.3 && this.launched) {
      this.tiltMeter = 1; this.warnings++;
      if (this.warnings < 3) { this.say('Easy, partner'); this.emit('warn'); }
      else {
        this.tilted = true; this.saveT = 0; this.queue = 0; this.multiball = false;
        this.say('Tilt', 4); this.emit('tilt');
      }
    }
  }

  /* ----- scoring ----- */
  add(n) {
    if (this.tilted || this.state === 'over') return;
    n *= this.noon ? 3 : this.multiball ? 2 : 1; this.score += n;
    if (n >= 1000) this.emit('score', { n });
    if (!this.replayed && this.score >= REPLAY) {
      this.replayed = true; this.extraBalls++;
      this.emit('knock'); this.say('Extra ball for 500,000', 3);
    }
  }
  /* ----- the big shots: orbit, ramp and lasso. Chain them within six seconds for combos ----- */
  shot(name) {
    this.played(); this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 6;
    if (this.combo > 1) { this.add(3000 * this.combo); this.say(`${this.combo}-way combo`, 1.8); this.emit('combo', { n: this.combo }); }
    return this.combo > 1;
  }
  rampMade(name) {
    if (this.tilted) return;
    this.emit('ramp', { name });
    if (name === 'comet') {
      // the comet trail spots a letter in the lanes
      const chained = this.shot('comet'), i = this.lanes.indexOf(false); this.add(this.multiball ? 8000 : 3000);
      if (!chained) this.say(this.multiball ? 'Comet jackpot' : `Comet trail spots ${'COMET'[i]}`, 1.6);
      this.spot(i); return;
    } this.addBonus(2); const chained = this.shot('ramp');
    this.add(this.multiball ? 10000 : 5000);
    if (this.multiball) { if (!chained) this.say('Canyon jackpot', 1.5); return; }
    if (this.bull.up || this.done.bull) { if (!chained) this.say('Canyon run 5,000', 1.5); return; }
    this.ramps++;
    if (this.ramps >= 3) { this.ramps = 0; this.bullRide(30); }
    else this.say(this.ramps === 1 ? 'Two more wake the bull' : 'One more wakes the bull', 2.2);
  }
  bullRide(t) {
    this.bull = { up: true, h: this.bull.h, hits: 0, t }; this.emit('bullUp'); this.say('Hit the bull', 3);
  }
  bullHit() {
    const b = this.bull; if (this.t - (b.last || -1) < .12) return;
    b.last = this.t; b.hits++; this.add(3000 * b.hits); this.emit('bullHit', { n: b.hits });
    if (b.hits < 5) { this.say(`${5 - b.hits} more to tame it`, 1.6); return; }
    this.add(40000); this.say('Bull tamed', 3); this.emit('tamed'); this.bullDown(); this.finish('bull');
    if (this.noon) this.after(4, () => { if (this.noon) this.bullRide(60); });
  }
  bullDown() { this.bull.up = false; this.bullSolid.live = false; this.emit('bullDown'); }
  shower(t) { this.meteorT = Math.max(this.meteorT, t); this.nextMeteor = this.t + .6; this.say('Meteor shower: grab the stones', 3); this.emit('shower'); }
  // each of the three adventures finished lights one star; all three light High noon at the lasso
  finish(name) {
    if (this.noon || this.done[name]) return;
    this.done[name] = true; this.emit('award');
    if (Object.values(this.done).every(Boolean)) { this.noonLit = true; this.after(1.5, () => this.say('High noon is lit at the lasso', 4)); }
  }
  moveModes() {
    if (this.comboT > 0) this.comboT = Math.max(0, this.comboT - DT);
    const b = this.bull, X = T.bull;
    if (b.up) {
      b.t -= DT;
      // it only comes up solid once nothing is on top of it
      if (!this.bullSolid.live && !this.balls.some(o => !o.rail && Math.hypot(o.x - X.x, o.y - X.y) < X.r + R + 2)) this.bullSolid.live = true;
      if (b.t <= 0) { this.say('The bull got away', 2); this.bullDown(); }
    }
    b.h += Math.max(-DT * 3, Math.min(DT * 3, (this.bullSolid.live ? 1 : b.up ? .15 : 0) - b.h));
    if (this.meteorT > 0) {
      this.meteorT -= DT;
      if (this.t > this.nextMeteor && this.meteors.length < 5) {
        this.nextMeteor = this.t + (this.noon ? 1 : 1.7);
        const free = T.craters.filter(c => !this.meteors.some(m => m.x === c[0] && m.y === c[1])), c = free[Math.floor(this.rand() * free.length)];
        this.meteors.push({ x: c[0], y: c[1], t: 0 }); this.emit('fall', { x: c[0], y: c[1] });
      }
      if (this.meteorT <= 0) { this.meteorT = 0; this.finish('meteor'); if (!this.noon) this.say('The sky is clear', 2); }
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i]; m.t += DT;
      if (m.t > .8 && m.t - DT <= .8) this.emit('impact', { x: m.x, y: m.y });
      const hit = m.t > .8 && this.balls.some(o => !o.rail && Math.hypot(o.x - m.x, o.y - m.y) < 27);
      if (hit) { this.cur = m; this.add(3000); this.addBonus(); this.emit('grab', { x: m.x, y: m.y }); this.cur = null; }
      if (hit || m.t > 14 || this.tilted) this.meteors.splice(i, 1);
    }
  }

  addBonus(n = 1) { this.bonus = Math.min(19, this.bonus + n); }
  played() { if (this.skill >= 0) this.skill = -1; }

  hit(s, b, speed) {
    if (this.tilted) return;
    if (s.on === 'bumper') {
      const lit = this.lit.stand[s.i];
      this.played(); this.add(lit ? 1000 : 100);
      this.emit('bumper', { i: s.i, lit });
    } else if (s.on === 'bull') {
      this.played(); this.bullHit();
    } else if (s.on === 'sling') {
      this.add(10); this.emit('sling', { i: s.i });
    } else if (s.on === 'drop') {
      if (speed < 45) return;
      s.live = false; this.drops[s.i] = true; this.played();
      this.add(500); this.addBonus(); this.emit('drop', { i: s.i });
      if (this.drops.every(Boolean) && !this.resetting) this.bankDone();
    } else if (s.on === 'stand') {
      if (speed < 45 || (b.last === s && this.t - b.lastT < .25)) return;
      this.played(); this.add(500); this.emit('stand', { i: s.i });
      if (!this.lit.stand[s.i]) {
        this.lit.stand[s.i] = true; this.addBonus();
        if (this.lit.stand.every(Boolean)) { this.lit.rescue = true; this.say('Outlane rescue is lit', 2.5); this.emit('award'); }
        else this.say('Bumper lit: 1,000', 1.5);
      }
    } else if (s.on === 'spinTarget') {
      if (speed < 45 || (b.last === s && this.t - b.lastT < .25)) return;
      this.played(); this.add(500); this.spinLit = 20; this.emit('stand', { i: 3 });
      this.say('Spinner lit: 1,000 a spin');
    }
    b.last = s; b.lastT = this.t;
  }

  bankDone() {
    this.resetting = true; this.add(5000); this.emit('award');
    if (!this.multiball) { this.stampedeLit = true; this.say('Shoot the lasso for Stampede', 3.5); }
    else this.say('R-O-D-E-O 5,000');
    this.after(1, () => {
      this.resetting = false; this.drops.fill(false);
      this.dropSolids.forEach(d => d.live = true); this.emit('bankUp');
    });
  }

  lane(i, b) {
    if (this.tilted) return;
    this.emit('lane', { i });
    if (this.skill === i) { this.add(10000); this.say('Skill shot 10,000', 2.5); this.emit('award'); }
    this.skill = -1;
    this.add(500); this.spot(i);
  }
  spot(i) {
    if (!this.lanes[i]) { this.lanes[i] = true; this.addBonus(); }
    if (this.lanes.every(Boolean)) {
      this.lanes.fill(false); this.add(3000); this.emit('award');
      if (this.mult < 3) { this.mult++; this.say(`Bonus times ${MULTS[this.mult]}`, 2.5); }
      else this.say('C-O-M-E-T 3,000');
      this.after(1.2, () => { if (this.state === 'play' && !this.tilted) this.shower(20); });
      if (this.mult === 3 && !this.extraGiven) { this.extraGiven = this.extraLit = true; this.say('Lasso is lit for extra ball', 3); }
    }
  }

  capture(b) {
    b.held = true; b.vx = b.vy = 0; b.x = T.saucer.x; b.y = T.saucer.y;
    this.emit('saucer');
    let wait = .9;
    if (!this.tilted) {
      this.addBonus(); this.shot('lasso');
      if (this.multiball) { this.add(25000); this.say(this.noon ? 'Jackpot 75,000' : 'Jackpot 50,000', 2.5); this.emit('jackpot'); }
      else {
        this.add(3000);
        if (this.extraLit) { this.extraLit = false; this.extraBalls++; this.emit('knock'); this.say('Extra ball', 2.5); wait = 1.6; }
        if (this.noonLit) {
          this.noonLit = false; this.noon = this.multiball = true; this.queue = 2; this.saveT = 24; this.done = { stampede: false, bull: false, meteor: false };
          this.add(25000); this.say('High noon! Everything tripled', 5); this.emit('noon'); wait = 3.4;
          this.after(3, () => { if (this.noon) { this.bullRide(60); this.shower(60); } });
        } else if (this.stampedeLit) {
          this.stampedeLit = false; this.stampedes++; this.multiball = true; this.queue = 2; this.saveT = 16;
          this.say('Stampede! Everything doubled', 4); this.emit('stampede'); wait = 2.6;
        } else if (wait < 1) this.say('Lassoed 3,000', 1.5);
      }
    }
    this.after(wait, () => {
      if (!b.held) return;
      b.held = false; b.free = this.t + .5;
      // the kicker fires it up on to the crossing rail
      b.rail = { on: T.rails.lasso, s: 1, v: 520, made: true }; b.pass = 0;
      this.emit('eject');
    });
  }

  drained(b) {
    this.balls.splice(this.balls.indexOf(b), 1);
    this.emit('drain');
    if (this.state !== 'play') return;
    if (!this.tilted && (this.saveT > 0 || b.rescued)) {
      this.queue++;
      this.say(b.rescued ? 'Rescued' : 'Ball saved', 2); this.emit('saved');
      return;
    }
    if (this.multiball && this.balls.length + this.queue <= 1) {
      const was = this.noon; this.multiball = this.noon = false; this.say(was ? 'The sun goes down' : 'Stampede over', 2);
      if (was) { this.meteorT = 0; if (this.bull.up) this.bullDown(); } else this.finish('stampede');
    }
    if (this.balls.length + this.queue === 0) this.endBall();
  }

  endBall() {
    this.state = 'bonus'; this.pulling = false; this.pull = 0;
    const m = MULTS[this.mult];
    if (this.tilted) { this.after(1.5, () => this.nextBall()); return; }
    this.say(m > 1 ? `Bonus times ${m}` : 'Bonus', 9);
    const count = () => {
      if (this.bonus > 0) {
        this.bonus--; this.score += 1000 * m; this.emit('bonus', { n: this.bonus });
        this.after(.13, count);
      } else this.after(.8, () => this.nextBall());
    };
    this.after(.7, count);
  }
  nextBall() {
    if (this.extraBalls > 0) {
      this.extraBalls--; this.state = 'play'; this.newBall(); this.say('Shoot again', 3);
    } else if (this.ball < BALLS) { this.ball++; this.state = 'play'; this.newBall(); }
    else { this.state = 'over'; this.resetBall(); this.say('Game over', 1e9); this.emit('over', { score: this.score }); }
  }

  /* ----- one millisecond ----- */
  step() {
    this.t += DT;
    if (this.jobs.length) {
      const due = this.jobs.filter(j => j.t <= this.t);
      if (due.length) { this.jobs = this.jobs.filter(j => j.t > this.t); due.forEach(j => j.fn()); }
    }
    this.moveFlippers(); if (this.state === 'play') this.moveModes();
    if (this.pulling) this.pull = Math.min(1, this.pull + DT / 1.1);
    this.tiltMeter = Math.max(0, this.tiltMeter - DT * .7);
    if (this.spinLit > 0) this.spinLit = Math.max(0, this.spinLit - DT);
    if (this.saveT > 0 && this.launched) this.saveT = Math.max(0, this.saveT - DT);
    if (this.queue > 0 && this.state === 'play' && !this.balls.some(b => b.x > 498 && b.y > 200)) { this.queue--; this.addBall(true); }
    this.cur = { x: 39, y: T.spinner.y }; this.moveSpinner(); this.cur = null;

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.held) continue;
      this.cur = b; b.rail ? this.moveRail(b) : this.moveBall(b);
      if (b.y > H + 10) this.drained(b);
    }
    this.cur = null;
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) this.clash(this.balls[i], this.balls[j]);
  }

  moveFlippers() {
    const F = T.flipper;
    for (const f of this.flippers) {
      const up = f.on && this.state === 'play' && !this.tilted;
      f.om += (up ? -2600 : 700) * DT;
      f.om = Math.max(-25, Math.min(13, f.om));
      f.th += f.om * DT;
      if (f.th <= F.up) { f.th = F.up; if (f.om < 0) f.om = 0; }
      if (f.th >= F.rest) { f.th = F.rest; if (f.om > 0) f.om = 0; }
    }
  }

  moveSpinner() {
    const s = this.spin;
    if (Math.abs(s.w) < .5) { s.w = 0; return; }
    s.a += s.w * DT; s.acc += Math.abs(s.w) * DT; s.w *= 1 - 1.5 * DT;
    if (s.acc > Math.PI) {
      s.acc -= Math.PI; this.add(this.spinLit > 0 ? 1000 : 100); this.emit('spin', { lit: this.spinLit > 0 });
      if (this.state === 'play' && !this.tilted && ++this.spins >= 25) { this.spins = 0; if (!this.meteorT && !this.noon) this.shower(20); }
    }
  }

  // push the ball out of something and bounce it; vs is how fast the surface itself is moving
  bounce(b, nx, ny, pen, e, mu, vsx, vsy) {
    b.x += nx * pen; b.y += ny * pen;
    const rx = b.vx - vsx, ry = b.vy - vsy, vn = rx * nx + ry * ny;
    if (vn >= 0) return 0;
    const j = -(1 + (vn < -25 ? e / (1 - vn * .00025) : 0)) * vn;
    b.vx += nx * j; b.vy += ny * j;
    if (vn > -25) return -vn;            // resting or rolling: grip only matters in a real knock
    const tx = -ny, ty = nx, vt = rx * tx + ry * ty, f = Math.min(mu * j, Math.abs(vt) * .28) * Math.sign(vt);
    b.vx -= tx * f; b.vy -= ty * f;
    return -vn;
  }

  moveBall(b) {
    const oy = b.y, ox = b.x;
    if (b.h > 0) b.h = Math.max(0, b.h - 160 * DT);
    b.vy += GRAVITY * DT;
    const drag = 1 - .09 * DT; b.vx *= drag; b.vy *= drag;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }
    b.x += b.vx * DT; b.y += b.vy * DT;

    for (const s of this.solids) {
      if (!s.live || b.x < s.x0 || b.x > s.x1 || b.y < s.y0 || b.y > s.y1) continue;
      let px = s.ax, py = s.ay;
      if (!s.circle) {
        const k = Math.max(0, Math.min(1, ((b.x - px) * s.dx + (b.y - py) * s.dy) / s.l2));
        px += s.dx * k; py += s.dy * k;
      }
      let nx = b.x - px, ny = b.y - py;
      const d = Math.hypot(nx, ny), reach = R + s.r;
      if (s.gate) {
        // a ball that arrives from the free side is let through until it is clear of the wire
        if (d >= reach) { if (b.pass === s.id) b.pass = 0; continue; }
        if (b.pass === s.id) continue;
        if ((b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny < 0) { b.pass = s.id; this.emit('gate', { id: s.id }); if (s.id === 1 && !this.tilted) { this.add(2000); if (!this.shot('orbit')) this.say('Orbit 2,000', 1.3); } continue; }
      }
      if (d >= reach || d === 0) continue;
      nx /= d; ny /= d;
      const v = this.bounce(b, nx, ny, reach - d, s.e, s.mu, 0, 0);
      if (v > 60 && !s.on) this.emit('knockWall', { v });
      if (!s.on) continue;
      if (s.on === 'bumper' && !this.tilted) { this.kick(b, nx, ny, 720); b.slings = 0; }
      if (s.on === 'sling') {
        if (v < 70 || this.tilted) continue;
        // a real kicker is never twice the same, and tires, so the ball cannot rally between the two for ever
        b.slings = (b.slings || 0) + 1;
        this.kick(b, nx, ny, Math.max(220, 600 - 45 * b.slings));
        const a = (this.rand() - .5) * .5, c = Math.cos(a), q = Math.sin(a);
        [b.vx, b.vy] = [b.vx * c - b.vy * q, b.vx * q + b.vy * c];
      }
      if (v > 0) this.hit(s, b, v);
    }
    this.hitFlippers(b);
    this.sensors(b, ox, oy);

    // free a ball that has come to rest somewhere it should not
    if (sp < 18 && b.x < 497 && !this.flippers.some(f => f.on)) {
      b.idle += DT;
      if (b.idle > 2) { b.idle = 0; b.vx += (this.rand() - .5) * 300; b.vy -= 200; this.emit('nudge', { dx: 0, dy: -1 }); }
    } else b.idle = 0;

    if (b.auto && b.x > 498 && b.y > HOME.y - 20) {
      b.wait -= DT;
      if (b.wait <= 0) { b.auto = false; b.vy = -(1850 + this.rand() * 350); this.emit('plunge', { c: 1 }); }
    }
  }

  // on a rail the ball only runs back and forth along the line
  moveRail(b) {
    const w = b.rail, L = w.on, p = onRail(L, w.s), up = L.joins ? 0 : 1700 * p.dh;
    w.v += (GRAVITY * p.dy - up - w.v * (w.v > 620 && w.made ? 2.4 : .2)) * DT;
    if (w.made && w.v < 240) w.v += 900 * DT;
    // two balls on the same rail push each other along
    for (const o of this.balls) if (o !== b && o.rail && o.rail.on === L && o.rail.s > w.s && o.rail.s - w.s < 2 * R) { if (w.v > o.rail.v) { const t = w.v; w.v = o.rail.v; o.rail.v = t; this.emit('clack', { v: 200 }); } w.s = o.rail.s - 2 * R; }
    w.s += w.v * DT; const q = onRail(L, Math.max(0, Math.min(L.len, w.s)));
    b.x = q.x; b.y = q.y; b.h = Math.max(0, q.h); b.vx = q.dx * w.v; b.vy = q.dy * w.v;
    if (!w.made && w.s > L.crest) { w.made = true; this.rampMade(L.name); }
    if (w.s <= 0) {
      if (L.joins) { w.s = 1; w.v = 520; return; }
      b.rail = null; b.h = 0; b.y = L.mouth + 3; b.vy = Math.max(60, -w.v); b.vx = (this.rand() - .5) * 40; this.emit('rampFail');
    } else if (w.s >= L.len) {
      if (L.joins) { w.on = T.rails[L.joins]; w.s = L.at; return; }
      b.rail = null; b.vx = 0; b.vy = Math.min(260, w.v * .5); this.emit('railEnd');
    }
  }

  kick(b, nx, ny, want) {
    const vn = b.vx * nx + b.vy * ny;
    if (vn < want) { b.vx += nx * (want - vn); b.vy += ny * (want - vn); }
  }

  hitFlippers(b) {
    const F = T.flipper;
    if (b.y < F.y - 80 || b.y > F.y + 80) return;
    for (const f of this.flippers) {
      const cx = Math.cos(f.th) * f.sign, cy = Math.sin(f.th);
      const k = Math.max(0, Math.min(1, ((b.x - f.x) * cx + (b.y - f.y) * cy) / F.len));
      const px = f.x + cx * F.len * k, py = f.y + cy * F.len * k, r = F.r1 + (F.r2 - F.r1) * k;
      let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny);
      if (d >= R + r || d === 0) continue;
      nx /= d; ny /= d;
      const w = f.om * f.sign, qx = px + nx * r - f.x, qy = py + ny * r - f.y;
      const v = this.bounce(b, nx, ny, R + r - d, f.om < 0 ? .12 : .32, .12, -w * qy, w * qx);
      b.slings = 0;
      if (v > 120) this.emit('rubber', { v });
    }
  }

  // things the ball rolls over or falls into
  sensors(b, ox, oy) {
    const enter = (id, inside) => { const was = b.inside[id]; b.inside[id] = inside; return inside && !was; };
    if (b.y < 160) T.lanes.forEach((l, i) => {
      if (enter('l' + i, Math.abs(b.x - l.x) < 17 && Math.abs(b.y - l.y) < 9)) this.lane(i, b);
    });
    if (!this.launched && b.x < 470) { this.launched = true; if (!this.tilted && this.saveT <= 0) this.saveT = 10; this.emit('inPlay'); }

    for (const M of T.ramps) if (oy >= M.mouth && b.y < M.mouth && b.x > M.x0 && b.x < M.x1) {
      b.rail = { on: M, s: 4, v: Math.hypot(b.vx * .5, b.vy), made: false }; b.pass = 0; this.emit('rampIn', { v: b.rail.v }); return;
    }

    const S = T.spinner;
    if (b.x < S.x1 && (oy - S.y) * (b.y - S.y) < 0) {
      this.spin.w = Math.sign(b.vy) * Math.min(60, Math.max(8, Math.abs(b.vy) * .042)); this.played();
    }
    if (b.y > 780 && b.y < 900) {
      const row = Math.abs(b.y - 815) < 9;
      [[36, 'out', 0], [82, 'in', 0], [mx(82), 'in', 1], [mx(36), 'out', 1]].forEach(([x, kind, i]) => {
        if (!enter(kind + i, row && Math.abs(b.x - x) < 20)) return;
        if (this.tilted) return;
        this.add(kind === 'out' ? 2000 : 500); this.emit('roll', { kind, i });
        if (kind === 'out' && this.lit.rescue && this.saveT <= 0) {
          this.lit.rescue = false; this.lit.stand.fill(false); b.rescued = true;
        }
      });
    }
    const dx = T.saucer.x - b.x, dy = T.saucer.y - b.y, d = Math.hypot(dx, dy);
    if (d < 20 && !(b.free > this.t)) {
      // the dish pulls the ball in; too fast and it rattles out
      b.vx += dx * 260 * DT * 10; b.vy += dy * 260 * DT * 10; b.vx *= 1 - 9 * DT; b.vy *= 1 - 9 * DT;
      if (d < 9 && Math.hypot(b.vx, b.vy) < 650 && !this.balls.some(o => o.held)) this.capture(b);
    }
  }

  clash(a, b) {
    if ((a.held && b.held) || Math.abs((a.h || 0) - (b.h || 0)) > 20) return;
    let nx = b.x - a.x, ny = b.y - a.y; const d = Math.hypot(nx, ny);
    if (d >= 2 * R || d === 0) return;
    nx /= d; ny /= d; const pen = 2 * R - d;
    const wa = a.held || a.rail ? 0 : b.held || b.rail ? 1 : .5, wb = 1 - wa;
    a.x -= nx * pen * wa; a.y -= ny * pen * wa; b.x += nx * pen * wb; b.y += ny * pen * wb;
    const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (v >= 0) return;
    const j = -1.9 * v;
    a.vx -= nx * j * wa; a.vy -= ny * j * wa; b.vx += nx * j * wb; b.vy += ny * j * wb;
    this.emit('clack', { v: -v });
  }

  /* ----- lamps: 0 off, 1 on, in between while blinking ----- */
  lamps() {
    const L = {}, blink = hz => (Math.sin(this.t * hz * 2 * Math.PI) > 0 ? 1 : .08), on = v => (v ? 1 : 0);
    if (this.state === 'attract' || this.state === 'over') return null;
    if (this.tilted) return L;
    for (let i = 0; i < 5; i++) {
      L['lane' + i] = this.skill === i ? blink(4) : on(this.lanes[i]);
      L['drop' + i] = this.resetting ? blink(6) : on(this.drops[i]);
    }
    for (let i = 1; i <= 10; i++) L['bonus' + i] = on(this.bonus >= 10 ? i === 10 || i === this.bonus - 10 : i === this.bonus);
    for (let i = 1; i <= 3; i++) L['mult' + i] = on(this.mult === i);
    for (let i = 0; i < 3; i++) { L['stand' + i] = this.lit.stand[i] ? 1 : blink(.8) * .55; L['bumper' + i] = on(this.lit.stand[i]); }
    L.ramp = this.multiball ? blink(5) : this.comboT > 0 ? blink(4) : blink(1.2) * .8; L.trail = L.ramp; L.orbit = this.comboT > 0 && !this.multiball ? blink(4) : 0;
    L.doneS = this.noonLit ? blink(5) : on(this.done.stampede || this.noon); L.doneB = this.noonLit ? blink(5) : this.bull.up ? blink(3) : on(this.done.bull); L.doneM = this.noonLit ? blink(5) : this.meteorT > 0 ? blink(3) : on(this.done.meteor);
    L.stampede = this.stampedeLit || this.noonLit ? blink(3) : 0;
    L.jackpot = this.multiball ? blink(4) : 0;
    L.extra = this.extraLit ? blink(2.5) : 0;
    L.spinner = this.spinLit > 0 ? (this.spinLit < 4 ? blink(5) : 1) : 0;
    L.rescue0 = L.rescue1 = on(this.lit.rescue);
    L.again = this.saveT > 0 ? (this.saveT < 3 ? blink(6) : blink(2)) : on(this.extraBalls);
    return L;
  }
}

const api = { onRail, Game, TABLE: T, DT, BALLS, MULTS, COMET, RODEO };
if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(typeof self !== 'undefined' ? self : this);
