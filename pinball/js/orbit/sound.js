/* Orbit Breaker: a nineties sound board. Coils and steel as on any table, with synthesiser on top, and a driving night tune. */
Sound.kits.orbit = ({ thump, click, whoosh, growl, zap, chime, pluck, brush, pad, drum }) => {
const N = { a: 440, c: 523.25, d: 587.33, e: 659.25, g: 783.99, A: 880, C: 1046.5, E: 1318.5 };
const run = (keys, gap, vol, type = 'square') => [...keys].forEach((k, i) => { zap(N[k], N[k] * .998, gap * 1.7, vol, type, i * gap); zap(N[k] / 2, N[k] / 2, gap * 1.7, vol * .5, 'sawtooth', i * gap); });
const boom = (vol = 1) => { thump(70, .7, vol); click(180, .5, vol * .7); };
const S = {
  pin: () => { thump(120, .14, 1.2); click(900, .08, .9); click(2600, .06, .5, .02); zap(220, 1320, .28, .14, 'sawtooth'); }, pinsSet: () => { click(1200, .06, .6); click(1500, .06, .5, .09); run('eA', .08, .1); }, draw: e => click(700 + 900 * e.c, .03, .16),
  start: () => { run('aceA', .09, .12); boom(.6); whoosh(200, 2600, .8, .2); },
  feed: () => { thump(120, .08, .4); click(900, .05, .25); }, plunge: e => { thump(90, .12, .5 + .3 * e.c); click(500, .1, .35); zap(110, 330 + 500 * e.c, .5, .07, 'sawtooth'); },
  flip: () => { thump(150, .06, 1.2); click(2200, .03, .9); }, unflip: () => { thump(95, .05, .5); click(1200, .02, .35); },
  bumper: e => { thump(130, .11, .8); click(700, .05, .4); const k = 1 + Math.floor(Math.random() * 4) * .25; zap(880 * k, 160 * k, .16, e.lit ? .15 : .1); if (e.lit) click(320, .16, .4); },
  sling: () => { thump(170, .07, .6); click(1300, .04, .4); zap(1400, 500, .07, .07); },
  drop: () => { click(1900, .05, .6); thump(240, .05, .4); zap(N.e, N.A, .09, .1); }, bankUp: () => { thump(120, .12, .7); click(800, .08, .4); },
  spin: e => { click(3200, .02, .25); zap(e.lit ? N.A : N.a, e.lit ? N.E : N.c, .05, .06); }, roll: e => { click(2800, .02, .2); zap(e.kind === 'out' ? 300 : N.e, e.kind === 'out' ? 110 : N.g, .14, .09); },
  gate: () => click(3600, .03, .18), orbit: () => { run('egA', .06, .1); whoosh(400, 2400, .5, .2); },
  award: () => run('acegAC', .06, .11), bonus: () => zap(N.e, N.e, .05, .08), drain: () => { thump(80, .25, .5); zap(400, 60, .7, .1, 'sawtooth'); }, saved: () => run('eA', .09, .11),
  warn: () => { for (let i = 0; i < 3; i++) zap(880, 700, .14, .13, 'square', i * .2); }, tilt: () => { thump(60, .7, .9); zap(300, 40, 1.4, .2, 'sawtooth'); }, nudge: () => { thump(65, .12, .5); click(300, .08, .3); }, knock: () => { for (const t of [0, .2]) { thump(190, .09, .9, t); click(1500, .05, .8, t); } },
  rampIn: () => { click(900, .18, .3); thump(180, .12, .3); }, rampFail: () => thump(120, .15, .3), railEnd: () => { click(2600, .05, .5); click(1900, .06, .4, .06); thump(150, .06, .5); },
  ramp: () => { run('ceA', .06, .11); whoosh(500, 3200, .6, .24); }, combo: e => run('acegACE'.slice(0, 2 + Math.min(5, e.n)), .05, .12), fork: () => zap(1200, 200, .5, .08, 'sine'),
  swirl: () => { whoosh(1800, 240, 1.4, .2); zap(520, 90, 1.5, .1, 'sine'); }, swallow: () => { zap(240, 28, 1.5, .4, 'sine'); whoosh(900, 60, 1.1, .4); boom(.9); chime(1760, .05, .5); chime(1318.5, .05, .7); },
  open: () => { growl(70, 1.4, .3); run('aceA', .14, .09, 'sawtooth'); },
  dock: () => { thump(110, .12, .8); click(600, .12, .5); }, launch: () => { thump(140, .12, 1); click(420, .7, .6); whoosh(180, 1500, .8, .5); zap(70, 240, .7, .12, 'sawtooth'); },
  lock: e => { thump(120, .15, .9); click(1600, .06, .6); click(900, .08, .5, .12); run(['ae', 'cg', 'eA'][e.n - 1], .16, .14); }, eject: () => { thump(140, .1, .8); click(1000, .06, .4); whoosh(300, 1200, .3, .25); },
  mission: () => { run('aAeA', .1, .12); pulse(4); }, step: e => zap(N.a * (1 + e.n % 8 * .12), N.A * (1 + e.n % 8 * .12), .1, .11), missionDone: () => { run('aceAceAE', .075, .14); boom(.7); }, missionFail: () => run('eca', .16, .12, 'sawtooth'),
  multiball: () => { boom(1); for (let i = 0; i < 4; i++) { zap(330, 880, .26, .13, 'sawtooth', i * .36); zap(880, 330, .12, .09, 'sawtooth', .26 + i * .36); } },
  jackpot: () => { boom(.8); run('AEAEAE', .07, .14); }, superjackpot: () => { boom(1.1); run('acegACEACEAE', .075, .15); zap(60, 700, 1.1, .16, 'sawtooth'); whoosh(200, 4000, 1.2, .4); }, calm: () => run('ged', .16, .09),
  liftoff: () => { for (let i = 0; i < 3; i++) zap(N.a, N.a, .12, .16, 'square', i * .6); zap(N.A, N.A, .5, .16, 'square', 1.8); setBoom(); },
  over: () => run('AgecA'.slice(0, 4), .2, .11), clack: e => click(4200, .02, Math.min(.5, e.v / 1200)), knockWall: e => { click(1350, .025, Math.min(.22, e.v / 5000)); thump(125, .06, Math.min(.3, e.v / 3200)); }, rubber: e => thump(150, .05, Math.min(.25, e.v / 5000)),
};
function pulse(n) { for (let i = 0; i < n; i++) thump(55, .16, .7, i * .2); }
// the rocket: a long roar that grows and then leaves
function setBoom() { click(150, 3.6, 1.1, 1.5); click(420, 3, .7, 1.7); thump(48, 2.4, 1, 1.6); whoosh(90, 900, 3.6, .5); }

const BASS = [33, 29, 36, 31], UP = [[57, 60, 64, 69], [57, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67]], LEAD = [76, 0, 0, 74, 0, 0, 72, 0, 74, 0, 72, 0, 69, 0, 0, 0, 72, 0, 0, 74, 0, 0, 76, 0, 79, 0, 76, 0, 74, 0, 0, 0];
function beat(t, step, fast) {
  const len = fast ? .112 : .142, bar = (step >> 4) % 4, i = step % 16, c = UP[bar], part = (step >> 6) % 4;
  if (i % 4 === 0) { drum(t, 120, .16, part === 0 && !fast ? .45 : .75); if (i % 8 === 4) { brush(t, .16, 1400, .12); drum(t, 210, .08, .25); } }
  if (i % 2 === 0) brush(t, i % 4 === 2 ? .07 : .03, 6500, .04);
  if (i % 4 !== 0 || fast) pluck(BASS[bar] + (i % 8 === 6 ? 12 : 0), t, len * 1.4, .42, 'sawtooth', 620);
  if (part !== 0 || fast) pluck(c[(i * 3) % 4] + (i % 8 > 3 ? 12 : 0), t, .2, .07, 'square', 2600);
  if (i === 0) pad(c.slice(0, 3), t, len * 16, fast ? .022 : .034);
  const n = LEAD[step % 32]; if (n && (fast || part > 1)) pluck(n, t, .5, .12, 'sawtooth', 2400);
  return len;
}
return { S, beat, cut: 6500, pan: 0 };
};
