/* Orbit Breaker: what the page around the table needs to know. */
(function (root) {
'use strict';
const { Sim, View } = root.Orbit, s = n => Math.ceil(n);
root.Orbit.machine = {
  id: 'orbit', name: 'Orbit Breaker', key: 'orbit-breaker.', Game: Sim.Game, View, load: tell => root.Orbit.data.load(tell), music: 'Music',
  fonts: ['italic 800 40px "Exo 2"'],
  buzz: { lock: 40, swallow: [20, 30, 60], launch: 30, mission: 25, missionDone: [40, 30, 40, 30, 90], multiball: [30, 40, 30, 40, 60], jackpot: [40, 30, 80], superjackpot: [60, 40, 60, 40, 140], liftoff: [40, 20, 40, 20, 40, 20, 200] },
  status: g => { const m = g.mission; return g.breaker ? (g.superLit ? 'Super at the black hole' : 'Shoot the ramp') : g.multiball ? (g.superLit ? 'Super at the black hole' : 'Ramp for jackpot') : m ? `${m.hint} ${m.n}/${m.need}  ${s(m.t)}` : g.liftoffLit ? 'Liftoff: shoot the dock' : g.comboT > 0 && g.combo ? `Combo ${s(g.comboT)}` : g.open && !g.skill ? 'Ramp feeds the black hole' : g.dockLit ? 'Shoot the dock' : g.lockLit ? 'Lock is lit' : ''; },
  how: [
    ['Ball lock', 'Lock three balls on the left for multiball. Later on, the left targets light the lock.'],
    ['Dock', 'Starts a mission: asteroid storm, gravity assist or hull repair. The right targets light the next one.'],
    ['Liftoff', 'Finish all three missions, then shoot the dock. The rocket goes up and everything triples.'],
    ['Gravity assist ramp', 'Two runs open the black hole. The next run drops the ball in.'],
    ['Black hole', 'Each trip through gives something different. In multiball it pays the super jackpot.'],
    ['Orbit', 'Raises the bonus and feeds the third flipper, high on the right.'],
    ['Safety pins', 'One in each outer lane. It shoots a lost ball back into play, once. 25 bumper hits set them again.'],
    ['Combos', 'Chain any of the big shots within six seconds.'],
    ['Plunger', 'A half pull drops the ball straight into the black hole for 25,000.'],
  ],
};
})(self);
