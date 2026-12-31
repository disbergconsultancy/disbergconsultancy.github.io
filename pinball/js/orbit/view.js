/* Orbit Breaker: the machine in 3D. What every machine has is in ../stage.js; here are the black hole, the rocket on its pad, and the signs. */
(function (root) {
'use strict';
const { Sim, Art } = root.Orbit, data = root.Orbit.data = new Data('orbit'), T = Sim.TABLE, H = T.hole, { Stage } = root.Kit, RED = new THREE.Color('#ff5a40');
class View extends Stage {
  get kit() { return { T, Art, data, window: [276, 624, 924, 830] }; }
  style() { return { ...super.style(), focus: [[120, 60], [500, 60], [120, 430], [500, 430]], focusFrom: .22, warm: '#ffc080', shine: '#ff8a4a', flash: ['#ff9a40', '#ff4a24'], drop: 27.5,
    party: { multiball: 2.6, liftoff: 4.2, superjackpot: 2.6, missionDone: 2, combo: .5, award: 1.3, jackpot: 1.3, knock: 1.3 }, zaps: ['ramp', 'eject', 'lock', 'launch', 'swallow', 'dock'] }; }
  hubs() { return { funnel: [H.x, H.y, 0], rocket: [T.pad.x, T.pad.y, 0] }; }
  extra() { this.gulp = 0; this.fire = 0; this.lift = 0; this.shiver = 0; this.blinkT = 0; this.sweep = 0; }
  on(e) {
    super.on(e); this.panel.on(e);
    if (e.type === 'swallow') { this.gulp = 1; this.slowmo = .3; this.jolt += 3; }
    if (e.type === 'launch') { this.fire = Math.max(this.fire, .9); this.shiver = 1; } if (e.type === 'lock') { this.blinkT = 1.6; this.jolt += 1; } if (e.type === 'eject') this.jolt += 2;
    if (e.type === 'ramp' && e.name === 'assist') this.sweep = 1; if (e.type === 'liftoff') { this.glance = 4; this.fire = 4.2; this.shiver = 2.5; } if (e.type === 'multiball') this.glance = 2.4;
    if (e.type === 'superjackpot' || e.type === 'missionDone') { this.slowmo = .55; this.bang = 1.5; } if (e.type === 'jackpot') this.bang = 1.1;
  }
  bumperLit(g) { return g.mission && g.mission.id === 'storm'; }
  animate(game, dt, t, { state, wild, dead, beat, p }) {
    const mv = this.moving, L = state || {}, calm = this.calm, idle = !state, steady = Math.sin(t * 9) > 0; this.gulp *= Math.exp(-dt * 2.2); this.sweep *= Math.exp(-dt * 2); this.shiver *= Math.exp(-dt * .9); this.fire = Math.max(0, this.fire - dt); this.blinkT = Math.max(0, this.blinkT - dt);
    // the printed spiral turns, faster when it is open and when it has just eaten
    mv.funnel.rotation.y += dt * (calm ? .25 : game.open ? 2.1 : .9) * (1 + this.gulp * 5); this.glow('funnel', (.12 + .88 * p) * ((game.open ? 1.25 + (calm ? 0 : .3 * Math.sin(t * 6)) : .75) + this.gulp * 1.8));
    // the rocket shudders on its rod, and rises on it when it is let go
    const up = game.breaker ? 1 : 0; this.lift += (up - this.lift) * (1 - Math.exp(-dt * (up ? 1.1 : 2.4))); const k = calm ? 0 : Math.min(1.6, this.shiver) + (up ? .25 : 0), r = mv.rocket; r.position.y = this.lift * 30; r.position.x = r.userData.home.x + Math.sin(t * 90) * k * .55; r.rotation.set(Math.sin(t * 83) * k * .008, up && !calm ? Math.sin(t * .8) * .4 : 0, Math.sin(t * 71) * k * .01); mv.arm.visible = this.lift < .15;
    this.glow('padlight', p * (this.fire > 0 || up ? (calm ? 1.6 : 1.1 + .9 * Math.random()) : game.liftoffLit && steady ? 1.7 : .7)); this.glow('beacon', Math.sin(t * 3) > .2 ? 1.2 : .12);
    this.glow('lockSign', p * (this.blinkT > 0 || game.multiball ? (Math.sin(t * 20) > 0 || calm ? 1.6 : .25) : game.lockLit ? 1.25 : .4)); this.glow('dockSign', p * (.4 + (L.dock || (idle ? .6 : 0)) * 1.1));
    for (const m of this.tints.ramp_assist) m.emissiveIntensity = .05 + dead * ((L.assist || 0) * .05 + this.sweep * .8 + (wild && beat ? .2 : 0));
    this.mood = this.mood || new THREE.Color(); this.mood.set('#fff'); if (game.breaker) this.mood.lerp(RED, calm ? .3 : .35 + .25 * Math.sin(t * 2.6));
  }
}
root.Orbit.View = View;
})(self);
