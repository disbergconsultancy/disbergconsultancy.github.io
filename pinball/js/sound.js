/* Comet Rodeo: chimes, coils and rolling steel, all synthesised. */
(function (root) {
'use strict';
let ac, out, roll, noise, bus, echo, band, muted = false, musicOn = true;
const last = {};
function start() {
  if (!ac) {
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    build(new AC(), true);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
function build(context, live) {
    ac = context; out = ac.createGain(); out.gain.value = muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = noise; src.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = .8;
    roll = { g: ac.createGain(), f }; roll.g.gain.value = 0; src.connect(f); f.connect(roll.g); roll.pan = ac.createStereoPanner(); roll.g.connect(roll.pan); roll.pan.connect(out); src.start();

    // the room: everything also goes, quietly, through an echo of bare boards
    const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { lp += ((Math.random() * 2 - 1) - lp) * .35; q[i] = lp * Math.pow(1 - i / q.length, 3.2); } }
    const verb = ac.createConvolver(); verb.buffer = ir; echo = ac.createGain(); echo.gain.value = .3; echo.connect(verb); verb.connect(out);

    // the jukebox stands off to the right, so it is softened and comes from there
    band = ac.createGain(); band.gain.value = musicOn ? .3 : 0; const soft = ac.createBiquadFilter(), side = ac.createStereoPanner(); soft.type = 'lowpass'; soft.frequency.value = 2600; side.pan.value = .3; band.connect(soft); soft.connect(side); side.connect(out); side.connect(echo);
    song.at = ac.currentTime + .4; song.step = 0; if (live) setInterval(() => { if (ac.state === 'running') { music(ac.currentTime + .35); others(); } }, 100);
}

/* ----- the jukebox: a slow desert tune, and a gallop for Stampede ----- */
const song = { at: 0, step: 0, fast: false }, hz = n => 440 * Math.pow(2, (n - 69) / 12);
const TUNE = [ // eight eighth-notes a bar, 0 is a rest; notes are MIDI numbers
  [52, 0, 0, 55, 57, 0, 59, 0], [55, 0, 0, 52, 0, 0, 0, 0], [50, 0, 55, 0, 59, 0, 62, 0], [59, 0, 0, 57, 54, 0, 51, 0],
  [52, 0, 0, 55, 57, 0, 59, 0], [57, 0, 54, 0, 50, 0, 0, 0], [52, 0, 55, 0, 60, 0, 59, 57], [54, 0, 0, 0, 47, 0, 51, 0]];
const CHORDS = [[40, 52, 55, 59], [36, 52, 55, 60], [43, 50, 55, 59], [35, 51, 54, 57], [40, 52, 55, 59], [38, 50, 54, 57], [36, 52, 55, 60], [35, 51, 54, 57]];
function pluck(n, t, len, vol, type, cut) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz(n) * 1.012, t); o.frequency.exponentialRampToValueAtTime(hz(n), t + .05);
  f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(cut * .3, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + len);
  if (len > .5) { const l = ac.createOscillator(), a = ac.createGain(), m = ac.createGain(); l.frequency.value = 5.6; a.gain.value = .32; m.gain.value = .68; l.connect(a); a.connect(m.gain); g.connect(m); m.connect(band); l.start(t); l.stop(t + len); } else g.connect(band);
  o.connect(f); f.connect(g); o.start(t); o.stop(t + len);
}
function brush(t, vol, freq, len) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(band); s.start(t, Math.random() * .8, len); }
function music(until) {
  if (song.at < ac.currentTime - .5) song.at = ac.currentTime + .05;      // after a pause, carry on from now
  while (song.at < until) {
    const beat = song.fast ? .172 : .3, t = song.at, bar = (song.step >> 3) % 8, i = song.step % 8, c = CHORDS[bar], n = TUNE[bar][i], rest = (song.step >> 6) % 3 === 2 && !song.fast;
    if (n && !rest) pluck(n, t, song.fast ? .45 : 1.3, .3, 'sawtooth', 1500);
    if (song.fast) { if (i % 2 === 0) pluck(c[0] + (i % 4 ? 7 : 0), t, .2, .5, 'triangle', 900); brush(t, i % 2 ? .05 : .09, 3200, .05); if (i % 4 === 2) brush(t, .2, 1500, .09); }
    else { if (i === 0 || i === 4) pluck(c[0] + (i ? 7 : 0), t, .7, .5, 'triangle', 700); if (i === 2 || i === 6) for (let k = 1; k < 4; k++) pluck(c[k], t + k * .012, .3, .075, 'triangle', 1800); if (i % 2 === 0) brush(t, i % 4 ? .06 : .03, 4200, .09); }
    song.at += beat * (song.fast ? 1 : i % 2 ? .9 : 1.1); song.step++;
  }
}
// someone else is playing the machines on either side
let nextOther = 0;
function others() {
  if (ac.currentTime < nextOther) return; nextOther = ac.currentTime + 1.5 + Math.random() * 5; const p = ac.createStereoPanner(), f = ac.createBiquadFilter(); p.pan.value = Math.random() < .5 ? -.85 : .85; f.type = 'lowpass'; f.frequency.value = 1500; f.connect(p); p.connect(out); p.connect(echo);
  bus = f; const n = 1 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) { chime([392, 493.9, 587.3][Math.floor(Math.random() * 3)], .022, i * .14); if (i % 2) thump(130, .08, .05, i * .14); } bus = null;
}
// a struck metal bar: the fundamental and two higher modes that die sooner
function chime(f, vol = .22, at = 0) {
  if (!ac) return; const t = ac.currentTime + at;
  for (const [m, v, len] of [[1, 1, 1.3], [2.76, .35, .5], [5.4, .16, .18]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .002); g.gain.exponentialRampToValueAtTime(.0004, t + len);
    o.connect(g); g.connect(bus || out); o.start(t); o.stop(t + len);
  }
}
function thump(f, len, vol, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .35, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g); g.connect(bus || out); o.start(t); o.stop(t + len);
}
function click(freq, len, vol, at = 0) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(bus || out); s.start(t, Math.random() * .8, len);
}
function whoosh(a, b, len, vol) { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(.0005, t); g.gain.exponentialRampToValueAtTime(vol * 2, t + len * .6); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(bus || out); s.start(t); s.stop(t + len); }
// the bull: a rough low voice through a mouth that opens and closes
function growl(f0, len, vol) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), w = ac.createOscillator(), wg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * .8, t); o.frequency.linearRampToValueAtTime(f0 * 1.15, t + len * .3); o.frequency.linearRampToValueAtTime(f0 * .6, t + len); w.frequency.value = 27; wg.gain.value = f0 * .09; w.connect(wg); wg.connect(o.frequency); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(900, t + len * .35); f.frequency.linearRampToValueAtTime(220, t + len); g.gain.setValueAtTime(.0005, t); g.gain.exponentialRampToValueAtTime(vol, t + .06); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(f); f.connect(g); g.connect(bus || out); o.start(t); w.start(t); o.stop(t + len); w.stop(t + len); }
const LOW = 523.25, MID = 659.25, HIGH = 783.99, TOP = 1046.5;
const run = (notes, gap, vol) => notes.forEach((n, i) => chime(n, vol, i * gap));
const knock = at => { thump(190, .09, .9, at); click(1500, .05, .8, at); };
const S = {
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
  knockWall: e => click(1700, .02, Math.min(.22, e.v / 5000)), rubber: e => thump(200, .03, Math.min(.25, e.v / 5000)), gate: () => click(3600, .03, .18),
};
function play(e) {
  if (!ac || muted || !S[e.type]) return;
  if (ac.currentTime - (last[e.type] || -1) < .025) return;
  last[e.type] = ac.currentTime;
  // each sound comes from its place on the table
  bus = ac.createStereoPanner(); bus.pan.value = Math.max(-1, Math.min(1, (e.x - 270) / 270)) * .7; bus.connect(out); bus.connect(echo); S[e.type](e); bus = null;
}
function rolling(speed, x = 270, wire = false) { if (roll) { roll.pan.pan.setTargetAtTime((x - 270) / 270 * .7, ac.currentTime, .05); roll.g.gain.setTargetAtTime(Math.min(.12, speed / 14000), ac.currentTime, .05); roll.f.frequency.setTargetAtTime((wire ? 1100 : 180) + speed * (wire ? .9 : .22), ac.currentTime, .05); } }
function mute(m) { muted = m; if (out) out.gain.value = m ? 0 : .8; }
function setMusic(on) { musicOn = on; if (band) band.gain.setTargetAtTime(on ? .3 : 0, ac.currentTime, .1); }
function gallop(on) { if (song.fast !== on) { song.fast = on; song.step = 0; } }
function hush(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }
root.Sound = { start, play, rolling, mute, music: setMusic, gallop, hush, build, tune: music };
})(self);
