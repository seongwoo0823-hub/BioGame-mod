// 카툰 재질: 띠 음영 + 또렷한 하이라이트 + 가장자리 빛 + 검은 테두리 선
// 꼭짓점 속성: color = 색(틈새 그늘 포함), kind = 0 무광 · 0.5 광택 · 1 금속
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const toonCfg = { low: false };
const ramp = new THREE.DataTexture(new Uint8Array([132, 138, 150, 208, 240, 250, 255, 255]), 8, 1, THREE.RedFormat);
ramp.magFilter = ramp.minFilter = THREE.LinearFilter; ramp.needsUpdate = true;
export const toonU = { amb: { value: 0.42 }, sky: { value: new THREE.Color('#dff3ff') }, low: { value: new THREE.Color('#7fc99a') }, rim: { value: 0.5 }, line: { value: 1 } };

function patch(sh) {
  Object.assign(sh.uniforms, { uAmb: toonU.amb, uSky: toonU.sky, uLow: toonU.low, uRim: toonU.rim });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vKind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAmb, uRim; uniform vec3 uSky, uLow; varying float vKind;')
    .replace('#include <opaque_fragment>', `
    { vec3 Nv = normalize(normal), Vv = normalize(vViewPosition);
      vec3 upV = normalize((viewMatrix * vec4(0.,1.,0.,0.)).xyz);
      float nv = saturate(dot(Nv, Vv)), h = dot(Nv, upV) * .5 + .5;
      outgoingLight += diffuseColor.rgb * uAmb * mix(uLow * .8 + .15, uSky, h);
      vec3 Rv = reflect(-Vv, Nv); float rt = dot(Rv, upV);
      vec3 env = mix(uLow * .55, mix(vec3(1.), uSky * .85, smoothstep(.15,.9,rt)), smoothstep(-.06,.05,rt));
      float gloss = smoothstep(.25,.5,vKind) , metal = step(.75, vKind);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * env * 1.05 + outgoingLight * .12, metal * .85);
      outgoingLight += env * gloss * (1. - metal) * (.045 + .42 * pow(1. - nv, 4.));
      #if NUM_DIR_LIGHTS > 0
        vec3 Hv = normalize(directionalLights[0].direction + Vv); float sp = saturate(dot(Nv, Hv));
        outgoingLight += vec3(1.) * gloss * (smoothstep(.978,.988,sp) * .55 + smoothstep(.90,.97,sp) * .09) * step(.0, dot(Nv, directionalLights[0].direction));
      #endif
      outgoingLight += uSky * uRim * smoothstep(.60,.76,1. - nv) * smoothstep(.35,.85,h) * (.35 + .65 * gloss) * .55;
      #ifdef EDGE
        outgoingLight *= mix(vec3(.34,.30,.46), vec3(1.), smoothstep(.13,.30,nv));
      #endif
    }
    #include <opaque_fragment>`);
}
const M = {};
export function toonMat(side = THREE.FrontSide, edge = false) {
  const k = 't' + side + edge;
  if (!M[k]) { M[k] = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side }); M[k].name = 'toon'; M[k].userData.cached = true; if (edge) M[k].defines = { EDGE: 1 }; M[k].onBeforeCompile = patch; M[k].customProgramCacheKey = () => 'bkxtoon' + edge; }
  return M[k];
}
// 테두리 선: 뒤집힌 껍질을 노멀 방향으로 살짝 부풀림 (멀수록 굵기를 줄여 뭉개지지 않게)
export function lineMat(w = 0.02, color = '#1b1a2e') {
  const k = 'l' + w + color;
  if (!M[k]) {
    M[k] = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); M[k].name = 'toonline'; M[k].userData.cached = true;
    M[k].onBeforeCompile = sh => {
      sh.uniforms.uW = { value: w };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uW;');
      sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `
        #ifndef USE_INSTANCING
        vec3 nn = normalize(normalMatrix * normal);
        #else
        vec3 nn = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        #endif
        #include <project_vertex>
        float dd = -mvPosition.z; mvPosition.xyz += nn * uW * clamp(dd * .16, .55, 2.2) * (1. - smoothstep(45., 70., dd)); gl_Position = projectionMatrix * mvPosition;`);
    };
    M[k].customProgramCacheKey = () => 'bkxline';
  }
  return M[k];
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
  // 그늘은 파랑·보라 쪽으로 (회색으로 죽지 않게)
  if (v) for (let i = 0; i < n; i++) { const a = v.getX(i); if (a < 0.98) { const q = (1 - a) * 0.16; c[i * 3] = c[i * 3] * (1 - q * 0.3) + 0.02 * q; c[i * 3 + 2] = c[i * 3 + 2] * (1 + q * 0.5) + 0.12 * q; } }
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
    if (o.isMesh && !(o.parent && o.parent.children.filter(c => c.isMesh).length > 1 && !o.children.length)) { if (!isGlow(o.material)) jobs.push([o, [o]]); }
    else if (!o.isMesh) { const ms = o.children.filter(c => c.isMesh && !c.children.length); if (ms.length > 1) jobs.push([o, ms.filter(m => !isGlow(m.material))]); }
  });
  for (const [o, ms] of jobs) {
    if (!ms.length) continue;
    const gs = ms.map(m => { m.updateMatrix(); return bakeGeo(m, m === o ? null : m.matrix); });
    const g = gs.length > 1 ? mergeGeometries(gs, false) : gs[0]; if (!g) continue;
    if (gs.length > 1) gs.forEach(x => x.dispose());
    let mesh;
    if (ms[0] === o) { o.geometry = g; o.material = toonMat(); mesh = o; } else { ms.forEach(m => o.remove(m)); mesh = new THREE.Mesh(g, toonMat()); o.add(mesh); }
    mesh.userData.baked = true;
    if (line && !toonCfg.low) { const l = new THREE.Mesh(g, lineMat(line)); l.userData.line = true; l.castShadow = false; if (mesh === o) o.add(l); else o.add(l); lines.push(l); }
  }
  return lines;
}
