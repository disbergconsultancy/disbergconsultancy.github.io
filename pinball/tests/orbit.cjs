/* Plays Orbit Breaker without a screen: node pinball/tests/orbit.cjs [games] [seed] [-v]
   Shoots every shot, walks through every rule by rolling real balls at it, then lets a simple bot play whole games.
   Fails if a rule does not pay out, a shot cannot be made, or a ball leaves the table or gets stuck. */
const { Game, TABLE: T, MISSIONS } = require('../js/orbit/sim.js');
const N = +process.argv[2] || 20;
let seed = +process.argv[3] || 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fail = [], ok = (c, m) => { if (!c && !fail.includes(m)) fail.push(m); }, median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

const fresh = () => { const g = new Game(rand); g.start(); g.launched = true; g.skill = false; g.saveT = 0; g.balls[0].auto = false; return g; };
// roll a ball at something and collect what happens
const run = (g, ms, until) => { const seen = []; for (let i = 0; i < ms; i++) { g.step(); for (const e of g.take()) seen.push(e); if (until && until(seen)) break; } return seen; };
const has = (l, t) => l.some(e => e.type === t);
const free = g => g.balls.find(b => !b.locked && !b.held && !b.gone);
const roll = (g, x, y, vx, vy) => Object.assign(free(g), { x, y, vx, vy, rail: null });
const lockShot = g => roll(g, 93, 460, 0, -1300), rampShot = g => roll(g, 378, 460, 0, -1300), dockShot = g => roll(g, 431, 460, 0, -400), orbitShot = g => roll(g, 39, 470, 0, -1500);
const waitFree = g => run(g, 9000, () => free(g) && !g.laneBall());

// 1. the plunger: a half pull is the skill shot, a weak one comes back
for (const c of [.1, .5, .7, 1]) {
  const g = new Game(rand); g.start(); run(g, 600); g.setPull(true); g.pull = c; g.setPull(false); const l = run(g, 6000, l => has(l, 'swallow'));
  if (c === .1) ok(!g.launched, 'a weak pull should roll back'); else ok(g.launched, `plunger at ${c} does not reach the table`);
  if (c === .5) ok(has(l, 'swallow') && g.score >= 25000, 'a half pull does not make the skill shot');
}

// the safety pins: one shot each, free while the ball is saved anyway, and they can be earned back
for (const i of [0, 1]) {
  const g = new Game(rand); g.start(); g.launched = true; g.skill = false; g.balls[0].auto = false;
  const lose = () => { const b = g.balls[0]; Object.assign(b, { x: i ? 470 : 36, y: 840, vx: 0, vy: 500, rail: null }); g.take(); for (let k = 0; k < 60; k++) g.step(); return g.take().some(e => e.type === 'pin') && b.vy < 0; };
  g.saveT = 5; ok(lose() && g.pins[i], 'a pin is used up while the ball is still safe'); g.saveT = 0;
  ok(lose() && !g.pins[i] && g.pins[1 - i], 'a pin does not shoot the ball back once'); ok(!lose(), 'a pin works twice'); g.setPins(); ok(g.pins[i] && lose(), 'a pin cannot be earned back');
}
// pulling the plunger by hand: it stays where you hold it, and letting go near the start does nothing
{
  const g = new Game(rand); g.start(); for (let i = 0; i < 600; i++) g.step(); g.drawPull(.4); for (let i = 0; i < 500; i++) g.step(); ok(g.pull === .4, 'the plunger creeps while you hold it');
  g.drawPull(0); g.setPull(false); for (let i = 0; i < 500; i++) g.step(); ok(g.laneBall() && !g.launched && Math.abs(g.laneBall().vy) < 30, 'the ball leaves without a pull');
  g.drawPull(3); ok(g.pull === 1, 'the plunger can be pulled too far'); g.setPull(false); for (let i = 0; i < 4000 && !g.launched; i++) g.step(); ok(g.launched, 'a full pull by hand does not launch');
}

// 2. which shots exist from each flipper, and from the third one high on the right?
const shots = {}, name = e => (e.type === 'ramp' ? e.name : e.type === 'drop' ? (e.i < 3 ? 'left targets' : 'right targets') : ['orbit', 'dock', 'bumper', 'lock'].includes(e.type) ? e.type : '');
const first = g => { for (let i = 0; i < 1800; i++) { g.step(); for (const e of g.take()) if (name(e)) return name(e); } return ''; };
for (const side of [0, 1]) for (let d = 0; d < 700; d += 2) {
  const g = fresh(), b = g.balls[0], f = g.flippers[side]; Object.assign(b, { x: side ? 424 : 82, y: 850, vx: 0, vy: 120 }); for (let i = 0; i < 250 + d; i++) g.step(); const at = (b.x - f.x) * f.sign; if (at < 5 || at > 95) continue; g.take(); g.flip(side, true); const n = first(g); if (n) shots[n] = (shots[n] || 0) + 1;
}
for (let d = 0; d < 700; d += 4) { const g = fresh(), b = g.balls[0]; Object.assign(b, { x: 472, y: 380, vx: 0, vy: 200 }); for (let i = 0; i < d; i++) g.step(); if (b.y > 600) break; g.take(); g.flip(1, true); const n = first(g); if (n) shots['upper: ' + n] = (shots['upper: ' + n] || 0) + 1; }
for (const n of ['lock', 'assist', 'orbit', 'dock', 'left targets', 'right targets', 'bumper', 'upper: assist', 'upper: dock']) ok(shots[n], `no way to shoot: ${n}`);

// 3. three locked balls start multiball; ramp for the jackpot, black hole for the super
{
  const g = fresh(); for (let n = 1; n <= 3; n++) { g.lockLit = true; lockShot(g); const l = run(g, 4000, l => has(l, 'lock')); ok(has(l, 'lock') && g.balls.filter(b => b.locked).length === n, `ball ${n} does not lock`); if (n < 3) { run(g, 4000, () => g.laneBall()); ok(g.laneBall(), 'no new ball after a lock'); g.balls.forEach(b => { b.auto = false; }); g.launched = true; } }
  ok(g.multiball, 'three locked balls do not start multiball'); g.saveT = 60; run(g, 4500, () => g.live() === 3); ok(g.live() === 3, 'multiball does not release three balls');
  rampShot(g); const l = run(g, 5000, l => has(l, 'jackpot')); ok(has(l, 'jackpot'), 'no jackpot on the ramp'); g.superLit = true; run(g, 1500, () => free(g)); const s = g.score; roll(g, 275, 105, 300, 0); const m = run(g, 5000, l => has(l, 'superjackpot')); ok(has(m, 'superjackpot') && g.score - s >= 150000, 'no super jackpot in the black hole');
}
// a locked ball is still there on the next turn
{ const g = fresh(); g.lockLit = true; lockShot(g); run(g, 4000, l => has(l, 'lock')); run(g, 4000, () => g.laneBall()); const b = g.laneBall(); g.launched = true; b.auto = false; Object.assign(b, { x: 253, y: 1000, vx: 0, vy: 500 }); g.saveT = 0; run(g, 12000, l => has(l, 'ball')); ok(g.balls.filter(b => b.locked).length === 1, 'a locked ball is lost between turns'); }

// 4. two ramps open the black hole, the third one drops in and pays
{ const g = fresh(); g.open = 0; g.assists = 0; for (let i = 0; i < 2; i++) { rampShot(g); const l = run(g, 5000, l => has(l, 'ramp')); ok(has(l, 'ramp') && !has(l, 'fork'), 'a ramp shot is not counted'); run(g, 6000, () => !free(g).rail); }
  ok(g.open, 'two ramps do not open the black hole'); rampShot(g); const l = run(g, 9000, l => has(l, 'award')); ok(has(l, 'ramp') && has(l, 'fork') && has(l, 'swallow') && has(l, 'award'), 'the open black hole does not pay'); const m = run(g, 9000, l => has(l, 'launch')); ok(has(m, 'launch'), 'a swallowed ball does not come back'); const r = run(g, 6000, l => has(l, 'railEnd')); ok(has(r, 'railEnd'), 'the ball does not get round the rocket'); }

// 5. every mission can be finished by playing it, and three of them launch the rocket
{
  const g = fresh(); g.lockLit = false;
  for (const M of MISSIONS) {
    g.dockLit = true; waitFree(g); dockShot(g); let l = run(g, 3000, l => has(l, 'mission')); ok(has(l, 'mission') && g.mission && g.mission.id === M.id, `the dock does not start: ${M.id}`); run(g, 6000, l => has(l, 'railEnd'));
    let done = false; for (let i = 0; i < 60 && !done; i++) { if (!free(g)) waitFree(g); if (g.mission) g.mission.t = 30; g.saveT = 60; if (M.id === 'storm') roll(g, 250, 345, 0, -700); else if (M.id === 'assist') (i % 2 ? orbitShot : rampShot)(g); else { const f = T.faces[i % 6]; roll(g, f.x + f.nx * 40, f.y + f.ny * 40, -f.nx * 700, -f.ny * 700); } done = has(run(g, 2600, l => has(l, 'missionDone')), 'missionDone'); } ok(done, `mission cannot be finished: ${M.id}`);
  }
  ok(g.liftoffLit, 'three missions do not light liftoff'); waitFree(g); dockShot(g); const l = run(g, 3000, l => has(l, 'liftoff')); ok(has(l, 'liftoff') && g.breaker && g.factor() === 3, 'the dock does not launch the rocket'); run(g, 9000, () => g.live() === 3); ok(g.live() === 3, 'Orbit Breaker does not bring three balls');
}

// 6. the orbit raises the bonus
{ const g = fresh(), m = g.mult; orbitShot(g); const l = run(g, 5000, l => has(l, 'orbit')); ok(has(l, 'orbit') && g.mult === m + 1, 'the orbit does not raise the bonus'); }

// 7. whole games
const scores = [], times = [], stuck = [];
for (let n = 0; n < N; n++) {
  const g = new Game(rand); g.start(); let t = 0, aim = 0; const hold = [0, 0];
  while (g.state !== 'over' && t < 9e5) {
    t++; const lane = g.laneBall(); if (lane && !g.pulling && !lane.auto && g.state === 'play') { g.setPull(true); aim = .45 + rand() * .55; } if (g.pulling && g.pull >= aim) g.setPull(false);
    for (const i of [0, 1]) {
      if (hold[i] > 0) { if (--hold[i] === 0) g.flip(i, false); continue; }
      if (g.flippers.some(f => f.side === i && g.balls.some(b => { if (b.held || b.rail) return false; const d = (b.x - f.x) * f.sign; return d > 18 + rand() * 40 && d < f.len + 12 && b.y > f.y - 25 && b.y < f.y + 45 && b.vy > -50; })) && rand() < .03) { g.flip(i, true); hold[i] = 180; }
    }
    g.step(); g.take(); for (const b of g.balls) { ok(b.x > 0 && b.x < 540 && b.y > 0 && Number.isFinite(b.x + b.y + b.vx + b.vy), 'ball left the table'); if (b.idle > 1.99) stuck.push(`${b.x | 0},${b.y | 0}`); }
  }
  ok(g.state === 'over', 'a game never ends'); scores.push(g.score); times.push(t / 1000);
}
ok(stuck.length <= N / 5, `ball stuck ${stuck.length} times: ${stuck.slice(0, 6).join(' ')}`);
if (process.argv.includes('-v')) console.log(shots);
console.log(`${N} games: median ${median(scores)}, best ${Math.max(...scores)}, ${Math.round(median(times))} s each, ${stuck.length} stuck`);
if (fail.length) { console.log('FAIL\n  ' + fail.join('\n  ')); process.exit(1); } console.log('ok');
