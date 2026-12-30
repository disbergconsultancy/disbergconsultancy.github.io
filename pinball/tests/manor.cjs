/* Plays Midnight Manor without a screen: node pinball/tests/manor.cjs [games] [seed] [-v]
   Shoots every shot, walks through every rule by rolling real balls at it, then lets a simple bot play whole games.
   Fails if a rule does not pay out, a shot cannot be made, or a ball leaves the table or gets stuck. */
const { Game, TABLE: T, ROOMS } = require('../js/manor/sim.js');
const N = +process.argv[2] || 20;
let seed = +process.argv[3] || 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fail = [], ok = (c, m) => { if (!c && !fail.includes(m)) fail.push(m); }, median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

const fresh = () => { const g = new Game(rand); g.start(); g.launched = true; g.skill = -1; g.saveT = 0; g.balls[0].auto = false; return g; };
// roll a ball at something and collect what happens
const run = (g, ms, until) => { const seen = []; for (let i = 0; i < ms; i++) { g.step(); for (const e of g.take()) seen.push(e); if (until && until(seen)) break; } return seen; };
const has = (l, t) => l.some(e => e.type === t);
const free = g => g.balls.find(b => !b.locked && !b.held && !b.gone);
const roll = (g, x, y, vx, vy) => Object.assign(free(g), { x, y, vx, vy, rail: null });
const stairs = g => roll(g, 425, 460, 0, -1350), coffin = g => roll(g, 366, 465, 0, -900), orbit = g => roll(g, 39, 470, 0, -1500), door = g => roll(g, 268, 320, 0, -700), clock = g => roll(g, 306, 310, 330, -550), grave = (g, i) => { const f = T.faces[i]; return roll(g, f.x + f.nx * 40, f.y + f.ny * 40, -f.nx * 700, -f.ny * 700); };
const waitFree = g => { run(g, 9000, () => free(g) && !free(g).rail); if (!free(g)) throw new Error('no ball: ' + JSON.stringify({ state: g.state, t: g.t, balls: g.balls.map(b => [b.x | 0, b.y | 0, b.held, b.locked, b.indoors]), queue: g.queue, saveT: g.saveT, room: g.room, seance: !!g.seance })); };

// 1. the plunger: a weak pull comes back, and the skill shot is a matter of timing
let won = 0; const tries = 60;
for (let n = 0; n < tries; n++) {
  const c = .1 + n / tries * .9, g = new Game(rand); g.start(); run(g, 600 + n * 37); g.setPull(true); g.pull = c; g.setPull(false); const l = run(g, 6000, l => has(l, 'bumper'));
  if (c < .15) ok(!g.launched, 'a weak pull should roll back'); if (c > .5) ok(g.launched, `plunger at ${c.toFixed(2)} does not reach the table`); if (has(l, 'award')) won++;
}
ok(won > tries / 10 && won < tries / 2, `the skill shot is made ${won} times out of ${tries}`);

// the safety pins: one shot each, free while the ball is saved anyway, and they can be earned back
for (const i of [0, 1]) {
  const g = new Game(rand); g.start(); g.launched = true; g.skill = -1; g.balls[0].auto = false;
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

// 2. which shots exist from the two flippers?
const shots = {}, name = e => (e.type === 'rampIn' ? e.name : { knockDoor: 'door', drop: 'tombstone', orbit: 'orbit', clock: 'clock', bumper: 'pumpkin' }[e.type] || '');
const first = g => { for (let i = 0; i < 1800; i++) { g.step(); for (const e of g.take()) if (name(e)) return name(e); } return ''; };
for (const side of [0, 1]) for (let d = 0; d < 700; d += 2) {
  const g = fresh(), b = g.balls[0], f = g.flippers[side]; g.knocks = 9; Object.assign(b, { x: side ? 424 : 82, y: 850, vx: 0, vy: 120 }); for (let i = 0; i < 250 + d; i++) g.step(); const at = (b.x - f.x) * f.sign; if (at < 5 || at > 95) continue; g.take(); g.flip(side, true); const n = first(g); if (n) shots[n] = (shots[n] || 0) + 1;
}
for (const n of ['stairs', 'coffin', 'orbit', 'door', 'tombstone', 'clock', 'pumpkin']) ok(shots[n], `no way to shoot: ${n}`);

// 3. two balls rest in the coffin, a third wakes them; stairs for the jackpot, the house for the super
{
  const g = fresh(); for (let n = 1; n <= 2; n++) { g.lockLit = true; coffin(g); const l = run(g, 4000, l => has(l, 'lock')); ok(has(l, 'lock') && g.parked().length === n, `ball ${n} does not stay in the coffin`); run(g, 4000, () => g.laneBall()); ok(g.laneBall(), 'no new ball after a lock'); g.balls.forEach(b => { b.auto = false; }); g.launched = true; }
  coffin(g); const w = run(g, 4000, l => has(l, 'multiball')); ok(has(w, 'multiball') && g.multiball, 'the third ball does not wake the dead'); g.saveT = 60; run(g, 5000, () => g.balls.every(b => !b.locked)); ok(g.live() === 3 && g.parked().length === 0, 'the coffin does not give its balls back');
  run(g, 1500); g.balls.forEach((b, i) => { if (i) Object.assign(b, { x: 253, y: 700 + i * 60, vx: 0, vy: 0, rail: null }); }); stairs(g); const l = run(g, 5000, l => has(l, 'jackpot')); ok(has(l, 'jackpot') && g.jackpotLit, 'no jackpot on the stairs'); waitFree(g); const s = g.score; door(g); const m = run(g, 3000, l => has(l, 'superjackpot')); ok(has(m, 'superjackpot') && g.score - s >= 100000, 'no super jackpot in the house');
  g.saveT = 0; for (const b of [...g.balls].slice(1)) Object.assign(b, { held: false, indoors: false, rail: null, x: 253, y: 1050, vx: 0, vy: 900 }); run(g, 2000, l => has(l, 'calm')); ok(!g.multiball && g.state === 'play', 'multiball does not end');
}
// a ball in the coffin is still there on the next turn
{ const g = fresh(); g.lockLit = true; coffin(g); run(g, 4000, l => has(l, 'lock')); run(g, 4000, () => g.laneBall()); const b = g.laneBall(); g.launched = true; b.auto = false; Object.assign(b, { x: 253, y: 1000, vx: 0, vy: 500 }); g.saveT = 0; run(g, 12000, l => has(l, 'ball')); ok(g.parked().length === 1, 'a ball in the coffin is lost between turns'); }

// 4. the clock: target, orbit and stairs each bring midnight closer; then ghosts, double scores, and dawn
{
  const g = fresh(); for (const [n, f] of [['clock', clock], ['orbit', orbit], ['stairs', stairs]]) { const h = g.hour; waitFree(g); f(g); run(g, 5000, () => g.hour > h); ok(g.hour === h + 1, `the ${n} does not move the clock`); }
  g.saveT = 60; g.hour = 11; waitFree(g); clock(g); const l = run(g, 3000, l => has(l, 'midnight')); ok(has(l, 'midnight') && g.factor() === 2, 'no witching hour at midnight'); run(g, 3000, () => g.ghosts.filter(q => q.up && q.k === 1).length > 1); ok(g.ghosts.some(q => q.up), 'no ghosts at midnight');
  const i = g.ghosts.findIndex(q => q.up && q.k === 1), q = g.ghosts[i]; roll(g, q.x, q.y - 50, 0, 500); const m = run(g, 600, l => has(l, 'ghost')); ok(has(m, 'ghost'), 'a ball does not hit a ghost'); g.witching = .01; run(g, 1500); ok(g.factor() === 1 && g.hour < 12 && g.ghosts.every(q => !q.up), 'the witching hour never ends');
}

// 5. knock until the door opens; every room can be cleared by playing it; four of them open the door to thirteen o'clock
{
  const g = fresh(); g.lockLit = false; let n = 0; while (!g.open && n++ < 6) { waitFree(g); door(g); run(g, 900, l => has(l, 'knockDoor')); } ok(g.open && n === 2, `the door opens after ${n} knocks`);
  for (const M of ROOMS) {
    g.saveT = 60; if (!g.open) g.setDoor(true); waitFree(g); door(g); const l = run(g, 3000, l => has(l, 'room')); ok(has(l, 'room') && g.room && g.room.id === M.id, `the house does not lead to: ${M.id}`); ok(has(run(g, 4000, l => has(l, 'thrown')), 'thrown'), 'the house keeps the ball');
    let done = false; for (let i = 0; i < 70 && !done; i++) { waitFree(g); if (g.room) g.room.t = 30; g.saveT = 60; g.crystal = false; if (M.id === 'cellar') roll(g, 200, 235, -300, 60); else if (M.id === 'attic') (i % 2 ? orbit : stairs)(g); else if (M.id === 'crypt') grave(g, i % 3); else { const q = g.ghosts.find(q => q.up && q.k > .8); if (q) roll(g, q.x, q.y - 50, 0, 500); } done = has(run(g, 1600, l => has(l, 'roomDone')), 'roomDone'); } ok(done, `room cannot be cleared: ${M.id}`);
  }
  ok(g.finalLit && g.open, 'four rooms do not open the last door'); waitFree(g); door(g); const l = run(g, 3000, l => has(l, 'thirteen')); ok(has(l, 'thirteen') && g.thirteen && g.factor() === 3, 'it does not strike thirteen'); run(g, 9000, () => g.live() === 3); ok(g.live() === 3, 'thirteen o\'clock does not bring three balls');
}

// 6. the crystal ball holds a ball only when lit, and always lets go
{
  let fail6 = 0, luck = {}; for (let i = 0; i < 40; i++) { const g = fresh(); g.crystal = true; roll(g, 253 + (i % 5 - 2) * 8, 500, (i % 7 - 3) * 40, 300 + i * 15); const l = run(g, 4000, l => has(l, 'award') || has(l, 'knock')); if (!has(l, 'seance') || !(has(l, 'award'))) fail6++; const s = l.filter(e => e.type === 'say').pop(); if (s) luck[s.text] = 1; if (g.seance) fail6 += 9; }
  ok(fail6 < 8, `the crystal ball fails ${fail6} times out of 40`); ok(Object.keys(luck).length >= 5, 'the crystal ball always says the same'); const g = fresh(); g.crystal = false; roll(g, 253, 500, 0, 400); ok(!has(run(g, 900), 'seance'), 'an unlit crystal ball grabs the ball'); const h = fresh(); h.extraLit = h.crystal = true; roll(h, 253, 500, 0, 300); run(h, 3500, l => has(l, 'knock')); ok(h.extraBalls === 1, 'no extra ball in the crystal ball');
}

// 7. three tombstones open the coffin again, or set the pins
{ const g = fresh(); g.saveT = 60; g.lockLit = false; for (let i = 0; i < 3; i++) { waitFree(g); grave(g, i); run(g, 500); } ok(g.lockLit, 'R I P does not open the coffin'); run(g, 2000); g.pins = [false, false]; g.graves = 1; for (let i = 0; i < 3; i++) { waitFree(g); g.launched = true; grave(g, i); run(g, 500); } ok(g.pins.every(Boolean), 'R I P does not set the pins'); }

// 8. tilting with a ball in every awkward place never leaves the table hanging
for (const put of [g => coffin(g), g => door(g), g => { g.crystal = true; roll(g, 253, 560, 0, 200); }, g => roll(g, 172, 270, 0, 0), g => roll(g, 210, 120, 0, 0), g => roll(g, 120, 330, 0, 0)]) { const g = fresh(); g.setDoor(true); put(g); run(g, 500); g.tilted = true; g.multiball = false; run(g, 3000); if (g.laneBall()) { g.setPull(true); g.pull = 1; g.setPull(false); } const l = run(g, 25000, l => has(l, 'ball') || has(l, 'over')); ok(has(l, 'ball') || g.ball > 1, `after a tilt the ball never comes back: ${JSON.stringify(g.balls.map(b => [b.x | 0, b.y | 0, !!b.held, !!b.rail]))}`); }

// 9. whole games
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
