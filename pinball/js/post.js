/* The camera: soft shade where things touch, a lens that blurs what is far away, light that spills, and film instead of a sensor. */
(function (root) {
'use strict';
const vert = 'varying vec2 uv0; void main() { uv0 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
class Post {
  constructor(r) {
    this.r = r; this.on = true; this.fine = true; this.strength = .8; this.expose = 1.3; const half = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), one = v => ({ value: v }), v2 = () => one(new THREE.Vector2());
    this.main = half({ depthBuffer: true, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.main.depthTexture.format = THREE.DepthFormat; this.levels = [0, 1, 2, 3].map(() => [half(), half()]); this.shade = [half({ type: THREE.UnsignedByteType }), half({ type: THREE.UnsignedByteType })]; this.far = [[half(), half()], [half(), half()]];
    const mat = (f, u) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.bright = mat('varying vec2 uv0; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.); vec3 q = min(texture2D(t, uv0 + o * px).rgb, vec3(12.)); float l = max(q.r, max(q.g, q.b)); c += q * smoothstep(.85, 1.35, l) / (1. + l * .25); } gl_FragColor = vec4(c * .25, 1.); }', { t: one(null), px: v2() });
    this.blur = mat('varying vec2 uv0; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, uv0).rgb * .227; c += (texture2D(t, uv0 + d * 1.385).rgb + texture2D(t, uv0 - d * 1.385).rgb) * .316; c += (texture2D(t, uv0 + d * 3.231).rgb + texture2D(t, uv0 - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: one(null), d: v2() });
    this.copy = mat('varying vec2 uv0; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, uv0 + px * vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.)).rgb, vec3(9.)); gl_FragColor = vec4(c * .25, 1.); }', { t: one(null), px: v2() });
    // how much of the light around it reaches a point: feel around for things close by
    const place = 'uniform highp sampler2D z; uniform mat4 inv; vec3 at(vec2 u) { vec4 p = inv * vec4(vec3(u, texture2D(z, u).r) * 2. - 1., 1.); return p.xyz / p.w; }';
    this.ao = mat(`varying vec2 uv0; ${place} uniform vec2 px; uniform float zoom;
      void main() { if (texture2D(z, uv0).r > .99999) { gl_FragColor = vec4(1.); return; } vec3 p = at(uv0), a = at(uv0 + vec2(px.x, 0.)) - p, b = p - at(uv0 - vec2(px.x, 0.)), c = at(uv0 + vec2(0., px.y)) - p, d = p - at(uv0 - vec2(0., px.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
        float o = 0., turn = 6.283 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))), R = 34.;
        for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., g = turn + float(i) * 2.399963; vec3 q = at(uv0 + vec2(cos(g), sin(g)) * vec2(px.x / px.y, 1.) * k * R * zoom / -p.z) - p; float l = length(q); o += max(0., dot(q, n) / (l + .5) - .08) * smoothstep(R * 1.5, R * .3, l); }
        gl_FragColor = vec4(vec3(clamp(1. - o * .2, 0., 1.)), 1.); }`, { z: one(this.main.depthTexture), inv: one(new THREE.Matrix4()), px: v2(), zoom: one(1) });
    this.calm = mat(`varying vec2 uv0; uniform sampler2D t; ${place} uniform vec2 px; void main() { float a = 0., w = 0., d = at(uv0).z; for (int i = 0; i < 16; i++) { vec2 u = uv0 + (vec2(i % 4, i / 4) - 1.5) * px; float k = 1. / (1. + abs(at(u).z - d) * .12); a += texture2D(t, u).r * k; w += k; } gl_FragColor = vec4(vec3(a / w), 1.); }`, { t: one(null), z: one(this.main.depthTexture), inv: one(new THREE.Matrix4()), px: v2() });
    this.mix = mat(`varying vec2 uv0; uniform sampler2D t, a, b, c, d, s, f1, f2; uniform highp sampler2D z; uniform mat4 world; uniform float k, flash, fine, lens, expose; uniform vec3 tint;
      vec3 film(vec3 x) { return x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); }
      void main() { vec3 q = texture2D(t, uv0).rgb;
        if (fine > .5) { vec4 p = world * vec4(vec3(uv0, texture2D(z, uv0).r) * 2. - 1., 1.); p.xyz /= p.w; float l = max(q.r, max(q.g, q.b)); q *= mix(texture2D(s, uv0).r, 1., smoothstep(.7, 1.8, l));
          float o = max(max(abs(p.x) - 335., -p.z - 690.), -p.y - 430.); o = smoothstep(lens, lens + 330., o); q = mix(mix(q, texture2D(f1, uv0).rgb, min(1., o * 3.)), texture2D(f2, uv0).rgb, smoothstep(.3, 1., o)); }
        q += (texture2D(a, uv0).rgb * .5 + texture2D(b, uv0).rgb * .55 + texture2D(c, uv0).rgb * .6 + texture2D(d, uv0).rgb * .6) * k;
        q *= tint; vec2 v = uv0 - .5; q *= 1. - dot(v, v) * .8; q += flash * vec3(1., .75, .4);
        q = film(max(q, vec3(0.)) * .6 * expose) * 1.06; q = max(vec3(0.), mix(vec3(dot(q, vec3(.3, .59, .11))), q, 1.07));
        float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; q += g * (.003 + .009 * sqrt(max(0., q.g)) * (1. - q.g)); gl_FragColor = vec4(q, 1.);
        #include <colorspace_fragment>
      }`, { t: one(null), a: one(null), b: one(null), c: one(null), d: one(null), s: one(null), f1: one(null), f2: one(null), z: one(this.main.depthTexture), world: one(new THREE.Matrix4()), k: one(.8), flash: one(0), fine: one(1), lens: one(20), expose: one(1.3), tint: one(new THREE.Color(1, 1, 1)) });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.tri = new THREE.Mesh(g, this.bright); this.tri.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.tri); this.flash = 0; this.lens = 20;
  }
  size() {
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()), at = k => [Math.max(2, s.x >> k), Math.max(2, s.y >> k)]; this.main.setSize(s.x, s.y); this.w = s.x; this.h = s.y;
    this.levels.forEach((l, i) => l.forEach(t => t.setSize(...at(i + 2)))); this.shade.forEach(t => t.setSize(...at(1))); this.far.forEach((l, i) => l.forEach(t => t.setSize(...at(i + 2))));
  }
  dispose() { this.main.depthTexture.dispose(); [this.main, ...this.levels.flat(), ...this.shade, ...this.far.flat()].forEach(t => t.dispose()); for (const m of [this.bright, this.blur, this.copy, this.ao, this.calm, this.mix]) m.dispose(); this.tri.geometry.dispose(); }
  pass(m, to) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  soften([a, b], k = 1) { const B = this.blur.uniforms; B.t.value = a.texture; B.d.value.set(k / a.width, 0); this.pass(this.blur, b); B.t.value = b.texture; B.d.value.set(0, k / a.height); this.pass(this.blur, a); }
  render(scene, cam) {
    const r = this.r, L = this.levels, M = this.mix.uniforms; r.setRenderTarget(this.main); r.render(scene, cam);
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.fine) {
      const A = this.ao.uniforms, [a, b] = this.shade; A.inv.value.copy(cam.projectionMatrixInverse); A.px.value.set(1 / a.width, 1 / a.height); A.zoom.value = cam.projectionMatrix.elements[5] / 2; this.pass(this.ao, b);
      const C = this.calm.uniforms; C.t.value = b.texture; C.inv.value.copy(A.inv.value); C.px.value.copy(A.px.value); this.pass(this.calm, a);
      const F = this.far, K = this.copy.uniforms; K.t.value = this.main.texture; K.px.value.set(1 / this.w, 1 / this.h); this.pass(this.copy, F[0][0]); this.soften(F[0]); K.t.value = F[0][0].texture; K.px.value.set(.5 / F[0][0].width, .5 / F[0][0].height); this.pass(this.copy, F[1][0]); this.soften(F[1], 1.4); this.soften(F[1], 2.4);
      M.s.value = a.texture; M.f1.value = F[0][0].texture; M.f2.value = F[1][0].texture; M.world.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    }
    if (this.on) {
      this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.bright, L[0][0]);
      const B = this.blur.uniforms; L.forEach(([a, b], i) => { B.t.value = i ? L[i - 1][0].texture : a.texture; B.d.value.set(1 / a.width, 0); this.pass(this.blur, b); B.t.value = b.texture; B.d.value.set(0, 1 / a.height); this.pass(this.blur, a); });
    }
    M.t.value = this.main.texture; ['a', 'b', 'c', 'd'].forEach((k, i) => { M[k].value = L[i][0].texture; }); M.k.value = this.on ? this.strength : 0; M.flash.value = this.flash; M.fine.value = this.fine ? 1 : 0; M.lens.value = this.lens; M.expose.value = this.expose; this.pass(this.mix, null); r.shadowMap.autoUpdate = auto;
  }
}
root.Post = Post;
})(self);
