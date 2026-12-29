/* What makes things look real: worn surfaces, a lacquered playfield that mirrors what stands on it, and bulbs that are hot in the middle. */
(function (root) {
'use strict';

// a tile of wear. red: clouds of grease and dust, green: fine scratches, blue: grain
function wearTile() {
  const N = 256, [c, g] = Paint.canvas(N, N); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647, img = g.createImageData(N, N), d = img.data, cloud = new Float32Array(N * N);
  for (const [n, a] of [[4, .42], [9, .28], [21, .18], [52, .12]]) { const q = Array.from({ length: n * n }, r), at = (x, y) => q[(y % n) * n + x % n]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, e = t => t * t * (3 - 2 * t), a1 = e(u - i), b1 = e(v - j); cloud[y * N + x] += a * ((at(i, j) * (1 - a1) + at(i + 1, j) * a1) * (1 - b1) + (at(i, j + 1) * (1 - a1) + at(i + 1, j + 1) * a1) * b1); } }
  const [k, q] = Paint.canvas(N, N); q.fillStyle = '#000'; q.fillRect(0, 0, N, N); q.lineCap = 'round';
  for (let i = 0; i < 420; i++) { const x = r() * N, y = r() * N, l = 8 + r() * 60, a = r() * 6.283, b = a + (r() - .5) * .7; q.globalAlpha = .1 + r() * .5; q.strokeStyle = '#fff'; q.lineWidth = .35 + r() * .6; for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) { q.beginPath(); q.moveTo(x + ox, y + oy); q.quadraticCurveTo(x + ox + Math.cos(a) * l / 2, y + oy + Math.sin(a) * l / 2, x + ox + Math.cos(b) * l, y + oy + Math.sin(b) * l); q.stroke(); } }
  const z = q.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) { d[i * 4] = Math.max(0, Math.min(255, (cloud[i] - .5) * 420 + 128)); d[i * 4 + 1] = z[i * 4]; d[i * 4 + 2] = r() * 255; d[i * 4 + 3] = 255; } g.putImageData(img, 0, 0); void k;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// give a standard material a used surface. grime: how blotchy its shine is, scratch: how scratched, brush: grain in the metal
function worn(m, tile, { grime = .26, scratch = .08, brush = 0, along = 'z' } = {}) {
  const u = { wearT: { value: tile }, wearK: { value: new THREE.Vector3(grime, scratch, brush) }, wearA: { value: along === 'x' ? 1 : 0 } }; m.userData.wear = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); if (m.userData.gloss) Object.assign(s.uniforms, m.userData.gloss);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb; varying vec4 vRe; uniform mat4 mirrorM;').replace('#include <project_vertex>', '#include <project_vertex>\nvOb = position; vRe = mirrorM * modelMatrix * vec4(position, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb; varying vec4 vRe; uniform sampler2D wearT, mirrorT; uniform vec3 wearK; uniform float mirrorK, wearA; float hair; vec3 wear1, wear2;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec3 wn = abs(cross(dFdx(vOb), dFdy(vOb))); vec2 wq = wn.y >= max(wn.x, wn.z) ? vOb.xz : wn.x > wn.z ? vOb.zy : vOb.xy;
          wear1 = texture2D(wearT, wq * .0043 + .13).rgb; wear2 = texture2D(wearT, wq * .017).rgb; 
          vec2 hq = wn.y >= max(wn.x, wn.z) && wearA > .5 ? vOb.zx : wn.y >= max(wn.x, wn.z) ? vOb.xz : vOb.yz + vOb.yx; hair = texture2D(wearT, vec2(hq.x * .31, hq.y * .0016)).b * .6 + texture2D(wearT, vec2(hq.x * .083, hq.y * .0009)).b * .4 - .5;
          float gr = wear1.r * .6 + wear2.r * .4;
          roughnessFactor = clamp(roughnessFactor * (1. + (gr - .42) * 1.5 * wearK.x) + wear2.g * wearK.y, .04, 1.); roughnessFactor = clamp(roughnessFactor + hair * wearK.z * 1.4, .04, 1.); diffuseColor.rgb *= 1. + hair * wearK.z * 1.6; diffuseColor.rgb *= 1. - .3 * wearK.x * smoothstep(.45, .85, gr); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(hair, hair * .4, 0.) * wearK.z + vec3(wear2.g - .1, wear1.g - .1, 0.) * wearK.y * .12);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (metalnessFactor > .5) { vec3 ds = reflectedLight.directSpecular; float top = wearK.z > 0. ? .5 : .75, dm = max(ds.r, max(ds.g, ds.b)); reflectedLight.directSpecular = ds * (top / (top + dm)) * 1.3; vec3 is = reflectedLight.indirectSpecular; float im = max(is.r, max(is.g, is.b)); reflectedLight.indirectSpecular = is * min(1., 1.5 / max(im, .001)); }\n#ifdef MIRROR\nreflectedLight.directSpecular *= .22;\n#endif')
      .replace('#include <opaque_fragment>', `
        #ifdef MIRROR
        { vec2 q = vRe.xy / vRe.w; float nv = saturate(dot(normalize(vViewPosition), normal)), F = .05 + .95 * pow(1. - nv, 5.); vec2 o = (vec2(wear1.r, wear2.r) - .5) * .006;
          vec3 re = texture2D(mirrorT, q + o, .6).rgb * .6 + texture2D(mirrorT, q + o * 2., 2.6).rgb * .4; outgoingLight += min(re, vec3(5.)) * F * mirrorK * (1. - .35 * smoothstep(.4, .8, wear1.r)); }
        #endif
        #include <opaque_fragment>`);
  };
  // without a mirror the shader still names these, so they need a value
  u.mirrorM = { value: new THREE.Matrix4() }; u.mirrorT = { value: null }; u.mirrorK = { value: 0 }; return m;
}

// the table again, seen from under the playfield: what the lacquer reflects
class Gloss {
  constructor(view, m) {
    this.v = view; this.on = true; this.hide = []; this.k = 1; this.cam = new THREE.PerspectiveCamera(); this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.m = m; m.defines = { ...m.defines, MIRROR: '' }; const w = m.userData.wear; w.mirrorT.value = this.rt.texture; this.u = w; m.needsUpdate = true;
  }
  size(w, h) { this.rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }
  dispose() { this.rt.dispose(); }
  render(scene, cam) {
    this.u.mirrorK.value = this.on ? this.k : 0; if (!this.on) return;
    const c = this.cam, r = this.v.r, y = this.v.table.position.y; const flip = v => { v.y = 2 * y - v.y; return v; };
    const pos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), dir = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), up = new THREE.Vector3(0, 1, 0).transformDirection(cam.matrixWorld);
    c.position.copy(flip(pos.clone())); c.up.set(up.x, -up.y, up.z).negate(); c.lookAt(flip(pos.clone().add(dir))); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    this.u.mirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // cut away everything below the playfield
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y - .8).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix, e = P.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; c.projectionMatrixInverse.copy(P).invert();
    const was = this.hide.map(o => o.visible), auto = r.shadowMap.autoUpdate; this.hide.forEach(o => { o.visible = false; }); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = auto; this.hide.forEach((o, i) => { o.visible = was[i]; });
  }
}

// a glowing thing with depth: hottest where you look straight into it. Its colour works as on any material
function hot(color, k, edge = .28, power = 1.4) {
  const c = new THREE.Color(color).multiplyScalar(k), m = new THREE.ShaderMaterial({ uniforms: { c: { value: c }, e: { value: new THREE.Vector2(edge, power) } }, vertexShader: 'varying vec3 n, p; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); p = -q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec3 n, p; uniform vec3 c; uniform vec2 e; void main() { float v = pow(max(0., dot(normalize(n), normalize(p))), e.y); vec3 q = c * mix(e.x, 1.35, v); q = mix(q, vec3(max(q.r, max(q.g, q.b))), smoothstep(.75, 1., v) * .45); gl_FragColor = vec4(q, 1.); }' }); m.color = c; return m;
}
// a moulded lens with a lamp behind it, white on black, to be tinted
function lens() {
  const [c, g] = Paint.canvas(128, 128), q = g.createRadialGradient(64, 64, 3, 64, 64, 66); q.addColorStop(0, '#fff'); q.addColorStop(.22, '#e8e8e8'); q.addColorStop(.6, '#7c7c7c'); q.addColorStop(1, '#2c2c2c'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.07)'; g.fillRect(i * 8, 0, 8, 128); g.fillStyle = i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.05)'; g.fillRect(0, i * 8, 128, 8); } return c;
}
// what years of play do to a printed playfield: dull patches, swirls, dirt along the edges and round the posts
function age(g, w, h, k = 1) {
  let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.save(); g.lineCap = 'round';
  for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h, l = 10 + r() * 70, a = Math.PI / 2 + (r() - .5) * 1.5; g.globalAlpha = (.025 + r() * .06) * k; g.strokeStyle = r() < .6 ? '#fff' : '#000'; g.lineWidth = .25 + r() * .5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + (r() - .5) * 8, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, q = 20 + r() * 80, f = g.createRadialGradient(x, y, 0, x, y, q); g.globalAlpha = (.04 + r() * .07) * k; f.addColorStop(0, r() < .5 ? '#2a1a10' : '#d8c8b0'); f.addColorStop(1, 'rgba(60,40,30,0)'); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); }
  g.globalAlpha = .5 * k; for (const [a, b, c, d] of [[0, 0, 40, 0], [w, 0, w - 40, 0], [0, 0, 0, 40], [0, h, 0, h - 60]]) { const f = g.createLinearGradient(a, b, c, d); f.addColorStop(0, '#0a0604'); f.addColorStop(1, 'rgba(10,6,4,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); } g.restore();
}
root.Real = { wearTile, worn, Gloss, hot, lens, age };
})(self);
