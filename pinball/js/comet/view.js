/* Comet Rodeo: the machine in 3D. What every machine has is in ../stage.js; here are the bullseyes, the bull and the star buttons. */
(function (root) {
'use strict';
const { Sim, Art, Toys } = root.Comet, data = root.Comet.data = new Data('comet'), T = Sim.TABLE, { Stage } = root.Kit;
class View extends Stage {
  get kit() { return { T, Art, data, window: [0, 650, 1200, 860] }; }
  style() { return { ...super.style(), party: { stampede: 2.6, noon: 3.6, combo: .5, award: 1.4, jackpot: 1.4, knock: 1.4, tamed: 1.4 }, zaps: ['ramp', 'eject', 'tamed', 'bullHit'] }; }
  extra() { this.stands = [0, 1, 2, 3].map(i => { const g = this.moving['stand' + i]; g.userData = { k: 0, n: T.standFaces[i] || { nx: 1, ny: 0 } }; return g; }); this.toys = new Toys(this); }
  on(e) {
    super.on(e); this.toys.on(e);
    if (e.type === 'stand') this.stands[e.i].userData.k = 1; if (e.type === 'stampede') { this.glance = 1.75; this.bang = .8; } if (e.type === 'noon') this.glance = 2.6;
  }
  bumperLit(g, i) { return g.lit.stand[i] && g.state === 'play'; }
  animate(game, dt) { for (const s of this.stands) { const u = s.userData; u.k *= Math.exp(-dt * 11); s.position.set(-4 * u.k * u.n.nx, 0, -4 * u.k * u.n.ny); } this.toys.update(game, dt); }
}
root.Comet.View = View;
})(self);
