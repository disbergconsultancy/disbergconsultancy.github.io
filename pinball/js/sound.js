/* Comet Rodeo: chimes, coils and rolling steel, all synthesised. */
(function (root) {
'use strict';
let ac, out, roll, noise, muted = false;
const last = {};
function start() {
  if (!ac) {
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = noise; src.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = .8;
    roll = { g: ac.createGain(), f }; roll.g.gain.value = 0; src.connect(f); f.connect(roll.g); roll.g.connect(out); src.start();
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
// a struck metal bar: the fundamental and two higher modes that die sooner
function chime(f, vol = .22, at = 0) {
  if (!ac) return; const t = ac.currentTime + at;
  for (const [m, v, len] of [[1, 1, 1.3], [2.76, .35, .5], [5.4, .16, .18]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .002); g.gain.exponentialRampToValueAtTime(.0004, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len);
  }
}
function thump(f, len, vol, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .35, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len);
}
function click(freq, len, vol, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .8, len);
}
const LOW = 523.25, MID = 659.25, HIGH = 783.99, TOP = 1046.5;
const run = (notes, gap, vol) => notes.forEach((n, i) => chime(n, vol, i * gap));
const knock = at => { thump(190, .09, .9, at); click(1500, .05, .8, at); };
const S = {
  start: () => run([LOW, MID, HIGH, TOP, HIGH, TOP], .13, .22),
  feed: () => { thump(120, .08, .4); click(900, .05, .25); },
  plunge: e => { thump(90, .12, .5 + .3 * e.c); click(500, .1, .35); },
  flip: () => { thump(150, .05, .55); click(2200, .025, .35); }, unflip: () => { thump(95, .04, .22); click(1200, .02, .14); },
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
  over: () => run([TOP, HIGH, MID, LOW], .2, .2), clack: e => click(4200, .02, Math.min(.5, e.v / 1200)),
  knockWall: e => click(1700, .02, Math.min(.22, e.v / 5000)), rubber: e => thump(200, .03, Math.min(.25, e.v / 5000)), gate: () => click(3600, .03, .18),
};
function play(e) {
  if (!ac || muted || !S[e.type]) return;
  if (ac.currentTime - (last[e.type] || -1) < .025) return;
  last[e.type] = ac.currentTime; S[e.type](e);
}
function rolling(speed) { if (roll) { roll.g.gain.setTargetAtTime(Math.min(.12, speed / 14000), ac.currentTime, .05); roll.f.frequency.setTargetAtTime(180 + speed * .22, ac.currentTime, .05); } }
function mute(m) { muted = m; if (out) out.gain.value = m ? 0 : .8; }
root.Sound = { start, play, rolling, mute };
})(self);
