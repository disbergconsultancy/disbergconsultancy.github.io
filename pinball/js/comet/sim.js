/* Comet Rodeo: where everything stands on the table, and the rules. The physics is in engine.js. */
(function (root) {
'use strict';
const E = typeof module !== 'undefined' ? require('../engine.js') : root.Engine, { R, CX, DT, MULTS, arc, mx, split, LOWER: { ARCH } } = E;

const T = {
  ...E.LOWER,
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
  pins: [1000, 860],                    // softer than usual: from here a hard kick goes right round and out again
  spinner: { x0: 14, x1: 64, y: 316 },
  // wire rails over the table; way-points are x, y, height. Two start as ramps you shoot, one at the kicker under the lasso
  rails: {
    canyon: { mouth: 442, x0: 338, x1: 388, via: [[363, 446, 0], [364, 404, 22], [367, 350, 48], [376, 288, 68], [396, 236, 80], [430, 212, 84], [460, 236, 81], [471, 290, 75], [472, 400, 65], [471, 520, 55], [467, 640, 45], [456, 716, 37], [438, 762, 29], [424, 790, 20]] },
    comet: { mouth: 482, x0: 235, x1: 285, via: [[260, 486, 0], [260, 444, 22], [259, 392, 48], [252, 330, 72], [228, 268, 88], [180, 222, 96], [124, 214, 95], [74, 246, 89], [46, 310, 81], [36, 400, 71], [35, 520, 59], [39, 640, 47], [50, 716, 38], [68, 762, 29], [82, 790, 20]] },
    lasso: { joins: 'comet', kicker: 520, via: [[455, 358, 0], [441, 350, 56], [430, 328, 104], [404, 296, 122], [340, 262, 124], [270, 232, 117], [205, 216, 106], [160, 215, 99], [124, 214, 95]] },
  },
  bull: { x: 253, y: 616, r: 31 },
  craters: [[140, 520], [106, 664], [108, 716], [398, 716], [400, 664], [432, 606], [330, 494], [172, 486], [100, 590]],
};
T.dropFaces = split(T.bank, 5, -1);
T.standFaces = split(T.standups, 3, -1);

E.layRails(T.rails);
T.ramps = [T.rails.canyon, T.rails.comet];
function buildSolids() {
  const s = new E.Solids(), line = s.line.bind(s), poly = s.poly.bind(s), post = s.post.bind(s);
  s.frame(T);
  poly(T.orbit, { r: 3, e: .25, mu: .02 });
  for (const x of T.dividers) line([x, 108], [x, 150], { r: 4, e: .45 });
  poly(T.bankBlock, { r: 2, e: .35 }, true);
  poly(T.saucerCup, { r: 2, e: .25 });
  poly(T.saucerSide, { r: 2, e: .25 });
  line(T.standups.a, T.standups.b, { r: 2, e: .4 });
  s.lower(T);
  T.bumpers.forEach((b, i) => post(b.x, b.y, b.r, { on: 'bumper', i, e: .5 }));
  const drops = T.dropFaces.map((d, i) => line(d.a, d.b, { r: 8, e: .3, on: 'drop', i }));
  T.standFaces.forEach((d, i) => line(d.a, d.b, { r: 6, e: .55, on: 'stand', i }));
  line(T.leftTarget.a, T.leftTarget.b, { r: 6, e: .55, on: 'spinTarget' });

  // the ramp's side walls at floor level; balls from above roll off its back
  // The left side is dead: balls from the bumpers roll off the target bank straight into it, and a livelier wall sent every one of them down the middle
  poly([[338, 446], [341, 380]], { r: 2, e: .06 }); poly([[341, 380], [363, 361], [385, 380], [388, 446]], { r: 2, e: .3 });
  poly([[235, 486], [235, 420]], { r: 2, e: .3 }); poly([[285, 486], [286, 412]], { r: 2, e: .3 });
  post(T.bull.x, T.bull.y, T.bull.r, { on: 'bull', e: .6, live: false });
  const bull = s.list[s.list.length - 1];
  s.gate(T.gateRight, 1, 2); s.gate(T.gateLeft, 1, 1);
  return { solids: s.list, drops, bull };
}

/* ---------- the game ---------- */

const COMET = 'COMET', RODEO = 'RODEO';

class Game extends E.Game {
  constructor(rand = Math.random) {
    const g = buildSolids(); super(T, g.solids, rand);
    this.dropSolids = g.drops; this.bullSolid = g.bull; this.replayAt = 500000;
    this.words = { ...this.words, warn: 'Easy, partner', replay: 'Extra ball for 500,000' };
    this.resetPlayer();
  }

  resetPlayer() {
    super.resetPlayer();
    this.stampedes = 0; this.done = { stampede: false, bull: false, meteor: false }; this.noonLit = false; this.ramps = 0; this.spins = 0; this.stampedeLit = false; this.extraLit = false; this.extraGiven = false;
    this.lit = { stand: [false, false, false] };
    this.resetBall();
  }
  resetBall() {
    super.resetBall();
    this.lanes = [false, false, false, false, false];
    this.drops = [false, false, false, false, false];
    this.dropSolids.forEach(d => d.live = true);
    this.spinLit = 0; this.noon = false; this.combo = 0; this.comboT = 0;
    this.bull = { up: false, h: 0, hits: 0, t: 0 }; this.bullSolid.live = false; this.meteorT = 0; this.nextMeteor = 0; this.meteors = [];
    this.resetting = false; this.skill = -1;
  }

  ready() { this.skill = Math.floor(this.rand() * 5); }
  // flippers also shift the lit C-O-M-E-T letters, so you can steer a gap under the ball
  flipped(i) { this.lanes = i ? [this.lanes[4], ...this.lanes.slice(0, 4)] : [...this.lanes.slice(1), this.lanes[0]]; }
  factor() { return this.noon ? 3 : this.multiball ? 2 : 1; }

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
  tick() { if (this.state === 'play') this.moveModes(); if (this.spinLit > 0) this.spinLit = Math.max(0, this.spinLit - DT); }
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

  played() { if (this.skill >= 0) this.skill = -1; }

  hit(s, b, speed) {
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
        if (this.lit.stand.every(Boolean)) { this.setPins(); this.emit('award'); }
        else this.say('Bumper lit: 1,000', 1.5);
      }
    } else if (s.on === 'spinTarget') {
      if (speed < 45 || (b.last === s && this.t - b.lastT < .25)) return;
      this.played(); this.add(500); this.spinLit = 20; this.emit('stand', { i: 3 });
      this.say('Spinner lit: 1,000 a spin');
    }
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
      b.rail = { on: T.rails.lasso, s: 1, v: T.rails.lasso.kicker, made: true }; b.pass = 0;
      this.emit('eject');
    });
  }

  multiballOver() {
    const was = this.noon; this.multiball = this.noon = false; this.say(was ? 'The sun goes down' : 'Stampede over', 2);
    if (was) { this.meteorT = 0; if (this.bull.up) this.bullDown(); } else this.finish('stampede');
  }
  spun() {
    this.add(this.spinLit > 0 ? 1000 : 100); this.emit('spin', { lit: this.spinLit > 0 });
    if (this.state === 'play' && !this.tilted && ++this.spins >= 25) { this.spins = 0; if (!this.meteorT && !this.noon) this.shower(20); }
  }
  gatePassed(b, id) { if (id === 1 && !this.tilted) { this.add(2000); if (!this.shot('orbit')) this.say('Orbit 2,000', 1.3); } }
  // the bullseyes set the pins, so they start again once one has been used
  pinUsed() { if (this.lit.stand.every(Boolean)) this.lit.stand.fill(false); }
  rolled(kind, i) {
    this.add(kind === 'out' ? 2000 : 500); this.emit('roll', { kind, i });
  }
  sensors(b, ox, oy) {
    if (b.y < 160) T.lanes.forEach((l, i) => { if (this.enter(b, 'l' + i, Math.abs(b.x - l.x) < 17 && Math.abs(b.y - l.y) < 9)) this.lane(i, b); });
    super.sensors(b, ox, oy); if (b.rail) return;
    const dx = T.saucer.x - b.x, dy = T.saucer.y - b.y, d = Math.hypot(dx, dy);
    if (d < 20 && !(b.free > this.t)) {
      // the dish pulls the ball in; too fast and it rattles out
      b.vx += dx * 260 * DT * 10; b.vy += dy * 260 * DT * 10; b.vx *= 1 - 9 * DT; b.vy *= 1 - 9 * DT;
      if (d < 9 && Math.hypot(b.vx, b.vy) < 650 && !this.balls.some(o => o.held)) this.capture(b);
    }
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
    L.pin0 = on(this.pins[0]); L.pin1 = on(this.pins[1]);
    L.again = this.saveT > 0 ? (this.saveT < 3 ? blink(6) : blink(2)) : on(this.extraBalls);
    return L;
  }
}

const api = { Game, TABLE: T, COMET, RODEO };
if (typeof module !== 'undefined') module.exports = api; else (root.Comet = root.Comet || {}).Sim = api;
})(typeof self !== 'undefined' ? self : this);
