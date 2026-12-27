// The drawn look: flat colour, one crisp step of tinted shade, outline of constant width, and the face drawn from curves.
import * as THREE from 'three';
export const common = {
  uKey: { value: new THREE.Vector3(-.4, .6, .7).normalize() }, uPixel: { value: .001 }, uAir: { value: new THREE.Color('#ffd9d2') },
};
const v3 = (a, b, c) => ({ value: new THREE.Vector3(a, b, c) }), v4 = (a, b, c, d) => ({ value: new THREE.Vector4(a, b, c, d) }), rgb = h => ({ value: new THREE.Vector3(...h.map(v => v / 255)) });
// everything that differs from face to face, in the units of the first head drawn
const face0 = () => ({ uHA: v3(1, 1, 1), uHB: v3(403.5, 0, 0), uEye: v4(25, 334.4, 7.8, 8.8), uArt: { value: null }, uCell: v4(0, 0, 1, 1), uMap: v4(1, 1, 0, 0), uSideB: v4(0, 0, 0, 0), uBeardC: rgb([255, 255, 255]), uI1: rgb([26, 112, 158]), uI2: rgb([56, 178, 217]), uI3: rgb([140, 235, 250]), uSkinSh: v3(.80, .70, .70) });
const shared0 = () => ({
  ...common, ...face0(), uPaint: { value: null }, uFringe: { value: null }, uUnit: { value: .0016 },
  uSway: { value: new THREE.Vector3() }, uTime: { value: 0 }, uShut: { value: 0 }, uLook: { value: new THREE.Vector2() }, uSlant: { value: new THREE.Vector2() }, uSmile: { value: 0 },
});
const vert = ink => `
attribute vec3 paint, kind, ink; varying vec3 vPaint, vKind, vN, vV, vRest; varying vec2 vUv;
uniform vec3 uSway; uniform float uTime, uPixel, uUnit;
#include <common>
#include <skinning_pars_vertex>
void main(){
  vPaint = paint; vKind = kind; vUv = uv; vRest = position;
  vec3 objectNormal = ${ink ? 'ink' : 'normal'};
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  float s = kind.z; // loose hair: the tips lag behind
  transformed += s * s * (uSway + vec3(sin(uTime * 2.1 + position.y * .05), .4 * sin(uTime * 1.7 + position.x * .06), cos(uTime * 1.9 + position.x * .05)) * 1.1);
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vN = normalize(mat3(modelMatrix) * objectNormal); vV = cameraPosition - w.xyz;
  ${ink ? `float d = length(vV); float t = clamp(d * uPixel * 1.45, .0002, .006); if (abs(kind.x - 5.) < .1) t *= .8; if (kind.x > 5.5) t = 0.; w.xyz += vN * t - normalize(vV) * .0011;` : ''}
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const varying = `
varying vec3 vPaint, vKind, vN, vV, vRest; varying vec2 vUv; uniform sampler2D uPaint;
vec4 painted(){ vec4 c = vec4(vPaint, 1.); if (vUv.x > -1.) { vec4 t = texture2D(uPaint, vUv); if (t.a < .5) discard; c.rgb *= t.rgb / max(t.a, .01); } return c; }`;
const frag = `
uniform vec3 uKey, uAir, uHA, uHB, uI1, uI2, uI3, uSkinSh; uniform vec4 uEye, uCell, uMap, uSideB; uniform vec3 uBeardC; uniform sampler2D uFringe, uArt; uniform vec2 uLook, uSlant; uniform float uShut, uSmile, uTime;
${varying}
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
  gl_FragColor = vec4(c.rgb, 1.);
}`;
const inkFrag = `${varying}
void main(){ vec4 c = painted(); float k = floor(vKind.x + .5); vec3 i = c.rgb * .10 + vec3(.035, .035, .055); if (k == 1. || k == 3.) i = vec3(.17, .09, .09); if (k == 5.) i = vec3(.05, .27, .33); gl_FragColor = vec4(i, 1.); }`;
export function makeLook() {
  const u = shared0(), m = (v, f, side) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, side });
  return { u, toon: m(vert(false), frag, THREE.DoubleSide), outline: m(vert(true), inkFrag, THREE.BackSide), flat: m(vert(false), 'void main(){ gl_FragColor = vec4(1.); }', THREE.DoubleSide) };
}
