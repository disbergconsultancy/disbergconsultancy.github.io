/* Comet Rodeo: chimes, a gallop, and a slow desert tune from the jukebox on the right. */
Sound.kits.comet = ({ chime, thump, click, whoosh, growl, pluck, brush }) => {
const TUNE = [ // eight eighth-notes a bar, 0 is a rest; notes are MIDI numbers
  [52, 0, 0, 55, 57, 0, 59, 0], [55, 0, 0, 52, 0, 0, 0, 0], [50, 0, 55, 0, 59, 0, 62, 0], [59, 0, 0, 57, 54, 0, 51, 0],
  [52, 0, 0, 55, 57, 0, 59, 0], [57, 0, 54, 0, 50, 0, 0, 0], [52, 0, 55, 0, 60, 0, 59, 57], [54, 0, 0, 0, 47, 0, 51, 0]];
const CHORDS = [[40, 52, 55, 59], [36, 52, 55, 60], [43, 50, 55, 59], [35, 51, 54, 57], [40, 52, 55, 59], [38, 50, 54, 57], [36, 52, 55, 60], [35, 51, 54, 57]];
const LOW = 523.25, MID = 659.25, HIGH = 783.99, TOP = 1046.5;
const run = (notes, gap, vol) => notes.forEach((n, i) => chime(n, vol, i * gap));
const knock = at => { thump(190, .09, .9, at); click(1500, .05, .8, at); };
const S = {
  pin: () => { thump(120, .14, 1.2); click(900, .08, .9); click(2600, .06, .5, .02); run([LOW, HIGH, TOP], .07, .2); }, pinsSet: () => { click(1200, .06, .6); click(1500, .06, .5, .09); run([MID, HIGH], .1, .18); }, draw: e => click(700 + 900 * e.c, .03, .16),
  start: () => run([LOW, MID, HIGH, TOP, HIGH, TOP], .13, .22),
  feed: () => { thump(120, .08, .4); click(900, .05, .25); },
  plunge: e => { thump(90, .12, .5 + .3 * e.c); click(500, .1, .35); },
  flip: () => { thump(150, .06, 1.2); click(2200, .03, .9); }, unflip: () => { thump(95, .05, .5); click(1200, .02, .35); },
  bumper: e => { thump(130, .11, .8); click(700, .05, .4); chime(e.lit ? HIGH : MID, .2); if (e.lit) chime(TOP, .12, .05); },
  sling: () => { thump(170, .07, .6); click(1300, .04, .4); chime(LOW, .14); },
  drop: () => { click(1900, .05, .6); thump(240, .05, .4); chime(MID, .2); }, stand: () => { click(2400, .03, .4); chime(HIGH, .2); },
  spin: e => { click(3200, .02, .25); chime(e.lit ? HIGH : LOW, .1); }, lane: () => { click(2800, .02, .2); chime(MID, .2); chime(HIGH, .16, .07); },
  roll: e => { click(2800, .02, .2); chime(e.kind === 'out' ? LOW : MID, .18); },
  saucer: () => { thump(110, .1, .5); chime(HIGH, .18, .1); }, eject: () => { thump(140, .1, .8); click(1000, .06, .4); },
  award: () => run([LOW, MID, HIGH, LOW, MID, HIGH, TOP], .08, .2), bankUp: () => { thump(120, .12, .7); click(800, .08, .4); },
  stampede: () => { for (let i = 0; i < 18; i++) thump(i % 3 ? 95 : 130, .06, .55, i * .11); run([LOW, LOW, MID, LOW, HIGH, MID, LOW, HIGH, TOP], .2, .2); },
  jackpot: () => { knock(0); run([TOP, HIGH, TOP, HIGH, TOP, HIGH, TOP], .09, .22); }, knock: () => { knock(0); knock(.22); },
  bonus: () => chime(MID, .18), drain: () => { thump(80, .25, .5); }, saved: () => run([HIGH, TOP], .1, .18),
  warn: () => { thump(70, .3, .7); }, tilt: () => { thump(60, .7, .9); click(200, .4, .5); }, nudge: () => { thump(65, .12, .5); click(300, .08, .3); },
  rampIn: () => { click(900, .18, .3); thump(180, .12, .3); }, rampFail: () => thump(120, .15, .3), railEnd: () => { click(2600, .05, .5); click(1900, .06, .4, .06); thump(150, .06, .5); },
  ramp: () => { run([MID, HIGH, TOP, 1318.5], .07, .2); whoosh(500, 3200, .5, .22); }, combo: e => run([LOW, MID, HIGH, TOP, 1318.5, 1568].slice(0, 2 + Math.min(4, e.n)), .06, .22),
  bullUp: () => { growl(92, 1.1, .5); thump(55, .8, .9); }, bullHit: e => { growl(120 + e.n * 14, .4, .4); thump(90, .14, 1); chime(HIGH, .2); }, bullDown: () => growl(70, .6, .2), tamed: () => { knock(0); knock(.16); run([LOW, MID, HIGH, TOP, HIGH, TOP, 1318.5, 1568], .09, .24); growl(150, .7, .3); },
  shower: () => run([1568, 1318.5, TOP, HIGH, MID, LOW], .07, .14), fall: () => whoosh(3400, 260, .8, .16), impact: () => { thump(62, .5, 1.1); click(320, .3, .6); }, grab: () => { chime(TOP, .2); chime(1318.5, .2, .06); chime(1568, .18, .12); },
  noon: () => { for (let i = 0; i < 4; i++) for (const [m, v] of [[1, .3], [2.4, .16], [3, .1], [4.5, .06]]) chime(196 * m, v, i * .75); for (let i = 0; i < 26; i++) thump(i % 3 ? 95 : 130, .06, .5, i * .11); },
  over: () => run([TOP, HIGH, MID, LOW], .2, .2), clack: e => click(4200, .02, Math.min(.5, e.v / 1200)),
  knockWall: e => { click(1350, .025, Math.min(.22, e.v / 5000)); thump(125, .06, Math.min(.3, e.v / 3200)); }, rubber: e => thump(150, .05, Math.min(.25, e.v / 5000)), gate: () => click(3600, .03, .18),
};
function beat(t, step, fast) {
  const len = fast ? .172 : .3, bar = (step >> 3) % 8, i = step % 8, c = CHORDS[bar], n = TUNE[bar][i], rest = (step >> 6) % 3 === 2 && !fast;
  if (n && !rest) pluck(n, t, fast ? .45 : 1.3, .3, 'sawtooth', 1500);
  if (fast) { if (i % 2 === 0) pluck(c[0] + (i % 4 ? 7 : 0), t, .2, .5, 'triangle', 900); brush(t, i % 2 ? .05 : .09, 3200, .05); if (i % 4 === 2) brush(t, .2, 1500, .09); }
  else { if (i === 0 || i === 4) pluck(c[0] + (i ? 7 : 0), t, .7, .5, 'triangle', 700); if (i === 2 || i === 6) for (let k = 1; k < 4; k++) pluck(c[k], t + k * .012, .3, .075, 'triangle', 1800); if (i % 2 === 0) brush(t, i % 4 ? .06 : .03, 4200, .09); }
  return len * (fast ? 1 : i % 2 ? .9 : 1.1);
}
return { S, beat, cut: 1900, pan: .45, hall: true };
};
