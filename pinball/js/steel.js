/* Comet Rodeo: the ball. A mirror of polished steel that reflects the real table around it.
   Each ball carries a small cube of pictures taken from where it is; two faces are refreshed every frame. */
(function (root) {
'use strict';
const R = Engine.R, SIZE = 160;
const vert = `
varying vec3 vN, vW, vO; uniform mat3 roll;
void main() { vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vO = roll * normalize(position); gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = `
varying vec3 vN, vW, vO; uniform samplerCube cube; uniform vec3 at; uniform float heat, gain;
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), o = normalize(vO);
  // hairline scratches and worn patches, fixed to the ball so you can see it roll
  float s1 = noise(vec3(o.x * 70., o.y * 5., o.z * 9.) + 3.), s2 = noise(vec3(o.x * 6., o.y * 64., o.z * 11.) + 9.), worn = smoothstep(.45, .8, noise(o * 3.2 + 5.));
  n = normalize(n + (vec3(s1, s2, s1 * s2) - vec3(.5, .5, .25)) * (.014 + .02 * worn));
  float nv = max(0., dot(n, v)); vec3 r = reflect(-v, n);
  // the playfield is right underneath: aim at the point the ray really lands on
  vec3 d = r; if (r.y < -.02) { float t = min(-(vW.y - .5) / r.y, 900.); d = vW + r * t - at; }
  vec3 sharp = textureLod(cube, d, 0.).rgb, soft = textureLod(cube, d, 3.5).rgb;
  vec3 c = mix(sharp, soft, .1 + .22 * worn);
  c = mix(c * vec3(.80, .83, .87), c, pow(1. - nv, 4.));
  c = c * 1.12 + pow(c, vec3(2.)) * .22;                           // steel has deep darks and hard lights
  c *= mix(.3, 1., smoothstep(-1., -.25, n.y));                      // dark where it meets the table
  c *= gain; c += vec3(1., .32, .06) * heat * (.25 + pow(1. - nv, 2.) * 2.2);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

class Steel {
  constructor(view) { this.view = view; this.geo = new THREE.SphereGeometry(R, 48, 32); this.list = []; this.turn = 0; this.live = true; this.hide = []; }
  make() {
    const v = this.view, rt = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(R * .9, 7000, rt);
    cam.coordinateSystem = v.r.coordinateSystem; cam.updateCoordinateSystem(); cam.children.forEach(c => c.layers.enable(1)); v.scene.add(cam);
    const m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { cube: { value: rt.texture }, at: { value: new THREE.Vector3() }, roll: { value: new THREE.Matrix3() }, heat: { value: 0 }, gain: { value: 1 } } }));
    m.castShadow = true; v.table.add(m); this.list.push({ m, cam, rt, q: new THREE.Quaternion(), face: 0, fresh: true, x: 0, y: 0 });
  }
  update(balls, dt, heat) {
    while (this.list.length < balls.length) this.make();
    const ax = new THREE.Vector3(), dq = new THREE.Quaternion(), m4 = new THREE.Matrix4();
    this.list.forEach((s, i) => {
      const b = balls[i]; s.m.visible = !!b && !b.gone; if (!b || b.gone) { s.fresh = true; if (b) { s.x = b.x; s.y = b.y; } return; }
      const dx = b.x - s.x, dy = b.y - s.y, l = Math.hypot(dx, dy); s.x = b.x; s.y = b.y;
      if (l > .01 && l < 200) { ax.set(dy / l, 0, -dx / l); s.q.premultiply(dq.setFromAxisAngle(ax, l / R)); }
      s.m.position.set(b.x - 270, R + (b.h || 0) - (b.held && !b.locked ? 7 : 0), b.y - 540);
      const u = s.m.material.uniforms; u.roll.value.setFromMatrix4(m4.makeRotationFromQuaternion(dq.copy(s.q).invert())); u.heat.value += (heat - u.heat.value) * Math.min(1, dt * 3);
    });
  }
  dispose() { for (const s of this.list) s.rt.dispose(); this.geo.dispose(); }
  // take the pictures; only two of the six directions each frame, turn by turn between the balls
  look() {
    const on = this.list.filter(s => s.m.visible); if (!on.length) return;
    const r = this.view.r, shadow = r.shadowMap.autoUpdate, was = this.hide.map(o => o.visible), scene = this.view.scene; let s = on[this.turn++ % on.length]; const fresh = on.find(o => o.fresh); if (fresh) s = fresh; else if (!this.live) return;
    this.hide.forEach(o => { o.visible = false; }); r.shadowMap.autoUpdate = false; s.m.visible = false;
    s.cam.position.copy(s.m.position); s.cam.updateMatrixWorld(true); s.m.material.uniforms.at.value.copy(s.m.getWorldPosition(new THREE.Vector3()));
    for (let k = fresh ? 6 : 2; k > 0; k--) { r.setRenderTarget(s.rt, s.face); r.render(scene, s.cam.children[s.face]); s.face = (s.face + 1) % 6; }
    r.setRenderTarget(null); s.fresh = false; s.m.visible = true; r.shadowMap.autoUpdate = shadow; this.hide.forEach((o, i) => { o.visible = was[i]; });
  }
}
root.Steel = Steel;
})(self);
