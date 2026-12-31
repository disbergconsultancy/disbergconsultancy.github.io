/* Midnight Manor: what the page around the table needs to know. */
(function (root) {
'use strict';
const { Sim, View } = root.Manor, s = n => Math.ceil(n);
root.Manor.machine = {
  id: 'manor', name: 'Midnight Manor', key: 'midnight-manor.', Game: Sim.Game, View, load: tell => root.Manor.data.load(tell), music: 'Harpsichord',
  fonts: ['800 40px "Grenze Gotisch"'],
  buzz: { lock: 40, knockDoor: [20, 40, 20, 40, 20], enter: [30, 60, 60], thrown: 25, room: 25, roomDone: [40, 30, 40, 30, 90], ghost: 25, seance: [15, 80, 15, 80, 15], midnight: [80, 300, 80, 300, 80], multiball: [30, 40, 30, 40, 60], jackpot: [40, 30, 80], superjackpot: [60, 40, 60, 40, 140], thirteen: [60, 200, 60, 200, 60, 200, 160] },
  status: g => { const m = g.room; return g.thirteen || g.multiball ? (g.jackpotLit ? 'Super jackpot in the house' : 'Stairs for jackpot') : m ? `${m.hint} ${m.n}/${m.need}  ${s(m.t)}` : g.finalLit ? 'Enter the house. Dare you?' : g.witching > 0 ? `Everything doubled ${s(g.witching)}` : g.comboT > 0 && g.combo ? `Combo ${s(g.comboT)}` : g.open ? 'The door is open' : g.locked === 2 ? 'Wake the dead: coffin' : g.crystal ? 'Ask the crystal ball' : g.locked ? 'One more in the coffin' : ''; },
  how: [
    ['The front door', 'Knock with the ball until it opens. Behind it wait four rooms: the cellar, the attic, the crypt and the gallery.'],
    ['Four rooms', 'Clear them all and the door opens by itself. Go in, and the clock strikes thirteen: three balls, and everything triples.'],
    ['The coffin', 'Two balls can rest in it. A third one wakes them, for multiball.'],
    ['Multiball', 'The stairs pay a jackpot. After that the house pays the super jackpot.'],
    ['The clock', 'The red target, the stairs and the orbit bring midnight closer. From midnight, ghosts walk and everything doubles for half a minute.'],
    ['Crystal ball', 'The orbit lights it. Roll over it and it holds the ball while it looks into your future.'],
    ['Tombstones', 'All three open the coffin again, speed up the spinner or set the safety pins.'],
    ['Safety pins', 'One in each outer lane. It shoots a lost ball back into play, once.'],
    ['Combos', 'Chain any of the big shots within six seconds.'],
    ['Plunger', 'A light hops from pumpkin to pumpkin. Hit the lit one first for 20,000.'],
  ],
};
})(self);
