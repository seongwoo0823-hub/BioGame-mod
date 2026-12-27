/* 바이오 파이터즈 — 25명 모델 불러오기, 만화 재질(칠한 그림·한 단 그늘·먹선·그린 얼굴), 자세(역운동학)와 동작 재생
   동작 자료는 anims.js, 모델은 tools/bio-fighters3d 에서 구운 것 */
(function () {
  'use strict';
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), RAD = Math.PI / 180, PX = 0.0016, AN_ = window.BF_ANIM;
  const { KEYS, BASE, STANCE, BEAT, HOLD, A, O, WIN, INTRO, MAP } = AN_;
  const LIGHT = V(-0.4, 0.6, 0.7).normalize(), VIEW = { cam: V(0, 1.4, 5), pix: { value: 0.001 } };   // 화면이 바뀔 때 main 이 채움
  const base = 'bio-fighters/model/', cache = {};

  /* ── 재질 ── */
  const VS = (ink) => `attribute vec4 paint, kind, ink; varying vec3 vPaint, vKind, vN, vV, vRest; varying vec2 vUv;
uniform vec3 uSway; uniform vec2 uBox; uniform float uTime, uPixel;
#include <common>
#include <skinning_pars_vertex>
void main(){ vPaint = paint.rgb; vKind = vec3(kind.x * 6.375, kind.y, kind.z); vUv = uv.x > .9999 ? vec2(-9.) : uv; vRest = position * uBox.x + uBox.y;
  vec3 objectNormal = ${ink ? 'ink.xyz' : 'normal'};
#include <skinbase_vertex>
#include <skinnormal_vertex>
  float s = kind.z; vec3 p_ = vRest + s * s * (uSway + vec3(sin(uTime * 2.1 + vRest.y * .05), .4 * sin(uTime * 1.7 + vRest.x * .06), cos(uTime * 1.9 + vRest.x * .05)) * 1.1);
  vec3 transformed = p_ * .0016;
#include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vN = normalize(mat3(modelMatrix) * objectNormal); vV = cameraPosition - w.xyz;
  ${ink ? 'float d = length(vV), t = clamp(d * uPixel * 1.45, .0002, .006); if (abs(vKind.x - 5.) < .1) t *= .8; if (vKind.x > 5.5) t = 0.; w.xyz += vN * t - normalize(vV) * .0011;' : ''}
  gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FS = `uniform vec3 uKey, uAir, uHA, uHB, uI1, uI2, uI3, uSkinSh; uniform vec4 uEye, uCell, uMap, uSideB; uniform vec3 uBeardC; uniform sampler2D uFringe, uArt; uniform vec2 uLook, uSlant; uniform float uShut, uTime; uniform vec3 aura, flashC, tintC; uniform float auraK, flash, dim, tintK;

varying vec3 vPaint, vKind, vN, vV, vRest; varying vec2 vUv; uniform sampler2D uPaint;
vec4 painted(){ vec4 c = vec4(vPaint, 1.); if (vUv.x > -1.) { vec4 t = texture2D(uPaint, vUv); if (t.a < .5) discard; c.rgb *= t.rgb / max(t.a, .01); } return c; }
float fill(float d){ return clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.); }
float oval(vec2 p, vec2 r){ float k = length(p / r); return k < .01 ? -min(r.x, r.y) : k * (k - 1.) / length(p / (r * r)); }
float arc(float s, float a, float b){ s = clamp(s, 0., 1.); return pow(s, a) * pow(1. - s, b); }
// p: the place on the face in the pixels of its drawing. uCell: half size and top of the drawn square
vec2 art(vec2 p, vec2 cell){ vec2 q = clamp(vec2((p.x + uCell.x) / (2. * uCell.x), (p.y - uCell.y) / (2. * uCell.x)), .002, .998); return vec2((q.x + cell.x) * .5, 1. - (q.y + cell.y) * .5); }
float lid(vec2 p){ vec2 m = texture2D(uArt, art(p, vec2(1., 1.))).rg; return uShut < .3 ? m.r : uShut < .8 ? m.g : 0.; }
vec3 drawFace(vec3 skin, vec2 p, float front, float lit, float hz){
  float aside = smoothstep(.45, .95, abs(uSlant.x)), out_ = abs(p.x) - uEye.x; if (out_ > 0.) p.x = sign(p.x) * (uEye.x + out_ * (1. + .85 * aside)); // seen from the side the eye is drawn shorter
  vec4 ink = texture2D(uArt, art(p, uShut < .3 ? vec2(0., 0.) : uShut < .8 ? vec2(1., 0.) : vec2(0., 1.)));
  vec3 c = mix(skin, skin * vec3(.90, .80, .765), smoothstep(.35, .65, texture2D(uArt, art(p, vec2(1., 1.))).b) * lit * front);
  float open = smoothstep(.4, .6, lid(p)), under = 1. - smoothstep(.4, .6, lid(p - vec2(0., uEye.w * .36)));
  if (open > 0.) {
    float side = p.x < 0. ? -1. : 1.; vec2 r = uEye.zw, q = (vec2(p.x - side * uEye.x, p.y - uEye.y) - (uLook + uSlant * vec2(.55, .4)) * r / vec2(7.8, 8.8)) / r;
    vec3 ball = mix(vec3(.965, .975, .985), vec3(.72, .74, .82), under); float d = length(q), w = fwidth(d) + .001;
    vec3 iris = mix(uI1, uI2, smoothstep(-.45, .35, q.y)); iris = mix(iris, uI3, smoothstep(.62 + w, .62 - w, length((q - vec2(0., .50)) / vec2(1., .72))) * .85); iris = mix(iris, uI1 * .72, smoothstep(.84 - w, .84 + w, d)); iris = mix(iris, uI1 * .42, smoothstep(.36 + w, .36 - w, d));
    iris *= mix(vec3(1.), vec3(.62, .64, .72), under); vec2 h = q + uSlant * .22 + vec2(.36, .40); iris = mix(iris, vec3(1.), smoothstep(.24 + w, .24 - w, length(h * vec2(1., 1.15)))); iris = mix(iris, vec3(1.), .7 * smoothstep(.11 + w, .11 - w, length(q + uSlant * .12 - vec2(.40, .42))));
    ball = mix(ball, iris, smoothstep(1. + w, 1. - w, d)); c = mix(c, ball * mix(.86, 1., lit), open);
  }
  if (uSideB.w > 0. && hz < 50.) { // beard seen from the side: its edge runs from the ear down to the moustache
    float d = uSideB.x + (uSideB.y - uSideB.x) * smoothstep(2., 46., hz) + .7 * sin(hz * 1.1) - p.y, w = fwidth(d) + .01, on = smoothstep(w, -w, d) * step(p.y, uSideB.z + 20.); float t = smoothstep(50., 40., hz); float sl = hz * 1.5 + p.y * .5; vec3 b = uBeardC * mix(1., .86, smoothstep(.86, .95, sin(sl)) * step(.1, sin(p.y * .75 + floor(sl / 6.283) * 2.3)));
    c = mix(c, b * mix(.82, 1., lit), on * t); c = mix(c, uBeardC * .5, smoothstep(.55 + w, .55 - w, abs(d)) * t * .8); ink.a *= 1. - t; }
  return mix(c, ink.rgb * mix(.82, 1., lit), ink.a);
}
void main(){
  vec4 c = painted(); float k = floor(vKind.x + .5); vec3 v = normalize(vV), n = normalize(vN); if (!gl_FrontFacing) n = -n;
  float skin = step(.5, k) * step(k, 1.5), hair = step(1.5, k) * step(k, 2.5), face = step(2.5, k) * step(k, 3.5), metal = step(3.5, k) * step(k, 4.5), glow = step(4.5, k) * step(k, 5.5);
  float turned = dot(n, uKey) * .5 + .5 + (vKind.y - .5) * .7, soft = max(.012, fwidth(turned)); float cutAt = .43 + .055 * hair, lit = smoothstep(cutAt - soft, cutAt + soft, turned);
  vec2 fp = vec2(vRest.x / uHA.x, 403.5 + (1348. - vRest.y - uHB.x) / uHA.y); float hz = (vRest.z - uHB.y) / uHA.z;
  if (face > .5) {
    float thrown = texture2D(uFringe, vec2((fp.x + 2.5 + 80.) / 160., 1. - (fp.y - 5.5 - 230.) / 180.)).r; lit = min(lit, 1. - smoothstep(.45, .55, thrown) * step(0., hz - 30.));
    c.rgb = c.rgb * mix(uSkinSh, vec3(1.), lit); float fr = smoothstep(.25, .6, abs(uSlant.x) < 1. ? 1. - abs(uSlant.x) : 0.);
    if (hz > -6.) c.rgb = drawFace(c.rgb, vec2(vRest.x / uMap.x + uMap.z, uMap.w + (1348. - vRest.y - uMap.y) / uMap.x), fr, lit, hz);
  } else {
    vec3 shade = vec3(.71, .735, .82); shade = mix(shade, vec3(.77, .67, .67), skin); shade = mix(shade, vec3(.69, .745, .835), hair); shade = mix(shade, vec3(.60, .63, .70), metal); shade = mix(shade, vec3(.80, .92, .97), glow);
    if (hair > .5) { // painted band of light with a ragged edge
      float a = atan(fp.x - 8., hz) * 7.3 + .5 * sin(atan(fp.x, hz) * 5.), id = floor(a), h = fract(sin(id * 12.99) * 437.5), r = abs(fract(a) - .5) * 2., m = 274. + 12. * (h - .5) + uSlant.y * 10.; float band = fill(abs(fp.y - m) - (5. + 9. * h) * (.75 - r)) * step(.35, fract(h * 7.3));
      c.rgb = mix(c.rgb, min(vec3(1.), c.rgb * 1.22 + .10), band * lit * .9 * step(fp.y, 330.));
    }
    c.rgb *= mix(shade, vec3(1.), lit);
    float edge = smoothstep(.70, .80, 1. - max(0., dot(n, v))) * step(0., n.y + .35); c.rgb += edge * uAir * (.045 + .05 * lit) * (1. - glow);
    if (metal > .5) c.rgb += .16 * smoothstep(.90, .93, dot(n, normalize(v + uKey)));
  }
  float fz_ = 1. - max(0., dot(n, v)); c.rgb = mix(c.rgb, c.rgb * tintC * 1.25, tintK * (1. - .75 * max(skin, face)));
  c.rgb += aura * auraK * (smoothstep(.35, .92, fz_) + .06); c.rgb = mix(c.rgb, flashC, flash); gl_FragColor = vec4(c.rgb * dim, 1.);
}`;
  const IFS = `uniform float dim, auraK; uniform vec3 aura;

varying vec3 vPaint, vKind, vN, vV, vRest; varying vec2 vUv; uniform sampler2D uPaint;
vec4 painted(){ vec4 c = vec4(vPaint, 1.); if (vUv.x > -1.) { vec4 t = texture2D(uPaint, vUv); if (t.a < .5) discard; c.rgb *= t.rgb / max(t.a, .01); } return c; }
void main(){ vec4 c = painted(); float k = floor(vKind.x + .5); vec3 i = c.rgb * .10 + vec3(.035, .035, .055); if (k == 1. || k == 3.) i = vec3(.17, .09, .09); if (k == 5.) i = vec3(.05, .27, .33); i += aura * auraK * .5; gl_FragColor = vec4(i * dim, 1.); }`;
  const SVS = `#include <common>
#include <skinning_pars_vertex>
uniform vec3 L; uniform vec2 uBox; void main(){ vec3 transformed = (position * uBox.x + uBox.y) * .0016; vec3 objectNormal = normal;
#include <skinbase_vertex>
#include <skinning_vertex>
vec4 w = modelMatrix * vec4(transformed, 1.); w.xz -= L.xz / L.y * max(w.y, 0.) * .6; w.y = .012; gl_Position = projectionMatrix * viewMatrix * w; }`;

  function parse(buf) {
    const n = new DataView(buf).getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at = 8 + n;
    const pk = (K, o, l) => new K(buf.slice(at + o, at + o + l * K.BYTES_PER_ELEMENT)), geos = {};
    for (const m of meta.mesh) {
      const g = new T.BufferGeometry(), at_ = (k, a, s, norm) => g.setAttribute(k, new T.BufferAttribute(a, s, norm));
      at_('position', pk(Uint16Array, m.p, m.nv * 3), 3, true); at_('normal', pk(Int8Array, m.no, m.nv * 4), 4, true); at_('ink', pk(Int8Array, m.ik, m.nv * 4), 4, true); at_('paint', pk(Uint8Array, m.c, m.nv * 4), 4, true); at_('kind', pk(Uint8Array, m.k, m.nv * 4), 4, true);
      at_('uv', pk(Uint16Array, m.uv, m.nv * 2), 2, true); at_('skinIndex', pk(Uint8Array, m.j, m.nv * 4), 4, false); at_('skinWeight', pk(Uint8Array, m.w, m.nv * 4), 4, true); g.setIndex(new T.BufferAttribute(pk(m.nv < 65536 ? Uint16Array : Uint32Array, m.t, m.nt * 3), 1)); geos[m.n] = g;
    }
    return { meta, geos };
  }
  function load(id) {
    if (cache[id]) return cache[id];
    const tex = (s, a) => new Promise((ok, no) => new T.TextureLoader().load(base + id + s + '.webp', (t) => { t.anisotropy = a; ok(t); }, undefined, no));
    cache[id] = Promise.all([fetch(base + id + '.bin').then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }), tex('', 4), tex('_f', 4), tex('_h', 1)]).then(([b, t, f, h]) => { const p = parse(b); p.tex = [t, f, h]; p.id = id; return p; });
    cache[id].catch(() => { delete cache[id]; }); return cache[id];
  }
  function free(keep) { for (const id of Object.keys(cache)) if (keep.indexOf(id) < 0) { const p = cache[id]; delete cache[id]; p.then((o) => { for (const k in o.geos) o.geos[k].dispose(); o.tex.forEach((t) => t.dispose()); }).catch(() => {}); } }

  /* ── 자세 ── */
  const IX = {}; KEYS.forEach((k, i) => { IX[k] = i; }); const NK = KEYS.length, TRI = { L: 1, R: 1, l: 1, r: 1, g: 1, q: 1, e: 1, c: 1 };
  function vec(o, b) { const a = new Float32Array(NK); const put = (s) => { for (const k in s) { if (TRI[k]) { a[IX[k + 'x']] = s[k][0]; a[IX[k + 'y']] = s[k][1]; a[IX[k + 'z']] = s[k][2]; } else a[IX[k]] = s[k]; } }; put(BASE); if (b) put(b); if (o) put(o); return a; }
  const ease = { o: (u) => 1 - (1 - u) * (1 - u) * (1 - u), i: (u) => u * u * u, io: (u) => u * u * (3 - 2 * u), l: (u) => u };
  const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
  const mixV = (o, a, b, u) => { for (let i = 0; i < NK; i++) o[i] = a[i] + (b[i] - a[i]) * u; return o; };

  /* ── 자연스러운 관절 ── 골반→허리→어깨→손발로 힘이 전달되고, 손발은 관절을 중심으로 둥글게, 부위마다 무게가 다른 용수철로, 디딘 발은 바닥에 고정 */
  const LEAD = new Float32Array(NK).fill(1), OM = new Float32Array(NK).fill(62), ZE = new Float32Array(NK).fill(1), ANG = ['by', 'bp', 'br', 'hw'].map((k) => IX[k]);
  const grp = (ks, l, o, z) => ks.forEach((k) => { LEAD[IX[k]] = l; OM[IX[k]] = o; ZE[IX[k]] = z; });
  grp(['hx', 'hy', 'hz', 'hw', 'hp', 'hr'], 1.45, 58, 0.92); grp(['by', 'bp', 'br'], 1, 95, 1); grp(['sw', 'sp', 'sr'], 1.22, 50, 0.78); grp(['nw', 'np', 'nr'], 1.1, 34, 0.7); grp(['Lx', 'Ly', 'Lz', 'Rx', 'Ry', 'Rz'], 1, 78, 0.8); grp(['lx', 'ly', 'lz', 'rx', 'ry', 'rz'], 1.12, 84, 0.95); grp(['lw', 'lp', 'rw', 'rp'], 1.2, 60, 0.9); grp(['gx', 'gy', 'gz', 'qx', 'qy', 'qz'], 1, 62, 0.8); grp(['ex', 'ey', 'ez', 'cx', 'cy', 'cz', 'kx', 'kz', 'mx', 'mz'], 1.1, 46, 1);
  const LIMB = [['L', 0.17, 0.5, 0], ['R', -0.17, 0.5, 0], ['l', 0.09, -0.02, 1], ['r', -0.09, -0.02, 1]].map((q) => ({ x: IX[q[0] + 'x'], y: IX[q[0] + 'y'], z: IX[q[0] + 'z'], cx: q[1], cy: q[2], leg: q[3] }));
  function flow(o, a, b, u, tuck) {
    for (let i = 0; i < NK; i++) { const w = u * LEAD[i]; o[i] = a[i] + (b[i] - a[i]) * (w > 1 ? 1 : w); }
    for (const q of LIMB) {
      if (q.leg && a[q.y] < 0.14 && b[q.y] < 0.14) continue; const w = Math.min(1, u * LEAD[q.x]); if (w <= 0 || w >= 1) continue;
      let ax = a[q.x] - q.cx - a[IX.hx], ay = a[q.y] - q.cy - a[IX.hy], az = a[q.z] - a[IX.hz], bx = b[q.x] - q.cx - b[IX.hx], by = b[q.y] - q.cy - b[IX.hy], bz = b[q.z] - b[IX.hz]; const la = Math.hypot(ax, ay, az) || 1e-4, lb = Math.hypot(bx, by, bz) || 1e-4, d = (ax * bx + ay * by + az * bz) / la / lb; if (d > 0.995 || d < -0.9) continue;
      const th = Math.acos(d), si = Math.sin(th), k1 = Math.sin((1 - w) * th) / si / la, k2 = Math.sin(w * th) / si / lb, L = (la + (lb - la) * w) * (1 - (tuck || 0) * (q.leg ? 0.2 : 0.1) * Math.sin(w * Math.PI));
      o[q.x] = (ax * k1 + bx * k2) * L + q.cx + o[IX.hx]; o[q.y] = Math.max(0, (ay * k1 + by * k2) * L + q.cy + o[IX.hy]); o[q.z] = (az * k1 + bz * k2) * L + o[IX.hz];
    } return o;
  }

  /* ── 3D 인물 ── */
  function make(p, c) {
    const { meta } = p, root = new T.Group(), CHD = window.BF_DATA.CH[c], J = {}, idx = {}; meta.joints.forEach((n, i) => { idx[n] = i; });
    const rest = meta.rest.map((r) => V(r[0] * PX, r[1] * PX, r[2] * PX)), bones = meta.rest.map((r, i) => { const b = new T.Bone(), q = meta.parent[i]; b.name = meta.joints[i]; b.position.copy(rest[i]); if (q >= 0) b.position.sub(rest[q]); J[b.name] = b; return b; });
    bones.forEach((b, i) => (meta.parent[i] < 0 ? root : bones[meta.parent[i]]).add(b)); root.updateMatrixWorld(true); const skel = new T.Skeleton(bones);
    // 작은 캐릭터는 조금 크게 보여 줌
    const KS = meta.tall < 1.72 ? (1.72 - (1.72 - meta.tall) * 0.5) / meta.tall : 1; root.scale.setScalar(KS);
    const col = new T.Color(CHD.col), c2 = new T.Color(CHD.c2), v3 = (a) => ({ value: V(a[0], a[1], a[2]) }), v4 = (a) => ({ value: new T.Vector4(a[0], a[1], a[2], a[3]) }), m = meta.u;
    const U = { uKey: { value: LIGHT }, uPixel: VIEW.pix, uAir: { value: new T.Color('#ffd9d2') }, uBox: { value: new T.Vector2(meta.hi - meta.lo, meta.lo) }, uPaint: { value: p.tex[0] }, uArt: { value: p.tex[1] }, uFringe: { value: p.tex[2] }, uHA: v3(m.uHA), uHB: v3(m.uHB), uEye: v4(m.uEye), uCell: v4(m.uCell), uMap: v4(m.uMap), uSideB: v4(m.uSideB), uBeardC: v3(m.uBeardC), uI1: v3(m.uI1), uI2: v3(m.uI2), uI3: v3(m.uI3), uSkinSh: v3(m.uSkinSh),
      uSway: { value: V() }, uTime: { value: 0 }, uShut: { value: 0 }, uLook: { value: new T.Vector2() }, uSlant: { value: new T.Vector2() }, aura: { value: col.clone() }, auraK: { value: 0 }, flash: { value: 0 }, flashC: { value: new T.Color('#fff') }, dim: { value: 1 }, tintC: { value: new T.Color('#fff') }, tintK: { value: 0 } }, SU = { L: { value: V(0.35, 0.8, 0.4).normalize() }, a: { value: 0.38 }, uBox: U.uBox };
    const ext = { derivatives: true }, body = new T.ShaderMaterial({ uniforms: U, vertexShader: VS(0), fragmentShader: FS, skinning: true, side: T.DoubleSide, extensions: ext }), ink = new T.ShaderMaterial({ uniforms: U, vertexShader: VS(1), fragmentShader: IFS, skinning: true, side: T.BackSide });
    const shd = new T.ShaderMaterial({ uniforms: SU, vertexShader: SVS, fragmentShader: 'uniform float a; void main(){gl_FragColor=vec4(.05,.03,.10,a);}', skinning: true, transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const meshes = [], part = {};
    for (const n in p.geos) { const add = (mt, o) => { const s = new T.SkinnedMesh(p.geos[n], mt); s.bind(skel, new T.Matrix4()); s.frustumCulled = false; s.renderOrder = o; root.add(s); meshes.push(s); part[n].push(s); return s; }; part[n] = []; add(body, 1); add(ink, 1); if (n === 'body' || n === 'hair' || n === 'tool') add(shd, 0).userData.sh = 1; }
    const vis = {}, show = (n, on) => { if (part[n] && vis[n] !== on) { vis[n] = on; part[n].forEach((s) => { s.visible = on; }); } };
    let armed = false; const setWeapon = (on) => { armed = !!on; show('tool', armed); }; setWeapon(false);
    const S = rest[idx.hips].y / 0.965, RP = {}; for (const n in idx) RP[n] = rest[idx[n]];
    const m4 = new T.Matrix4(), t1 = V(), t2 = V(), t3 = V(), fz = (d, z, q) => { t1.copy(d).normalize(); t2.copy(z).addScaledVector(t1, -z.dot(t1)); if (t2.lengthSq() < 1e-9) t2.set(0, 0, 1).addScaledVector(t1, -t1.z); t2.normalize(); t3.crossVectors(t2, t1); m4.makeBasis(t1, t3, t2); return q.setFromRotationMatrix(m4); };
    const limb = {}; for (const x of ['L', 'R']) {
      const a = RP['fore' + x].clone().sub(RP['arm' + x]), b = RP['hand' + x].clone().sub(RP['fore' + x]), z = V(0, 0, 1), la = RP['shin' + x].clone().sub(RP['thigh' + x]), lb = RP['foot' + x].clone().sub(RP['shin' + x]), sg = x === 'L' ? 1 : -1;
      const D = V(meta.axis.D[0] * sg, meta.axis.D[1], meta.axis.D[2]).normalize(), Th = V(meta.axis.U[0] * sg, meta.axis.U[1], meta.axis.U[2]); Th.addScaledVector(D, -Th.dot(D)).normalize(); const Nn = V().crossVectors(D, Th), hq = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(D, Th, Nn)).invert(), W = meta.tip && meta.tip[x];
      limb[x] = { l1: a.length(), l2: b.length(), qa: fz(a, V().crossVectors(a, z), Q()).invert(), qb: fz(b, V().crossVectors(b, z), Q()).invert(), L1: la.length(), L2: lb.length(), Qa: fz(la, V().crossVectors(la, z), Q()).invert(), Qb: fz(lb, V().crossVectors(lb, z), Q()).invert(), hq, hi: W ? V(W.hi[0] * PX, W.hi[1] * PX, W.hi[2] * PX) : null, lo: W ? V(W.lo[0] * PX, W.lo[1] * PX, W.lo[2] * PX) : null };
    }
    const HD = (RP.hips.y - RP.thighL.y) / S, ankle = RP.footL.y, WQ = {}, WP = {}; for (const n of meta.joints) { WQ[n] = Q(); WP[n] = V(); }
    const eu = new T.Euler(), qA = Q(), qB = Q(), v1 = V(), v2 = V(), v3_ = V(), v4_ = V(), v5 = V(), Bq = Q(), hipC = V(), ID = Q();
    const E = (y, x, z) => qA.setFromEuler(eu.set(x * RAD, y * RAD, z * RAD, 'YXZ'));
    const par = {}; meta.joints.forEach((n, i) => { par[n] = meta.parent[i] < 0 ? null : meta.joints[meta.parent[i]]; });
    const CORE = meta.joints.filter((n) => !/^(elbow|cap|knee|tail)/.test(n));
    const fk = (n) => { const a = par[n]; if (!a) return; WP[n].copy(RP[n]).sub(RP[a]).applyQuaternion(WQ[a]).add(WP[a]); };
    const setW = (n) => { const a = par[n], b = J[n]; if (a) b.quaternion.copy(WQ[a]).invert().multiply(WQ[n]); else { b.quaternion.copy(WQ[n]); b.position.copy(WP[n]); } };
    const tgt = (o, x, y, z) => o.set(x * S, y * S, z * S).sub(hipC).applyQuaternion(Bq).add(WP.hips);
    function ik(A_, To, L1, L2, pole, d1, d2, lim) {
      v1.copy(To).sub(A_); let D = v1.length(); const mx = (L1 + L2) * 0.997, mn = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * (lim || -0.86)); if (D < 1e-4) { v1.set(0, -1, 0); D = 1e-4; } v1.multiplyScalar(1 / D); D = cl(D, mn, mx);
      v2.copy(pole).addScaledVector(v1, -pole.dot(v1)); if (v2.lengthSq() < 1e-6) v2.set(0.01, 0, 1).addScaledVector(v1, -v1.z); v2.normalize(); const ca = cl((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
      d1.copy(v1).multiplyScalar(ca).addScaledVector(v2, sa); d2.copy(v1).multiplyScalar(D).addScaledVector(d1, -L1).normalize(); return v2;
    }
    /* ── 사람 관절의 한계 ── 팔꿈치·무릎이 향하는 쪽, 손목·발목 꺾임, 아래팔 비틀림을 사람이 할 수 있는 범위로 묶고 갑자기 뒤집히지 않게 함 */
    const DN = V(0, -1, 0), ax = V(), nv = V(), pp = V(), cq = Q(), tq0 = Q(), rq = Q(), SW = { aL: { on: 0, a: 0, p: V(), x: V() }, aR: { on: 0, a: 0, p: V(), x: V() }, lL: { on: 0, a: 0, p: V(), x: V() }, lR: { on: 0, a: 0, p: V(), x: V() }, tL: { on: 0, a: 0, p: V(), x: V() }, tR: { on: 0, a: 0, p: V(), x: V() } }; let sdt = 0, lift = 0;
    const soft = (v, lo, hi, m) => (v > hi - m ? hi - m * Math.exp(-(v - hi + m) / m) : v < lo + m ? lo + m * Math.exp((v - lo - m) / m) : v);
    const ease1 = (q, a, k, mx) => { if (!q.on || sdt <= 0) { q.on = 1; q.a = a; } else { const d = (a - q.a) * Math.min(1, sdt * k), m = mx * sdt; q.a += cl(d, -m, m); } return q.a; };
    /* 관절 축(시작점→끝점)을 도는 각도를 자연스러운 쪽(nv)을 기준으로 재서 lo~hi 로 묶은 방향을 pole 에 돌려줌 */
    function swivel(q, A_, To, pole, base, ref, sg, lo, hi, k, mx, bias) {
      ax.copy(To).sub(A_).normalize(); cq.copy(base).invert(); pp.copy(ax).applyQuaternion(cq); tq0.setFromUnitVectors(DN, pp); nv.copy(ref).applyQuaternion(tq0); if (bias) nv.addScaledVector(DN, bias * cl((pp.z + 0.35) / 0.5, 0, 1)); nv.applyQuaternion(base).addScaledVector(ax, -nv.dot(ax)); nv.normalize();
      pp.copy(pole).addScaledVector(ax, -pole.dot(ax)); let a = 0; if (pp.lengthSq() > 1e-5) { pp.normalize(); a = Math.atan2(v5.crossVectors(nv, pp).dot(ax), nv.dot(pp)) / RAD * sg; } if (a < lo - 130) a += 360;
      pole.copy(nv).applyAxisAngle(ax, soft(a, lo, hi, 14) * RAD * sg);
      if (q.on && sdt > 0) { v5.copy(ax).applyQuaternion(cq); pp.copy(q.p).applyQuaternion(tq0.setFromUnitVectors(q.x, v5)).applyQuaternion(base); pp.addScaledVector(ax, -pp.dot(ax)); if (pp.lengthSq() > 0.01) { pp.normalize(); const d = Math.atan2(v5.crossVectors(pp, pole).dot(ax), pp.dot(pole)), m = mx * sdt * RAD; pole.copy(pp).applyAxisAngle(ax, cl(d * Math.min(1, sdt * k), -m, m)); } }
      q.on = 1; q.p.copy(pole).applyQuaternion(cq); q.x.copy(ax).applyQuaternion(cq); return pole;
    }
    const NA = { L: V(0.35, 0, -1), R: V(-0.35, 0, -1) }, NL = { L: V(0.16, 0, 1), R: V(-0.16, 0, 1) }, c0 = V(), c1 = V();
    /* 손이 몸통이나 머리를 뚫지 않게 밀어냄 */
    function clear(To) {
      c0.copy(WP.hips); c1.copy(WP.neck).sub(c0); let u = cl(v5.copy(To).sub(c0).dot(c1) / c1.lengthSq(), 0, 1); c0.addScaledVector(c1, u); v5.copy(To).sub(c0); let l = v5.length(), r = GIRTH * (u > 0.9 ? 0.7 : 1); if (l < r) { if (l < 0.02) v5.set(0, 0, 1).applyQuaternion(WQ.chest), l = 1; To.addScaledVector(v5, (r - l) / l * (l === 1 ? 0.15 : 1)); }
      c0.set(0, 0.1 * S, 0.01 * S).applyQuaternion(WQ.head).add(WP.head); v5.copy(To).sub(c0); l = v5.length(); r = 0.165 * S; if (l < r) { if (l < 0.02) v5.set(0, 0, 1).applyQuaternion(WQ.head), l = 0.02; To.addScaledVector(v5, (r - l) / l); }
    }
    const GIRTH = (c === 'adi' || c === 'tet' ? 0.225 : 0.185) * S;
    const d1 = V(), d2 = V(), pl = V(), To = V(), nr = V(), gd = V(), sh = V();
    function solve(P) {
      const g = (k) => P[IX[k]]; Bq.copy(E(g('by'), g('bp'), g('br'))); WP.hips.set(g('hx') * S, g('hy') * S, g('hz') * S); hipC.copy(WP.hips); WP.hips.y += lift;
      WQ.hips.copy(Bq).multiply(E(g('hw'), g('hp'), g('hr'))); const sp = g('sp'), sr = g('sr'); let sw = g('sw'); { const t = g('hw') + sw - g('nw'), e_ = Math.abs(t) - 58; if (e_ > 0) sw -= Math.sign(t) * Math.min(e_ * 0.8, 46); sw = soft(sw, -46, 46, 10); } fk('spine'); WQ.spine.copy(WQ.hips).multiply(E(sw * 0.45, sp * 0.45, sr * 0.45)); fk('chest'); WQ.chest.copy(WQ.spine).multiply(E(sw * 0.55, sp * 0.55, sr * 0.55)); fk('neck');
      WQ.head.copy(Bq).multiply(E(g('nw'), g('np'), g('nr'))); rq.copy(WQ.chest).invert().multiply(WQ.head); eu.setFromQuaternion(rq, 'YXZ'); WQ.head.copy(WQ.chest).multiply(E(soft(eu.y / RAD, -72, 72, 14), soft(eu.x / RAD, -58, 48, 10), soft(eu.z / RAD, -34, 34, 10))); WQ.neck.copy(WQ.chest).slerp(WQ.head, 0.5); fk('head');
      for (const x of ['L', 'R']) {
        const M = limb[x], o = x === 'L' ? g('lo') : g('ro'), ar = 'arm' + x, fo = 'fore' + x, ha = 'hand' + x; tgt(To, g(x + 'x'), g(x + 'y'), g(x + 'z')); clear(To); fk(ar);
        // 뻗거나 들면 어깨도 함께 나감
        v5.copy(To).sub(WP[ar]); const far = cl((v5.length() / (M.l1 + M.l2) - 0.7) / 0.4, 0, 1); v5.normalize(); sh.copy(v5).multiplyScalar(far * 0.055 * S); v4_.set(0, 1, 0).applyQuaternion(WQ.chest); const up = Math.max(0, v5.dot(v4_)); sh.addScaledVector(v4_, up * 0.03 * S); WP[ar].add(sh); J[ar].position.copy(WP[ar]).sub(WP.chest).applyQuaternion(qB.copy(WQ.chest).invert()); J['cap' + x].position.copy(J[ar].position);
        const pk = x === 'L' ? 'c' : 'e'; pl.set(g(pk + 'x'), g(pk + 'y'), g(pk + 'z')).applyQuaternion(Bq); const sg = x === 'L' ? 1 : -1; swivel(SW['a' + x], WP[ar], To, pl, WQ.chest, NA[x], sg, -28, 98, 26, 1100, 0.7); ik(WP[ar], To, M.l1, M.l2, pl, d1, d2);
        nr.crossVectors(v1, v2).negate().normalize(); fz(d1, nr, WQ[ar]).multiply(M.qa); fk(fo); fz(d2, nr, WQ[fo]).multiply(M.qb);
        const gk = x === 'L' ? 'q' : 'g'; gd.set(g(gk + 'x'), g(gk + 'y'), g(gk + 'z')).applyQuaternion(Bq).normalize(); // 손: 아래팔을 축으로 비튼 각도(엄지가 이두 쪽이면 0)와 손목 꺾임을 따로 묶음
        v3_.crossVectors(d2, nr).negate().normalize(); let sn_ = gd.dot(d2); pp.copy(gd).addScaledVector(d2, -sn_); const T0 = SW['t' + x]; let tw = pp.lengthSq() < 0.02 ? T0.a : Math.atan2(v5.crossVectors(v3_, pp).dot(d2), v3_.dot(pp)) / RAD * sg; if (T0.on) { while (tw - T0.a > 180) tw -= 360; while (tw - T0.a < -180) tw += 360; if (tw > 230) tw -= 360; if (tw < -230) tw += 360; }
        const wp_ = armed && M.hi, tl = wp_ ? 94 : 82; tw = ease1(T0, soft(tw, -tl, tl, 16), 30, 1300); const bend = soft(Math.asin(cl(sn_, -1, 1)) / RAD, wp_ ? -58 : -38, wp_ ? 58 : 38, 14); v4_.copy(v3_).applyAxisAngle(d2, tw * RAD * sg); gd.copy(v4_).multiplyScalar(Math.cos(bend * RAD)).addScaledVector(d2, Math.sin(bend * RAD)); pp.copy(d2).multiplyScalar(Math.cos(bend * RAD)).addScaledVector(v4_, -Math.sin(bend * RAD));
        v5.crossVectors(pp, gd); m4.makeBasis(pp, gd, v5); WQ[ha].setFromRotationMatrix(m4).multiply(M.hq); qB.copy(WQ[fo]).invert().premultiply(WQ[ha]); let t_ = 2 * Math.atan2(qB.x * d2.x + qB.y * d2.y + qB.z * d2.z, qB.w); t_ = ((t_ + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; WQ[fo].premultiply(qB.setFromAxisAngle(d2, t_ * 0.55)); fk(ha); M.op = o > 0.5;
        // 다리
        const k = x === 'L' ? 'l' : 'r', th = 'thigh' + x, sn = 'shin' + x, ft = 'foot' + x; fk(th); tgt(To, g(k + 'x'), g(k + 'y'), g(k + 'z')); const hw_ = g('hw'), yr = ((g(k + 'w') - hw_ + 540) % 360 + 360) % 360 - 180, yw = hw_ + soft(yr * sg, -38, 74, 12) * sg, pt = g(k + 'p'); WQ[ft].copy(Bq).multiply(E(yw, pt, 0)); v5.set(0, ankle * 0.98, 0).applyQuaternion(qB.copy(Bq).multiply(E(yw, pt * 0.35, 0))); To.add(v5); if (pt > 0) To.y += Math.sin(pt * RAD) * 0.11 * S;
        const kx = x === 'R' ? g('kx') : g('mx'), kz = x === 'R' ? g('kz') : g('mz'); pl.set(Math.sin(yw * RAD * 0.7) + kx, 0.15 + kz, Math.cos(yw * RAD * 0.7)).applyQuaternion(Bq); swivel(SW['l' + x], WP[th], To, pl, WQ.hips, NL[x], -sg, -30, 50, 26, 900, 0); ik(WP[th], To, M.L1, M.L2, pl, d1, d2, -0.93); v4_.copy(v2); nr.crossVectors(v1, v4_).normalize(); fz(d1, nr, WQ[th]).multiply(M.Qa); fk(sn); fz(d2, nr, WQ[sn]).multiply(M.Qb); fk(ft);
        // 발목: 정강이에 대해 돌고 굽는 범위
        pp.copy(d2).negate(); v4_.crossVectors(pp, nr).normalize(); v5.crossVectors(pp, v4_); m4.makeBasis(v5, pp, v4_); tq0.setFromRotationMatrix(m4); eu.setFromQuaternion(rq.copy(tq0).invert().multiply(WQ[ft]), 'YXZ'); WQ[ft].copy(tq0).multiply(E(soft(eu.y / RAD, -34, 34, 10), soft(eu.x / RAD, -52, 58, 10), soft(eu.z / RAD, -30, 30, 10))); WQ['toe' + x].copy(WQ[ft]).multiply(E(0, pt > 0 ? -Math.min(pt, 50) * 0.8 : 0, 0)); fk('toe' + x);
      }
      for (const n of CORE) setW(n);
      for (const x of ['L', 'R']) { J['elbow' + x].quaternion.copy(ID).slerp(J['fore' + x].quaternion, 0.5); J['cap' + x].quaternion.copy(ID).slerp(J['arm' + x].quaternion, 0.34); J['knee' + x].quaternion.copy(ID).slerp(J['shin' + x].quaternion, 0.5); const op = limb[x].op && !(armed && limb[x].hi); show('open' + x, op); show('grip' + x, !op); }
    }

    /* ── 옷자락 ── 다리에 걸리고 바람에 날리는 용수철 사슬 */
    const TL = (meta.chains || []).map((q) => { const P0 = q.ids.map((i) => V(meta.rest[i][0] * PX, meta.rest[i][1] * PX, meta.rest[i][2] * PX)); P0.push(V(q.end[0] * PX, q.end[1] * PX, q.end[2] * PX)); const L = [0, 1, 2].map((i) => P0[i + 1].clone().sub(P0[i])); return { c: q.c, ids: q.ids, a: P0[0].clone().sub(RP.hips), rest: L, len: L.map((v) => v.length()), p: P0.slice(1).map((v) => v.clone()), v: [V(), V(), V()] }; });
    const lk = RP.hips.y / 0.965, w1 = V(), w2 = V(), w3 = V(), w4 = V(), w5 = V(), w6 = V(), wind = V(), tq = Q(), dq = Q(), dq2 = Q(), LG = [['thighL', 'shinL'], ['shinL', 'footL'], ['thighR', 'shinR'], ['shinR', 'footR']], sway = V(), swayV = V(), lv = V(); let tailT = 0, tailOn = 0;
    function tails(dt, y0) {
      tailT += dt; if (dt <= 0) return; const st = Math.max(1, Math.min(5, Math.ceil(dt / 0.007))), h = Math.min(dt, 0.04) / st, t = tailT;
      wind.set(Math.sin(t * 1.3) * 0.06 + Math.sin(t * 2.9) * 0.04, 0.02, Math.sin(t * 0.9) * 0.06).addScaledVector(lv, -0.85);
      for (const c of TL) {
        w1.copy(c.a).applyQuaternion(WQ.hips).add(WP.hips); const loose = c.c === 0 ? 1.25 : 1; if (!tailOn) { let f = w1; c.rest.forEach((r, i) => { c.p[i].copy(r).applyQuaternion(WQ.hips).add(f); f = c.p[i]; c.v[i].set(0, 0, 0); }); }
        for (let n = 0; n < st; n++) {
          let from = w1; tq.copy(WQ.hips); if (Math.abs(shown[IX.bp]) > 40) tq.slerp(dq2.setFromAxisAngle(w6.set(0, 1, 0), 0), 0.25);
          for (let i = 0; i < 3; i++) {
            const p_ = c.p[i], v = c.v[i], k = [13, 10.5, 9][i] * loose; w2.copy(c.rest[i]).applyQuaternion(tq); w3.copy(from).add(w2).sub(p_).multiplyScalar(k * k).addScaledVector(v, -1.24 * k).addScaledVector(wind, (1.6 + i * 1.5 + 0.4 * Math.sin(t * 7 + c.c * 1.7 + i)) * 12); w3.y -= 2.5; v.addScaledVector(w3, h); w4.copy(p_); p_.addScaledVector(v, h);
            for (let b = 0; b < 4; b++) { const a0 = WP[LG[b][0]], b0 = WP[LG[b][1]]; w5.copy(b0).sub(a0); const u = cl(w6.copy(p_).sub(a0).dot(w5) / w5.lengthSq(), 0, 1); w6.addScaledVector(w5, -u); const rad = (b & 1 ? 0.083 : 0.118 - 0.025 * u) * lk, l = w6.length(); if (l < rad) p_.addScaledVector(w6, (rad - l) / Math.max(0.002, l) * 0.6); }
            if (p_.y < 0.02 - y0) p_.y = 0.02 - y0; w5.copy(p_).sub(from).setLength(c.len[i]); const ang = w5.angleTo(w2), lim = 0.7 + i * 0.14; dq.setFromUnitVectors(w6.copy(w2).normalize(), w3.copy(w5).normalize()); if (ang > lim) { dq2.identity().slerp(dq, lim / ang); dq.copy(dq2); w5.copy(w2).applyQuaternion(dq); }
            p_.copy(from).add(w5); v.copy(p_).sub(w4).multiplyScalar(1 / h).clampLength(0, 6); if (n === st - 1) bones[c.ids[i]].quaternion.copy(tq).invert().multiply(dq2.copy(dq).multiply(tq)); tq.premultiply(dq); from = p_;
          }
        }
      }
      tailOn = 1; w1.set(Math.sin(t * 1.1) * 1.2, -lv.y * 2.4, 0).addScaledVector(lv, -2.6); swayV.addScaledVector(w1.sub(sway), 90 * dt).multiplyScalar(Math.exp(-dt * 9)); sway.addScaledVector(swayV, dt); sway.clampLength(0, 16); U.uSway.value.copy(sway); U.uTime.value = t;
    }
    /* 눈: 깜빡임과 눈길 */
    let nextB = 1 + Math.random() * 2, blink = 0; const hv = V();
    function eyes(f, dt) {
      nextB -= dt; if (nextB < 0) { blink = 0.3; nextB = Math.random() < 0.16 ? 0.4 : 2.2 + Math.random() * 3.2; } blink = Math.max(0, blink - dt); const b = 0.3 - blink; const hurt = f && (f.st === 'hit' || f.st === 'air' || f.st === 'splat' || f.st === 'raV' || f.st === 'held'), out_ = f && (f.ko || f.st === 'crumple');
      U.uShut.value = out_ ? 1 : hurt ? (f.t < 14 ? 1 : 0.5) : blink <= 0 ? 0 : b < 0.035 ? 0.5 : b < 0.15 ? 1 : b < 0.2 ? 0.5 : 0;
      hv.copy(VIEW.cam); root.worldToLocal(hv).sub(WP.head).applyQuaternion(qB.copy(WQ.head).invert()).normalize(); const sl = U.uSlant.value.set(hv.x, -hv.y); if (sl.length() > 1) sl.normalize(); U.uLook.value.set(0, 0);
    }

    /* ── 동작 재생 ── */
    const st0 = STANCE[c], stH = Object.assign({}, st0, HOLD[CHD.hold] || {}), G1 = vec(st0), GH = vec(stH), G0 = Float32Array.from(G1), PO = {}, KEEP = {}; for (const k of ['g', 'q']) if (stH[k]) KEEP[k] = stH[k];
    const pose = (k) => { const n = k + (armed ? '+' : ''); return PO[n] || (PO[n] = vec(O[k], armed ? KEEP : null)); }, AC = {}, mp = MAP[CHD.hold] || {};
    const anim = (k) => { const n = k + (armed ? '+' : ''); return AC[n] || (AC[n] = (() => { const a = A[k] || A.jabR; if (a.seq) return { seq: a.seq.map(anim), tr: a.tr }; const s = armed ? stH : st0; return { w: vec(a.w, s), h: vec(a.h, s), p: a.p ? vec(a.p, s) : null, tr: a.tr, end: a.end || 0, endp: a.endp || 0 }; })()); };
    const cur = Float32Array.from(G0), from = Float32Array.from(G0), out = new Float32Array(NK), tmp = new Float32Array(NK), Z = { key: '', n: 0, age: 0, clock: Math.random() * 10, walk: 0, last: 0, seqI: -1, an: '' };
    const norm = (v) => { for (const k of ['by', 'bp', 'br', 'hw']) { const i = IX[k]; v[i] = ((v[i] + 180) % 360 + 360) % 360 - 180; } }; norm(cur);
    const near = (v, k, to) => { const i = IX[k]; while (v[i] - to > 200) v[i] -= 360; while (v[i] - to < -200) v[i] += 360; };
    const snap = (key) => { if (Z.key !== key) { Z.key = key; Z.n++; Z.age = 0; from.set(cur); norm(from); return true; } return false; };
    /* 지금 쓰는 동작 이름: 각성으로 무기를 쥐면 맨손 기술이 무기 기술로 바뀜 */
    const nameOf = (f) => { const m = f.mv; if (!m) return ''; if (m.seq) { const k = '~' + m.seq.join(); if (!A[k]) A[k] = { seq: m.seq, tr: A[m.seq[0]].tr }; return k; } return f.heat > 0 && !m.wp && mp[m.a] ? mp[m.a] : m.a; };
    const needArm = (f) => f.heat > 0 && f.st !== 'held' || f.st === 'raA' || (f.st === 'atk' && f.mv && (f.mv.wp || f.mv.smash || f.mv.rage || f.mv.heat));
    function one(a, t, st_, ac, rc, first) {   // 한 타격 동작
      const wT = Math.max(2, st_ * 0.52); if (t < wT) flow(out, from, a.w, ease.o(t / wT), 1); else if (t < st_) flow(out, a.w, a.h, ease.i((t - wT) / (st_ - wT)) * 0.5 + (t - wT) / (st_ - wT) * 0.5, 1);
      else { const e = t - st_, hold = Math.min(ac, 3) + 1; if (e <= hold) out.set(a.h); else { const pT = a.p ? Math.max(5, rc * 0.36) : 2; if (a.p && e < hold + pT) flow(out, a.h, a.p, ease.o((e - hold) / pT), 0); else { const s = hold + (a.p ? pT : 0), u = cl((e - s) / Math.max(4, ac + rc - s), 0, 1); tmp.set(G0); tmp[IX.by] = a.end || 0; tmp[IX.bp] = a.endp || 0; flow(out, a.p || a.h, tmp, ease.io(u), 1); } } }
      if (t < st_ && Math.abs(a.h[IX.by] - from[IX.by]) > 60) { const u = t / st_, b0 = from[IX.by]; out[IX.by] = b0 + (a.h[IX.by] - b0) * (u * u * (3 - 2 * u) * 0.7 + u * 0.3); }
    }
    function update(f, g, dt) {
      const wn = !!needArm(f); if (wn !== armed) { setWeapon(wn); Z.draw = 1; } G0.set(armed ? GH : G1); const st = armed ? stH : st0, BT = BEAT[c]; const m = f.mv, t = Math.max(0, f.t - 1 + (g.al === undefined ? 1 : g.al)) + (f.st === 'atk' || f.st === 'raA' ? 1.5 : 0); Z.clock += dt; const key = f.st + (m ? m.id : '') + (f.st === 'hit' || f.st === 'block' || f.st === 'air' ? '#' + f.hs + (f.st === 'air' ? (f.tb ? 1 : 0) : '') : f.st === 'atk' ? '@' + (f.landed0 ? 1 : 0) : ''); const re = t < Z.last && (f.st === 'atk' || f.st === 'hit' || f.st === 'block' || f.st === 'dash' || f.st === 'bdash'); if (re) Z.key = ''; Z.last = t; snap(key); let sm = 0;   // sm>0 이면 목표로 부드럽게 다가감
      const go = (p, k) => { out.set(p); sm = k; }, br = Math.sin(Z.clock * 3.4);
      switch (f.st) {
        case 'atk': {
          const a = anim(Z.an = nameOf(f)); if (a.seq) { const H = m.hits || [0]; let i = 0; while (i < H.length - 1 && t > m.st + H[i] + 1) i++; const q = a.seq[H.length > a.seq.length ? i % a.seq.length : i === H.length - 1 ? a.seq.length - 1 : i]; if (i === 0) one(q, t, m.st, H.length > 1 ? 3 : m.ac, m.rc, 1); else { if (Z.seqI !== i) { from.set(cur); norm(from); } const s0 = m.st + H[i - 1] + 2, s1 = m.st + H[i]; one(q, t - s0, Math.max(3, s1 - s0), 3, m.rc, 0); } Z.seqI = i; } else { Z.seqI = -1; one(a, t, m.st, m.ac, m.rc, 1); }
          if (m.air && t > m.st + m.ac) go(pose('jump'), 10); break;
        }
        case 'crouch': go(pose('crouch'), 22); break;
        case 'block': go(pose(f.crouchBlk ? 'guardL' : 'guard'), 30); { const k = Math.max(0, 1 - t / 10); out[IX.hz] -= 0.10 * k; out[IX.sp] -= 8 * k; } break;
        case 'hit': { const lv = f.hitLv, p = pose(lv === 'l' ? 'hitL' : lv === 'm' ? 'hitM' : f.hs & 1 ? 'hitH1' : 'hitH2'); const u = cl(t / 3, 0, 1); if (t < Math.max(6, f.stun * 0.55)) mixV(out, from, p, ease.o(u)); else go(f.hitLow ? pose('crouch') : G0, 12); break; }
        case 'air': {
          if (f.tb && f.kind === 'tb') { out.set(pose('airT')); out[IX.by] = 0; out[IX.br] = 0; mixV(out, from, out.slice(), ease.o(cl(t / 5, 0, 1))); out[IX.by] = t * 26; } else { const p = pose('air'); tmp.set(p); if (f.vy < 0) { tmp[IX.bp] = -84; tmp[IX.hy] = 0.36; } if (f.kind === 'trip') { tmp[IX.bp] = 74; tmp[IX.hy] = 0.36; } const u = ease.o(cl(t / 7, 0, 1)); near(from, 'bp', tmp[IX.bp]); mixV(out, from, tmp, u); const k = Math.max(0, 1 - t / 9); out[IX.sp] += (f.hs & 1 ? 34 : -20) * k; out[IX.np] -= 24 * k; out[IX.hw] += (f.hs & 1 ? 24 : -24) * k; } break;
        }
        case 'splat': out.set(pose('splat')); mixV(out, from, out.slice(), ease.o(cl(t / 3, 0, 1))); if (t > 24) { const u = ease.i(cl((t - 24) / 34, 0, 1)); out[IX.hy] -= 0.28 * u; out[IX.np] += 14 * u; } break;
        case 'crumple': { const sp = t < 26 && f.hitLv === 'h'; go(pose('crum'), 0); const u = ease.io(cl(t / 30, 0, 1)); near(from, 'by', 0); mixV(out, from, out.slice(), u); if (sp || t < 26) out[IX.by] = 360 * ease.o(cl(t / 26, 0, 1)); if (t > 44) { const w = ease.i(cl((t - 44) / 18, 0, 1)); tmp.set(pose('down')); tmp[IX.bp] = 86; tmp[IX.hy] = 0.13; mixV(out, out.slice(), tmp, w); } break; }
        case 'down': { const p = pose('down'); tmp.set(p); const fd = Z.fd = t <= 1 ? cur[IX.bp] > 20 : Z.fd; if (fd) { tmp[IX.bp] = 88; } near(from, 'bp', tmp[IX.bp]); mixV(out, from, tmp, ease.o(cl(t / 8, 0, 1))); const b = Math.max(0, Math.sin(cl(t / 12, 0, 1) * Math.PI)) * 0.10; out[IX.hy] += b; if (f.ko) out[IX.np] = 0; break; }
        case 'wake': { const fd = Z.fd, u = t / 28; if (u < 0.55) { tmp.set(pose('roll')); if (f.wd >= 0) { tmp[IX.bp] = fd ? 120 : -40; tmp[IX.hy] = 0.36; tmp[IX.sp] = 40; } mixV(out, from, tmp, ease.io(u / 0.55)); Z.wk = out.slice(); } else { tmp.set(G0); if (f.wd < 0) tmp[IX.bp] = -360; mixV(out, Z.wk || from, tmp, ease.io((u - 0.55) / 0.45)); } break; }
        case 'dash': case 'run': case 'walkF': case 'walkB': case 'ss': case 'bdash': {
          const run = f.st === 'run' || f.st === 'dash'; tmp.set(run ? pose('dash') : f.st === 'bdash' ? pose('bdash') : G0); if (run && armed) { for (const k of ['Rx', 'Ry', 'Rz', 'gx', 'gy', 'gz']) tmp[IX[k]] = G0[IX[k]]; }
          if (f.st === 'bdash') { const u = cl(t / 20, 0, 1), h = Math.sin(u * Math.PI) * 0.08; tmp[IX.hy] += h * 0.6; tmp[IX.ly] = Math.sin(cl(u * 1.4, 0, 1) * Math.PI) * 0.12; tmp[IX.ry] = Math.sin(cl(u * 1.4 - 0.4, 0, 1) * Math.PI) * 0.10; tmp[IX.rz] -= 0.1 * Math.sin(u * Math.PI); }
          else if (f.st === 'ss') { const u = cl(t / 22, 0, 1), s = f.ss; const h = Math.sin(u * Math.PI); tmp[IX.br] = (s > 0 ? 1 : -1) * 9 * h * (f.i ? -1 : 1); tmp[IX.hy] -= 0.07 * h; }
          else { Z.walk += dt * (run ? cl(Math.abs(f.vf) / 0.44, 7.5, 14) : Math.abs(f.vf) > 2.2 ? 8.6 : 6.2) * (f.vf < 0 ? -1 : 1); const a = run ? 0.42 : 0.17, hgt = run ? 0.26 : 0.09, s = Math.sin(Z.walk), c_ = Math.cos(Z.walk); const lz = G0[IX.lz], rz = G0[IX.rz]; if (run) { tmp[IX.lz] = 0.05 + a * s; tmp[IX.rz] = 0.05 - a * s; tmp[IX.ly] = Math.max(0, c_) * hgt; tmp[IX.ry] = Math.max(0, -c_) * hgt; tmp[IX.lp] = 26 * Math.max(0, c_); tmp[IX.rp] = 26 * Math.max(0, -c_); tmp[IX.rw] = -10; tmp[IX.lw] = 4; tmp[IX.hy] += Math.abs(s) * 0.05 - 0.02; tmp[IX.sw] += s * 12; if (!armed) { tmp[IX.Lz] = 0.25 - s * 0.24; tmp[IX.Rz] = 0.2 + s * 0.24; } } else { tmp[IX.hz] += f.vf > 0 ? 0.03 : -0.02; tmp[IX.sp] += f.vf > 0 ? 4 : -2; } }
          out.set(tmp); sm = 26; break;
        }
        case 'jsq': go(pose('jsq'), 40); break; case 'jump': go(pose('jump'), 18); break; case 'land': go(pose('jsq'), 30); break;
        case 'grab': { const n = f.cg ? [30, 46, 62] : [34, 58]; if (t < n[0] - 8) go(pose('tHold'), 20); else if (t < n[0] + 5) { const a = anim('knee'); mixV(out, pose('tHold'), a.h, ease.i(cl((t - n[0] + 8) / 8, 0, 1))); } else { const e = n[n.length - 1]; if (f.cg && t < n[1] + 4) { mixV(out, cur, anim('headb').h, cl((t - n[1] + 9) / 9, 0, 1)); } else if (t < e - 10) go(pose('tLift'), 22); else mixV(out, pose('tLift'), pose('tThrow'), ease.io(cl((t - e + 10) / 11, 0, 1))); } break; }
        case 'held': { const o = g.p[1 - f.i], cg = o.cg, e = cg ? 62 : 58, a = cg ? 50 : 40; const lt = o.st === 'grab' ? o.t : 0; if (lt > e - 7) { tmp.set(pose('lifted')); tmp[IX.hy] = 0.5; mixV(out, pose('lifted'), tmp, cl((lt - e + 7) / 7, 0, 1)); } else if (lt > a) go(pose('lifted'), 16); else { go(pose('held'), 18); if (lt > 30 && lt < 40) out.set(pose('hitM')); } break; }
        case 'brk': go(G0, 14); if (t < 12) { out[IX.sp] = -14; out[IX.Lz] += 0.2; out[IX.Rz] += 0.2; out[IX.lo] = out[IX.ro] = 1; } break;
        case 'raA': { const H = window.BF_SIM.RA_H, Sq = CHD.raS; let i = 0; while (i < H.length - 1 && t > H[i] + 1) i++; const s1 = H[i], s0 = i ? H[i - 1] + 2 : 0; if (Z.seqI !== i) { from.set(cur); norm(from); Z.seqI = i; } one(anim(Z.an = Sq[i]), t - s0, Math.max(3, s1 - s0), 3, i === H.length - 1 ? 30 : 12, 0); break; }
        case 'raV': { const n = g.p[1 - f.i].combo; go(pose(['hitM', 'hitH1', 'hitH2', 'hitM', 'hitH2', 'hitH1'][n % 6]), 34); break; }
        case 'win': { go(pose(t < 26 && c !== 'mac' ? 'jsq' : WIN[c]), 8); out[IX.hy] += br * 0.006; if (WIN[c] === 'winJump') { const u = Math.abs(Math.sin(Z.clock * 5)); out[IX.hy] += u * 0.12; out[IX.ly] += u * 0.1; out[IX.ry] += u * 0.1; } if (WIN[c] === 'winHowl') out[IX.np] += Math.sin(Z.clock * 9) * 3; break; }
        case 'intro': go(pose(INTRO[c]), 12); break;
        default: {
          if (g && g.phase === 'intro' && g.round === 1) { const k = g.pt, d = f.i ? 82 : 0; if (k > 4 + d && k < 78 + d) { go(pose(INTRO[c]), 11); out[IX.hy] += br * 0.005; break; } }
          const bo = Math.sin(Z.clock * BT[2] + f.i), wt = Math.sin(Z.clock * BT[2] * 0.5 + f.i * 2); go(G0, 15); out[IX.hx] += wt * 0.02 * BT[1]; out[IX.hr] += wt * 1.5 * BT[1]; out[IX.hw] += Math.sin(Z.clock * 2.6 + 1) * 1.8; out[IX.sw] -= Math.sin(Z.clock * 2.6 + 0.4) * 2.4; out[IX.sr] -= wt * 1.7 * BT[1]; out[IX.Lz] += Math.cos(Z.clock * BT[2] * 0.7) * 0.014 * BT[0]; out[IX.Rz] += Math.cos(Z.clock * BT[2] * 0.7 + 0.8) * 0.014 * BT[0]; out[IX.hy] += bo * 0.012 * BT[0] * (f.hp < 50 ? 1.4 : 1) - 0.006; out[IX.Ly] += bo * 0.014 * BT[0] + br * 0.008; out[IX.Ry] += Math.sin(Z.clock * BT[2] + f.i + 0.6) * 0.014 * BT[0]; out[IX.sp] += br * 1.4;
          if (c === 'pla') { out[IX.ly] = Math.max(0, Math.sin(Z.clock * 1.1)) * 0.16; out[IX.lp] = out[IX.ly] * 300; out[IX.Ly] += Math.sin(Z.clock * 1.7) * 0.06; out[IX.Ry] -= Math.sin(Z.clock * 1.7) * 0.06; } if (c === 'nor') { out[IX.Ly] += Math.sin(Z.clock * 8) * 0.07; out[IX.Ry] -= Math.sin(Z.clock * 8) * 0.07; } if (c === 'stem') { out[IX.Lx] += Math.cos(Z.clock * 1.4) * 0.07; out[IX.Ly] += Math.sin(Z.clock * 1.4) * 0.07; out[IX.Rx] -= Math.cos(Z.clock * 1.4 + 1) * 0.06; out[IX.Ry] += Math.sin(Z.clock * 1.4 + 1) * 0.06; } if (c === 'tb') { out[IX.sr] += Math.sin(Z.clock * 1.7) * 6; out[IX.hx] += Math.sin(Z.clock * 1.7) * 0.05; }
          if (f.hp > 0 && f.hp < 50) { out[IX.sp] += 6; out[IX.np] += 5; }
        }
      }
      // 맞는 순간 목과 허리에 힘을 실어 주기
      if (Z.n !== Z.hn) { Z.hn = Z.n; if (f.st === 'hit' || f.st === 'raV') { const q = f.hs & 1 ? 1 : -1, p = f.hitLv === 'm' ? 1 : -1; vel[IX.np] += p * 520; vel[IX.nw] += q * 620; vel[IX.nr] += q * 240; vel[IX.sp] += p * 300; vel[IX.sw] += q * 260; vel[IX.Lz] += 1.6; vel[IX.Rz] += 1.2; } else if (f.st === 'block') { vel[IX.sp] -= 180; vel[IX.Lz] -= 1.8; vel[IX.Rz] -= 1.8; vel[IX.hy] -= 0.5; } else if (f.st === 'land') { vel[IX.hy] -= 1.4; vel[IX.sp] += 160; } }
      for (const i of ANG) { const d = cur[i] - out[i]; if (d > 200 || d < -200) cur[i] -= Math.round(d / 360) * 360; }
      const nS = Math.max(1, Math.ceil(dt * 120)), h = dt / nS, wk = sm ? cl(sm * 1.9 / 62, 0.2, 1.1) : 1;
      for (let i = 0; i < NK; i++) { const w = OM[i] * wk, k = w * w * h, c = 1 / (1 + 2 * ZE[i] * w * h + k * h); let x = cur[i], v = vel[i]; const T_ = out[i]; for (let n = 0; n < nS; n++) { v = (v + k * (T_ - x)) * c; x += v * h; } cur[i] = x; vel[i] = v; }
      if (Math.abs(cur[IX.bp]) < 30) { if (cur[IX.ly] < 0) cur[IX.ly] = 0; if (cur[IX.ry] < 0) cur[IX.ry] = 0; } Z.age += dt;
      shown.set(cur); feet(f, dt); aim(f, g, dt); sdt = Z.teleport ? 0 : dt; lift = 0; solve(shown);
      if (LOW[f.st]) { let lo = 9; for (const n in FLOOR) lo = Math.min(lo, WP[n].y - FLOOR[n] * S); lo += f.y / KS; const gr = f.st === 'down' || f.st === 'wake' || f.st === 'crumple'; if (lo < 0 || (gr && lo > 0.01 && f.y < 0.02)) { lift = lo < 0 ? -lo : -Math.min(lo, 0.3) * Math.min(1, t / 6); sdt = 0.0001; solve(shown); lift = 0; } } sdt = 0; tails(Z.teleport ? 0 : dt, f.y / KS); eyes(f, dt); Z.teleport = 0;
    }
    /* 디딤발 */
    const vel = new Float32Array(NK), shown = Float32Array.from(G0), FT = [0, 1].map((i) => ({ on: 0, x: 0, z: 0, w: 0, u: 1, sx: 0, sz: 0, sw: 0, T: 0.15, lift: 0.06, X: IX[i ? 'rx' : 'lx'], Y: IX[i ? 'ry' : 'ly'], Z: IX[i ? 'rz' : 'lz'], W: IX[i ? 'rw' : 'lw'], P: IX[i ? 'rp' : 'lp'] })), RV = { x: 0, z: 0, vx: 0, vz: 0, on: 0 };
    const FREE_ = { air: 1, splat: 1, down: 1, wake: 1, jump: 1, crumple: 1, run: 1, dash: 1, bdash: 1, held: 1, jsq: 0 }, wrap = (a) => ((a + 540) % 360 + 360) % 360 - 180;
    function feet(f, dt) {
      const px = root.position.x, pz = root.position.z, yaw = root.rotation.y, c_ = Math.cos(yaw), s_ = Math.sin(yaw), P = shown; if (dt > 0) { const jump = Math.hypot(px - RV.x, pz - RV.z) > 0.6; if (jump || !RV.on) { RV.vx = RV.vz = 0; FT[0].on = FT[1].on = 0; } else { const k = Math.min(1, dt * 18); RV.vx += ((px - RV.x) / dt - RV.vx) * k; RV.vz += ((pz - RV.z) / dt - RV.vz) * k; } RV.on = 1; RV.x = px; RV.z = pz; }
      const by = wrap(P[IX.by]), free = FREE_[f.st] || f.y > 0.02 || Math.abs(P[IX.bp]) > 14 || Math.abs(by) > 14, walk = f.st === 'walkF' || f.st === 'walkB' || f.st === 'ss', atk = f.st === 'atk' || f.st === 'raA', spd = Math.hypot(RV.vx, RV.vz), ld = walk ? 0.13 : atk ? 0.03 : 0.05;
      let best = null, bd = 0;
      for (const F of FT) {
        const lx = P[F.X] * S, lz = P[F.Z] * S; F.dx = px + lx * c_ + lz * s_; F.dz = pz - lx * s_ + lz * c_; F.dw = yaw / RAD + P[F.W]; F.air = free || P[F.Y] > 0.03; if (F.air) { F.on = 0; continue; }
        if (!F.on) { F.on = 1; F.x = F.dx; F.z = F.dz; F.w = F.dw; F.u = 1; }
        F.tx = F.dx + RV.vx * ld; F.tz = F.dz + RV.vz * ld; if (F.u < 1) continue; const e = Math.hypot(F.tx - F.x, F.tz - F.z) + Math.abs(wrap(F.dw - F.w)) * 0.0035; if (e > bd) { bd = e; best = F; }
      }
      const other = best ? FT[best === FT[0] ? 1 : 0] : null, thr = walk ? 0.10 : atk ? 0.07 : 0.055;
      if (best && bd > thr && (!other.on || other.u >= 1 || (bd > 0.34 && other.u > 0.45)) && !(other && other.air && !free && bd < 0.3)) { best.u = 0; best.sx = best.x; best.sz = best.z; best.sw = best.w; best.T = atk ? 0.085 : walk ? cl(0.2 - spd * 0.022, 0.11, 0.18) : 0.15; best.lift = Math.min(0.13, 0.035 + bd * 0.16); }
      for (const F of FT) {
        if (!F.on) continue; let y = 0, pk = 0;
        if (F.u < 1) { F.u = Math.min(1, F.u + dt / F.T); const e = F.u * F.u * (3 - 2 * F.u); F.x = F.sx + (F.tx - F.sx) * e; F.z = F.sz + (F.tz - F.sz) * e; F.w = F.sw + wrap(F.dw - F.sw) * e; y = Math.sin(F.u * Math.PI) * F.lift; pk = Math.sin(Math.min(1, F.u * 1.5) * Math.PI) * 24; }
        let ex = F.x - F.dx, ez = F.z - F.dz; const L = Math.hypot(ex, ez), mx = 0.42; if (L > mx) { ex *= mx / L; ez *= mx / L; F.x = F.dx + ex; F.z = F.dz + ez; } const w = wrap(F.w - F.dw); if (Math.abs(w) > 38) F.w = F.dw + Math.sign(w) * 38;
        P[F.X] += (ex * c_ - ez * s_) / S; P[F.Z] += (ex * s_ + ez * c_) / S; P[F.Y] += y / S; P[F.W] += cl(w, -38, 38); P[F.P] += pk;
        const back = (P[F.Z] - P[IX.hz]) + 0.34; if (back < 0 && y === 0) P[F.P] = Math.max(P[F.P], cl(-back * 130, 0, 40)); // 뒤로 많이 남은 발은 뒤꿈치를 듦
      }
      if (free) return;
      // 골반: 디딘 발 쪽으로 무게를 싣고, 보폭에 맞춰 돌고 낮아짐
      const l = FT[0], r = FT[1], ly = P[IX.ly], ry = P[IX.ry]; P[IX.hx] += cl((ly - ry) * -0.12, -0.04, 0.04); if (walk) { const d = cl((P[IX.lz] - G0[IX.lz]) - (P[IX.rz] - G0[IX.rz]), -0.4, 0.4); P[IX.hw] -= d * 20; P[IX.sw] += d * 26; P[IX.hr] += cl((ly - ry) * 40, -4, 4); }
      const reach = (limb.L.L1 + limb.L.L2) * 0.985; for (const F of FT) { if (!F.on) continue; const hx = P[F.X] - P[IX.hx] - (F === l ? 0.09 : -0.09), hz = P[F.Z] - P[IX.hz], hh = (hx * hx + hz * hz) * S * S, up_ = P[F.P] > 0 ? Math.sin(P[F.P] * RAD) * 0.11 * S : 0, m = (Math.sqrt(Math.max(0.05, reach * reach - hh)) + ankle * 0.98 + up_ + P[F.Y] * S) / S + HD; if (P[IX.hy] > m) P[IX.hy] = m; }
    }
    /* 키가 다른 상대에게도 주먹과 발이 닿게: 때리는 순간 손발의 높이를 상대 몸에 맞추고, 팔이 짧으면 몸을 더 내밂 */
    const LOW = { down: 1, wake: 1, crumple: 1, air: 1, splat: 1 }, FLOOR = { hips: 0.1, chest: 0.1, head: 0.04, footL: 0.045, footR: 0.045, shinL: 0.05, shinR: 0.05, foreL: 0.03, foreR: 0.03, handL: 0.03, handR: 0.03 }, HK = S * KS; let env = 0, lun = 0; const TRK = { L: ['Lx', 'Ly', 'Lz'], R: ['Rx', 'Ry', 'Rz'], r: ['rx', 'ry', 'rz'], l: ['lx', 'ly', 'lz'], W: ['Rx', 'Ry', 'Rz'], S: ['Lx', 'Ly', 'Lz'] };
    function aim(f, g, dt) {
      const m = f.mv, o = g && g.p && g.p[1 - f.i]; let e = 0; if (f.st === 'atk' && m && o && !m.air) { const H = m.hits, a = m.st, b = m.st + (H ? H[H.length - 1] : m.ac); e = f.t < a - 6 ? 0 : f.t <= b + 3 ? Math.min(1, (f.t - a + 6) / 6) : Math.max(0, 1 - (f.t - b - 3) / 9); } env += (e - env) * Math.min(1, dt * 30); const oh = o && o.vh || 1; f.vh = HK;
      const need = Math.max(0, 1 - HK) * 0.62 * env; let gap = 9; if (o) gap = Math.hypot(o.x - f.x, o.z - f.z); lun = Math.min(need, Math.max(0, gap - 0.62)); if (env < 0.02 || !m || m.lv === 'l') return;
      const tr = (A[Z.an] || {}).tr || ''; for (const q of tr) { const k = TRK[q]; if (!k) continue; const y = shown[IX[k[1]]]; if (y > 0.75) shown[IX[k[1]]] += cl(y * (oh * (o.y > 0.1 ? 1 : 1) / HK - 1) * 0.85 + (o.y || 0) / HK * 0.8, -0.5, 0.6) * env; }
    }
    function place(f, dt, jit) { root.rotation.y = Math.atan2(f.fx, f.fz); const inAir = f.st === 'air' || f.st === 'splat'; if (inAir) { const r = Math.atan2(-f.dx, -f.dz); root.rotation.y = f.st === 'splat' ? Math.atan2(f.fx, f.fz) : r; } else if (f.st === 'down' && f.dx !== undefined) root.rotation.y = Math.atan2(-f.dx, -f.dz); const j = jit || 0, l = f.st === 'atk' ? lun : 0; root.position.set(f.x + j * f.fz + l * f.fx, f.y, f.z - j * f.fx + l * f.fz);
      if (dt > 0) { w1.set(RV.vx, f.vy && f.y > 0 ? f.vy * 0.6 : 0, RV.vz); const a = root.rotation.y, s = Math.sin(a), k = Math.cos(a); lv.lerp(w2.set(w1.x * k - w1.z * s, w1.y, w1.x * s + w1.z * k), Math.min(1, dt * 12)); } }
    const NM = { ha: 'hand', to: 'toe', ll: 'shin', ul: 'thigh', ua: 'arm', la: 'fore', ft: 'foot' }, nm = (n) => WP[n] ? n : NM[n.slice(0, 2)] ? NM[n.slice(0, 2)] + n[2] : 'head';
    const pt = (n, v) => root.localToWorld(v.copy(WP[nm(n)]));
    /* 무기의 끝(k=1)과 자루(k=0) */
    function tip(x, v, k) { const M = limb[x], a = M.hi || M.lo; if (!a) return pt('hand' + x, v); const kk = k === undefined ? 1 : k; v.copy(M.lo.lengthSq() > M.hi.lengthSq() * 1.4 && CHD.tipLo ? M.lo : M.hi).multiplyScalar(kk).applyQuaternion(WQ['hand' + x]).add(WP['hand' + x]); return root.localToWorld(v); }
    function dispose() { [body, ink, shd].forEach((q) => q.dispose()); skel.dispose && skel.dispose(); }
    solve(cur); return { root, bones, J, U, SU, update, place, solve, pt, tip, col, c2, dispose, meshes, part, height: meta.tall * KS, S, KS, cur, Z, setWeapon, get armed() { return armed; }, tools: { L: !!limb.L.hi, R: !!limb.R.hi }, eyes, tails, settle(n) { for (let i = 0; i < (n || 60); i++) tails(1 / 60, 0); eyes(null, 0); }, poseTest(k, w, on) { setWeapon(on); G0.set(armed ? GH : G1); const a = k === 'idle' ? G0 : A[k] ? (A[k].seq ? anim(k).seq[0] : anim(k))[w || 'h'] || anim(k).h : pose(k); shown.set(a); solve(shown); U.uShut.value = 0; }, G0, c };
  }
  window.BF_RIG = { flow, load, make, free, A, O, LIGHT, VIEW, KEYS };
})();
