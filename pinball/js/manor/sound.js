/* Midnight Manor: an old organ, a harpsichord with a few loose strings, and a theremin. The clock has the last word. */
Sound.kits.manor = ({ thump, click, whoosh, growl, zap, chime, pluck, brush, pad, drum }) => {
const N = { d: 293.66, e: 329.63, f: 349.23, g: 392, a: 440, b: 466.16, c: 554.37, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880, B: 932.33, C: 1108.73, X: 1174.66 };
// organ pipes: a fundamental, the octave and the twelfth
const pipe = (f, len, vol, at = 0) => { zap(f, f, len, vol, 'sine', at); zap(f * 2, f * 2.002, len, vol * .5, 'sine', at); zap(f * 3, f * 2.997, len * .9, vol * .25, 'triangle', at); };
const organ = (keys, gap, len, vol) => [...keys].forEach((k, i) => pipe(N[k], len, vol, i * gap)), chord = (keys, len, vol, at = 0) => [...keys].forEach(k => pipe(N[k], len, vol / Math.sqrt(keys.length), at));
const bell = (f, vol, at = 0) => { chime(f, vol, at); chime(f * 1.19, vol * .45, at); chime(f / 2, vol * .8, at); }, bong = (vol = .3, at = 0) => { bell(146.8, vol, at); thump(73, 1.1, vol * 1.2, at); };
const wail = (a, b, len, vol, at = 0) => { zap(a, b, len * .5, vol, 'sine', at); zap(b, a * .8, len * .55, vol, 'sine', at + len * .46); };
const thunder = (vol = 1) => { click(2400, .12, vol * .6); click(120, 2.6, vol * 1.3, .06); click(70, 3.4, vol * 1.4, .3); thump(44, 1.8, vol, .1); };
const creak = () => { for (let i = 0; i < 9; i++) zap(150 + i * 16 + Math.random() * 30, 210 + i * 14, .07, .06, 'sawtooth', i * (.095 - i * .004)); };
const cackle = (vol = .12) => { for (let i = 0; i < 7; i++) zap(620 - i * 34, 390 - i * 26, .09, vol, 'sawtooth', i * .115); };
const S = {
  pin: () => { thump(120, .14, 1.2); click(900, .08, .9); click(2600, .06, .5, .02); wail(300, 900, .5, .1); }, pinsSet: () => { click(1200, .06, .6); click(1500, .06, .5, .09); organ('aD', .1, .3, .1); }, draw: e => click(700 + 900 * e.c, .03, .16),
  start: () => { thunder(.6); organ('AGAGfedc', .09, .24, .14); chord('dfa', 1.4, .2, .8); },
  feed: () => { thump(120, .08, .4); click(900, .05, .25); }, plunge: e => { thump(90, .12, .5 + .3 * e.c); click(500, .1, .35); whoosh(200, 700 + 900 * e.c, .6, .14); },
  flip: () => { thump(150, .06, 1.2); click(2200, .03, .9); }, unflip: () => { thump(95, .05, .5); click(1200, .02, .35); },
  bumper: e => { thump(130, .11, .8); click(700, .05, .4); pipe([N.d, N.f, N.a][e.i], .16, e.lit ? .2 : .13); if (e.lit) click(320, .16, .4); }, sling: () => { thump(170, .07, .6); click(1300, .04, .4); chime(1318, .05); },
  drop: () => { click(420, .16, .8); thump(110, .2, .7); click(1700, .04, .5); bell(233, .1); }, bankUp: () => { thump(90, .2, .7); click(300, .3, .5); }, spin: e => { click(3200, .02, .25); chime(e.lit ? 1760 : 880, e.lit ? .07 : .045); }, roll: e => { click(2800, .02, .2); pipe(e.kind === 'out' ? N.d / 2 : N.D, .18, .1); },
  gate: () => click(3600, .03, .18), orbit: () => { organ('daD', .06, .2, .12); whoosh(400, 2400, .5, .2); }, award: () => organ('dfaDF', .07, .22, .12), bonus: () => chime(587, .1), drain: () => { thump(80, .25, .5); wail(520, 180, 1.1, .1); }, saved: () => organ('aD', .1, .24, .12),
  warn: () => { for (let i = 0; i < 3; i++) growl(90, .22, .3); }, tilt: () => { thunder(.8); chord('dgb', 1.6, .24); }, nudge: () => { thump(65, .12, .5); click(300, .08, .3); }, knock: () => { for (const t of [0, .2]) { thump(190, .09, .9, t); click(1500, .05, .8, t); } },
  rampIn: () => { for (let i = 0; i < 5; i++) { thump(150 + i * 18, .06, .35, i * .06); click(900, .03, .2, i * .06); } }, rampFail: () => { for (let i = 0; i < 4; i++) thump(190 - i * 20, .06, .3, i * .07); }, railEnd: () => { click(2600, .05, .5); click(1900, .06, .4, .06); thump(150, .06, .5); }, ramp: () => { organ('dfaD', .065, .22, .12); whoosh(500, 2600, .6, .18); }, combo: e => organ('dfaDFAX'.slice(0, 2 + Math.min(5, e.n)), .055, .2, .13),
  knockDoor: () => { for (const t of [0, .17, .34]) { thump(105, .12, .9, t); click(420, .06, .7, t); } }, doorOpen: () => { creak(); click(700, .1, .5); }, enter: () => { creak(); thump(70, .5, .9, .75); click(240, .3, .8, .75); cackle(.07); }, thrown: () => { whoosh(300, 1500, .35, .3); thump(140, .1, .8); },
  room: () => { chord('dfb', .8, .2); chord('cea', 1.1, .2, .7); }, step: e => pipe(N.a * (1 + e.n % 8 * .12), .16, .13), roomDone: () => { organ('dfaDfaDFA', .08, .26, .13); chord('DFA', 1.2, .22, .75); }, roomFail: () => { cackle(.12); },
  clock: () => { click(1600, .04, .6); thump(200, .06, .5); }, hour: () => bong(.16), midnight: () => { for (let i = 0; i < 4; i++) bong(.3 - i * .03, i * .75); thunder(.8); wail(420, 960, 2.4, .08, .8); }, dawn: () => organ('Ddfa', .18, .4, .1), ghostUp: () => wail(380 + Math.random() * 120, 760, 1.3, .07), ghost: () => { wail(900, 1600, .5, .12); whoosh(1800, 300, .5, .2); chime(1760, .06); },
  seance: () => { for (let i = 0; i < 6; i++) chime([587, 740, 880, 1108, 1318, 1760][i], .05, i * .2); wail(260, 520, 1.7, .09); }, crystalLit: () => { chime(1174, .08); chime(1760, .06, .1); },
  lock: e => { thump(80, .4, 1); click(300, .3, .7); chord(e.n > 1 ? 'dgb' : 'dfa', 1, .2, .15); }, eject: () => { thump(100, .16, .9); click(500, .2, .6); growl(70, .5, .25); },
  multiball: () => { thunder(1); growl(55, 1.8, .45); organ('dcdedcdf', .16, .3, .13); }, jackpot: () => { chord('DFA', .3, .24); chord('EGB', .3, .24, .22); chord('FAX', .9, .26, .44); }, superjackpot: () => { thunder(.8); organ('dfaDFAdfaDFAX', .07, .28, .14); chord('DFAX', 1.8, .3, .95); }, calm: () => organ('fed', .2, .4, .1),
  thirteen: () => { for (let i = 0; i < 5; i++) bong(.32, i * .6); thunder(1); cackle(.12); chord('dgb', 2.4, .22, 1.2); }, over: () => { organ('afd', .28, .5, .13); chord('dfa', 1.6, .18, .9); }, clack: e => click(4200, .02, Math.min(.5, e.v / 1200)), knockWall: e => { click(1350, .025, Math.min(.22, e.v / 5000)); thump(125, .06, Math.min(.3, e.v / 3200)); }, rubber: e => thump(150, .05, Math.min(.25, e.v / 5000)),
};

// a waltz in D minor: bass, two chords, and a tune that never quite comes home
const BASS = [38, 33, 38, 38, 43, 38, 33, 37], UP = [[62, 65, 69], [61, 64, 69], [62, 65, 69], [60, 66, 69], [58, 62, 67], [57, 62, 65], [57, 61, 64], [57, 61, 67]];
const TUNE = [[74, 0, 73, 74, 0, 77], [76, 0, 0, 73, 0, 69], [74, 0, 73, 74, 0, 81], [78, 0, 0, 0, 0, 74], [79, 0, 77, 76, 0, 74], [77, 0, 76, 74, 0, 69], [73, 0, 74, 76, 0, 79], [76, 0, 73, 69, 0, 0]];
function beat(t, step, fast) {
  const len = fast ? .118 : .172, bar = Math.floor(step / 6) % 8, i = step % 6, part = Math.floor(step / 48) % 4, c = UP[bar];
  if (i === 0) { pluck(BASS[bar], t, len * 5, .5, 'triangle', 700); pluck(BASS[bar] + 12, t, len * 2, .16, 'sawtooth', 700); if (fast) drum(t, 95, .2, .7); }
  if (i === 2 || i === 4) { for (const n of c) pluck(n, t, .26, .075, 'sawtooth', 3200); brush(t, fast ? .1 : .035, 3000, .06); if (fast) drum(t, 170, .07, .2); }
  if (i % 2 === 0 && part === 3) pluck(c[(step >> 1) % 3] + 24, t, .3, .05, 'square', 4200);
  if (i === 0) pad(c, t, len * 6, fast ? .026 : .018);
  const n = TUNE[bar][i]; if (n && (fast || part > 0)) { if (part === 2 && !fast) { pluck(n + 12, t, len * 5, .12, 'sine', 5000); } else { pluck(n, t, .4, .13, 'sawtooth', 3600); pluck(n + 12, t, .22, .05, 'square', 4200); } }
  return len;
}
return { S, beat, cut: 5200, pan: 0 };
};
