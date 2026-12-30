/* Comet Rodeo: what the page around the table needs to know. */
(function (root) {
'use strict';
const { Sim, View } = root.Comet;
root.Comet.machine = {
  id: 'comet', name: 'Comet Rodeo', key: 'comet-rodeo.', Game: Sim.Game, View, arrive: true, load: tell => root.Comet.data.load(tell), music: 'Jukebox',
  fonts: ['400 40px Shrikhand', '400 40px "Bowlby One"'],
  buzz: { bullHit: 22, bullUp: 60, impact: 20, grab: 12, tamed: [40, 30, 40, 30, 90], noon: [60, 60, 60, 60, 120], stampede: [30, 40, 30, 40, 60], jackpot: [40, 30, 40, 30, 80] },
  // a line for the display when nothing special has just happened
  status: g => g.noon ? 'High noon' : g.multiball ? 'Stampede: shoot the lasso' : g.noonLit || g.stampedeLit ? 'Shoot the lasso' : g.bull.up ? `Hit the bull: ${Math.ceil(g.bull.t)}` : g.meteorT > 0 ? 'Grab the meteor stones' : g.comboT > 0 ? `Combo: ${Math.ceil(g.comboT)}` : '',
  how: [
    ['R-O-D-E-O targets', 'Drop all five, then shoot the lasso for three-ball Stampede.'],
    ['Comet trail ramp', 'Each run spots a C-O-M-E-T letter and rides the rail to the left flipper.'],
    ['Canyon run ramp', 'Three runs wake the bull. Hit it five times to tame it.'],
    ['C-O-M-E-T lanes', 'Raise the bonus and bring a meteor shower, as do 25 spins of the spinner. Roll over the stones to grab them.'],
    ['High noon', 'Finish Stampede, the bull and the meteors, then shoot the lasso. Everything triples.'],
    ['Combos', 'Chain the ramps, the orbit and the lasso within six seconds.'],
    ['Bullseyes', 'Each lights a bumper. All three set the safety pins again.'],
    ['Safety pins', 'One in each outer lane. It shoots a lost ball back into play, once.'],
    ['Plunger', 'Land in the blinking lane for 10,000.'],
  ],
};
})(self);
