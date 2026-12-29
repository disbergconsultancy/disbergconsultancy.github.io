/* Comet Rodeo: light that spills. Whatever is brighter than white glows into its surroundings. */
(function (root) {
'use strict';
const vert = 'varying vec2 uv0; void main() { uv0 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
class Post {
  constructor(r) {
    this.r = r; this.on = true; this.strength = .8; const half = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = half({ depthBuffer: true, samples: 4 }); this.levels = [0, 1, 2, 3].map(() => [half(), half()]);
    const mat = (f, u) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.bright = mat('varying vec2 uv0; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.); vec3 q = min(texture2D(t, uv0 + o * px).rgb, vec3(12.)); float l = max(q.r, max(q.g, q.b)); c += q * smoothstep(.85, 1.35, l) / (1. + l * .25); } gl_FragColor = vec4(c * .25, 1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.blur = mat('varying vec2 uv0; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, uv0).rgb * .227; c += (texture2D(t, uv0 + d * 1.385).rgb + texture2D(t, uv0 - d * 1.385).rgb) * .316; c += (texture2D(t, uv0 + d * 3.231).rgb + texture2D(t, uv0 - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.mix = mat(`varying vec2 uv0; uniform sampler2D t, a, b, c, d; uniform float k, flash; uniform vec3 tint;
      void main() { vec3 q = texture2D(t, uv0).rgb; q += (texture2D(a, uv0).rgb * .5 + texture2D(b, uv0).rgb * .55 + texture2D(c, uv0).rgb * .6 + texture2D(d, uv0).rgb * .6) * k;
        q *= tint; q = max(vec3(0.), mix(vec3(dot(q, vec3(.3, .59, .11))), q, 1.14)); q = q * (.9 + .16 * smoothstep(0., .6, q)); vec2 v = uv0 - .5; q *= 1. - dot(v, v) * .62; q += flash * vec3(1., .75, .4);
        q = mix(q, 1. - exp(-(q - .7) / .55) * .3 - vec3(0.), step(.7, q)) ;                 // roll highlights off gently
        q += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 300.;
        gl_FragColor = vec4(q, 1.);
        #include <colorspace_fragment>
      }`, { t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null }, d: { value: null }, k: { value: .8 }, flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) } });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.tri = new THREE.Mesh(g, this.bright); this.tri.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.tri); this.flash = 0;
  }
  size() { const s = this.r.getDrawingBufferSize(new THREE.Vector2()); this.main.setSize(s.x, s.y); let w = s.x, h = s.y; for (const [a, b] of this.levels) { w = Math.max(2, w >> (a === this.levels[0][0] ? 2 : 1)); h = Math.max(2, h >> (a === this.levels[0][0] ? 2 : 1)); a.setSize(w, h); b.setSize(w, h); } }
  dispose() { this.main.dispose(); this.levels.flat().forEach(t => t.dispose()); for (const m of [this.bright, this.blur, this.mix]) m.dispose(); this.tri.geometry.dispose(); }
  pass(m, to) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, cam) {
    const r = this.r, L = this.levels, M = this.mix.uniforms; r.setRenderTarget(this.main); r.render(scene, cam);
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.on) {
      this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.bright, L[0][0]);
      const B = this.blur.uniforms; L.forEach(([a, b], i) => { B.t.value = i ? L[i - 1][0].texture : a.texture; B.d.value.set(1 / a.width, 0); this.pass(this.blur, b); B.t.value = b.texture; B.d.value.set(0, 1 / a.height); this.pass(this.blur, a); });
    }
    M.t.value = this.main.texture; ['a', 'b', 'c', 'd'].forEach((k, i) => { M[k].value = L[i][0].texture; }); M.k.value = this.on ? this.strength : 0; M.flash.value = this.flash; this.pass(this.mix, null); r.shadowMap.autoUpdate = auto;
  }
}
root.Post = Post;
})(self);
