/* The part every table shares: ball physics, flippers, rails, plunger, tilt and the order of play.
   No DOM and no drawing in here, so the tests can play it in Node.
   Units: 540 wide, 1080 long, y grows towards the player. 27 units is about one inch. */
(function (root) {
'use strict';

const W = 540, H = 1080, R = 13.5;
const GRAVITY = 1040, DT = 1 / 1000, MAX_SPEED = 3000;
const DEAD = .9, LIFT = Math.sqrt(GRAVITY / 960);   // how heavy the ball feels: what is left of every bounce, and what the plunger and the pins add to still get it there
const CX = 253;                       // centre line between the flippers
const mx = x => 2 * CX - x;           // mirror across it
const HOME = { x: 517, y: 1000 };     // ball resting on the plunger
const PIN = { x: 36, y: 858, v: [1500, 1500] };  // where a safety pin meets the ball, and how hard the left and the right one hit
const BALLS = 3, MULTS = [1, 2, 3, 5];

/* ---------- geometry ---------- */

const ARCH = { x: 275, y: 275, r: 261 };
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
const mirror = pts => pts.map(([x, y]) => [mx(x), y]);

// the lower third is the same on every table: outlanes, inlanes, slingshots and two flippers
const FLIPPER = { y: 930, xl: 159, xr: mx(159), len: 75, r1: 11, r2: 7, rest: 0.489, up: -0.53 };
const guideL = [[58, 772], [58, 867], [147, 914.3]], slingL = [[106, 745], [106, 842], [154, 870]];
const LOWER = {
  W, H, R, CX, HOME, ARCH, arch: arc(ARCH.x, ARCH.y, ARCH.r, 180, 360, 60),
  guideL, slingL, guideR: mirror(guideL), slingR: mirror(slingL), laneWall: { x: 495, y0: 303, y1: 1080 },
  flipper: FLIPPER,
  flippers: [0, 1].map(i => ({ side: i, sign: i ? -1 : 1, x: i ? FLIPPER.xr : FLIPPER.xl, y: FLIPPER.y, len: FLIPPER.len, r1: FLIPPER.r1, r2: FLIPPER.r2, rest: FLIPPER.rest, up: FLIPPER.up })),
  rolls: [[36, 'out', 0], [82, 'in', 0], [mx(82), 'in', 1], [mx(36), 'out', 1]],
  gateRight: { a: [497, 300], b: [533.6, 240] }, gateLeft: { a: [95, 86], b: [150, 105] },
};

// split a line into n equal targets, each with its centre and outward normal
function split(line, n, side) {
  const [ax, ay] = line.a, [bx, by] = line.b, dx = (bx - ax) / n, dy = (by - ay) / n;
  const l = Math.hypot(dx, dy), nx = side * dy / l, ny = -side * dx / l;
  return Array.from({ length: n }, (_, i) => ({
    a: [ax + dx * i, ay + dy * i], b: [ax + dx * (i + 1), ay + dy * (i + 1)],
    x: ax + dx * (i + .5), y: ay + dy * (i + .5), nx, ny, w: l,
  }));
}

// smooth each rail's way-points into one line, measured along its length
function layRails(rails) {
  for (const [name, rail] of Object.entries(rails)) {
    const v = rail.via, out = []; let len = 0;
    for (let i = 0; i < v.length - 1; i++) for (let j = 0; j < 12; j++) {
      const a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(v.length - 1, i + 2)], t = j / 12;
      out.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
    out.push(v[v.length - 1]);
    rail.name = name; rail.pts = out.map((p, i) => { if (i) len += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); return [...p, len]; });
    rail.len = len; rail.crest = rail.pts.reduce((m, p) => (p[2] > m[2] ? p : m))[3];
  }
  // where one rail runs into another
  for (const L of Object.values(rails)) if (L.joins) L.at = near(rails[L.joins], L.via[L.via.length - 1]);
}
const near = (rail, [x, y]) => rail.pts.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m))[3];
function onRail(rail, s) {
  const P = rail.pts; let i = 1; while (i < P.length - 1 && P[i][3] < s) i++;
  const a = P[i - 1], b = P[i], l = b[3] - a[3], k = (s - a[3]) / l;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, h: a[2] + (b[2] - a[2]) * k, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, dh: (b[2] - a[2]) / l };
}

/* Every solid thing is a line with a thickness, or a circle.
   e: bounce, mu: grip, on: what to do on contact. */
class Solids {
  constructor() { this.list = []; }
  line(a, b, o) {
    const dx = b[0] - a[0], dy = b[1] - a[1], s = { ax: a[0], ay: a[1], dx, dy, l2: dx * dx + dy * dy, r: 0, e: .35, mu: .08, live: true, ...o,
      x0: Math.min(a[0], b[0]) - 40, x1: Math.max(a[0], b[0]) + 40, y0: Math.min(a[1], b[1]) - 40, y1: Math.max(a[1], b[1]) + 40 };
    this.list.push(s); return s;
  }
  poly(pts, o, close) {
    for (let i = 1; i < pts.length; i++) this.line(pts[i - 1], pts[i], o);
    if (close) this.line(pts[pts.length - 1], pts[0], o);
  }
  post(x, y, r, o) { const s = { circle: true, ax: x, ay: y, r, e: .7, mu: .1, live: true, ...o, x0: x - r - 40, x1: x + r + 40, y0: y - r - 40, y1: y + r + 40 }; this.list.push(s); return s; }
  // one-way gate: n points at the side that is blocked
  gate(g, sx, id, e = .4) { const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], l = Math.hypot(dx, dy); this.line(g.a, g.b, { r: 1, e, gate: true, nx: sx * dy / l, ny: -sx * dx / l, id }); }
  frame(T) {
    this.poly([[14, 1120], [14, 275]], { e: .4 });
    this.poly(T.arch, { e: .25, mu: .01 });
    this.poly([[536, 275], [536, 1120]], { e: .3 });
    this.line([T.laneWall.x, T.laneWall.y0], [T.laneWall.x, T.laneWall.y1], { r: 3, e: .35 });
    this.line([498, 1013.5], [536, 1013.5], { e: .12, mu: 0 });              // plunger tip
  }
  lower(T) {
    for (const g of [T.guideL, T.guideR]) { this.poly(g, { r: 3, e: .25 }); this.post(g[0][0], g[0][1], 6); }
    // the two sides of each slingshot that do not kick, then the one that does
    for (const [i, t] of [T.slingL, T.slingR].entries()) {
      this.line(t[0], t[1], { r: 5, e: .45 }); this.line(t[1], t[2], { r: 5, e: .45 });
      this.line(t[0], t[2], { r: 5, e: .6, on: 'sling', i });
    }
  }
}

/* ---------- the game ---------- */

class Game {
  constructor(T, solids, rand = Math.random) {
    this.T = T; this.rand = rand; this.solids = solids;
    this.flippers = T.flippers.map(f => ({ ...f, th: f.rest, om: 0, on: false }));
    this.balls = []; this.events = []; this.jobs = [];
    this.t = 0; this.state = 'attract'; this.score = 0; this.ball = 0;
    this.pulling = false; this.pull = 0; this.spin = { a: 0, w: 0, acc: 0 };
    this.words = { warn: 'Careful', save: 'Ball saved', pin: 'Safety pin', pins: 'Safety pins set', replay: 'Extra ball' }; this.replayAt = Infinity;
  }

  // x, y: where the ball was when it happened, for stereo sound and sparks
  emit(type, d) { const c = this.cur; this.events.push({ type, x: c ? c.x : CX, y: c ? c.y : 600, ...d }); }
  say(text, hold = 2) { this.emit('say', { text, hold }); }
  after(s, fn) { this.jobs.push({ t: this.t + s, fn }); }
  take() { const e = this.events; this.events = []; return e; }

  // what each table fills in
  ready() {}                    // a new ball is about to be served
  tick() {}                     // once every step
  hit() {}                      // the ball struck something with a rule
  field() { return false; }     // somewhere gravity is not the usual
  rampMade() {} railTick() { return false; } gatePassed() {} rolled() {} spun() {} capture() {} played() {} flipped() {} multiballOver() {}
  factor() { return 1; }

  resetPlayer() { this.pins = [true, true]; this.score = 0; this.replayed = false; this.extraBalls = 0; }
  resetBall() {
    this.bonus = 1; this.mult = 0; this.multiball = false; this.saveT = 0; this.queue = 0;
    this.tilted = false; this.tiltMeter = 0; this.warnings = 0; this.launched = false;
  }
  start() {
    this.jobs = []; this.balls = []; this.resetPlayer();
    this.state = 'play'; this.ball = 1;
    this.emit('start'); this.newBall();
  }
  newBall() {
    this.resetBall(); this.ready();
    this.addBall(false);
    this.emit('ball', { n: this.ball });
    this.say(`Ball ${this.ball}`, 3);
  }
  addBall(auto) {
    this.balls.push({ x: HOME.x, y: HOME.y - 6, vx: 0, vy: 0, auto, wait: .7, idle: 0, pass: 0, inside: {} });
    this.emit('feed');
  }

  /* ----- the safety pins: one at the end of each outlane. It shoots the ball back up, once, until the table sets it again ----- */
  pinned(b) {
    const i = b.x < CX ? 0 : 1; if (this.tilted || !this.pins[i] || b.vy < 0) return;
    if (this.saveT <= 0) this.pins[i] = false;             // while the ball is safe anyway it costs nothing
    b.x = i ? mx(PIN.x) : PIN.x; b.y = PIN.y; b.vx = (i ? -1 : 1) * this.rand() * 14; b.vy = -((this.T.pins || PIN.v)[i] + this.rand() * 180) * LIFT; b.slings = 0;
    this.emit('pin', { i, left: this.pins[i] }); this.say(this.words.pin, 1.8); this.pinUsed(i);
  }
  pinUsed() {}
  setPins() { const all = this.pins.every(Boolean); this.pins = [true, true]; this.emit('pinsSet'); if (all) this.add(10000); this.say(all ? 'Pins 10,000' : this.words.pins, 2.5); }

  /* ----- player input ----- */
  flip(side, on) {
    const own = this.flippers.filter(f => f.side === side);
    if (own[0].on === on) return;
    for (const f of own) f.on = on;
    if (this.state !== 'play' || this.tilted) return;
    this.emit(on ? 'flip' : 'unflip', { i: side, x: own[0].x, y: own[0].y });
    if (on) this.flipped(side);
  }
  // a hand on the knob: c is how far it is pulled out, 0 to 1
  drawPull(c) {
    if (this.state !== 'play') return; this.pulling = this.byHand = true; c = Math.max(0, Math.min(1, c));
    if (Math.floor(c * 9) !== Math.floor(this.pull * 9)) this.emit('draw', { c, x: HOME.x, y: 1080 }); this.pull = c;
  }
  setPull(on) {
    if (on) { this.pulling = this.state === 'play'; this.byHand = false; return; }
    if (!this.pulling) return;
    this.pulling = false;
    const b = this.laneBall(), c = this.pull;
    this.emit('plunge', { c });
    if (b && c > .03) b.vy = -(700 + 1500 * c) * LIFT;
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
      if (this.warnings < 3) { this.say(this.words.warn); this.emit('warn'); }
      else {
        this.tilted = true; this.saveT = 0; this.queue = 0; this.multiball = false;
        this.say('Tilt', 4); this.emit('tilt');
      }
    }
  }

  /* ----- scoring ----- */
  add(n) {
    if (this.tilted || this.state === 'over') return;
    n *= this.factor(); this.score += n;
    if (n >= 1000) this.emit('score', { n });
    if (!this.replayed && this.score >= this.replayAt) {
      this.replayed = true; this.extraBalls++;
      this.emit('knock'); this.say(this.words.replay, 3);
    }
  }
  addBonus(n = 1) { this.bonus = Math.min(19, this.bonus + n); }

  // balls still being played: not the ones waiting in a lock
  live() { return this.balls.filter(b => !b.locked).length; }
  drained(b) {
    this.balls.splice(this.balls.indexOf(b), 1);
    this.emit('drain');
    if (this.state !== 'play') return;
    if (!this.tilted && this.saveT > 0) {
      this.queue++;
      this.say(this.words.save, 2); this.emit('saved');
      return;
    }
    if (this.multiball && this.live() + this.queue <= 1) this.multiballOver();
    if (this.live() + this.queue === 0) this.endBall();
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
    this.moveFlippers(); this.tick();
    if (this.pulling && !this.byHand) this.pull = Math.min(1, this.pull + DT / 1.1);
    this.tiltMeter = Math.max(0, this.tiltMeter - DT * .7);
    if (this.saveT > 0 && this.launched) this.saveT = Math.max(0, this.saveT - DT);
    if (this.queue > 0 && this.state === 'play' && !this.balls.some(b => b.x > 498 && b.y > 200)) { this.queue--; this.addBall(true); }
    const S = this.T.spinner; this.cur = { x: (S.x0 + S.x1) / 2, y: S.y }; this.moveSpinner(); this.cur = null;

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
    for (const f of this.flippers) {
      const up = f.on && this.state === 'play' && !this.tilted;
      f.om += (up ? -2600 : 700) * DT;
      f.om = Math.max(-25, Math.min(13, f.om));
      f.th += f.om * DT;
      if (f.th <= f.up) { f.th = f.up; if (f.om < 0) f.om = 0; }
      if (f.th >= f.rest) { f.th = f.rest; if (f.om > 0) f.om = 0; }
    }
  }

  moveSpinner() {
    const s = this.spin;
    if (Math.abs(s.w) < .5) { s.w = 0; return; }
    s.a += s.w * DT; s.acc += Math.abs(s.w) * DT; s.w *= 1 - 1.5 * DT;
    if (s.acc > Math.PI) { s.acc -= Math.PI; this.spun(); }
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
    if (!this.field(b)) b.vy += GRAVITY * DT;
    if (b.held) return;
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
        if ((b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny < 0) { b.pass = s.id; this.emit('gate', { id: s.id }); this.gatePassed(b, s.id); continue; }
      }
      if (d >= reach || d === 0) continue;
      nx /= d; ny /= d;
      const v = this.bounce(b, nx, ny, reach - d, s.e * DEAD, s.mu, 0, 0);
      if (s.gate) b.gated = true;
      if (v > 60 && !s.on) this.emit('knockWall', { v });
      if (!s.on) continue;
      if (s.on === 'bumper' && !this.tilted) { this.kick(b, nx, ny, 690); this.scatter(b, .3); b.slings = 0; }
      if (s.on === 'sling') {
        if (v < 70 || this.tilted) continue;
        // it tires, so the ball cannot rally between the two for ever
        b.slings = (b.slings || 0) + 1;
        this.kick(b, nx, ny, Math.max(210, 565 - 45 * b.slings));
        this.scatter(b, .5);
      }
      if (v > 0 && !this.tilted) { this.hit(s, b, v); b.last = s; b.lastT = this.t; }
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
      if (b.wait <= 0) { b.auto = false; b.vy = -(1850 + this.rand() * 350) * LIFT; this.emit('plunge', { c: 1 }); }
    }
  }

  /* On a rail the ball only runs back and forth along the line.
     kicker: a coil fires it up, so it cannot come back. joins: runs on into another rail. loose: leaves it at full speed. */
  moveRail(b) {
    const w = b.rail, L = w.on, p = onRail(L, w.s), up = L.kicker ? 0 : 1700 * p.dh, was = w.s;
    w.v += (GRAVITY * p.dy - up - w.v * (w.v > 620 && w.made ? 2.4 : .2)) * DT;
    if (w.made && w.v < 240) w.v += 900 * DT;
    // two balls on the same rail push each other along
    for (const o of this.balls) if (o !== b && o.rail && !o.held && o.rail.on === L && o.rail.s > w.s && o.rail.s - w.s < 2 * R) { if (w.v > o.rail.v) { const t = w.v; w.v = o.rail.v; o.rail.v = t; this.emit('clack', { v: 200 }); } w.s = o.rail.s - 2 * R; }
    w.s += w.v * DT; if (this.railTick(b, w, L, was)) return;
    const q = onRail(L, Math.max(0, Math.min(L.len, w.s)));
    b.x = q.x; b.y = q.y; b.h = Math.max(0, q.h); b.vx = q.dx * w.v; b.vy = q.dy * w.v;
    if (!w.made && w.s > L.crest) { w.made = true; this.rampMade(L.name, b); }
    if (w.s <= 0) {
      if (L.kicker) { w.s = 1; w.v = L.kicker; return; }
      b.rail = null; b.h = 0; b.y = L.mouth + 3; b.vy = Math.max(60, -w.v); b.vx = (this.rand() - .5) * 40; this.emit('rampFail', { name: L.name });
    } else if (w.s >= L.len) {
      if (L.joins) { w.on = this.T.rails[L.joins]; w.s = L.at; return; }
      b.rail = null; if (L.loose) { b.h = 0; return; }
      b.vx = 0; b.vy = Math.min(260, w.v * .5); this.emit('railEnd');
    }
  }

  kick(b, nx, ny, want) {
    const vn = b.vx * nx + b.vy * ny;
    if (vn < want) { b.vx += nx * (want - vn); b.vy += ny * (want - vn); }
  }

  // a real kicker is never twice the same: without this a ball can circle between three bumpers for ever
  scatter(b, k) { const a = (this.rand() - .5) * k, c = Math.cos(a), q = Math.sin(a); [b.vx, b.vy] = [b.vx * c - b.vy * q, b.vx * q + b.vy * c]; }

  hitFlippers(b) {
    for (const f of this.flippers) {
      if (b.y < f.y - 80 || b.y > f.y + 80) continue;
      const cx = Math.cos(f.th) * f.sign, cy = Math.sin(f.th);
      const k = Math.max(0, Math.min(1, ((b.x - f.x) * cx + (b.y - f.y) * cy) / f.len));
      const px = f.x + cx * f.len * k, py = f.y + cy * f.len * k, r = f.r1 + (f.r2 - f.r1) * k;
      let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny);
      if (d >= R + r || d === 0) continue;
      nx /= d; ny /= d;
      const w = f.om * f.sign, qx = px + nx * r - f.x, qy = py + ny * r - f.y;
      const v = this.bounce(b, nx, ny, R + r - d, f.om < 0 ? .12 : .3, .12, -w * qy, w * qx);
      b.slings = 0;
      if (v > 120) this.emit('rubber', { v });
    }
  }

  enter(b, id, inside) { const was = b.inside[id]; b.inside[id] = inside; return inside && !was; }

  // things the ball rolls over or falls into
  sensors(b, ox, oy) {
    const T = this.T;
    if (!this.launched && b.x < 470) { this.launched = true; if (!this.tilted && this.saveT <= 0) this.saveT = 10; this.emit('inPlay'); }

    for (const M of T.ramps) if (oy >= M.mouth && b.y < M.mouth && b.x > M.x0 && b.x < M.x1) {
      b.rail = { on: M, s: 4, v: Math.hypot(b.vx * .5, b.vy), made: false }; b.pass = 0; this.emit('rampIn', { v: b.rail.v, name: M.name }); return;
    }

    const S = T.spinner;
    if (b.x < S.x1 && (oy - S.y) * (b.y - S.y) < 0) {
      this.spin.w = Math.sign(b.vy) * Math.min(60, Math.max(8, Math.abs(b.vy) * .042)); this.played();
    }
    if (oy < PIN.y && b.y >= PIN.y && (b.x < 58 || (b.x > mx(58) && b.x < 495))) this.pinned(b);
    if (b.y > 780 && b.y < 900) {
      const row = Math.abs(b.y - 815) < 9;
      T.rolls.forEach(([x, kind, i]) => { if (this.enter(b, kind + i, row && Math.abs(b.x - x) < 20) && !this.tilted) this.rolled(kind, i, b); });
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
}

const api = { W, H, R, CX, DT, HOME, PIN, BALLS, MULTS, LOWER, Game, Solids, arc, mx, mirror, split, layRails, onRail, near };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
