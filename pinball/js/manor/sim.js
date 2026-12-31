/* Midnight Manor: where everything stands on the table, and the rules. The physics is in engine.js. */
(function (root) {
'use strict';
const E = typeof module !== 'undefined' ? require('../engine.js') : root.Engine, { R, DT, MULTS, arc, split, onRail } = E;

const T = {
  ...E.LOWER, pins: [1150, 1000],
  orbitL: [...arc(275, 275, 211, 229.5, 180, 16), [64, 444]],
  // the wall behind the house, and on down to the lane that brings the ball back on the right
  orbitR: [[240, 104], ...arc(275, 275, 211, 262, 326, 18), [458, 200], [458, 300], [455, 330], [455, 450]],
  gateLeft: { a: [92, 86], b: [140, 111] },
  bumpers: [{ x: 184, y: 158 }, { x: 131, y: 232 }, { x: 170, y: 310 }].map(b => ({ ...b, r: 27 })),
  house: { x0: 240, x1: 340, y0: 104, y1: 262 },
  door: { x: 268, x0: 246, x1: 290, y: 266, back: 226 },
  clock: { a: [300, 266], b: [334, 290], x: 322, y: 268 },
  graves: [[66, 350], [172, 384], [180, 394], [96, 438], [66, 444]],
  bank: { a: [98, 444], b: [184, 399], n: 3 },
  coffin: { x: 366, y0: 330, y1: 446 },
  crystal: { x: 253, y: 612, r: 34 },
  spinner: { x0: 14, x1: 64, y: 398 },
  wedgeL: [[14, 528], [27, 556], [14, 616]], wedgeR: [[492, 500], [462, 566], [492, 640]],
  // where a ghost can come up through the floor
  haunts: [[150, 520], [253, 470], [345, 530], [175, 690], [335, 690]],
  // rails over the table; way-points are x, y, height
  rails: {
    stairs: { mouth: 444, x0: 397, x1: 453, via: [[425, 448, 0], [425, 404, 20], [424, 350, 42], [420, 280, 66], [408, 200, 90], [378, 130, 108], [326, 84, 116], [262, 66, 118], [196, 74, 114], [134, 104, 106], [84, 154, 95], [50, 220, 83], [36, 300, 72], [32, 400, 58], [33, 520, 46], [37, 640, 36], [50, 716, 29], [68, 762, 25], [82, 790, 20]] },
    coffin: { mouth: 446, x0: 341, x1: 393, parks: [102, 74], via: [[366, 450, 0], [366, 410, 5], [366, 370, 9], [366, 330, 12]] },
  },
};
T.faces = split(T.bank, 3, -1);
E.layRails(T.rails);
T.ramps = [T.rails.stairs, T.rails.coffin];

function buildSolids() {
  const s = new E.Solids(), D = T.door;
  s.frame(T); s.lower(T);
  s.poly(T.orbitL, { r: 3, e: .25, mu: .02 }); s.poly(T.orbitR, { r: 3, e: .25, mu: .02 });
  // the front of the house, with the porch behind the door
  s.poly([[240, 104], [240, 262], [D.x0 - 1, 262]], { r: 2, e: .35 }); s.poly([[D.x0 - 1, 262], [D.x0 - 1, D.back], [D.x1 + 1, D.back], [D.x1 + 1, 262], [298, 262]], { r: 1, e: .2 });
  const door = s.line([D.x0, D.y - 4], [D.x1, D.y - 4], { r: 4, e: .35, on: 'door' });
  s.line(T.clock.a, T.clock.b, { r: 5, e: .4, on: 'clock' }); s.poly([[336, 292], [340, 300], [340, 448]], { r: 1.5, e: .3 }); s.line([395, 448], [395, 330], { r: 1.5, e: .3 });
  s.poly(T.graves, { r: 2, e: .35 }, true); s.poly(T.wedgeL, { r: 2, e: .4 }); s.poly(T.wedgeR, { r: 2, e: .3 });
  T.bumpers.forEach((b, i) => s.post(b.x, b.y, b.r, { on: 'bumper', i, e: .5 }));
  const drops = T.faces.map((d, i) => s.line(d.a, d.b, { r: 8, e: .3, on: 'drop', i }));
  const ghosts = [0, 1, 2].map(i => s.post(0, 0, 15, { on: 'ghost', i, e: .3, live: false }));
  s.gate(T.gateRight, 1, 2); s.gate(T.gateLeft, 1, 1, .06);
  return { solids: s.list, drops, door, ghosts };
}

/* ---------- the game ---------- */

const ROOMS = [
  { id: 'cellar', name: 'The cellar', hint: 'Hit the pumpkins', need: 12, time: 40, each: 2500, prize: 40000 },
  { id: 'attic', name: 'The attic', hint: 'Shoot stairs and orbit', need: 3, time: 50, each: 10000, prize: 50000 },
  { id: 'crypt', name: 'The crypt', hint: 'Hit all the tombstones', need: 6, time: 45, each: 4000, prize: 45000 },
  { id: 'gallery', name: 'The gallery', hint: 'Hit the ghosts', need: 4, time: 50, each: 8000, prize: 60000 },
];
const DUSK = 6;                                                  // the hour at which the clock starts

class Game extends E.Game {
  constructor(rand = Math.random) {
    const g = buildSolids(); super(T, g.solids, rand);
    this.dropSolids = g.drops; this.doorSolid = g.door; this.ghostSolids = g.ghosts; this.replayAt = 1000000;
    this.words = { ...this.words, warn: 'Do not wake them', save: 'Ball saved', replay: 'Extra ball at 1,000,000' };
    this.resetPlayer();
  }
  resetPlayer() {
    super.resetPlayer();
    this.done = [false, false, false, false]; this.hour = DUSK; this.locked = 0; this.lockLit = true; this.rises = 0; this.pops = 0; this.graves = 0; this.mysteries = 0; this.visits = 0; this.extraLit = false; this.extraGiven = false; this.finalLit = false;
    this.resetBall();
  }
  resetBall() {
    super.resetBall();
    this.drops = [false, false, false]; this.dropSolids.forEach(d => { d.live = true; });
    this.room = null; this.thirteen = false; this.witching = 0; this.crystal = false; this.combo = 0; this.comboT = 0; this.spinLit = 0; this.skill = -1; this.seance = null; this.jackpotLit = false;
    this.ghosts = this.ghostSolids.map(s => { s.live = false; return { up: false, k: 0, at: 0, p: 0 }; }); this.setDoor(false);
  }
  ready() { this.skill = 0; }                                       // a light hops from pumpkin to pumpkin; launch so that the ball meets it
  factor() { return (this.thirteen ? 3 : this.multiball ? 2 : 1) * (this.witching > 0 && !this.thirteen ? 2 : 1); }
  played() { this.skill = -1; }
  parked() { return this.balls.filter(b => b.locked); }

  /* ----- every step: the room you are in, the clock, the ghosts ----- */
  tick() {
    if (this.state !== 'play') return;
    if (this.skill >= 0) this.skill = Math.floor(this.t / .42) % 3;
    if (this.comboT > 0) this.comboT = Math.max(0, this.comboT - DT);
    if (this.spinLit > 0) this.spinLit = Math.max(0, this.spinLit - DT);
    if (this.witching > 0) { this.witching -= DT; if (this.witching <= 0) { this.witching = 0; this.hour = DUSK; this.say('The witching hour is over', 2.2); this.emit('dawn'); if (!this.wantsGhosts()) this.banish(); } }
    const m = this.room;
    if (m && !this.balls.some(b => b.held && !b.locked)) { m.t -= DT; if (m.t <= 0) { this.room = null; this.say(`${m.name} got you`, 2.2); this.emit('roomFail'); if (!this.wantsGhosts()) this.banish(); } }
    this.moveGhosts();
  }

  /* ----- the big shots; chain them within six seconds for combos ----- */
  shot() {
    this.played(); this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 6;
    if (this.combo > 1) { this.add(5000 * this.combo); this.say(`${this.combo}-way combo`, 1.8); this.emit('combo', { n: this.combo }); }
    return this.combo > 1;
  }
  progress(id) {
    const m = this.room; if (!m || m.id !== id) return false;
    m.n++; this.add(m.each); this.emit('step', { n: m.n });
    if (m.n >= m.need) {
      this.room = null; this.add(m.prize); this.done[ROOMS.findIndex(q => q.id === id)] = true; this.emit('roomDone', { id, i: m.i }); this.say(`${m.name} is safe`, 3); if (!this.wantsGhosts()) this.banish();
      if (this.done.filter(Boolean).length === 2 && !this.extraGiven) { this.extraGiven = this.extraLit = this.crystal = true; this.after(3, () => this.say('Crystal ball lit for extra ball', 3)); }
      if (this.done.every(Boolean)) { this.finalLit = true; this.setDoor(true); this.after(2.2, () => this.say('The door is open. Dare you?', 4)); }
    } else this.say(m.id === 'cellar' ? `${m.need - m.n} more pumpkins` : `${m.need - m.n} to go`, 1.2);
    return true;
  }

  hit(s, b, speed) {
    if (s.on === 'bumper') {
      const lucky = this.skill === s.i; if (lucky) { this.add(20000); this.say('Skill shot 20,000', 2.5); this.emit('award'); }
      this.played(); this.add(this.multiball ? 500 : 250); this.emit('bumper', { i: s.i, lit: lucky || !!(this.room && this.room.id === 'cellar') }); this.progress('cellar'); this.pops++;
    } else if (s.on === 'sling') { this.add(10); this.emit('sling', { i: s.i }); }
    else if (s.on === 'door') { if (speed > 90) this.knock(b); }
    else if (s.on === 'clock') { if (speed > 60) { this.played(); this.add(1500); this.emit('clock'); this.advance(); } }
    else if (s.on === 'ghost') this.caught(s.i);
    else if (s.on === 'drop') {
      if (speed < 45) return;
      s.live = false; this.drops[s.i] = true; this.played(); this.add(1000); this.addBonus(); this.emit('drop', { i: s.i }); this.progress('crypt'); if (this.drops.every(Boolean)) this.bankDone();
    }
  }
  bankDone() {
    this.add(5000); this.emit('award'); this.graves++;
    if (!this.multiball && !this.lockLit) { this.lockLit = true; this.say('The coffin is open', 2.5); }
    else if (this.graves % 2 === 0) this.setPins(); else { this.spinLit = 20; this.say('Spinner: 1,000 a spin', 2); }
    this.after(1.2, () => { this.drops.fill(false); this.dropSolids.forEach(d => { d.live = true; }); this.emit('bankUp', { x: 140, y: 420 }); });
  }

  /* ----- the clock: every good shot brings midnight an hour closer ----- */
  advance(n = 1) {
    if (this.witching > 0 || this.thirteen || this.tilted) return;
    this.hour = Math.min(12, this.hour + n); this.emit('hour', { n: this.hour });
    if (this.hour < 12) { if (this.comboT < 5.9 || this.combo < 2) this.say(this.hour === 11 ? 'One hour to midnight' : `${this.hour} o'clock`, 1.6); return; }
    this.witching = 30; this.add(10000); this.say('Midnight! Everything doubled', 4); this.emit('midnight'); this.summon();
  }

  /* ----- ghosts: they sway on their rods, and are gone when a ball goes through them ----- */
  wantsGhosts() { return this.witching > 0 || this.thirteen || !!(this.room && this.room.id === 'gallery'); }
  summon() {
    const want = this.thirteen ? 3 : 2; if (!this.wantsGhosts()) return;
    for (let i = 0; i < want; i++) { const g = this.ghosts[i]; if (g.up || g.soon) continue; g.soon = true; this.after(.5 + i * .7, () => { g.soon = false; if (!this.wantsGhosts() || g.up || this.state !== 'play') return; const free = T.haunts.map((_, k) => k).filter(k => !this.ghosts.some(o => o.up && o.at === k)); g.at = free[Math.floor(this.rand() * free.length)]; g.up = true; g.k = 0; g.p = this.rand() * 6; this.emit('ghostUp', { i, x: T.haunts[g.at][0], y: T.haunts[g.at][1] }); }); }
  }
  banish() { this.ghosts.forEach(g => { g.up = false; }); }
  moveGhosts() {
    this.ghosts.forEach((g, i) => {
      const s = this.ghostSolids[i]; g.k = Math.max(0, Math.min(1, g.k + (g.up ? DT / .8 : -DT / .35))); if (!g.k) { s.live = false; return; }
      const [hx, hy] = T.haunts[g.at]; g.p += DT; g.x = hx + Math.sin(g.p * 1.1) * 7; g.y = hy + Math.sin(g.p * 1.7 + 1) * 5;
      s.ax = g.x; s.ay = g.y; s.x0 = g.x - 60; s.x1 = g.x + 60; s.y0 = g.y - 60; s.y1 = g.y + 60; s.live = g.up && g.k > .7;
    });
  }
  caught(i) {
    const g = this.ghosts[i]; if (!g.up) return; g.up = false; this.ghostSolids[i].live = false; this.played(); this.add(3000); this.addBonus(); this.emit('ghost', { i, x: g.x, y: g.y });
    if (!this.progress('gallery')) this.say(`Ghost ${(3000 * this.factor()).toLocaleString('en')}`, 1.2); this.after(1, () => this.summon());
  }

  /* ----- the front door: knock until it opens, then go in ----- */
  setDoor(open) { this.open = open; this.knocks = open ? 0 : this.visits ? 3 : 2; this.doorSolid.live = !open; }
  knock() {
    this.played(); this.add(1000); this.knocks--; this.emit('knockDoor', { n: this.knocks });
    if (this.knocks > 0) { this.say(this.knocks === 1 ? 'Knock once more' : 'Knock twice more', 1.6); return; } this.setDoor(true); this.emit('doorOpen'); this.say('The door creaks open', 2.4);
  }
  goIn(b) {
    Object.assign(b, { held: true, indoors: true, x: T.door.x, y: T.door.y - 26, vx: 0, vy: 0, h: 0 }); this.emit('enter'); let wait = 1; if (!this.tilted) {
      this.shot(); this.addBonus(2);
      if (this.finalLit && !this.multiball) {
        this.finalLit = false; this.thirteen = this.multiball = true; this.done.fill(false); this.room = null; this.saveT = 25; this.witching = 0; this.hour = 12; this.lockLit = false; this.jackpotLit = true; this.add(25000); this.say('Thirteen o\'clock! Everything tripled', 5); this.emit('thirteen'); wait = 4; this.visits++;
        this.after(wait - .4, () => { this.queue += Math.max(0, 2 - this.parked().length); this.release(.2); this.summon(); });
      } else if (this.multiball) {
        if (this.jackpotLit) { this.jackpotLit = false; this.add(this.thirteen ? 40000 : 50000); this.say(`Super jackpot ${this.thirteen ? '120,000' : '100,000'}`, 3); this.emit('superjackpot'); } else { this.add(5000); this.say('House 5,000', 1.4); }
      } else if (!this.room) {
        const i = this.done.indexOf(false), m = ROOMS[i]; this.room = { ...m, i, n: 0, t: m.time }; this.visits++; this.add(5000); this.say(`${m.name}: ${m.hint.toLowerCase()}`, 3.5); this.emit('room', { id: m.id, i }); wait = 2;
        if (m.id === 'crypt') { this.drops.fill(false); this.dropSolids.forEach(d => { d.live = true; }); } if (m.id === 'gallery') this.after(1, () => this.summon());
      } else { this.add(5000); this.room.t += 15; this.say('15 more seconds', 1.8); }
      if (!this.multiball) this.setDoor(false); else this.setDoor(true);
    }
    // it does not keep you long: out you go, and never quite the same way
    this.after(wait, () => { if (!b.indoors) return; Object.assign(b, { held: false, indoors: false, x: T.door.x, y: T.door.y + 14, vx: (this.rand() < .5 ? -1 : 1) * (60 + this.rand() * 130), vy: 300 + this.rand() * 120 }); this.emit('thrown', { x: b.x, y: b.y }); });
  }

  /* ----- the coffin: two balls can rest in it; the third one wakes them ----- */
  railTick(b, w, L, was) {
    if (L !== T.rails.coffin || w.v <= 0) return false; const n = this.parked().length, end = n < 2 ? L.parks[n] : L.parks[1] - 2 * R - 2;
    if (this.lockLit && !this.multiball && !this.tilted && n < 2 && w.s >= end && was < end) { this.lock(b, n, w); return true; }
    if (w.s >= end) {
      w.s = end; w.v = -Math.abs(w.v) * .3 - 60; this.emit('clack', { v: 500 }); if (this.tilted) return false; this.played();
      if (n === 2 && !this.multiball) this.rise(); else { this.add(3000); this.advance(); }
    }
    return false;
  }
  lock(b, n, w) {
    const p = onRail(T.rails.coffin, T.rails.coffin.parks[n]); Object.assign(b, { x: p.x, y: p.y, h: p.h, vx: 0, vy: 0, held: true, locked: true }); w.s = T.rails.coffin.parks[n]; w.v = 0;
    this.add(10000); this.addBonus(2); this.shot(); this.locked = n + 1; this.emit('lock', { n: n + 1 }); this.say(n ? 'Two in the coffin. Wake them' : 'Ball 1 in the coffin', 3); if (this.rises && !n) this.lockLit = false;
    this.after(1, () => { if (this.state === 'play' && !this.live()) { this.launched = false; this.ready(); this.addBall(false); } });
  }
  rise() {
    this.rises++; this.lockLit = false; this.room = null; this.multiball = true; this.jackpotLit = false; this.saveT = 14; this.shot(); this.add(10000); this.say('The dead are rising! Multiball', 4); this.emit('multiball'); this.setDoor(true); this.release(1.4);
  }
  release(wait) {
    this.locked = 0; this.parked().sort((a, c) => a.rail.s - c.rail.s).forEach((q, i) => this.after(wait + i * .8, () => { if (!q.locked) return; q.held = q.locked = false; q.rail.v = -420; this.emit('eject', { x: q.x, y: q.y }); }));
  }

  /* ----- stairs and orbit ----- */
  rampMade(name) {
    if (this.tilted || name !== 'stairs') return; this.emit('ramp', { name });
    if (this.multiball) { this.shot(); this.add(25000); this.jackpotLit = true; this.say(this.thirteen ? 'Jackpot 75,000' : `Jackpot ${(25000 * this.factor()).toLocaleString('en')}`, 2); this.emit('jackpot'); return; }
    this.addBonus(2); const chained = this.shot(); this.add(5000); if (!this.progress('attic') && !chained) this.say('Up the stairs', 1.2); this.advance();
  }
  gatePassed(b, id) {
    if (id !== 1 || this.tilted) return;
    this.add(3000); this.shot(); this.emit('orbit'); if (!this.crystal && !this.multiball) { this.crystal = true; this.emit('crystalLit'); } this.progress('attic');
    if (!this.multiball && this.mult < 3) { this.mult++; this.say(`Bonus times ${MULTS[this.mult]}`, 1.8); } this.advance();
  }

  /* ----- the crystal ball: a magnet under the table takes hold of the ball, thinks about it, and lets go ----- */
  field(b) {
    const Q = T.crystal, dx = b.x - Q.x, dy = b.y - Q.y, d = Math.hypot(dx, dy), s = this.seance;
    if (!s) { if (!this.crystal || this.tilted || this.multiball || d > Q.r || Math.hypot(b.vx, b.vy) > 1500) return false; this.crystal = false; this.seance = { b, t: 0 }; this.played(); this.emit('seance', { x: Q.x, y: Q.y }); return true; }
    if (s.b !== b) return false; if (this.tilted || d > 90) { this.seance = null; return false; } s.t += DT;
    const k = 1 - Math.pow(1 - DT, 7); b.vx += -dx * 260 * DT - b.vx * k; b.vy += -dy * 260 * DT - b.vy * k; const tx = -dy / (d || 1), ty = dx / (d || 1), spin = 900 * Math.min(1, s.t) * (d < 26 ? 1 : .2); b.vx += tx * spin * DT; b.vy += ty * spin * DT;
    if (s.t > 1.7) { this.seance = null; const a = -Math.PI / 2 + (this.rand() - .5) * 1.5, v = 520 + this.rand() * 160; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.x = Q.x; b.y = Q.y; this.fortune(); }
    return true;
  }
  fortune() {
    this.mysteries++; this.shot(); if (this.extraLit) { this.extraLit = false; this.extraBalls++; this.say('Extra ball', 3); this.emit('knock'); return; }
    const gifts = [() => { this.add(30000); return 'I see 30,000'; }, () => { this.addBonus(8); return 'Bonus plus 8,000'; }, () => { this.setPins(); return 'Safety pins set'; }, () => { this.hour = Math.min(10, this.hour + 2); this.advance(); return this.witching > 0 ? 'Midnight! Everything doubled' : 'Time flies'; }, () => { if (this.open) { this.add(20000); return 'I see 20,000'; } this.setDoor(true); this.emit('doorOpen'); return 'The door opens by itself'; }, () => { this.spinLit = 30; return 'Spinner: 1,000 a spin'; }];
    this.say(gifts[Math.floor(this.rand() * gifts.length)](), 3); this.emit('award');
  }

  spun() { this.add(this.spinLit > 0 ? 1000 : 100); this.emit('spin', { lit: this.spinLit > 0 }); }
  rolled(kind, i) { this.add(kind === 'out' ? 3000 : 500); this.emit('roll', { kind, i }); }
  multiballOver() {
    const was = this.thirteen; this.multiball = this.thirteen = this.jackpotLit = false; if (was) this.hour = DUSK; this.setDoor(this.finalLit); this.say(was ? 'The house is quiet. For now' : 'They are back in the ground', 2.4); this.emit('calm'); if (!this.wantsGhosts()) this.banish();
  }
  sensors(b, ox, oy) {
    super.sensors(b, ox, oy); if (b.rail || b.held) return;
    const D = T.door; if (this.open && b.x > D.x0 && b.x < D.x1 && b.y < D.y - 8 && b.y > D.back) { if (this.balls.some(o => o.indoors)) { b.y = D.y + 12; b.vy = Math.abs(b.vy) * .3 + 80; } else this.goIn(b); }
  }

  lamps() {
    const L = {}, blink = hz => (Math.sin(this.t * hz * 2 * Math.PI) > 0 ? 1 : .08), on = v => (v ? 1 : 0), m = this.room;
    if (this.state === 'attract' || this.state === 'over') return null;
    if (this.tilted) return L;
    const combo = this.comboT > 0 ? blink(5) : 0, climb = m && m.id === 'attic' ? blink(4) : 0, wild = this.witching > 0 || this.thirteen;
    for (let i = 0; i < 4; i++) L['room' + i] = this.thirteen || this.finalLit ? blink(5 - i * .7) : m && m.i === i ? blink(3) : on(this.done[i]);
    for (let i = 1; i <= 12; i++) L['hour' + i] = wild ? ((this.t * 14 + i) % 12 < 5 ? 1 : .1) : i === this.hour ? blink(1.2) : on(i < this.hour && i >= 1);
    for (let i = 0; i < 3; i++) { L['drop' + i] = this.drops[i] ? 1 : m && m.id === 'crypt' ? blink(4) : 0; L['mult' + (i + 1)] = on(this.mult === i + 1); }
    L.stairs = this.multiball ? blink(6) : climb || combo || blink(1.2) * .7; L.orbit = climb || combo || on(this.mult < 3) * .5 * blink(1); L.lock0 = this.locked > 0 ? 1 : this.lockLit && !this.multiball ? blink(2.5) : 0; L.lock1 = this.locked > 1 ? 1 : this.locked === 1 && this.lockLit && !this.multiball ? blink(2.5) : 0;
    L.coffin = this.locked === 2 ? blink(6) : this.lockLit && !this.multiball ? blink(2) : combo; L.door = this.finalLit || (this.multiball && this.jackpotLit) ? blink(6) : this.open ? blink(2.5) : blink(.8) * .6;
    L.pumpkins = m && m.id === 'cellar' ? blink(5) : 0; L.crystal = this.seance ? blink(9) : this.crystal ? blink(this.extraLit ? 4 : 1.6) : 0; L.spinner = this.spinLit > 0 ? blink(5) : 0; L.clock = wild ? 0 : blink(1) * .8; L.pin0 = on(this.pins[0]); L.pin1 = on(this.pins[1]);
    L.again = this.saveT > 0 ? (this.saveT < 3 ? blink(6) : blink(2)) : on(this.extraBalls);
    return L;
  }
}

const api = { Game, TABLE: T, ROOMS };
if (typeof module !== 'undefined') module.exports = api; else (root.Manor = root.Manor || {}).Sim = api;
})(typeof self !== 'undefined' ? self : this);
