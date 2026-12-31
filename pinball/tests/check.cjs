/* Plays the table without a screen: node pinball/tests/check.cjs [games] [seed] [-v]
   A simple bot flips when the ball reaches a flipper. Fails if a ball leaves the table,
   gets stuck, or if any shot on the table cannot be made. */
const { Game, TABLE: T } = require('../js/comet/sim.js');
const N = +process.argv[2] || 30;
let seed = +process.argv[3] || 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fail = [], ok = (c, m) => { if (!c && !fail.includes(m)) fail.push(m); };
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

// 1. the plunger: a weak pull comes back, a normal one always gets on to the table
for (const c of [.05, .2, .5, .6, .7, .8, .9, 1]) {
  const g = new Game(rand); g.start();
  for (let i = 0; i < 600; i++) g.step();
  g.setPull(true); g.pull = c; g.setPull(false);
  for (let i = 0; i < 4000 && !g.launched; i++) g.step();
  if (c >= .6) ok(g.launched, `plunger at ${c} does not reach the table`);
  if (c <= .2) ok(!g.launched && g.laneBall(), `plunger at ${c} should roll back`);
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

// 2. a ball can be caught and held on a raised flipper
{
  const g = new Game(rand); g.start(); g.launched = true; g.flip(0, true);
  Object.assign(g.balls[0], { x: 120, y: 860, vx: 60, vy: 60, auto: false });
  for (let i = 0; i < 4000; i++) g.step();
  const b = g.balls[0];
  ok(b && b.y < 940 && Math.hypot(b.vx, b.vy) < 20, 'ball does not rest on a raised flipper');
}

// a ball that rolls off the target bank into the side of the canyon ramp must come down where a raised flipper can catch it
for (let n = 0; n < 60; n++) {
  const g = new Game(rand); g.start(); g.launched = true; g.saveT = 0; g.flip(1, true);
  Object.assign(g.balls[0], { x: 255 + rand() * 15, y: 376 + rand() * 4, vx: 240 + rand() * 90, vy: 80 + rand() * 80, auto: false });
  for (let i = 0; i < 6000; i++) g.step();
  const b = g.balls[0]; ok(b && b.x > 280 && b.y < 960 && Math.hypot(b.vx, b.vy) < 40, 'a ball off the side of the canyon ramp cannot be caught');
}

// 3. aim: roll a ball down each inlane and flip at every moment; which shots exist?
const shots = {};
for (const side of [0, 1]) for (let d = 0; d < 700; d += 2) {
  const g = new Game(rand); g.start(); g.launched = true; g.saveT = 0; g.spin.w = 0; g.spinLit = 0;
  Object.assign(g.balls[0], { x: side ? 2 * T.CX - 82 : 82, y: 850, vx: 0, vy: 120 });
  for (let i = 0; i < 250 + d; i++) g.step();
  const b = g.balls[0], f = g.flippers[side], at = b && (b.x - f.x) * f.sign;
  if (!b || at < 5 || at > 95) continue;
  g.take(); g.flip(side, true);
  let first = 'nothing';
  for (let i = 0; i < 1500 && first === 'nothing'; i++) {
    g.step();
    const e = g.take().find(e => ['bumper', 'drop', 'stand', 'spin', 'saucer', 'lane', 'ramp', 'rampFail'].includes(e.type));
    if (e) first = e.type === 'stand' && e.i === 3 ? 'spinTarget' : e.type === 'ramp' ? e.name : e.type;
  }
  const k = (side ? 'right ' : 'left ') + first; shots[k] = (shots[k] || 0) + 1;
}
for (const k of ['left drop', 'left saucer', 'left stand', 'left canyon', 'right comet', 'right drop', 'right spin', 'right spinTarget']) ok(shots[k] > 1, `no such shot: ${k}`);

// 4. Stampede: bank, lasso, three balls, jackpot, and back to one
{
  const g = new Game(rand); g.start(); g.launched = true;
  const lasso = () => { const b = g.balls.find(b => !b.held); Object.assign(b, { x: T.saucer.x, y: T.saucer.y + 4, vx: 0, vy: 0, auto: false }); for (let i = 0; i < 60; i++) g.step(); };
  g.dropSolids.forEach(s => g.hit(s, g.balls[0], 500));
  ok(g.stampedeLit, 'the bank does not light Stampede'); lasso();
  ok(g.multiball, 'the lasso does not start Stampede');
  let most = 0; for (let i = 0; i < 6000; i++) { g.step(); most = Math.max(most, g.balls.length); }
  ok(most === 3, `Stampede has ${most} balls`);
  const before = g.score; if (!g.balls.some(b => b.held)) lasso(); ok(g.score >= before + 50000 || g.multiball === false, 'no jackpot');
  for (let i = 0; i < 90000 && g.multiball; i++) g.step();
  ok(!g.multiball, 'Stampede never ends');
}

// 5. the other adventures, and High noon at the end of them
{
  const g = new Game(rand); g.start(); g.launched = true; const run = n => { for (let i = 0; i < n; i++) g.step(); };
  const b = g.balls[0], park = () => Object.assign(b, { x: 30, y: 700, vx: 0, vy: 0, auto: false, held: true });
  Object.assign(b, { x: 363, y: 470, vx: 0, vy: -500, auto: false }); run(900);
  ok(!b.rail && g.ramps === 0, 'a weak ramp shot should roll back');
  Object.assign(b, { x: 363, y: 470, vx: 0, vy: -1500 }); run(120); ok(b.rail, 'no way on to the ramp'); let n = 0; while (b.rail && n++ < 5000) g.step();
  ok(g.ramps === 1 && b.x > 400 && b.y > 740, `the ramp should end in the right inlane, not ${b.x | 0},${b.y | 0}`);
  Object.assign(b, { x: 260, y: 505, vx: 0, vy: -1500 }); n = 0; run(100); ok(b.rail, 'no way on to the comet trail'); while (b.rail && n++ < 5000) g.step();
  ok(b.x < 100 && b.y > 740 && g.lanes.filter(Boolean).length === 1, `the comet trail should end in the left inlane with a letter, not ${b.x | 0},${b.y | 0}`);
  Object.assign(b, { held: true, x: T.saucer.x, y: T.saucer.y }); b.held = false; g.capture(b); n = 0; run(1000); ok(b.rail, 'the lasso kicker does not fire'); while (b.rail && n++ < 6000) g.step(); ok(b.x < 100 && b.y > 740, 'the kicker rail should end in the left inlane');
  park(); g.rampMade('canyon'); g.rampMade('canyon'); ok(g.bull.up, 'three ramps do not wake the bull'); run(600); ok(g.bullSolid.live, 'the bull is not solid');
  for (let i = 0; i < 5; i++) { g.bullHit(); run(200); } ok(g.done.bull && !g.bull.up, 'the bull cannot be tamed');
  g.shower(6); run(3000); ok(g.meteors.length > 0, 'no meteors'); { const m = g.meteors.find(m => m.t > .8), n = g.score; Object.assign(b, { x: m.x, y: m.y }); run(2); ok(g.score >= n + 3000, 'a meteor stone cannot be picked up'); park(); } run(5000); ok(g.done.meteor, 'the shower never ends');
  g.finish('stampede'); ok(g.noonLit, 'High noon does not light'); b.held = false; g.capture(b); ok(g.noon, 'High noon does not start'); run(5000);
  ok(g.balls.length === 3 && g.bull.up && g.meteorT > 0, 'High noon is missing something');
}

// 6. whole games
const seen = {}, scores = [], times = [], stuck = [];
for (let n = 0; n < N; n++) {
  const g = new Game(rand); g.start();
  let t = 0, aim = [0, 0], hold = [0, 0];
  while (g.state !== 'over' && t < 6e5) {
    t++;
    if (g.laneBall() && !g.pulling && !g.laneBall().auto && g.state === 'play') { g.setPull(true); aim[0] = .55 + rand() * .45; }
    if (g.pulling && g.pull >= aim[0]) g.setPull(false);
    for (const i of [0, 1]) {
      if (hold[i] > 0) { if (--hold[i] === 0) g.flip(i, false); continue; }
      const f = g.flippers[i];
      if (g.balls.some(b => { const d = (b.x - f.x) * f.sign; return d > 22 + rand() * 40 && d < 88 && b.y > 905 && b.y < 975 && b.vy > -50; }) && rand() < .03) { g.flip(i, true); hold[i] = 180; }
    }
    g.step();
    for (const b of g.balls) {
      ok(b.x > 0 && b.x < T.W && b.y > 0 && isFinite(b.x + b.y), `ball left the table near ${b.x | 0},${b.y | 0}`);
      if (b.idle > 1.99) stuck.push([b.x | 0, b.y | 0].join());
    }
    for (const e of g.take()) seen[e.type] = (seen[e.type] || 0) + 1, e.type === 'say' && (seen['"' + e.text + '"'] = (seen['"' + e.text + '"'] || 0) + 1);
  }
  ok(g.state === 'over', `game ${n} never ended: ${g.state}, balls ${JSON.stringify(g.balls)}, queue ${g.queue}, pull ${g.pull}`); scores.push(g.score); times.push(t / 1000);
}
for (const k of ['bumper', 'sling', 'drop', 'stand', 'spin', 'lane', 'saucer', 'saved', 'gate', 'award', 'ramp', 'combo'])
  ok(seen[k], `no ${k} in ${N} games`);
ok(stuck.length < N / 4, `ball stuck too often: ${stuck.length} times, e.g. ${stuck.slice(0, 5).join(' / ')}`);

if (process.argv.includes('-v')) console.log(shots, seen, 'stuck', stuck.slice(0, 20));
console.log(`${N} games: median score ${median(scores)}, top ${Math.max(...scores)}, median length ${median(times).toFixed(0)}s, stuck ${stuck.length}`);
if (fail.length) { console.error('FAIL\n- ' + fail.join('\n- ')); process.exit(1); }
console.log('ok');
