// 마지막 화면 처리: 한 곳에서만 그리도록 모은 통로 (main.js · 촬영 도구가 함께 씀)
// low/mid 는 바로 그리기(계단 현상은 브라우저가 줄여 줌). high 는 밝은 곳만 살짝 번지게 + 은은한 색 보정 + 가장자리 어둡게
import * as THREE from 'three';
let P = null;
const size = new THREE.Vector2(), VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
function make(renderer) {
  const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }, rt = () => new THREE.WebGLRenderTarget(4, 4, o), samples = Math.min(4, renderer.capabilities.maxSamples || 0);
  const full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }), A = [rt(), rt(), rt()], B = [rt(), rt(), rt()], cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const mat = (f, u, x = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...x }), q = new THREE.Mesh(tri), sc = new THREE.Scene(); q.frustumCulled = false; sc.add(q);
  // 줄이기: 첫 단계에서 밝은 곳만 남김 (한 점만 아주 밝아 깜빡이는 것을 막으려고 밝기로 나눠 평균)
  const down = mat(`uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 v; vec3 g(vec2 o){ vec3 c = min(texture2D(t, v+o*px).rgb, vec3(12.)); if (first > .5) { float l = max(c.r,max(c.g,c.b)); c *= smoothstep(.88,1.5,l); c /= 1.+l*.35; } return c; } void main(){ gl_FragColor = vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 1 } });
  const blur = mat(`uniform sampler2D t, u; uniform vec2 px; uniform float k; varying vec2 v; void main(){ vec3 c = texture2D(t,v).rgb*.25; c += (texture2D(t,v+px*vec2(1.3,0.)).rgb+texture2D(t,v-px*vec2(1.3,0.)).rgb+texture2D(t,v+px*vec2(0.,1.3)).rgb+texture2D(t,v-px*vec2(0.,1.3)).rgb)*.125; c += (texture2D(t,v+px*1.2).rgb+texture2D(t,v-px*1.2).rgb+texture2D(t,v+px*vec2(1.2,-1.2)).rgb+texture2D(t,v+px*vec2(-1.2,1.2)).rgb)*.0625; gl_FragColor = vec4(c+texture2D(u,v).rgb*k, 1.); }`, { t: { value: null }, u: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0 } });
  const last = mat(`uniform sampler2D t, b; varying vec2 v; void main(){ vec3 c = texture2D(t,v).rgb+texture2D(b,v).rgb*.42; float l = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, 1.05); c *= mix(vec3(.97,.99,1.035), vec3(1.025,1.005,.965), smoothstep(.05,.7,l)); c = mix(c, c*c*(3.-2.*min(c,vec3(1.))), .13*step(l,1.)); vec2 q = v-.5; c *= 1.-dot(q,q)*.38; gl_FragColor = vec4(max(c,0.), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`, { t: { value: null }, b: { value: null } }, { toneMapped: true });
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  return { full, A, B, cam, sc, q, down, blur, last, black, w: 0, h: 0, tri };
}
export function draw(renderer, scene, camera, q) {
  if (q !== 'high') { if (P) dropPost(); renderer.render(scene, camera); return; }
  if (!P) P = make(renderer); renderer.getDrawingBufferSize(size); const w = Math.max(2, size.x), h = Math.max(2, size.y);
  if (P.w !== w || P.h !== h) { P.w = w; P.h = h; P.full.setSize(w, h); for (let i = 0; i < 3; i++) for (const t of [P.A[i], P.B[i]]) t.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))); }
  const old = renderer.getRenderTarget(), pass = (m, t) => { P.q.material = m; renderer.setRenderTarget(t); renderer.render(P.sc, P.cam); }, sh = renderer.shadowMap.autoUpdate;
  renderer.setRenderTarget(P.full); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false;
  let src = P.full.texture; for (let i = 0; i < 3; i++) { const u = P.down.uniforms; u.t.value = src; u.px.value.set(0.5 / (w >> i), 0.5 / (h >> i)); u.first.value = i ? 0 : 1; pass(P.down, P.A[i]); src = P.A[i].texture; }
  for (let i = 2; i >= 0; i--) { const u = P.blur.uniforms, t = P.A[i]; u.t.value = t.texture; u.u.value = i < 2 ? P.B[i + 1].texture : P.black; u.k.value = i < 2 ? 0.85 : 0; u.px.value.set(1 / t.width, 1 / t.height); pass(P.blur, P.B[i]); }
  P.last.uniforms.t.value = P.full.texture; P.last.uniforms.b.value = P.B[0].texture; pass(P.last, old); renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(old);
}
export function dropPost() { if (!P) return; P.full.dispose(); for (const t of [...P.A, ...P.B]) t.dispose(); for (const m of [P.down, P.blur, P.last, P.black, P.tri]) m.dispose(); P = null; }
