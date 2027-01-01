// 공용 재질: 카트 · 캐릭터 · 소품 (이름 toon 은 예전 이름. 지금은 물리 기반 재질)
// 꼭짓점 속성: color = 색(틈새 그늘 포함), kind = 재질 종류
//   0 무광(천·피부·흙) · 0.1 고무 · 0.3 반무광 플라스틱 · 0.5 광택 도장/플라스틱 · 0.6 자동차 도장(펄+투명 코팅) · 0.9 거친 금속(주물·솔질) · 1 반짝이는 금속 · 2 스스로 빛남(등·불빛)
//   한 부품 안에서는 같은 값을 쓸 것 (삼각형 안에서 값이 섞이면 사이 종류로 보임)
// glassMat(색) = 비치는 유리 (그리기 호출이 하나 늘어나므로 아껴 씀)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const toonCfg = { low: false };
export const toonU = { amb: { value: 0.42 }, sky: { value: new THREE.Color('#dff3ff') }, low: { value: new THREE.Color('#7fc99a') }, rim: { value: 0.5 }, line: { value: 1 } };

// 사실적인 재질 하나로 모두 그림: kind 에 따라 거칠기·금속을 정하고, 도장면에는 투명 코팅 반사를 더함
//   high/mid = 물리 기반(MeshStandard + 환경 반사), low = 가벼운 램버트 + 하늘빛 근사
const HEAD = 'varying float vKind; varying vec3 vObj;\nuniform float uAmb, uRim; uniform vec3 uSky, uLow;';
function patch(sh, low) {
  Object.assign(sh.uniforms, { uAmb: toonU.amb, uSky: toonU.sky, uLow: toonU.low, uRim: toonU.rim });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vKind; varying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vObj = position;');
  let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD);
  if (!low) f = f.replace('#include <roughnessmap_fragment>', `float roughnessFactor = vKind > 1.5 ? 1. : vKind > .95 ? .2 : vKind > .75 ? .46 : vKind > .55 ? .4 : mix(.84, .34, smoothstep(.1, .5, vKind));`)
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vKind > 1.5 ? 0. : vKind > .75 ? .92 : vKind > .55 ? .22 : 0.;')
    .replace('#include <opaque_fragment>', `
    if (vKind > 1.5) outgoingLight = diffuseColor.rgb * 1.55;
    else { float coat = smoothstep(.25, .5, vKind) * (1. - step(.75, vKind));
      vec3 Vv = normalize(vViewPosition), Nv = normalize(normal); float nv = saturate(dot(Nv, Vv));
      if (coat > 0.) { float fr = .04 + .5 * pow(1. - nv, 5.), paint = step(.55, vKind);
        #ifdef USE_ENVMAP
        outgoingLight = outgoingLight * (1. - fr * .5) + coat * fr * getIBLRadiance(Vv, Nv, .07) * (.9 + paint * .25);
        #endif
        #if NUM_DIR_LIGHTS > 0
        vec3 Ld = directionalLights[0].direction, Hv = normalize(Ld + Vv); float nh = saturate(dot(Nv, Hv)), on = step(0., dot(Nv, Ld));
        outgoingLight += coat * directionalLights[0].color * pow(nh, 420.) * .9 * on;
        // 도장 속 펄 알갱이: 가까이서만 살짝 반짝
        float near = paint * (1. - smoothstep(3., 8., length(vViewPosition)));
        if (near > 0.) { vec3 q = floor(vObj * 210.); float h = fract(sin(dot(q, vec3(12.99, 78.23, 45.16))) * 43758.55); outgoingLight += diffuseColor.rgb * directionalLights[0].color * near * step(.9, h) * pow(nh, 16.) * .22 * on; }
        #endif
      } else if (vKind > .05 && vKind < .2) outgoingLight += vec3(.05, .055, .065) * pow(1. - nv, 3.);      // 고무 가장자리의 옅은 빛
    }
    #include <opaque_fragment>`);
  else f = f.replace('#include <opaque_fragment>', `
    if (vKind > 1.5) outgoingLight = diffuseColor.rgb * 1.4;
    else { vec3 Nv = normalize(normal), Vv = normalize(vViewPosition), upV = normalize((viewMatrix * vec4(0.,1.,0.,0.)).xyz);
      float h = dot(Nv, upV) * .5 + .5, rt = dot(reflect(-Vv, Nv), upV), metal = step(.75, vKind), coat = smoothstep(.25, .5, vKind);
      outgoingLight += diffuseColor.rgb * uAmb * mix(uLow * .55, uSky, h);
      vec3 env = mix(uLow * .5, uSky, smoothstep(-.1, .25, rt));
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * env * 1.05, metal * .8) + env * coat * (1. - metal) * (.04 + .5 * pow(1. - saturate(dot(Nv, Vv)), 5.));
      #if NUM_DIR_LIGHTS > 0
      outgoingLight += coat * directionalLights[0].color * pow(saturate(dot(Nv, normalize(directionalLights[0].direction + Vv))), 120.) * .3;
      #endif
    }
    #include <opaque_fragment>`);
  sh.fragmentShader = f;
}
const M = {};
export function toonMat(side = THREE.FrontSide, edge = false) {
  const low = toonCfg.low, k = 't' + side + low;
  if (!M[k]) {
    M[k] = low ? new THREE.MeshLambertMaterial({ vertexColors: true, side }) : new THREE.MeshStandardMaterial({ vertexColors: true, side, envMapIntensity: 1 });
    M[k].name = 'toon'; M[k].userData.cached = true; M[k].onBeforeCompile = sh => patch(sh, low); M[k].customProgramCacheKey = () => 'bkxpbr2' + low;
  }
  return M[k];
}
// 검은 테두리는 더 이상 그리지 않음 (부르는 곳이 남아 있어도 그리기 비용이 없도록 보이지 않는 재질을 돌려줌)
export function lineMat() {
  if (!M.line) { M.line = new THREE.MeshBasicMaterial({ visible: false }); M.line.name = 'toonline'; M.line.userData.cached = true; }
  return M.line;
}
const GL = {};
export function glassMat(tint = '#bfe6f2', op = 0.34) {
  const low = toonCfg.low, k = tint + op + low;
  if (!GL[k]) { GL[k] = low ? new THREE.MeshLambertMaterial({ color: tint, transparent: true, opacity: op + 0.1, depthWrite: false }) : new THREE.MeshStandardMaterial({ color: tint, roughness: 0.05, metalness: 0.1, transparent: true, opacity: op, depthWrite: false, envMapIntensity: 1.6 }); GL[k].name = 'glass'; GL[k].userData.cached = true; }
  return GL[k];
}
const floats = (a, n = a.itemSize) => { const f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) f[i * n + c] = a.getComponent(i, c); return new THREE.BufferAttribute(f, n); };
const kindOf = m => m.metalness > 0.5 ? 1 : m.clearcoat > 0 || m.roughness < 0.33 ? 0.5 : 0;
export const isGlow = m => m.transparent || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0.1);
// 메시 하나 → 색·종류를 꼭짓점에 구운 형태
export function bakeGeo(mesh, mtx) {
  const s = mesh.geometry, m = mesh.material, g = new THREE.BufferGeometry();
  g.setAttribute('position', floats(s.attributes.position)); g.setAttribute('normal', floats(s.attributes.normal));
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new Float32Array(n).fill(kindOf(m)), v = s.attributes.color, col = m.color;
  for (let i = 0; i < n; i++) { const a = v ? v.getX(i) : 1; c[i * 3] = col.r * a; c[i * 3 + 1] = col.g * a; c[i * 3 + 2] = col.b * a; }
  // 새 방식: 색(rgb)과 종류를 이미 꼭짓점에 가진 형태 → 재질 색만 곱함
  if (s.attributes.kind) { const q = s.attributes.color.array, kq = s.attributes.kind.array; for (let i = 0; i < n; i++) { c[i * 3] = col.r * q[i * 3]; c[i * 3 + 1] = col.g * q[i * 3 + 1]; c[i * 3 + 2] = col.b * q[i * 3 + 2]; k[i] = kq[i]; } }
  // 그늘은 파랑·보라 쪽으로 (회색으로 죽지 않게)
  else if (v) for (let i = 0; i < n; i++) { const a = v.getX(i); if (a < 0.98) { const q = (1 - a) * 0.16; c[i * 3] = c[i * 3] * (1 - q * 0.3) + 0.02 * q; c[i * 3 + 2] = c[i * 3 + 2] * (1 + q * 0.5) + 0.12 * q; } }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('kind', new THREE.BufferAttribute(k, 1));
  g.setIndex(s.index ? Array.from(s.index.array) : [...Array(n).keys()]);
  if (mtx) g.applyMatrix4(mtx);
  return g;
}
// 부위(그룹)마다 여러 재질 → 카툰 메시 하나 + 테두리 하나
export function bakeToon(root, line = 0.02) {
  const lines = [], jobs = [];
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (o.isMesh && o.userData.baked) return;
    if (o.isMesh && !(o.parent && o.parent.children.filter(c => c.isMesh).length > 1 && !o.children.length)) { if (!isGlow(o.material)) jobs.push([o, [o]]); }
    else if (!o.isMesh) { const ms = o.children.filter(c => c.isMesh && !c.children.length && !c.userData.baked); if (ms.length > 1) jobs.push([o, ms.filter(m => !isGlow(m.material))]); }
  });
  for (const [o, ms] of jobs) {
    if (!ms.length) continue;
    const gs = ms.map(m => { m.updateMatrix(); return bakeGeo(m, m === o ? null : m.matrix); });
    const g = gs.length > 1 ? mergeGeometries(gs, false) : gs[0]; if (!g) continue;
    if (gs.length > 1) gs.forEach(x => x.dispose());
    let mesh;
    if (ms[0] === o) { o.geometry = g; o.material = toonMat(); mesh = o; } else { ms.forEach(m => o.remove(m)); mesh = new THREE.Mesh(g, toonMat()); o.add(mesh); }
    mesh.userData.baked = true;
  }
  return lines;
}
