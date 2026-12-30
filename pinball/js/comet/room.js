/* Comet Rodeo: the arcade hall. It is part of the stored shapes; what is left here is a tube that will not quite burn steady. */
(function (root) {
'use strict';
class Room {
  constructor(view) { this.v = view; this.shells = 0; this.dust = new THREE.Group(); this.next = 6; this.tubes = []; view.scene.traverse(o => { if (o.isMesh && o.material.color && o.material.isMeshBasicMaterial && !o.material.map) this.tubes.push({ m: o.material, c: o.material.color.clone() }); }); }
  update(t, dt, wild, calm) { if (calm) return; if (t > this.next) { this.sick = t + .5; this.next = t + 9 + Math.random() * 14; } const q = this.tubes[2]; if (q) q.m.color.copy(q.c).multiplyScalar(t < this.sick && Math.sin(t * 61) + Math.sin(t * 37) > .3 ? .35 : 1); }
}
root.Comet.Room = Room;
})(self);
