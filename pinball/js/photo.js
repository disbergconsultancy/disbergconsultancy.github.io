/* Shapes and light that were worked out beforehand (see build/), and the materials that show them.
   What a surface gets from lamps and from everything around it is stored; mirrors, glass, the ball's shadow and flashing lamps are worked out here. */
(function (root) {
'use strict';
const BASE = document.currentScript.src.replace(/photo\.js.*$/, ''), PARTS = ['shapes', 'light', 'field', 'art'];
// a box of files: fetched and unpacked once, the first time somebody needs it
class Box {
  constructor(dir, files) { this.dir = dir; this.files = files; this.raw = new Map(); this.packed = new Map(); }
  put(name, b64) { this.raw.set(name, b64); }
  bytes(name) { const s = atob(this.raw.get(name)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); this.raw.delete(name); return b; }
  fetch(step) {
    return this.busy = this.busy || Promise.all(this.files.map(f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + this.dir + f + '.js'; s.onload = () => { s.remove(); step(); ok(); }; s.onerror = () => { s.remove(); no(new Error('could not load ' + this.dir + f)); }; document.head.append(s); })))
      .then(() => { this.unpack(); for (const n of [...this.raw.keys()]) this.packed.set(n, new Blob([this.bytes(n)], { type: 'image/webp' })); }).catch(e => { this.busy = null; throw e; });
  }
  unpack() {}
}
// what all three machines share: the hall, and pictures of the machines as they stand next to each other
const Hall = root.Hall = new Box('hall/', ['pictures']);
class Data extends Box {
  constructor(id) { super(id + '/data/', PARTS); this.img = {}; }
  unpack() { this.meta = JSON.parse(new TextDecoder().decode(this.bytes('shapes.json'))); this.bin = this.bytes('shapes.bin').buffer; }
  // pictures stay packed; they are opened for each visit, and closed one by one as the graphics card takes them over. Phones get the hall in half size
  async open() {
    const o = { imageOrientation: 'flipY', premultiplyAlpha: 'none' }, small = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600, half = { 'hall-all': 1536, 'table-hall': 1024, carpet: 768, cometGlass: 600, orbitGlass: 600, manorGlass: 600, plastics: 1080 }, L = new Map(this.packed); this.img = {};
    for (const m of Object.values(this.meta.mats)) if (m.image && !L.has(m.image)) L.set(m.image, Hall.packed.get(m.image));
    await Promise.all([...L].map(async ([n, b]) => { this.img[n] = await createImageBitmap(b, small && half[n] ? { ...o, resizeWidth: half[n], resizeQuality: 'high' } : o); }));
  }
  // tell how far along it is
  async load(tell = () => {}) { let done = 0; const all = this.files.length + Hall.files.length + 1, step = () => tell(++done / all); await Promise.all([this.fetch(step), Hall.fetch(step)]); await this.open(); tell(1); }
}
const UNPACK = 'vec3 unpack(vec3 v) { return 12. * pow(v, vec3(2.6)); }';

class Photo {
  constructor(view, data) {
    this.v = view; this.data = data; this.tex = {}; const one = v => ({ value: v }), black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
    // shared by every surface: how bright each set of lamps is now, and where the balls are
    this.u = { gi: one(new THREE.Color(1, 1, 1)), room: one(1), f0: one(new THREE.Color(0, 0, 0)), f1: one(new THREE.Color(0, 0, 0)), f2: one(new THREE.Color(0, 0, 0)), orb: one([0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 0))), probe: one(new THREE.Vector3(0, 46, 60)) }; this.black = black;
  }
  map(name, color = true, repeat = false) {
    const k = name + repeat; if (this.tex[k]) return this.tex[k]; const t = new THREE.Texture(this.data.img[name]); t.flipY = false; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = color ? this.v.max : 1; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!color) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.onUpdate = () => { t.onUpdate = null; this.data.img[name].close(); }; t.needsUpdate = true; return this.tex[k] = t;
  }
  // stored light, for any standard material. far: the hall, which has one set of light only
  light(m, part, { near = true, lend = part === 'lend' } = {}) {
    if (lend) part = null;
    // lend: something that moves about or was added later borrows the light of the wood around it, or of another place if there is none: userData.lamp says where, and how much
    const u = this.u, before = m.onBeforeCompile, lm = lend ? 'vLn' : 'vLm', L = lend ? { l0: this.map('field-gi', false), l1: this.map('field-hall', false), l2: this.map('field-flash', false) } : part && (part === 'hall' ? { l0: this.map('hall-all', false), l1: this.black, l2: this.black } : { l0: this.map(part + '-gi', false), l1: this.map(part + '-hall', false), l2: this.map(part + '-flash', false) });
    m.userData.photo = true; m.customProgramCacheKey = () => 'photo' + part + near + lend + !!m.alphaTest;
    m.onBeforeCompile = s => {
      before && before.call(m, s); Object.assign(s.uniforms, u); if (L) for (const k in L) s.uniforms[k] = { value: L[k] }; s.uniforms.lamp = m.userData.lamp = m.userData.lamp || { value: new THREE.Vector3() };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lm; varying vec2 vLm; varying vec3 vWp, vWn;').replace('#include <project_vertex>', `#include <project_vertex>\nvWp = (modelMatrix * vec4(position, 1.)).xyz; vLm = ${lend ? 'vec2(0.)' : part === 'field' ? 'uv' : 'lm'}; vWn = normalize(mat3(modelMatrix) * normal);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vLm; varying vec3 vWp, vWn; uniform sampler2D l0, l1, l2; uniform vec3 gi, f0, f1, f2, probe; uniform float room; uniform vec3 lamp; uniform vec4 orb[4]; ${UNPACK} vec3 bake; float open;`)
        .replace('#include <lights_fragment_begin>', `
          ${part || lend ? `{ ${lend ? 'vec3 ln = normalize(vWn); vec2 lq = mix(vWp.xz, lamp.xy, lamp.z) + ln.xz * 46., vLn = clamp(vec2(lq.x / 540. + .5, .5 - lq.y / 1080.), .02, .98);' : ''} ${lend ? 'vec2 lo = vec2(.02, .01); vec4 a = (texture2D(l0, vLn + lo) + texture2D(l0, vLn - lo) + texture2D(l0, vLn + lo * vec2(1., -1.)) + texture2D(l0, vLn + lo * vec2(-1., 1.))) * .25;' : 'vec4 a = texture2D(l0, vLm);'} bake = unpack(a.rgb) * ${part === 'hall' ? '5.' : 'gi'}; ${part === 'hall' ? '' : `bake += unpack(texture2D(l1, ${lm}).rgb) * room; vec3 q = unpack(texture2D(l2, ${lm}).rgb); bake += q.r * f0 + q.g * f1 + q.b * f2;`} ${lend ? 'bake *= (.62 + .38 * ln.y) * mix(.55, 1., smoothstep(0., 26., vWp.y));' : ''} }` : 'bake = vec3(0.);'}
          { vec3 wn = normalize(vWn); float s = 1.; for (int i = 0; i < 4; i++) { vec3 d = orb[i].xyz - vWp; float l = dot(d, d), r = orb[i].w; if (r > 0. && l < r * r * 90.) { float c = dot(wn, d) / sqrt(l); s *= 1. - .92 * clamp(c * 1.15 + .15, 0., 1.) * min(1., r * r / l); } } bake *= s; open = ${part || lend ? 's * mix(.3, 1., smoothstep(0., .3, dot(bake, vec3(.3, .5, .2))))' : 's'}; }
          #include <lights_fragment_begin>`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${part || lend ? 'iblIrradiance = vec3(0.); reflectedLight.indirectDiffuse += bake * material.diffuseColor; reflectedLight.indirectSpecular += bake * material.specularColor * metalnessFactor * .65 * smoothstep(.2, .42, material.roughness);' : ''} radiance *= open;`)
        // a mirror inside the table sees the playfield where it really is, not from the middle of the table
        .replace('#include <envmap_physical_pars_fragment>', !near ? '#include <envmap_physical_pars_fragment>' : THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', 'reflectVec = inverseTransformDirection( reflectVec, viewMatrix ); if (reflectVec.y < -.01) { vec3 hit = vWp + reflectVec * (vWp.y / -reflectVec.y); reflectVec = normalize(hit - probe); } else { vec3 far = vWp + reflectVec * 420.; reflectVec = normalize(far - probe); }'));
    }; return m;
  }
  std(o, wear) { return Real.worn(new THREE.MeshStandardMaterial(o), this.v.wear, wear); }
  // one material of the list written by the build, for one kind of place
  material(g, part, far) {
    const v = this.v, map = g.image ? this.map(g.image, true, ['carpet', 'maple', 'walnut', 'boards', 'shingles', 'rind'].includes(g.image)) : null, color = g.color, o = { color, map, roughness: g.rough, metalness: g.metal > .5 ? 1 : 0, envMapIntensity: 1, side: THREE.DoubleSide };
    if (g.kind === 'metal') return this.light(this.std({ ...o, envMap: far ? v.hallEnv : null, envMapIntensity: far ? 2.2 : 2.6 }, { grime: g.rough < .15 ? .3 : .5, scratch: .1, brush: g.name === 'brushed' || g.name === 'inox' ? .3 : 0 }), null, { near: !far, lend: !far });
    if (g.kind === 'glow') return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(g.image ? .8 : g.name === 'slot' ? .7 : Math.min(2.6, g.glow * .26)), map, alphaTest: g.clip ? .5 : 0, side: THREE.DoubleSide });
    const q = this.std({ ...o, envMap: part === 'hall' ? v.hallEnv : null, envMapIntensity: g.kind === 'field' ? 0 : part === 'hall' ? .6 : g.coat ? 1.2 : 1 }, { grime: .3, scratch: g.kind === 'print' ? .1 : .05 }); return this.light(q, part, { near: part !== 'hall' });
  }
  geometry(t) {
    const stride = 24, n = new Uint16Array(this.data.bin, t.at, t.v * 12), f = new Float32Array(this.data.bin, t.at, t.v * 6), b = new Int8Array(this.data.bin, t.at, t.v * stride), g = new THREE.BufferGeometry();
    // unpacked to plain arrays: moving parts get their own middle point, and some phones dislike mixed ones
    const P = new Float32Array(t.v * 3), N = new Int8Array(t.v * 4), U = new Float32Array(t.v * 2), L = new Uint16Array(t.v * 2); for (let i = 0; i < t.v; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = n[i * 12 + k] / 65535 * t.size[k] + t.lo[k]; N[i * 4 + k] = b[i * 24 + 8 + k]; } L[i * 2] = n[i * 12 + 6]; L[i * 2 + 1] = n[i * 12 + 7]; U[i * 2] = f[i * 6 + 4]; U[i * 2 + 1] = f[i * 6 + 5]; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('lm', new THREE.BufferAttribute(L, 2, true)); const at = t.at + t.v * stride; g.setIndex(new THREE.BufferAttribute(t.wide ? new Uint32Array(this.data.bin, at, t.i) : new Uint16Array(this.data.bin, at, t.i), 1)); return g;
  }
  // coloured clear plastic: it dyes what is behind it, and shines on top
  tint(geo, color, to, order = 4) {
    const dye = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, vertexShader: 'varying vec3 n, p; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); p = -q.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 n, p; uniform vec3 c; void main() { float t = min(3., .62 / max(.12, abs(dot(normalize(n), normalize(p))))); gl_FragColor = vec4(pow(mix(c, vec3(1.), .12), vec3(t)), 1.); }' });
    const shine = this.light(this.std({ color: '#000', roughness: .07, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 1.1, emissive: color, emissiveIntensity: .05 }, { grime: .3, scratch: .1 }), null), a = new THREE.Mesh(geo, dye), b = new THREE.Mesh(geo, shine); a.renderOrder = order; b.renderOrder = order + .5; to.add(a, b); return shine;
  }
  // the sheet of glass over the table: it shows the hall behind you, the backglass, and years of wiping
  glass(corners, back) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const inv = back.matrixWorld.clone().invert();
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { env: { value: this.map('env', false) }, art: { value: this.map('backglassLit') }, wear: { value: this.v.wear }, inv: { value: inv }, k: { value: 1 }, glow: { value: 1 } },
      vertexShader: 'varying vec3 w; void main() { vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      fragmentShader: `varying vec3 w; uniform sampler2D env, art, wear; uniform mat4 inv; uniform float k, glow; ${UNPACK}
        void main() { vec3 n = normalize(cross(dFdx(w), dFdy(w))), v = normalize(cameraPosition - w); if (dot(n, v) < 0.) n = -n; vec3 r = reflect(-v, n); float F = .055 + .9 * pow(1. - max(0., dot(n, v)), 5.);
          vec2 e = vec2(atan(r.x, -r.z) / 6.28319 + .5, asin(clamp(r.y, -1., 1.)) / 3.14159 + .5); vec3 c = unpack(texture2D(env, e).rgb);
          vec3 o = (inv * vec4(w, 1.)).xyz, d = mat3(inv) * r; float t = -o.z / d.z; vec3 h = o + d * t; vec2 u = vec2(h.x / 604., (h.y - 240.) / 438.) + .5; if (t > 0. && u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) c = texture2D(art, u).rgb * texture2D(art, u).rgb * .85 * glow;
          float smear = texture2D(wear, w.xz * .0021).r * texture2D(wear, w.xz * .0009 + .3).r, line = texture2D(wear, w.xz * .004).g; gl_FragColor = vec4((c * F * (1. - .25 * smear) + vec3(.9, .8, .75) * (.003 * smear + .0025 * line)) * k, 1.); }` });
    const q = new THREE.Mesh(g, m); q.renderOrder = 12; return q;
  }
  dispose() { Object.values(this.tex).forEach(t => t.dispose()); this.black.dispose(); }
}
Object.assign(root, { Photo, Data });
})(self);
