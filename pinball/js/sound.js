/* Coils, chimes and rolling steel, all synthesised. What each table does with them is in its own sound.js. */
(function (root) {
'use strict';
let soft, side, ac, out, roll, noise, bus, echo, band, muted = false, musicOn = true;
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

    // the music is softened and comes from wherever the table's kit puts it
    band = ac.createGain(); band.gain.value = musicOn ? .3 : 0; soft = ac.createBiquadFilter(); side = ac.createStereoPanner(); soft.type = 'lowpass'; place(); band.connect(soft); soft.connect(side); side.connect(out); side.connect(echo);
    song.at = ac.currentTime + .4; song.step = 0; if (live) setInterval(() => { if (ac.state === 'running') { music(ac.currentTime + .35); others(); hall(); } }, 100);
}

/* ----- music ----- */
const song = { at: 0, step: 0, fast: false }, hz = n => 440 * Math.pow(2, (n - 69) / 12);
function pluck(n, t, len, vol, type, cut) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz(n) * 1.012, t); o.frequency.exponentialRampToValueAtTime(hz(n), t + .05);
  f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(cut * .3, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + len);
  if (len > .5) { const l = ac.createOscillator(), a = ac.createGain(), m = ac.createGain(); l.frequency.value = 5.6; a.gain.value = .32; m.gain.value = .68; l.connect(a); a.connect(m.gain); g.connect(m); m.connect(band); l.start(t); l.stop(t + len); } else g.connect(band);
  o.connect(f); f.connect(g); o.start(t); o.stop(t + len);
}
function brush(t, vol, freq, len) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(band); s.start(t, Math.random() * .8, len); }
function music(until) {
  if (song.at < ac.currentTime - .5) song.at = ac.currentTime + .05;      // after a pause, carry on from now
  while (song.at < until) { song.at += kit.beat(song.at, song.step, song.fast); song.step++; }
}
// someone else is playing the machines on either side
let nextOther = 0;
function others() {
  if (ac.currentTime < nextOther) return; nextOther = ac.currentTime + 1.5 + Math.random() * 5; const p = ac.createStereoPanner(), f = ac.createBiquadFilter(); p.pan.value = Math.random() < .5 ? -.85 : .85; f.type = 'lowpass'; f.frequency.value = 1500; f.connect(p); p.connect(out); p.connect(echo);
  bus = f; const n = 1 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) { chime([392, 493.9, 587.3][Math.floor(Math.random() * 3)], .022, i * .14); if (i % 2) thump(130, .08, .05, i * .14); } bus = null;
}
// a hall full of people: a dozen voices too far off to follow, and video games along the walls
let crowd = null, nextGame = 0;
function babble() {
  const sr = 16000, n = sr * 9, b = ac.createBuffer(2, n, sr), R = Math.random;
  for (let v = 0; v < 13; v++) {
    const q = b.getChannelData(v % 2), base = R() < .5 ? 95 + R() * 40 : 165 + R() * 70, loud = .3 + R() * .7; let i = Math.floor(R() * sr), ph = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    while (i < n - sr * .3) {
      const words = 3 + Math.floor(R() * 9); let f0 = base * (1.05 + R() * .2);
      for (let w = 0; w < words && i < n - sr * .3; w++) { const len = Math.floor(sr * (.09 + R() * .14)), F1 = 300 + R() * 480, F2 = 900 + R() * 1100, a1 = 2 * .985 * Math.cos(6.2832 * F1 / sr), a2 = 2 * .975 * Math.cos(6.2832 * F2 / sr); for (let k = 0; k < len; k++, i++) { ph += f0 / sr; if (ph > 1) ph -= 1; const e = Math.sin(Math.PI * k / len), s = (ph < .12 ? 1 : -.13) + (R() - .5) * .16; const y = s + a1 * x1 - .9702 * x2; x2 = x1; x1 = y; const z = s + a2 * y1 - .9506 * y2; y2 = y1; y1 = z; q[i] += (y * .02 + z * .009) * e * loud; } f0 *= .985; i += Math.floor(sr * R() * .05); }
      i += Math.floor(sr * (.5 + R() * 2.4));
    }
  }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1300; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); g.connect(echo); s.start(); return g;
}
function hall() {
  if (!kit.hall) { if (crowd) crowd.gain.setTargetAtTime(0, ac.currentTime, .4); return; } if (!crowd) crowd = babble(); crowd.gain.setTargetAtTime(.07, ac.currentTime, .8);
  if (ac.currentTime < nextGame) return; nextGame = ac.currentTime + 1 + Math.random() * 3.5; const p = ac.createStereoPanner(), f = ac.createBiquadFilter(), was = bus; p.pan.value = Math.random() * 1.8 - .9; f.type = 'lowpass'; f.frequency.value = 1100; f.connect(p); p.connect(out); p.connect(echo); bus = f; const v = .012 + Math.random() * .014, k = Math.floor(Math.random() * 4), b = 220 * Math.pow(2, Math.floor(Math.random() * 12) / 12);
  if (k === 0) for (let i = 0; i < 9; i++) zap(b * [1, 1.25, 1.5, 2][i % 4], b * [1, 1.25, 1.5, 2][i % 4], .09, v, 'square', i * .1); else if (k === 1) for (let i = 0; i < 4; i++) zap(b * 6, b, .16, v, 'square', i * .24); else if (k === 2) for (let i = 0; i < 12; i++) zap(i % 2 ? b : b * 1.12, i % 2 ? b : b * 1.12, .11, v * .8, 'triangle', i * .13); else zap(b, b * 5, .7, v, 'sawtooth'); bus = was;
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
// a plain electronic tone that slides from one pitch to another
function zap(a, b, len, vol, type = 'square', at = 0) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); f.type = 'lowpass'; f.frequency.value = 3800; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.setValueAtTime(vol, t + len * .5); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(f); f.connect(g); g.connect(bus || out); o.start(t); o.stop(t + len); }
// a chord held under the tune, and a drum
function pad(notes, t, len, vol) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + len * .6); f.frequency.linearRampToValueAtTime(500, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .25); g.gain.linearRampToValueAtTime(0, t + len); f.connect(g); g.connect(band); for (const n of notes) for (const d of [-6, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + len); } }
function drum(t, f, len, vol) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .3, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g); g.connect(band); o.start(t); o.stop(t + len); }

// each table has its own voice and its own tune: S, sounds by event; beat(t, step, fast), plays one step and says how long it lasts
const kits = {}, tools = { chime, thump, click, whoosh, growl, zap, pluck, brush, pad, drum }; let kit;
function use(id) { kit = kits[id](tools); song.step = 0; song.fast = false; place(); }
function place() { if (soft && kit) { soft.frequency.value = kit.cut; side.pan.value = kit.pan; } }
function play(e) {
  if (!ac || muted || !kit.S[e.type]) return;
  if (ac.currentTime - (last[e.type] || -1) < .025) return;
  last[e.type] = ac.currentTime;
  // each sound comes from its place on the table
  bus = ac.createStereoPanner(); bus.pan.value = Math.max(-1, Math.min(1, (e.x - 270) / 270)) * .7; bus.connect(out); bus.connect(echo); kit.S[e.type](e); bus = null;
}
function rolling(speed, x = 270, wire = false) { if (roll) { roll.pan.pan.setTargetAtTime((x - 270) / 270 * .7, ac.currentTime, .05); roll.g.gain.setTargetAtTime(Math.min(.15, speed / 11500), ac.currentTime, .05); roll.f.frequency.setTargetAtTime((wire ? 950 : 130) + speed * (wire ? .8 : .17), ac.currentTime, .05); } }
function mute(m) { muted = m; if (out) out.gain.value = m ? 0 : .8; }
function setMusic(on) { musicOn = on; if (band) band.gain.setTargetAtTime(on ? .3 : 0, ac.currentTime, .1); }
function gallop(on) { if (song.fast !== on) { song.fast = on; song.step = 0; } }
function hush(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }
root.Sound = { kits, use, start, play, rolling, mute, music: setMusic, gallop, hush, build, tune: music };
})(self);
